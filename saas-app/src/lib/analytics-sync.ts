import { getSupabaseAdmin } from "@/lib/supabase";
import {
  fetchInstagramAccountProfile,
  fetchInstagramReelInsights,
} from "@/lib/publishers";

/**
 * Shared IG Analytics Sync helper (used by both 1-click UI button & 22:00 WIB Cron):
 * - Pulls live IG Follower count for connected Instagram Business accounts
 * - Pulls v22.0 Insights (views, likes, comments, shares, saves, avg_watch_seconds)
 *   for published Reels, Feed & Carousel posts without duplicating rows!
 */
export async function syncInstagramMetrics(clientId?: string | null) {
  const sb = getSupabaseAdmin();

  let accQuery = sb
    .from("social_accounts")
    .select("client_id, account_id, access_token")
    .eq("platform", "instagram")
    .eq("is_active", true);
  if (clientId && clientId !== "all") {
    accQuery = accQuery.eq("client_id", clientId);
  }
  const { data: igAccounts } = await accQuery;

  const accountProfiles: Array<{ client_id: string; username: string; followers: number }> = [];
  for (const acc of igAccounts || []) {
    if (!acc.account_id || !acc.access_token) continue;
    try {
      const profile = await fetchInstagramAccountProfile({
        igUserId: acc.account_id,
        accessToken: acc.access_token,
      });
      accountProfiles.push({
        client_id: acc.client_id,
        username: profile.username,
        followers: profile.followersCount,
      });

      const { data: clientRow } = await sb
        .from("clients")
        .select("brand_kit")
        .eq("id", acc.client_id)
        .single();
      const bk = (clientRow?.brand_kit || {}) as Record<string, unknown>;
      const gg = (bk.growthGoal || {}) as Record<string, unknown>;
      if (!gg.focus || gg.focus === "followers") {
        await sb
          .from("clients")
          .update({
            brand_kit: {
              ...bk,
              growthGoal: {
                ...gg,
                currentValue: profile.followersCount,
                lastSyncedAt: new Date().toISOString(),
              },
            },
          })
          .eq("id", acc.client_id);
      }
    } catch {
      // Skip profile error gracefully
    }
  }

  let q = sb
    .from("reels_queue")
    .select("id, client_id, platform_post_ids, episode_json")
    .eq("status", "published")
    .order("published_at", { ascending: false })
    .limit(30);
  if (clientId && clientId !== "all") {
    q = q.eq("client_id", clientId);
  }

  const { data: published, error } = await q;
  if (error) {
    throw new Error(error.message);
  }

  let synced = 0;
  const errors: string[] = [];

  for (const post of published || []) {
    const igMediaId = (post.platform_post_ids as Record<string, string> | null)?.instagram;
    if (!igMediaId) continue;

    const acc = (igAccounts || []).find((a) => a.client_id === post.client_id);
    if (!acc?.access_token) continue;

    const isGraphic = Boolean(
      (post.episode_json as { graphic?: { mode?: string } } | null)?.graphic?.mode === "ig-graphic"
    );

    try {
      const m = await fetchInstagramReelInsights({
        mediaId: igMediaId,
        accessToken: acc.access_token,
        isReel: !isGraphic,
      });

      await sb
        .from("reels_metrics")
        .delete()
        .eq("reel_id", post.id)
        .eq("platform", "instagram");

      await sb.from("reels_metrics").insert({
        reel_id: post.id,
        client_id: post.client_id,
        platform: "instagram",
        ...m,
        synced_at: new Date().toISOString(),
      });
      synced++;
    } catch (err) {
      errors.push(`${igMediaId}: ${err instanceof Error ? err.message : "sync error"}`);
    }
  }

  return { synced, checked: (published || []).length, accountProfiles, errors };
}
