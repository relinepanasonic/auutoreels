"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Eye,
  Clock,
  Heart,
  Share2,
  Clapperboard,
  SlidersHorizontal,
  Lightbulb,
  Users,
  FileSpreadsheet,
  ArrowRight,
  Plus,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  Flame,
  Sparkles,
  BarChart3,
} from "lucide-react";
import {
  AutomationStatus,
  ClientRow,
  EpisodeRow,
  NavPage,
  computeGrowthBlueprint,
  formatDateID,
  formatNum,
  getEffectiveAutomationStatus,
} from "@/lib/studio-types";

interface AnalyticsSummary {
  totalViews: number;
  totalLikes: number;
  totalComments: number;
  totalSaves: number;
  totalShares: number;
  avgWatchSeconds: number;
  avgCompletionPct?: number;
  trendDeltaPct?: number;
  publishedCount: number;
}

interface TimelinePoint {
  title: string;
  pillar: string;
  format?: string;
  date: string;
  views: number;
  likes: number;
  comments?: number;
  saves: number;
  shares: number;
  durationSeconds?: number | null;
  avgWatch: number;
  completionPct?: number | null;
}

interface PillarStat {
  pillar: string;
  views: number;
  likes: number;
  saves: number;
  shares: number;
  count: number;
}

interface FormatStat {
  format: string;
  count: number;
  totalViews: number;
  avgViews: number;
  avgCompletionPct: number | null;
  viralRatePct: number;
}

interface HookRow {
  title: string;
  hook: string;
  pillar: string;
  format?: string;
  platform: string;
  date?: string;
  views: number;
  likes: number;
  comments?: number;
  saves: number;
  shares: number;
  durationSeconds?: number | null;
  avgWatch: number | null;
  completionPct?: number | null;
}

interface AnalyticsPayload {
  summary: AnalyticsSummary;
  timeline: TimelinePoint[];
  byPillar: PillarStat[];
  byFormat?: FormatStat[];
  topHooks: HookRow[];
}

function evaluatePostVerdict(
  post: HookRow,
  avgViews: number
): {
  status: "winner" | "average" | "fix";
  label: string;
  reason: string;
  badgeCls: string;
} {
  const interactions = post.likes + (post.comments || 0) + post.saves + post.shares;
  const engRate = post.views > 0 ? (interactions / post.views) * 100 : 0;
  const ratio = avgViews > 0 ? post.views / avgViews : 1;

  if (ratio >= 1.5 || (post.avgWatch !== null && post.avgWatch >= 14) || engRate >= 6) {
    const why =
      ratio >= 1.5
        ? `${ratio.toFixed(1)}× rata-rata views`
        : post.avgWatch !== null && post.avgWatch >= 14
        ? `Retensi kuat (${post.avgWatch}s)`
        : `Engagement ${engRate.toFixed(1)}%`;
    return {
      status: "winner",
      label: "Berhasil",
      reason: why,
      badgeCls: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
    };
  }

  if ((post.avgWatch !== null && post.avgWatch > 0 && post.avgWatch < 6) || ratio < 0.72) {
    const why =
      post.avgWatch !== null && post.avgWatch > 0 && post.avgWatch < 6
        ? `Drop di ${post.avgWatch}s — ganti 3 detik awal`
        : "Di bawah rata-rata — uji hook baru";
    return {
      status: "fix",
      label: "Perlu Revisi",
      reason: why,
      badgeCls: "border-rose-500/40 bg-rose-500/15 text-rose-300",
    };
  }

  return {
    status: "average",
    label: "Stabil",
    reason: "Sesuai rata-rata akun",
    badgeCls: "border-amber-500/35 bg-amber-500/12 text-amber-300",
  };
}

