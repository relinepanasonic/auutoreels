import { NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";

type QueueJoin = {
  id?: string;
  title?: string;
  hook_text?: string;
  pillar?: string;
  duration_seconds?: number | null;
  episode_json?: {
    conversationMode?: boolean;
    abVariant?: string;
    graphic?: { mode?: string; format?: string; slideCount?: number };
    influencer?: { format?: string };
  } | null;
  published_at?: string;
  created_at?: string;
} | null;

function detectPostFormat(rq: QueueJoin): string {
  const ej = rq?.episode_json;
  if (ej?.graphic?.mode === "ig-graphic") {
    return ej.graphic.format === "carousel" || (ej.graphic.slideCount || 1) > 1
      ? "Carousel"
      : "Single Feed";
  }
  if (ej?.influencer?.format) {
    const f = ej.influencer.format;
    if (f === "carousel") return "Carousel";
    if (f === "feed") return "Single Feed";
    if (f === "story") return "Story";
    return "Reels (AI)";
  }
  if (ej?.conversationMode || ej?.abVariant === "cartoon-conversation") {
    return "Reels (2 Karakter)";
  }
  // Fallback: if duration_seconds is null/0, it was a static graphic post
  if (!rq?.duration_seconds || rq.duration_seconds <= 0) {
    const titleLow = (rq?.title || "").toLowerCase();
    if (titleLow.includes("carousel") || titleLow.includes("slide")) return "Carousel";
    return "Single Feed";
  }
  return "Reels (Motion)";
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const clientId = searchParams.get("clientId");

  if (!isSupabaseConfigured()) {
    return NextResponse.json({
      summary: {
        totalViews: 0,
        totalLikes: 0,
        totalComments: 0,
        totalSaves: 0,
        totalShares: 0,
        avgWatchSeconds: 0,
        avgCompletionPct: 0,
        trendDeltaPct: 0,
        publishedCount: 0,
      },
      timeline: [],
      byPillar: [],
      byFormat: [],
      topHooks: [],
    });
  }

  const sb = getSupabaseAdmin();
  let q = sb
    .from("reels_metrics")
    .select(
      "reel_id, views, likes, comments, shares, saves, avg_watch_seconds, platform, synced_at, reels_queue(id, title, hook_text, pillar, duration_seconds, episode_json, published_at, created_at)"
    )
    .order("synced_at", { ascending: false })
    .limit(120);

  if (clientId) q = q.eq("client_id", clientId);

  const { data: rows, error } = await q;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // Deduplicate by (reel_id || queue.id) + platform — keep the freshest synced row!
  const dedupMap = new Map<string, (typeof rows)[number]>();
  for (const r of rows || []) {
    const rq = r.reels_queue as unknown as QueueJoin;
    const key = `${r.reel_id || rq?.id || Math.random()}:${r.platform || "instagram"}`;
    if (!dedupMap.has(key)) {
      dedupMap.set(key, r);
    }
  }
  const list = Array.from(dedupMap.values()).sort((a, b) => (b.views || 0) - (a.views || 0));

  let totalViews = 0;
  let totalLikes = 0;
  let totalComments = 0;
  let totalSaves = 0;
  let totalShares = 0;
  let watchSum = 0;
  let watchCount = 0;
  let completionSum = 0;
  let completionCount = 0;

  const pillarMap: Record<
    string,
    { pillar: string; views: number; likes: number; saves: number; shares: number; count: number }
  > = {};

  const formatMap: Record<
    string,
    {
      format: string;
      views: number;
      saves: number;
      shares: number;
      completionSum: number;
      completionCount: number;
      count: number;
    }
  > = {};

  for (const r of list) {
    const views = r.views || 0;
    const likes = r.likes || 0;
    const comments = r.comments || 0;
    const saves = r.saves || 0;
    const shares = r.shares || 0;
    totalViews += views;
    totalLikes += likes;
    totalComments += comments;
    totalSaves += saves;
    totalShares += shares;

    const rq = r.reels_queue as unknown as QueueJoin;
    const dur = Number(rq?.duration_seconds || 0);
    let compPct: number | null = null;
    if (typeof r.avg_watch_seconds === "number" && r.avg_watch_seconds > 0) {
      watchSum += r.avg_watch_seconds;
      watchCount++;
      if (dur > 0) {
        compPct = Math.min(120, Math.round((r.avg_watch_seconds / dur) * 100));
        completionSum += compPct;
        completionCount++;
      }
    }

    const pName = rq?.pillar || "GENERAL";
    if (!pillarMap[pName]) {
      pillarMap[pName] = { pillar: pName, views: 0, likes: 0, saves: 0, shares: 0, count: 0 };
    }
    pillarMap[pName].views += views;
    pillarMap[pName].likes += likes;
    pillarMap[pName].saves += saves;
    pillarMap[pName].shares += shares;
    pillarMap[pName].count += 1;

    const fmt = detectPostFormat(rq);
    if (!formatMap[fmt]) {
      formatMap[fmt] = {
        format: fmt,
        views: 0,
        saves: 0,
        shares: 0,
        completionSum: 0,
        completionCount: 0,
        count: 0,
      };
    }
    formatMap[fmt].views += views;
    formatMap[fmt].saves += saves;
    formatMap[fmt].shares += shares;
    if (compPct !== null) {
      formatMap[fmt].completionSum += compPct;
      formatMap[fmt].completionCount += 1;
    }
    formatMap[fmt].count += 1;
  }

  const timeline = list
    .map((r) => {
      const rq = r.reels_queue as unknown as QueueJoin;
      const dateIso = rq?.published_at || rq?.created_at || r.synced_at;
      const dur = Number(rq?.duration_seconds || 0);
      const watch = r.avg_watch_seconds ?? 0;
      const completionPct =
        dur > 0 && watch > 0 ? Math.min(120, Math.round((watch / dur) * 100)) : null;
      return {
        title: rq?.title || "Post",
        pillar: rq?.pillar || "GENERAL",
        format: detectPostFormat(rq),
        date: dateIso,
        views: r.views || 0,
        likes: r.likes || 0,
        comments: r.comments || 0,
        saves: r.saves || 0,
        shares: r.shares || 0,
        durationSeconds: dur || null,
        avgWatch: watch,
        completionPct,
      };
    })
    .sort((a, b) => (a.date > b.date ? 1 : -1))
    .slice(-14);

  // Compute Trend Delta % (recent half vs earlier half of timeline)
  let trendDeltaPct = 0;
  if (timeline.length >= 4) {
    const mid = Math.floor(timeline.length / 2);
    const earlier = timeline.slice(0, mid);
    const recent = timeline.slice(mid);
    const avgEarlier = earlier.reduce((s, p) => s + p.views, 0) / Math.max(1, earlier.length);
    const avgRecent = recent.reduce((s, p) => s + p.views, 0) / Math.max(1, recent.length);
    if (avgEarlier > 0) {
      trendDeltaPct = Math.round(((avgRecent - avgEarlier) / avgEarlier) * 100);
    }
  }

  const byFormat = Object.values(formatMap)
    .map((f) => ({
      format: f.format,
      count: f.count,
      totalViews: f.views,
      avgViews: f.count > 0 ? Math.round(f.views / f.count) : 0,
      avgCompletionPct:
        f.completionCount > 0 ? Math.round(f.completionSum / f.completionCount) : null,
      viralRatePct:
        f.views > 0 ? Number((((f.saves + f.shares) / f.views) * 100).toFixed(1)) : 0,
    }))
    .sort((a, b) => b.avgViews - a.avgViews);

  const topHooks = list.slice(0, 12).map((r) => {
    const rq = r.reels_queue as unknown as QueueJoin;
    const dur = Number(rq?.duration_seconds || 0);
    const watch = r.avg_watch_seconds ?? null;
    const completionPct =
      dur > 0 && watch && watch > 0 ? Math.min(120, Math.round((watch / dur) * 100)) : null;
    return {
      title: rq?.title || "Untitled",
      hook: rq?.hook_text || "",
      pillar: rq?.pillar || "GENERAL",
      format: detectPostFormat(rq),
      platform: r.platform,
      date: rq?.published_at || rq?.created_at || r.synced_at,
      views: r.views || 0,
      likes: r.likes || 0,
      comments: r.comments || 0,
      saves: r.saves || 0,
      shares: r.shares || 0,
      durationSeconds: dur || null,
      avgWatch: watch,
      completionPct,
    };
  });

  return NextResponse.json({
    summary: {
      totalViews,
      totalLikes,
      totalComments,
      totalSaves,
      totalShares,
      avgWatchSeconds: watchCount > 0 ? Number((watchSum / watchCount).toFixed(1)) : 0,
      avgCompletionPct:
        completionCount > 0 ? Math.round(completionSum / completionCount) : 0,
      trendDeltaPct,
      publishedCount: list.length,
    },
    timeline,
    byPillar: Object.values(pillarMap).sort((a, b) => b.views - a.views),
    byFormat,
    topHooks,
  });
}
