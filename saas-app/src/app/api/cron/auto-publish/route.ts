import { NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";
import { publishInstagramReel } from "@/lib/publishers";

export const maxDuration = 240;

/**
 * Daily Vercel Cron (04:00 UTC / 11:00 WIB):
 * Auto-publishes `ready` Reels ONLY for workspaces with `automation_status = 'active'` (skips 'sample' and 'suspended'!).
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
  const { data: readyReels, error } = await sb
    .from("reels_queue")
    .select("*, clients!inner(id, name, auto_publish, automation_status)")
    .eq("status", "ready")
    .eq("clients.auto_publish", true)
    .not("video_url", "is", null)
    .limit(5);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const results: Array<Record<string, unknown>> = [];

  for (const reel of readyReels || []) {
    const clientMeta = reel.clients as { automation_status?: string } | null;
    if (clientMeta?.automation_status && clientMeta.automation_status !== "active") {
      continue; // Never auto-publish Sample or Suspended workspaces!
    }

    const { data: accounts } = await sb
      .from("social_accounts")
      .select("*")
      .eq("client_id", reel.client_id)
      .eq("is_active", true);

    const postIds: Record<string, string> = {};
    for (const acc of accounts || []) {
      if (acc.platform === "instagram") {
        try {
          const pub = await publishInstagramReel({
            igUserId: acc.account_id,
            accessToken: acc.access_token,
            videoUrl: reel.video_url,
            caption: reel.caption || reel.title,
          });
          postIds.instagram = pub.postId;
        } catch (err) {
          results.push({
            reel_id: reel.id,
            platform: "instagram",
            error: err instanceof Error ? err.message : "publish error",
          });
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
          updated_at: new Date().toISOString(),
        })
        .eq("id", reel.id);
      results.push({ reel_id: reel.id, published: postIds });
    }
  }

  return NextResponse.json({ ok: true, processed: results.length, results });
}
