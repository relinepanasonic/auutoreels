/**
 * Meta Graph API (Instagram Reels) auto-publisher & insights analytics fetcher.
 * Reuses the same Graph API v21.0 flow proven in Meta Ads Engine.
 */

const GRAPH_BASE = "https://graph.facebook.com/v21.0";

export async function publishInstagramReel(params: {
  igUserId: string;
  accessToken: string;
  videoUrl: string;
  caption: string;
}) {
  // 1. Create Reel media container
  const createRes = await fetch(`${GRAPH_BASE}/${params.igUserId}/media`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      media_type: "REELS",
      video_url: params.videoUrl,
      caption: params.caption,
      share_to_feed: true,
      access_token: params.accessToken,
    }),
  });
  const createData = await createRes.json();
  if (!createRes.ok || !createData.id) {
    throw new Error(`IG container creation failed: ${JSON.stringify(createData)}`);
  }

  const creationId = createData.id as string;

  // 2. Poll container status until FINISHED (max ~45s)
  for (let i = 0; i < 15; i++) {
    await new Promise((r) => setTimeout(r, 3000));
    const statusRes = await fetch(
      `${GRAPH_BASE}/${creationId}?fields=status_code&access_token=${encodeURIComponent(params.accessToken)}`
    );
    const statusData = await statusRes.json();
    if (statusData.status_code === "FINISHED") break;
    if (statusData.status_code === "ERROR") {
      throw new Error(`IG video processing error: ${JSON.stringify(statusData)}`);
    }
  }

  // 3. Publish container
  const pubRes = await fetch(`${GRAPH_BASE}/${params.igUserId}/media_publish`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      creation_id: creationId,
      access_token: params.accessToken,
    }),
  });
  const pubData = await pubRes.json();
  if (!pubRes.ok || !pubData.id) {
    throw new Error(`IG media_publish failed: ${JSON.stringify(pubData)}`);
  }

  return { postId: pubData.id as string };
}

export async function fetchInstagramReelInsights(params: {
  mediaId: string;
  accessToken: string;
}) {
  const metrics = "plays,likes,comments,shares,saved,ig_reels_avg_watch_time";
  const res = await fetch(
    `${GRAPH_BASE}/${params.mediaId}/insights?metric=${metrics}&access_token=${encodeURIComponent(params.accessToken)}`
  );
  const json = await res.json();
  if (!res.ok) {
    throw new Error(`IG insights fetch failed: ${JSON.stringify(json)}`);
  }

  const map: Record<string, number> = {};
  for (const item of json.data || []) {
    map[item.name] = item.values?.[0]?.value ?? 0;
  }

  return {
    views: map.plays ?? 0,
    likes: map.likes ?? 0,
    comments: map.comments ?? 0,
    shares: map.shares ?? 0,
    saves: map.saved ?? 0,
    avg_watch_seconds: map.ig_reels_avg_watch_time ? map.ig_reels_avg_watch_time / 1000 : null,
  };
}