export function CommandCenterView({
  clients,
  selectedWorkspace,
  episodes,
  onSelectWorkspace,
  onNavigate,
  onOpenNewClient,
  onChangeAutomationStatus,
}: {
  clients: ClientRow[];
  selectedWorkspace: string;
  episodes: EpisodeRow[];
  onSelectWorkspace: (id: string) => void;
  onNavigate: (page: NavPage) => void;
  onOpenNewClient: () => void;
  onChangeAutomationStatus: (clientId: string, status: AutomationStatus) => void;
}) {
  const isAll = selectedWorkspace === "all";
  const activeClient = clients.find((c) => c.id === selectedWorkspace);

  const [analytics, setAnalytics] = useState<AnalyticsPayload | null>(null);
  const [loadingMetrics, setLoadingMetrics] = useState(true);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const syncedSetRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    let cancelled = false;
    async function fetchMetrics() {
      setLoadingMetrics(true);
      try {
        const qs = isAll ? "" : `?clientId=${encodeURIComponent(selectedWorkspace)}`;
        const res = await fetch(`/api/analytics${qs}`);
        if (res.ok) {
          const data = (await res.json()) as AnalyticsPayload;
          if (!cancelled) setAnalytics(data);
        }
      } finally {
        if (!cancelled) setLoadingMetrics(false);
      }

      // Silent background sync from Meta Graph API v22.0 once per workspace per session
      const key = isAll ? "all" : selectedWorkspace;
      if (!syncedSetRef.current.has(key)) {
        syncedSetRef.current.add(key);
        try {
          const syncRes = await fetch("/api/analytics/sync", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(isAll ? {} : { clientId: selectedWorkspace }),
          });
          if (syncRes.ok) {
            const qs = isAll ? "" : `?clientId=${encodeURIComponent(selectedWorkspace)}`;
            const fresh = await fetch(`/api/analytics${qs}`);
            if (fresh.ok && !cancelled) {
              setAnalytics((await fresh.json()) as AnalyticsPayload);
            }
          }
        } catch {
          // non-blocking
        }
      }
    }
    fetchMetrics();
    return () => {
      cancelled = true;
    };
  }, [selectedWorkspace, isAll]);

  const readyCount = episodes.filter((e) => e.status === "ready").length;
  const renderingCount = episodes.filter((e) => e.status === "rendering").length;
  const publishedCount = episodes.filter((e) => e.status === "published").length;

  const summary = analytics?.summary || {
    totalViews: 0,
    totalLikes: 0,
    totalComments: 0,
    totalSaves: 0,
    totalShares: 0,
    avgWatchSeconds: 0,
    avgCompletionPct: 0,
    trendDeltaPct: 0,
    publishedCount,
  };
  const timeline = analytics?.timeline || [];
  const byPillar = analytics?.byPillar || [];
  const byFormat = analytics?.byFormat || [];
  const posts = analytics?.topHooks || [];
  const avgCompletionPct = summary.avgCompletionPct || 0;
  const trendDeltaPct = summary.trendDeltaPct || 0;

  const postCount = Math.max(summary.publishedCount, timeline.length, 0);
  const avgViewsPerPost = postCount > 0 ? Math.round(summary.totalViews / postCount) : 0;
  const totalInteractions =
    summary.totalLikes + summary.totalComments + summary.totalSaves + summary.totalShares;
  const engagementRate =
    summary.totalViews > 0 ? (totalInteractions / summary.totalViews) * 100 : 0;
  const viralSignalRate =
    summary.totalViews > 0
      ? ((summary.totalSaves + summary.totalShares) / summary.totalViews) * 100
      : 0;

  // === SOCIAL MEDIA CONSULTANT HEALTH SCORECARD (0-100) ===
  const health = useMemo(() => {
    const hookScore =
      summary.avgWatchSeconds > 0
        ? Math.min(100, Math.round((summary.avgWatchSeconds / 12) * 100))
        : 0;
    const viralScore = Math.min(100, Math.round((viralSignalRate / 2.5) * 100));
    const engScore = Math.min(100, Math.round((engagementRate / 5.0) * 100));
    const consistencyScore = Math.min(100, Math.round((postCount / 7) * 100));

    const total =
      postCount === 0
        ? 0
        : Math.round(
            hookScore * 0.35 + viralScore * 0.3 + engScore * 0.2 + consistencyScore * 0.15
          );

    let verdictTitle = "Belum Ada Data Tayang";
    let verdictTone = "text-slate-300 border-slate-700 bg-slate-800/50";
    let diagnosis =
      "Publikasikan minimal 3 konten dulu agar sistem bisa membaca pola retensi, hook pemenang, dan sinyal viral.";
    let actionLabel = "Buat Konten di Content Plan";
    let actionTarget: NavPage = "plan";

    if (postCount > 0) {
      if (total >= 75) {
        verdictTitle = "Konten Bekerja Sangat Baik";
        verdictTone = "text-emerald-300 border-emerald-500/40 bg-emerald-500/12";
        diagnosis =
          "Retensi dan interaksi sudah di atas rata-rata. Duplikasi pola hook & pilar pemenang ke 3 episode serial berikutnya!";
        actionLabel = "Gandakan Pola Pemenang";
        actionTarget = "plan";
      } else if (viralSignalRate < 1.0 && summary.avgWatchSeconds >= 7) {
        verdictTitle = "Retensi Bagus, Butuh Save & Share";
        verdictTone = "text-amber-300 border-amber-500/40 bg-amber-500/12";
        diagnosis = `Penonton sudah betah (${summary.avgWatchSeconds}s), tapi Save + Share masih ${viralSignalRate.toFixed(
          1
        )}% sehingga algoritma IG menahan jangkauan. Tambahkan checklist angka untuk di-Save & CTA Share di 3 detik terakhir.`;
        actionLabel = "Perkuat CTA di Content Plan";
        actionTarget = "plan";
      } else if (summary.avgWatchSeconds > 0 && summary.avgWatchSeconds < 7) {
        verdictTitle = "Hook 3 Detik Perlu Dipertajam";
        verdictTone = "text-rose-300 border-rose-500/40 bg-rose-500/12";
        diagnosis = `Rata-rata tonton baru ${summary.avgWatchSeconds}s (target >10s). Penonton cepat skip di awal — mulai langsung dengan konflik/angka mengejutkan tanpa basa-basi.`;
        actionLabel = "Riset Hook Lebih Tajam";
        actionTarget = "ideas";
      } else {
        verdictTitle = "Mulai Tumbuh — Perlu Optimasi";
        verdictTone = "text-sky-300 border-sky-500/40 bg-sky-500/12";
        diagnosis = `Sudah ${postCount} konten live dengan rata-rata ${formatNum(
          avgViewsPerPost
        )} views/post. Fokuskan konten berikutnya pada pilar terkuat & format serial Part 1/2/3.`;
        actionLabel = "Rencanakan Batch Berikutnya";
        actionTarget = "plan";
      }
    }

    return {
      total,
      hookScore,
      viralScore,
      engScore,
      consistencyScore,
      verdictTitle,
      verdictTone,
      diagnosis,
      actionLabel,
      actionTarget,
    };
  }, [summary.avgWatchSeconds, viralSignalRate, engagementRate, postCount, avgViewsPerPost]);

  // Goal progress (if single client)
  const goalBp = activeClient ? computeGrowthBlueprint(activeClient.brand_kit?.growthGoal || {}) : null;

  // === SVG PERFORMANCE TREND CHART GEOMETRY ===
  const chartW = 640;
  const chartH = 220;
  const padL = 36;
  const padR = 18;
  const padT = 22;
  const padB = 34;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;

  const maxViews = Math.max(10, ...timeline.map((t) => t.views));
  const chartPoints = timeline.map((pt, idx) => {
    const x =
      timeline.length === 1
        ? padL + plotW / 2
        : padL + (idx / (timeline.length - 1)) * plotW;
    const y = padT + plotH - (pt.views / maxViews) * plotH;
    return { ...pt, x, y };
  });

  const linePath =
    chartPoints.length > 1
      ? chartPoints.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ")
      : "";
  const areaPath =
    chartPoints.length > 1
      ? `${linePath} L ${chartPoints[chartPoints.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(
          1
        )} L ${chartPoints[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
      : "";
  const avgLineY = padT + plotH - (Math.min(avgViewsPerPost, maxViews) / maxViews) * plotH;

  // Pillar Avg Views ranking
  const pillarRows = useMemo(() => {
    return byPillar
      .map((p) => ({
        ...p,
        avgViews: p.count > 0 ? Math.round(p.views / p.count) : 0,
      }))
      .sort((a, b) => b.avgViews - a.avgViews);
  }, [byPillar]);
  const maxPillarAvg = Math.max(1, ...pillarRows.map((p) => p.avgViews));

  // Count verdicts across posts
  const verdictCounts = useMemo(() => {
    let winner = 0;
    let average = 0;
    let fix = 0;
    for (const p of posts) {
      const v = evaluatePostVerdict(p, avgViewsPerPost);
      if (v.status === "winner") winner++;
      else if (v.status === "fix") fix++;
      else average++;
    }
    return { winner, average, fix };
  }, [posts, avgViewsPerPost]);

  const activeHover = hoverIdx !== null ? chartPoints[hoverIdx] : null;
  const ringRadius = 42;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset = ringCirc * (1 - health.total / 100);
  const ringColor =
    health.total >= 75 ? "#34D399" : health.total >= 45 ? "#FBBF24" : "#F87171";

  const quickNav = [
    { label: "1. Setup", icon: SlidersHorizontal, target: "brand" as NavPage },
    { label: "2. Ide & Berita", icon: Lightbulb, target: "ideas" as NavPage },
    { label: "3. Character & Style", icon: Users, target: "characters" as NavPage },
    { label: "4. Content Plan", icon: FileSpreadsheet, target: "plan" as NavPage },
    { label: "5. Produksi", icon: Clapperboard, target: "execute" as NavPage },
  ];

  return (
    <div className="space-y-4">
      {/* ROW 1: 5 COMPACT PRO SAAS KPI CARDS */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <div className="rounded-xl border border-white/[0.07] bg-[#0C1220] p-3.5">
          <div className="flex items-center justify-between text-[11px] font-medium text-slate-400">
            <span>Total Views</span>
            <Eye className="h-3.5 w-3.5 text-emerald-400" />
          </div>
          <div className="mt-1.5 text-xl font-bold tabular-nums tracking-tight text-white">
            {formatNum(summary.totalViews)}
          </div>
          <div className="mt-0.5 text-[10.5px] text-slate-500">
            Rata-rata <strong className="text-slate-300">{formatNum(avgViewsPerPost)}</strong> / post
          </div>
        </div>

        <div className="rounded-xl border border-white/[0.07] bg-[#0C1220] p-3.5">
          <div className="flex items-center justify-between text-[11px] font-medium text-slate-400">
            <span>Watch &amp; Completion</span>
            <Clock className="h-3.5 w-3.5 text-amber-400" />
          </div>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="text-xl font-bold tabular-nums tracking-tight text-white">
              {summary.avgWatchSeconds}s
            </span>
            <span
              className={`rounded px-1.5 py-0.5 text-[9.5px] font-semibold tabular-nums ${
                avgCompletionPct >= 50
                  ? "bg-emerald-500/15 text-emerald-300"
                  : avgCompletionPct >= 30
                  ? "bg-amber-500/15 text-amber-300"
                  : "bg-rose-500/15 text-rose-300"
              }`}
            >
              {avgCompletionPct > 0 ? `${avgCompletionPct}% selesai` : "—"}
            </span>
          </div>
          <div className="mt-0.5 text-[10.5px] text-slate-500">Target Reels 20s: &gt;50%</div>
        </div>

        <div className="rounded-xl border border-white/[0.07] bg-[#0C1220] p-3.5">
          <div className="flex items-center justify-between text-[11px] font-medium text-slate-400">
            <span>Engagement Rate</span>
            <Heart className="h-3.5 w-3.5 text-rose-400" />
          </div>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="text-xl font-bold tabular-nums tracking-tight text-white">
              {engagementRate.toFixed(1)}%
            </span>
            <span
              className={`rounded px-1.5 py-0.5 text-[9.5px] font-semibold ${
                engagementRate >= 5
                  ? "bg-emerald-500/15 text-emerald-300"
                  : engagementRate >= 2.5
                  ? "bg-amber-500/15 text-amber-300"
                  : "bg-white/[0.06] text-slate-400"
              }`}
            >
              {engagementRate >= 5 ? "Tinggi" : engagementRate >= 2.5 ? "Normal" : "Rendah"}
            </span>
          </div>
          <div className="mt-0.5 text-[10.5px] text-slate-500">
            {formatNum(summary.totalLikes)} like · {formatNum(summary.totalComments)} komen
          </div>
        </div>

        <div className="rounded-xl border border-white/[0.07] bg-[#0C1220] p-3.5">
          <div className="flex items-center justify-between text-[11px] font-medium text-slate-400">
            <span>Sinyal Viral (Save+Share)</span>
            <Share2 className="h-3.5 w-3.5 text-sky-400" />
          </div>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="text-xl font-bold tabular-nums tracking-tight text-white">
              {viralSignalRate.toFixed(1)}%
            </span>
            <span
              className={`rounded px-1.5 py-0.5 text-[9.5px] font-semibold ${
                viralSignalRate >= 2.5
                  ? "bg-emerald-500/15 text-emerald-300"
                  : viralSignalRate >= 1
                  ? "bg-amber-500/15 text-amber-300"
                  : "bg-rose-500/15 text-rose-300"
              }`}
            >
              {viralSignalRate >= 2.5 ? "Viral" : viralSignalRate >= 1 ? "Mulai" : "0 Sinyal"}
            </span>
          </div>
          <div className="mt-0.5 text-[10.5px] text-slate-500">
            {formatNum(summary.totalSaves)} save · {formatNum(summary.totalShares)} share
          </div>
        </div>

        <div className="col-span-2 rounded-xl border border-white/[0.07] bg-[#0C1220] p-3.5 lg:col-span-1">
          <div className="flex items-center justify-between text-[11px] font-medium text-slate-400">
            <span>Status Produksi</span>
            <Clapperboard className="h-3.5 w-3.5 text-purple-400" />
          </div>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="text-xl font-bold tabular-nums tracking-tight text-emerald-400">
              {postCount}
            </span>
            <span className="text-[11px] font-medium text-slate-400">Live</span>
          </div>
          <div className="mt-0.5 text-[10.5px] text-slate-500">
            <strong className="text-slate-300">{readyCount}</strong> siap ·{" "}
            <strong className="text-amber-300">{renderingCount}</strong> render
          </div>
        </div>
      </section>

      {/* ROW 2: TREND CHART (7 cols) + CONSULTANT HEALTH VERDICT SCORECARD (5 cols) */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* LEFT: Interactive Performance Trend Chart */}
        <div className="flex flex-col justify-between rounded-xl border border-white/[0.07] bg-[#0C1220] p-4 lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="flex flex-wrap items-center gap-2 text-sm font-extrabold text-white">
                <TrendingUp className="h-4 w-4 text-emerald-400" />
                Tren Views per Konten
                {timeline.length >= 4 && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                      trendDeltaPct >= 0
                        ? "bg-emerald-500/15 text-emerald-300"
                        : "bg-rose-500/15 text-rose-300"
                    }`}
                  >
                    {trendDeltaPct >= 0 ? `▲ +${trendDeltaPct}%` : `▼ ${trendDeltaPct}%`} vs awal
                  </span>
                )}
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                Garis putus-putus = rata-rata akun ({formatNum(avgViewsPerPost)} views). Titik di atas garis berarti konten <strong>mengalahkan rata-rata</strong>.
              </p>
            </div>
            {activeHover ? (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-right text-[11px]">
                <div className="max-w-[220px] truncate font-bold text-white">
                  {activeHover.title}
                </div>
                <div className="text-emerald-300">
                  {formatNum(activeHover.views)} views · {activeHover.avgWatch}s ·{" "}
                  {formatDateID(activeHover.date)}
                </div>
              </div>
            ) : (
              <span className="rounded-full bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-slate-400">
                {timeline.length} post terakhir
              </span>
            )}
          </div>

          <div className="mt-4">
            {loadingMetrics && timeline.length === 0 ? (
              <div className="flex h-[220px] items-center justify-center text-xs text-slate-500">
                Memuat grafik performa Instagram...
              </div>
            ) : timeline.length === 0 ? (
              <div className="flex h-[220px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 text-center">
                <BarChart3 className="h-6 w-6 text-slate-600" />
                <p className="mt-2 text-xs text-slate-400">
                  Belum ada data views. Grafik otomatis terisi begitu konten tayang di Instagram.
                </p>
              </div>
            ) : (
              <svg
                viewBox={`0 0 ${chartW} ${chartH}`}
                className="h-[225px] w-full overflow-visible"
              >
                <defs>
                  <linearGradient id="berandaViewsGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10B981" stopOpacity="0.32" />
                    <stop offset="100%" stopColor="#10B981" stopOpacity="0.0" />
                  </linearGradient>
                </defs>

                {/* Horizontal Grid Lines */}
                {[0, 0.5, 1].map((frac) => {
                  const y = padT + plotH * (1 - frac);
                  const val = Math.round(maxViews * frac);
                  return (
                    <g key={frac}>
                      <line
                        x1={padL}
                        x2={chartW - padR}
                        y1={y}
                        y2={y}
                        stroke="rgba(148,163,184,0.12)"
                        strokeWidth="1"
                      />
                      <text
                        x={padL - 8}
                        y={y + 4}
                        textAnchor="end"
                        fill="#64748B"
                        fontSize="10"
                        fontWeight="600"
                      >
                        {formatNum(val)}
                      </text>
                    </g>
                  );
                })}

                {/* Average Baseline */}
                {avgViewsPerPost > 0 && (
                  <g>
                    <line
                      x1={padL}
                      x2={chartW - padR}
                      y1={avgLineY}
                      y2={avgLineY}
                      stroke="#FBBF24"
                      strokeWidth="1.2"
                      strokeDasharray="4 4"
                      opacity="0.7"
                    />
                    <text
                      x={chartW - padR}
                      y={avgLineY - 5}
                      textAnchor="end"
                      fill="#FBBF24"
                      fontSize="9.5"
                      fontWeight="700"
                    >
                      Avg {formatNum(avgViewsPerPost)}
                    </text>
                  </g>
                )}

                {/* Soft Bars + Area + Trend Line */}
                {chartPoints.map((pt, idx) => {
                  const barW = Math.min(26, Math.max(10, plotW / Math.max(3, chartPoints.length * 2.1)));
                  const barH = Math.max(3, padT + plotH - pt.y);
                  const isBeatAvg = pt.views >= avgViewsPerPost;
                  return (
                    <rect
                      key={`b-${idx}`}
                      x={pt.x - barW / 2}
                      y={pt.y}
                      width={barW}
                      height={barH}
                      rx={5}
                      fill={isBeatAvg ? "#10B981" : "#475569"}
                      fillOpacity={hoverIdx === idx ? 0.45 : 0.2}
                    />
                  );
                })}

                {areaPath && <path d={areaPath} fill="url(#berandaViewsGrad)" />}
                {linePath && (
                  <path
                    d={linePath}
                    fill="none"
                    stroke="#34D399"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}

                {/* Interactive Data Points */}
                {chartPoints.map((pt, idx) => {
                  const isBeatAvg = pt.views >= avgViewsPerPost;
                  return (
                    <g
                      key={`p-${idx}`}
                      onMouseEnter={() => setHoverIdx(idx)}
                      onMouseLeave={() => setHoverIdx(null)}
                      className="cursor-pointer"
                    >
                      <circle cx={pt.x} cy={pt.y} r="14" fill="transparent" />
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={hoverIdx === idx ? 6 : 4.5}
                        fill="#080D18"
                        stroke={isBeatAvg ? "#34D399" : "#94A3B8"}
                        strokeWidth="2.5"
                      />
                      <text
                        x={pt.x}
                        y={pt.y - 10}
                        textAnchor="middle"
                        fill={isBeatAvg ? "#E2E8F0" : "#94A3B8"}
                        fontSize="10"
                        fontWeight="700"
                      >
                        {formatNum(pt.views)}
                      </text>
                      <text
                        x={pt.x}
                        y={chartH - 10}
                        textAnchor="middle"
                        fill="#64748B"
                        fontSize="9.5"
                      >
                        {formatDateID(pt.date).slice(0, 5)}
                      </text>
                    </g>
                  );
                })}
              </svg>
            )}
          </div>
        </div>

        {/* RIGHT: SOCIAL MEDIA CONSULTANT VERDICT ("APAKAH KONTEN BERHASIL?") */}
        <div className="flex flex-col justify-between space-y-3 rounded-xl border border-white/[0.07] bg-[#0C1220] p-4 lg:col-span-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Diagnosis Konsultan Sosmed
              </div>
              <div
                className={`mt-1.5 inline-flex items-center gap-1.5 rounded-xl border px-3 py-1 text-xs font-extrabold ${health.verdictTone}`}
              >
                {health.total >= 75 ? (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                ) : (
                  <AlertTriangle className="h-3.5 w-3.5" />
                )}
                {health.verdictTitle}
              </div>
            </div>

            {/* Score Ring */}
            <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
              <svg className="h-24 w-24 -rotate-90" viewBox="0 0 100 100">
                <circle
                  cx="50"
                  cy="50"
                  r={ringRadius}
                  fill="none"
                  stroke="#1E293B"
                  strokeWidth="8"
                />
                <circle
                  cx="50"
                  cy="50"
                  r={ringRadius}
                  fill="none"
                  stroke={ringColor}
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={ringCirc}
                  strokeDashoffset={ringOffset}
                />
              </svg>
              <div className="absolute text-center">
                <div className="text-xl font-black leading-none text-white">{health.total}</div>
                <div className="mt-0.5 text-[9px] font-bold text-slate-400">/ 100</div>
              </div>
            </div>
          </div>

          {/* 4 Sub-Metric Bars (So you see EXACTLY what works vs what's broken!) */}
          <div className="space-y-2.5">
            {[
              {
                label: "Kekuatan Hook (Watch Time)",
                val: health.hookScore,
                detail: `${summary.avgWatchSeconds}s / 12s`,
                bar: "bg-amber-400",
              },
              {
                label: "Sinyal Viral (Save + Share)",
                val: health.viralScore,
                detail: `${viralSignalRate.toFixed(1)}% / 2.5%`,
                bar: "bg-sky-400",
              },
              {
                label: "Interaksi (Like + Komen)",
                val: health.engScore,
                detail: `${engagementRate.toFixed(1)}% / 5.0%`,
                bar: "bg-rose-400",
              },
              {
                label: "Konsistensi Posting",
                val: health.consistencyScore,
                detail: `${postCount} post live`,
                bar: "bg-emerald-400",
              },
            ].map((m) => (
              <div key={m.label}>
                <div className="mb-1 flex items-center justify-between text-[11px]">
                  <span className="font-medium text-slate-300">{m.label}</span>
                  <span className="font-semibold text-slate-400">{m.detail}</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={`h-full rounded-full ${m.bar}`}
                    style={{ width: `${Math.max(4, m.val)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Actionable Consultant Recommendation */}
          <div className="rounded-xl border border-slate-800 bg-[#0B1221] p-3.5 space-y-2.5">
            <p className="text-xs leading-relaxed text-slate-300">{health.diagnosis}</p>
            <button
              type="button"
              onClick={() => onNavigate(health.actionTarget)}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-500 py-2 text-xs font-extrabold text-slate-950 transition hover:bg-emerald-400"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {health.actionLabel}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* ROW 3: CONTENT VERDICT TABLE (7 cols) + PILLAR PERFORMANCE CHART (5 cols) */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* LEFT: Which Content Worked vs Failed */}
        <div className="space-y-3 rounded-xl border border-white/[0.07] bg-[#0C1220] p-4 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-2 text-sm font-extrabold text-white">
                <Flame className="h-4 w-4 text-amber-400" />
                Konten Berhasil vs Perlu Revisi
              </h3>
              <p className="mt-0.5 text-xs text-slate-400">
                Penilaian otomatis tiap konten dibanding rata-rata akun &amp; retensi 3 detik.
              </p>
            </div>
            <div className="flex items-center gap-2 text-[11px] font-bold">
              <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-emerald-300">
                {verdictCounts.winner} Berhasil
              </span>
              <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-amber-300">
                {verdictCounts.average} Stabil
              </span>
              <span className="rounded-full bg-rose-500/15 px-2.5 py-0.5 text-rose-300">
                {verdictCounts.fix} Revisi
              </span>
            </div>
          </div>

          {posts.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-xs text-slate-400">
              Belum ada konten tayang yang tersinkronisasi dari Instagram.
            </div>
          ) : (
            <div className="divide-y divide-slate-800/70 overflow-hidden rounded-xl border border-slate-800/80 bg-[#0B1221]">
              {posts.slice(0, 6).map((p, idx) => {
                const v = evaluatePostVerdict(p, avgViewsPerPost);
                const maxV = Math.max(1, ...posts.map((x) => x.views));
                const barPct = Math.max(6, Math.round((p.views / maxV) * 100));
                return (
                  <div
                    key={`${p.title}-${idx}`}
                    className="flex flex-col gap-2.5 p-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${v.badgeCls}`}
                        >
                          {v.label}
                        </span>
                        {p.format && (
                          <span className="rounded-md bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-slate-300">
                            {p.format}
                          </span>
                        )}
                        <span className="text-[11px] font-medium text-slate-400">{v.reason}</span>
                      </div>
                      <div className="truncate text-xs font-bold text-white sm:text-sm">
                        {p.title}
                      </div>
                      <div className="h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-slate-800/90">
                        <div
                          className={`h-full rounded-full ${
                            v.status === "winner"
                              ? "bg-emerald-400"
                              : v.status === "fix"
                              ? "bg-rose-400"
                              : "bg-amber-400"
                          }`}
                          style={{ width: `${barPct}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-4 text-right text-xs">
                      <div>
                        <div className="font-extrabold text-white">{formatNum(p.views)}</div>
                        <div className="text-[10px] text-slate-500">Views</div>
                      </div>
                      <div>
                        <div className="font-bold text-amber-300">
                          {p.avgWatch !== null ? `${p.avgWatch}s` : "-"}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {p.completionPct ? `${p.completionPct}%` : "Watch"}
                        </div>
                      </div>
                      <div>
                        <div className="font-bold text-sky-300">
                          {formatNum(p.likes + p.saves + p.shares)}
                        </div>
                        <div className="text-[10px] text-slate-500">Interaksi</div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* RIGHT: Format A/B Comparison + Pillar Performance + Goal Progress */}
        <div className="space-y-4 lg:col-span-5">
          {/* Format A/B Test Comparison (Reels 2 Karakter vs Reels Motion vs Carousel vs Feed) */}
          {byFormat.length > 0 && (
            <div className="space-y-3 rounded-xl border border-white/[0.07] bg-[#0C1220] p-4">
              <div>
                <h3 className="text-sm font-extrabold text-white">
                  A/B Test Format (Mana Paling Menang?)
                </h3>
                <p className="mt-0.5 text-xs text-slate-400">
                  Perbandingan rata-rata views &amp; completion rate antar format konten.
                </p>
              </div>
              <div className="space-y-2.5">
                {(() => {
                  const maxFmt = Math.max(1, ...byFormat.map((f) => f.avgViews));
                  return byFormat.map((f, idx) => {
                    const pct = Math.max(8, Math.round((f.avgViews / maxFmt) * 100));
                    const isWin = idx === 0;
                    return (
                      <div key={f.format} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="flex items-center gap-1.5 font-bold text-white">
                            {isWin && (
                              <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-black text-emerald-300">
                                PEMENANG
                              </span>
                            )}
                            {f.format}
                          </span>
                          <span className="text-[11px] font-semibold text-slate-300">
                            {formatNum(f.avgViews)} views/post
                            {f.avgCompletionPct !== null ? ` · ${f.avgCompletionPct}%` : ""}
                            <span className="text-slate-500"> ({f.count}×)</span>
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                          <div
                            className={`h-full rounded-full ${
                              isWin ? "bg-emerald-400" : "bg-purple-400/75"
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>
            </div>
          )}

          {/* Pillar Bar Chart */}
          <div className="space-y-3 rounded-xl border border-white/[0.07] bg-[#0C1220] p-4">
            <div>
              <h3 className="text-sm font-extrabold text-white">
                Pilar Konten Terkuat (Avg Views / Post)
              </h3>
              <p className="mt-0.5 text-xs text-slate-400">
                Perbanyak produksi di pilar teratas, kurangi pilar paling bawah.
              </p>
            </div>

            {pillarRows.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-800 p-6 text-center text-xs text-slate-500">
                Belum ada data pilar konten.
              </div>
            ) : (
              <div className="space-y-3">
                {pillarRows.slice(0, 5).map((p, idx) => {
                  const pct = Math.max(8, Math.round((p.avgViews / maxPillarAvg) * 100));
                  const isTop = idx === 0;
                  return (
                    <div key={p.pillar} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="flex items-center gap-1.5 font-bold text-white">
                          {isTop && (
                            <span className="rounded bg-amber-400/20 px-1.5 py-0.5 text-[9px] font-black text-amber-300">
                              TERKUAT
                            </span>
                          )}
                          <span className="truncate max-w-[190px]">{p.pillar}</span>
                        </span>
                        <span className="text-[11px] font-semibold text-slate-300">
                          {formatNum(p.avgViews)} views/post{" "}
                          <span className="text-slate-500">({p.count}×)</span>
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className={`h-full rounded-full ${
                            isTop ? "bg-emerald-400" : "bg-sky-500/75"
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Target Goal Progress Bar (when viewing a single account) */}
          {goalBp && activeClient && (
            <div className="space-y-2.5 rounded-xl border border-white/[0.07] bg-[#0C1220] p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-300">
                  Target {goalBp.meta.label} ({goalBp.goal.timeframeDays} Hari)
                </span>
                <span className="text-xs font-extrabold text-emerald-300">
                  {formatNum(
                    goalBp.goal.focus === "views"
                      ? summary.totalViews
                      : goalBp.goal.currentValue || 0
                  )}{" "}
                  / {formatNum(goalBp.goal.targetValue)}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-sky-400"
                  style={{
                    width: `${Math.min(
                      100,
                      Math.max(
                        2,
                        Math.round(
                          ((goalBp.goal.focus === "views"
                            ? summary.totalViews
                            : goalBp.goal.currentValue || 0) /
                            Math.max(1, goalBp.goal.targetValue)) *
                            100
                        )
                      )
                    )}%`,
                  }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>Strategi: {goalBp.strategyMode}</span>
                <button
                  type="button"
                  onClick={() => onNavigate("results")}
                  className="font-semibold text-emerald-400 hover:text-emerald-300"
                >
                  Detail Laporan →
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ROW 4: COMPACT WORKFLOW & ACCOUNTS BAR (FULL-WIDTH, ZERO AWKWARD EMPTY SPACE!) */}
      <section className="space-y-3 rounded-xl border border-white/[0.07] bg-[#0C1220] p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {quickNav.map((q) => {
              const Icon = q.icon;
              return (
                <button
                  key={q.label}
                  type="button"
                  onClick={() => onNavigate(q.target)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-[#0B1221] px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-slate-700 hover:bg-slate-800 hover:text-white"
                >
                  <Icon className="h-3.5 w-3.5 text-emerald-400" />
                  {q.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onOpenNewClient}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-slate-950 transition hover:bg-emerald-400"
          >
            <Plus className="h-4 w-4" /> Tambah Akun
          </button>
        </div>

        {/* Multi-Account Grid when viewing "All Workspaces" */}
        {isAll && clients.length > 0 && (
          <div className="grid grid-cols-1 gap-3 border-t border-slate-800/80 pt-4 md:grid-cols-2 lg:grid-cols-3">
            {clients.map((c) => {
              const cEps = episodes.filter((e) => e.client_id === c.id);
              const cReady = cEps.filter((e) => e.status === "ready").length;
              const cPub = cEps.filter((e) => e.status === "published").length;
              const cTopics = c.brand_kit?.topicPool?.length || 0;
              const isAuto = getEffectiveAutomationStatus(c) === "active";

              return (
                <div
                  key={c.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-800 bg-[#0B1221] p-4 transition hover:border-slate-700"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold text-white">{c.name}</div>
                      <div className="truncate text-[11px] text-slate-400">{c.handle}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onChangeAutomationStatus(c.id, isAuto ? "suspended" : "active")
                      }
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        isAuto
                          ? "bg-emerald-500/20 text-emerald-300"
                          : "bg-orange-500/20 text-orange-300"
                      }`}
                    >
                      {isAuto ? "Auto" : "Manual"}
                    </button>
                  </div>

                  <div className="mt-3 flex items-center justify-between text-xs text-slate-400">
                    <span>{cTopics} ide</span>
                    <span>{cReady} siap</span>
                    <span className="font-bold text-white">{cPub} live</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectWorkspace(c.id)}
                    className="mt-3 w-full rounded-lg border border-slate-800 bg-slate-900 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-slate-800 hover:text-white"
                  >
                    Lihat Performa Akun →
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
