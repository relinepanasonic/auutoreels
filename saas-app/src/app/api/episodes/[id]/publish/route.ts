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
 * 1-click Publish Now for a `ready` episode (publishes immediately to connected platforms).
 */
export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 400 });
  }
  const { id } = await context.params;
  const sb = getSupabaseAdmin();

  const { data: reel, error } = await sb
    .from("reels_queue")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !reel) {
    return NextResponse.json({ error: "Episode not found." }, { status: 404 });
  }
  const epJson = (reel.episode_json || {}) as {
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

  if (!reel.video_url && !isGraphicPost && !isInfluencerPhotoPost) {
    return NextResponse.json(
      { error: "Render the MP4 (or generate Feed/Carousel/Story images) first before publishing." },
      { status: 400 }
    );
  }

  const { data: accounts } = await sb
    .from("social_accounts")
    .select("*")
    .eq("client_id", reel.client_id)
    .eq("is_active", true);

  if (!accounts || accounts.length === 0) {
    return NextResponse.json(
      { error: "No connected social accounts for this client. Add one in the Social & Auto-Publish tab." },
      { status: 400 }
    );
  }

  const existingIds = (reel.platform_post_ids || {}) as Record<string, string>;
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
                  caption: reel.caption || influencer.caption || reel.title,
                })
              : await publishInstagramFeed({
                  igUserId: acc.account_id,
                  accessToken: acc.access_token,
                  imageUrl: influencer.imageUrls[0],
                  caption: reel.caption || influencer.caption || reel.title,
                });
          postIds.instagram = pub.postId;
        } else if (isGraphicPost && graphic) {
          const pub =
            graphic.format === "carousel" && graphic.slideUrls.length >= 2
              ? await publishInstagramCarousel({
                  igUserId: acc.account_id,
                  accessToken: acc.access_token,
                  imageUrls: graphic.slideUrls,
                  caption: reel.caption || graphic.caption || reel.title,
                })
              : await publishInstagramFeed({
                  igUserId: acc.account_id,
                  accessToken: acc.access_token,
                  imageUrl: graphic.slideUrls[0],
                  caption: reel.caption || graphic.caption || reel.title,
                });
          postIds.instagram = pub.postId;
        } else {
          const pub = await publishInstagramReel({
            igUserId: acc.account_id,
            accessToken: acc.access_token,
            videoUrl: reel.video_url,
            caption: reel.caption || reel.title,
            existingContainerId: existingIds.instagram_container_id,
            onContainerCreated: async (cid) => {
              await sb
                .from("reels_queue")
                .update({
                  platform_post_ids: { ...existingIds, instagram_container_id: cid },
                  updated_at: new Date().toISOString(),
                })
                .eq("id", reel.id);
            },
          });
          postIds.instagram = pub.postId;
        }
      } catch (err) {
        errors.push(`Instagram: ${err instanceof Error ? err.message : "publish error"}`);
      }
    } else {
      errors.push(`${acc.platform}: OAuth auto-post connector coming next (token saved & ready).`);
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
      .eq("id", reel.id);
    return NextResponse.json({ ok: true, published: postIds, warnings: errors });
  }

  const errMsg = errors.join(" | ") || "Publishing failed.";
  console.error(`[publish] Failed for reel ${reel.id}:`, errMsg);
  await sb
    .from("reels_queue")
    .update({ error_message: errMsg, updated_at: new Date().toISOString() })
    .eq("id", reel.id);
  return NextResponse.json({ error: errMsg }, { status: 500 });
}
