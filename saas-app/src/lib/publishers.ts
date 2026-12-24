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

/**
 * Publishes a Single Feed Image (1080x1350 PNG/JPG) directly to Instagram via Meta Graph API v22.0.
 */
export async function publishInstagramFeed(params: {
  igUserId: string;
  accessToken: string;
  imageUrl: string;
  caption: string;
}) {
  const createRes = await fetch(`${GRAPH_BASE}/${params.igUserId}/media`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      image_url: params.imageUrl,
      caption: params.caption,
      access_token: params.accessToken,
    }),
  });
  const createData = await createRes.json();
  if (!createRes.ok || !createData.id) {
    throw new Error(`IG feed container failed: ${JSON.stringify(createData)}`);
  }

  // Brief pause for Meta image ingest
  await new Promise((r) => setTimeout(r, 3000));

  const pubRes = await fetch(`${GRAPH_BASE}/${params.igUserId}/media_publish`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      creation_id: createData.id,
      access_token: params.accessToken,
    }),
  });
  const pubData = await pubRes.json();
  if (!pubRes.ok || !pubData.id) {
    throw new Error(`IG feed publish failed: ${JSON.stringify(pubData)}`);
  }
  return { postId: pubData.id as string };
}

/**
 * Publishes a Multi-Slide Carousel (2–10 images, 4:5 PNG/JPG) directly to Instagram via Meta Graph API v22.0.
 */
export async function publishInstagramCarousel(params: {
  igUserId: string;
  accessToken: string;
  imageUrls: string[];
  caption: string;
}) {
  if (params.imageUrls.length < 2) {
    return publishInstagramFeed({
      igUserId: params.igUserId,
      accessToken: params.accessToken,
      imageUrl: params.imageUrls[0],
      caption: params.caption,
    });
  }

  // 1. Create child image containers in parallel
  const childIds: string[] = [];
  for (const imgUrl of params.imageUrls.slice(0, 10)) {
    const res = await fetch(`${GRAPH_BASE}/${params.igUserId}/media`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        image_url: imgUrl,
        is_carousel_item: true,
        access_token: params.accessToken,
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.id) {
      throw new Error(`IG carousel slide container failed: ${JSON.stringify(data)}`);
    }
    childIds.push(String(data.id));
  }

  // 2. Create parent CAROUSEL container
  const parentRes = await fetch(`${GRAPH_BASE}/${params.igUserId}/media`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      media_type: "CAROUSEL",
      children: childIds.join(","),
      caption: params.caption,
      access_token: params.accessToken,
    }),
  });
  const parentData = await parentRes.json();
  if (!parentRes.ok || !parentData.id) {
    throw new Error(`IG carousel parent container failed: ${JSON.stringify(parentData)}`);
  }

  await new Promise((r) => setTimeout(r, 4000));

  // 3. Publish carousel
  const pubRes = await fetch(`${GRAPH_BASE}/${params.igUserId}/media_publish`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      creation_id: parentData.id,
      access_token: params.accessToken,
    }),
  });
  const pubData = await pubRes.json();
  if (!pubRes.ok || !pubData.id) {
    throw new Error(`IG carousel publish failed: ${JSON.stringify(pubData)}`);
  }
  return { postId: pubData.id as string };
}

/**
 * Publishes an Instagram Story (9:16 PNG/JPG image or 9:16 MP4 video) via Meta Graph API v22.0.
 */
