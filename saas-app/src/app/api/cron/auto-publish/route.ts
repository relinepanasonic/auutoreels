import { NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";
import {
  publishInstagramCarousel,
  publishInstagramFeed,
  publishInstagramReel,
  publishInstagramStory,
} from "@/lib/publishers";
import type { GraphicProjectData, InfluencerPostData } from "@/lib/studio-types";

export const maxDuration = 240;

/**
 * Daily Vercel Cron (04:00 UTC / 11:00 WIB):
 * Auto-publishes STRICTLY 1 ready post per day per active workspace (`automation_status = 'active'` & `auto_publish = true`).
 * Supports BOTH:
 *  - 9:16 Reels (Cartoon & Reality MP4)
 *  - 4:5 Feed & Multi-Slide Carousel (1080x1350 Brand Identity PNGs)
 * Never auto-publishes Sample or Suspended workspaces, and never double-posts on the same WIB day.
 */
export async function GET(req: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const auth = req.headers.get("authorization");
  if (cronSecret && auth !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ skipped: true, reason: "Supabase not configured" });
  }

  const sb = getSupabaseAdmin();

  // Start of today in WIB (UTC+7) so each active workspace publishes max 1 post/day
  const nowWib = new Date(Date.now() + 7 * 60 * 60 * 1000);
  const wibMidnightUtc = new Date(
    Date.UTC(nowWib.getUTCFullYear(), nowWib.getUTCMonth(), nowWib.getUTCDate()) -
      7 * 60 * 60 * 1000
  ).toISOString();

  const { data: clients, error: clientErr } = await sb
    .from("clients")
    .select("id, client_slug, name, auto_publish, automation_status, brand_kit")
    .eq("auto_publish", true);

  if (clientErr) {
    return NextResponse.json({ error: clientErr.message }, { status: 500 });
  }

  const results: Array<Record<string, unknown>> = [];

  for (const client of clients || []) {
    if (client.automation_status && client.automation_status !== "active") {
      continue; // Never auto-publish Sample or Suspended workspaces!
    }
    const pkgPreset = (client.brand_kit as { contentPackage?: { preset?: string } } | null)
      ?.contentPackage?.preset;
    if (pkgPreset === "influencer-daily") {
      continue; // Handled on 5 organic lifestyle windows by /api/cron/influencer-pulse
    }

    // Guardrail: max 1 auto-published post per workspace per WIB day
    const { count: publishedTodayCount } = await sb
      .from("reels_queue")
      .select("id", { count: "exact", head: true })
      .eq("client_id", client.id)
      .eq("status", "published")
      .gte("published_at", wibMidnightUtc);

    if ((publishedTodayCount ?? 0) > 0) {
      results.push({
        client: client.client_slug,
        skipped: "already_published_today_wib",
      });
      continue;
    }

    // Pick oldest ready item (FIFO) — supports Reels AND Feed/Carousel
    const { data: readyItems } = await sb
      .from("reels_queue")
      .select("*")
      .eq("client_id", client.id)
      .eq("status", "ready")
      .order("created_at", { ascending: true })
      .limit(10);

    const nextItem = (readyItems || []).find((item) => {
      const epJson = (item.episode_json || {}) as {
        graphic?: GraphicProjectData;
        influencer?: InfluencerPostData;
      };
      const graphic = epJson.graphic;
      const inf = epJson.influencer;
      const isGraphic =
        graphic?.mode === "ig-graphic" &&
        Array.isArray(graphic.slideUrls) &&
        graphic.slideUrls.length > 0;
      const isInf =
        inf?.mode === "human-ai-influencer" &&
        Array.isArray(inf.imageUrls) &&
        inf.imageUrls.length > 0;
      return Boolean(item.video_url) || isGraphic || isInf;
    });

    if (!nextItem) {
      results.push({
        client: client.client_slug,
        skipped: "no_ready_items",
      });
      continue;
    }

    const { data: accounts } = await sb
      .from("social_accounts")
      .select("*")
      .eq("client_id", client.id)
      .eq("is_active", true);

    if (!accounts || accounts.length === 0) {
      results.push({
        client: client.client_slug,
        reel_id: nextItem.id,
        skipped: "no_connected_social_account",
      });
      continue;
    }

    const epJson = (nextItem.episode_json || {}) as {
      graphic?: GraphicProjectData;
      influencer?: InfluencerPostData;
    };
    const graphic = epJson.graphic;
    const influencer = epJson.influencer;
    const isGraphicPost =
      graphic?.mode === "ig-graphic" &&
      Array.isArray(graphic.slideUrls) &&
      graphic.slideUrls.length > 0;
    const isInfluencerPhotoPost =
      influencer?.mode === "human-ai-influencer" &&
      influencer.format !== "reel" &&
      Array.isArray(influencer.imageUrls) &&
      influencer.imageUrls.length > 0;

    const existingIds = (nextItem.platform_post_ids || {}) as Record<string, string>;
    const postIds: Record<string, string> = {};
    const errors: string[] = [];

    for (const acc of accounts) {
      if (acc.platform === "instagram") {
        try {
          if (isInfluencerPhotoPost && influencer) {
            const pub =
              influencer.format === "story"
                ? await publishInstagramStory({
                    igUserId: acc.account_id,
                    accessToken: acc.access_token,
                    mediaUrl: influencer.imageUrls[0],
                    isVideo: false,
                  })
                : influencer.format === "carousel" && influencer.imageUrls.length >= 2
                ? await publishInstagramCarousel({
                    igUserId: acc.account_id,
                    accessToken: acc.access_token,
                    imageUrls: influencer.imageUrls,
                    caption: nextItem.caption || influencer.caption || nextItem.title,
                  })
                : await publishInstagramFeed({
                    igUserId: acc.account_id,
                    accessToken: acc.access_token,
                    imageUrl: influencer.imageUrls[0],
                    caption: nextItem.caption || influencer.caption || nextItem.title,
                  });
            postIds.instagram = pub.postId;
          } else if (isGraphicPost && graphic) {
            const pub =
              graphic.format === "carousel" && graphic.slideUrls.length >= 2
                ? await publishInstagramCarousel({
                    igUserId: acc.account_id,
                    accessToken: acc.access_token,
                    imageUrls: graphic.slideUrls,
                    caption: nextItem.caption || graphic.caption || nextItem.title,
                  })
                : await publishInstagramFeed({
                    igUserId: acc.account_id,
                    accessToken: acc.access_token,
                    imageUrl: graphic.slideUrls[0],
                    caption: nextItem.caption || graphic.caption || nextItem.title,
                  });
            postIds.instagram = pub.postId;
          } else {
            const pub = await publishInstagramReel({
              igUserId: acc.account_id,
              accessToken: acc.access_token,
              videoUrl: nextItem.video_url,
              caption: nextItem.caption || nextItem.title,
              existingContainerId: existingIds.instagram_container_id,
              onContainerCreated: async (cid) => {
                await sb
                  .from("reels_queue")
                  .update({
                    platform_post_ids: { ...existingIds, instagram_container_id: cid },
                    updated_at: new Date().toISOString(),
                  })
                  .eq("id", nextItem.id);
              },
            });
            postIds.instagram = pub.postId;
          }
        } catch (err) {
          errors.push(`Instagram: ${err instanceof Error ? err.message : "publish error"}`);
        }
      }
    }

    if (Object.keys(postIds).length > 0) {
      await sb
        .from("reels_queue")
        .update({
          status: "published",
          platform_post_ids: postIds,
          published_at: new Date().toISOString(),
          error_message: null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", nextItem.id);
      results.push({
        client: client.client_slug,
        reel_id: nextItem.id,
        format: isGraphicPost ? graphic?.format || "feed" : "reel",
        published: postIds,
      });
    } else if (errors.length > 0) {
      await sb
        .from("reels_queue")
        .update({
          error_message: errors.join(" | "),
          updated_at: new Date().toISOString(),
        })
        .eq("id", nextItem.id);
      results.push({
        client: client.client_slug,
        reel_id: nextItem.id,
        error: errors.join(" | "),
      });
    }
  }

  return NextResponse.json({ ok: true, processed: results.length, results });
}
