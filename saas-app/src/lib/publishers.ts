/**
 * Meta Graph API (Instagram Reels) auto-publisher & insights analytics fetcher.
 * Reuses the same Graph API v21.0 flow proven in Meta Ads Engine.
 */

const GRAPH_BASE = "https://graph.facebook.com/v22.0";

export async function publishInstagramReel(params: {
  igUserId: string;
  accessToken: string;
  videoUrl: string;
  caption: string;
  existingContainerId?: string;
  onContainerCreated?: (containerId: string) => Promise<void>;
}) {
  let creationId = params.existingContainerId || "";

  const createFreshContainer = async (): Promise<string> => {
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
    const cid = createData.id as string;
    if (params.onContainerCreated) {
      await params.onContainerCreated(cid);
    }
    return cid;
  };

  // 1. If we have a saved container ID, verify it hasn't expired/errored; otherwise create a fresh one
  if (creationId) {
    const checkRes = await fetch(
      `${GRAPH_BASE}/${creationId}?fields=status_code,status&access_token=${encodeURIComponent(params.accessToken)}`
    );
    const checkData = (await checkRes.json()) as Record<string, unknown>;
    if (
      !checkRes.ok ||
      checkData.status_code === "EXPIRED" ||
      checkData.status_code === "ERROR"
    ) {
      creationId = "";
    }
  }

  if (!creationId) {
    creationId = await createFreshContainer();
  }

  // 2. Poll container status until FINISHED (up to ~200s for 1080p MP4 processing)
  let finished = false;
  let alreadyPublished = false;
  let lastStatus: Record<string, unknown> = {};
  for (let i = 0; i < 50; i++) {
    const statusRes = await fetch(
      `${GRAPH_BASE}/${creationId}?fields=status_code,status&access_token=${encodeURIComponent(params.accessToken)}`
    );
    const statusData = (await statusRes.json()) as Record<string, unknown>;
    lastStatus = statusData;
    if (statusData.status_code === "FINISHED") {
      finished = true;
      break;
    }
    if (statusData.status_code === "PUBLISHED") {
      finished = true;
      alreadyPublished = true;
      break;
    }
    if (statusData.status_code === "ERROR" || statusData.status_code === "EXPIRED") {
      throw new Error(`IG video processing error: ${JSON.stringify(statusData)}`);
    }
    await new Promise((r) => setTimeout(r, 4000));
  }

  if (!finished) {
    throw new Error(`IG video still processing after 200s: ${JSON.stringify(lastStatus)}`);
  }

  if (alreadyPublished) {
    return { postId: creationId, containerId: creationId };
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

  return { postId: pubData.id as string, containerId: creationId };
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