export async function publishInstagramStory(params: {
  igUserId: string;
  accessToken: string;
  mediaUrl: string;
  isVideo?: boolean;
}) {
  const payload: Record<string, unknown> = {
    media_type: "STORIES",
    access_token: params.accessToken,
  };
  if (params.isVideo) {
    payload.video_url = params.mediaUrl;
  } else {
    payload.image_url = params.mediaUrl;
  }

  const createRes = await fetch(`${GRAPH_BASE}/${params.igUserId}/media`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const createData = await createRes.json();
  if (!createRes.ok || !createData.id) {
    throw new Error(`IG story container failed: ${JSON.stringify(createData)}`);
  }

  const creationId = String(createData.id);
  if (params.isVideo) {
    for (let i = 0; i < 30; i++) {
      await new Promise((r) => setTimeout(r, 4000));
      const stRes = await fetch(
        `${GRAPH_BASE}/${creationId}?fields=status_code,status&access_token=${encodeURIComponent(params.accessToken)}`
      );
      const stData = (await stRes.json()) as Record<string, unknown>;
      if (stData.status_code === "FINISHED" || stData.status_code === "PUBLISHED") break;
      if (stData.status_code === "ERROR" || stData.status_code === "EXPIRED") {
        throw new Error(`IG story video processing failed: ${JSON.stringify(stData)}`);
      }
    }
  } else {
    await new Promise((r) => setTimeout(r, 3000));
  }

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
    throw new Error(`IG story publish failed: ${JSON.stringify(pubData)}`);
  }
  return { postId: String(pubData.id) };
}

export async function fetchInstagramAccountProfile(params: {
  igUserId: string;
  accessToken: string;
}) {
  const res = await fetch(
    `${GRAPH_BASE}/${params.igUserId}?fields=username,followers_count,media_count&access_token=${encodeURIComponent(params.accessToken)}`
  );
  const json = await res.json();
  if (!res.ok) {
    throw new Error(`IG profile fetch failed: ${JSON.stringify(json)}`);
  }
  return {
    username: (json.username as string) || "",
    followersCount: Number(json.followers_count ?? 0),
    mediaCount: Number(json.media_count ?? 0),
  };
}

export async function fetchInstagramReelInsights(params: {
  mediaId: string;
  accessToken: string;
  isReel?: boolean;
}) {
  // Meta Graph API v22.0: `views` replaces deprecated `plays` and works across Reels, Feed & Carousel
  const baseMetrics = "views,likes,comments,shares,saved";
  const res = await fetch(
    `${GRAPH_BASE}/${params.mediaId}/insights?metric=${baseMetrics}&access_token=${encodeURIComponent(params.accessToken)}`
  );
  const json = await res.json();

  const map: Record<string, number> = {};
  if (res.ok && Array.isArray(json.data)) {
    for (const item of json.data) {
      map[item.name] = item.values?.[0]?.value ?? 0;
    }
  } else {
    // Fallback to basic media fields (like_count, comments_count) if insights not ready yet
    const mediaRes = await fetch(
      `${GRAPH_BASE}/${params.mediaId}?fields=like_count,comments_count&access_token=${encodeURIComponent(params.accessToken)}`
    );
    const mediaJson = await mediaRes.json();
    if (!mediaRes.ok) {
      throw new Error(`IG insights fetch failed: ${JSON.stringify(json)}`);
    }
    map.likes = Number(mediaJson.like_count ?? 0);
    map.comments = Number(mediaJson.comments_count ?? 0);
  }

  // Optional Reels-only avg watch time (fetched separately so it never breaks Feed/Carousel)
  let avgWatchSec: number | null = null;
  if (params.isReel !== false) {
    try {
      const wtRes = await fetch(
        `${GRAPH_BASE}/${params.mediaId}/insights?metric=ig_reels_avg_watch_time&access_token=${encodeURIComponent(params.accessToken)}`
      );
      const wtJson = await wtRes.json();
      const wtMs = wtJson?.data?.[0]?.values?.[0]?.value;
      if (typeof wtMs === "number" && wtMs > 0) {
        avgWatchSec = Number((wtMs / 1000).toFixed(1));
      }
    } catch {
      // Ignore if media is Feed/Carousel
    }
  }

  return {
    views: map.views ?? 0,
    likes: map.likes ?? 0,
    comments: map.comments ?? 0,
    shares: map.shares ?? 0,
    saves: map.saved ?? 0,
    avg_watch_seconds: avgWatchSec,
  };
}
