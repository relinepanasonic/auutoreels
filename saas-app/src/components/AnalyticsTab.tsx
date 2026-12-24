"use client";

import React, { useEffect, useState } from "react";
import {
  Eye,
  Heart,
  Clock,
  Trophy,
  Repeat,
  Target,
  Users,
  Brain,
  Cpu,
  ChevronDown,
  BarChart3,
  Activity,
} from "lucide-react";
import {
  ClientRow,
  computeGrowthBlueprint,
  formatDateID,
  formatDateTimeID,
  formatNum,
  formatRupiah,
} from "@/lib/studio-types";

interface TimelinePoint {
  title: string;
  pillar: string;
  date: string;
  views: number;
  likes: number;
  saves: number;
  shares: number;
  avgWatch: number;
}

interface AnalyticsData {
  summary: {
    totalViews: number;
    totalLikes?: number;
    totalComments?: number;
    totalSaves: number;
    totalShares: number;
    avgWatchSeconds: number;
    publishedCount: number;
  };
  timeline?: TimelinePoint[];
  byPillar: Array<{
    pillar: string;
    views: number;
    likes?: number;
    saves: number;
    shares?: number;
    count: number;
  }>;
  topHooks: Array<{
    title: string;
    hook: string;
    pillar: string;
    platform: string;
    views: number;
    likes?: number;
    saves: number;
    shares: number;
    avgWatch: number | null;
  }>;
}

export function AnalyticsTab({
  clientId,
  activeClient,
  clients = [],
  onRepeatWinner,
  onSynced,
}: {
  clientId: string; // "all" or uuid
  activeClient?: ClientRow | null;
  clients?: ClientRow[];
  onRepeatWinner?: (pillar: string, inspiredTopic: string) => void;
  onSynced?: () => void;
}) {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [showCostPanel, setShowCostPanel] = useState(false);

  const loadAnalytics = () => {
    setLoading(true);
    const url =
      clientId === "all"
        ? "/api/analytics"
        : `/api/analytics?clientId=${encodeURIComponent(clientId)}`;
    fetch(url)
      .then((r) => r.json())
      .then((d) => setData(d))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadAnalytics();
    // Silent background IG sync so Step 3 stays fresh automatically
    fetch("/api/analytics/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ clientId }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((res) => {
        if (res?.ok && res.synced > 0) {
          loadAnalytics();
          onSynced?.();
        }
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientId]);

  if (loading && !data) {
    return <div className="py-12 text-center text-sm text-slate-400">Memuat grafik analytics IG...</div>;
  }

  const s = data?.summary || {
    totalViews: 0,
    totalLikes: 0,
    totalComments: 0,
    totalSaves: 0,
    totalShares: 0,
    avgWatchSeconds: 0,
    publishedCount: 0,
  };
  const totalLikes = s.totalLikes || 0;
  const totalComments = s.totalComments || 0;
  const totalEngagement = totalLikes + totalComments + s.totalSaves + s.totalShares;
  const timeline = data?.timeline || [];
  const maxPillarViews = Math.max(1, ...(data?.byPillar || []).map((p) => p.views));

  const blueprint = computeGrowthBlueprint(activeClient?.brand_kit?.growthGoal || {});
  const goal = blueprint.goal;
  const goalMeta = blueprint.meta;
  const currentProgress =
    goal.focus === "views"
      ? Math.max(goal.currentValue || 0, s.totalViews)
      : goal.focus === "shares"
      ? Math.max(goal.currentValue || 0, s.totalShares)
      : goal.currentValue || 0;
  const progressPct =
    goal.targetValue > 0 ? Math.min(100, (currentProgress / goal.targetValue) * 100) : 0;

  // Retention Gauge (benchmark 15s = 100%)
  const watchBenchmark = 15;
  const retentionPct = Math.min(100, Math.round((s.avgWatchSeconds / watchBenchmark) * 100));
  const ringRadius = 42;
  const ringCirc = 2 * Math.PI * ringRadius;
  const retentionDash = (retentionPct / 100) * ringCirc;

  // Engagement Mix Donut
  const engSegments = [
    { label: "Likes", value: totalLikes, color: "#34D399" },
    { label: "Saves", value: s.totalSaves, color: "#FBBF24" },
    { label: "Shares", value: s.totalShares, color: "#38BDF8" },
    { label: "Comments", value: totalComments, color: "#A78BFA" },
  ];
  const engSum = engSegments.reduce((acc, seg) => acc + seg.value, 0);

  // Views Trend SVG Chart Geometry
  const chartW = 540;
  const chartH = 190;
  const padL = 36;
  const padR = 20;
  const padT = 22;
  const padB = 34;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;
  const maxViews = Math.max(10, ...timeline.map((p) => p.views));
  const points = timeline.map((p, idx) => {
    const x =
      timeline.length === 1
        ? padL + plotW / 2
        : padL + (idx / Math.max(1, timeline.length - 1)) * plotW;
    const y = padT + plotH - (p.views / maxViews) * plotH;
    return { ...p, x, y };
  });
  const linePath =
    points.length > 0
      ? points.map((pt, i) => `${i === 0 ? "M" : "L"} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`).join(" ")
      : "";
  const areaPath =
    points.length > 1
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
      : "";

  const bottleneck =
    s.publishedCount === 0
      ? `Belum ada konten terpublikasi — mulai posting agar grafik views & retensi terisi untuk mengejar ${formatNum(goal.targetValue)} ${goalMeta.label}.`
      : goal.focus === "followers"
      ? "Fokus Followers: pastikan setiap Reel memakai format Series bernomor (Part 1/2/3) & Cliffhanger CTA di 3 detik terakhir agar View→Follow tembus >1.5%."
      : goal.focus === "views"
      ? "Fokus Views: jalankan Trik 3-Hook Re-Test di Step 1 & buat kalimat akhir looping ke Hook awal."
      : goal.focus === "likes"
      ? "Fokus Likes: perkuat Hook relatable dan sisipkan 1 momen 'truth bomb' di detik ke-10."
      : goal.focus === "shares"
      ? "Fokus Shares: jadikan isi konten berupa checklist/bocoran penting yang wajib dikirim ke teman."
      : "Fokus Comments: buka dengan opini berani (A vs B) dan akhiri dengan pertanyaan pilihan 1-kata.";

  // Scoped AI cost data (collapsed at bottom)
  const scoped =
    clientId === "all"
      ? clients
      : activeClient
      ? [activeClient]
      : clients.filter((c) => c.id === clientId);
  const totalIn = scoped.reduce((sum, c) => sum + (c.brand_kit?.aiUsage?.inputTokens || 0), 0);
  const totalOut = scoped.reduce((sum, c) => sum + (c.brand_kit?.aiUsage?.outputTokens || 0), 0);
  const totalTok = scoped.reduce((sum, c) => sum + (c.brand_kit?.aiUsage?.totalTokens || 0), 0);
  const totalCalls = scoped.reduce((sum, c) => sum + (c.brand_kit?.aiUsage?.totalCalls || 0), 0);
  const totalIdr = scoped.reduce((sum, c) => sum + (c.brand_kit?.aiUsage?.totalCostIdr || 0), 0);
  const recent = scoped
    .flatMap((c) =>
      (c.brand_kit?.aiUsage?.recentLogs || []).map((log) => ({
        ...log,
        clientName: c.name,
      }))
    )
    .sort((a, b) => (a.at < b.at ? 1 : -1))
    .slice(0, 8);

  return (
    <div className="space-y-6">
      {/* 1. TOP ROW — IMPORTANT KPI NUMBERS */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-emerald-500/30 bg-[#0D1524] p-5">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-emerald-400">
            <span className="flex items-center gap-1.5">
              <Users className="h-4 w-4" /> {goalMeta.label}
            </span>
            <span className="text-[10px] text-slate-400">{progressPct.toFixed(1)}%</span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-black text-white">{formatNum(currentProgress)}</span>
            <span className="text-xs font-semibold text-slate-500">/ {formatNum(goal.targetValue)}</span>
          </div>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className={`h-full rounded-full bg-gradient-to-r ${goalMeta.barGradient}`}
              style={{ width: `${Math.max(3, progressPct)}%` }}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#0D1524] p-5">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-400">
            <Eye className="h-4 w-4" /> Total Views
          </div>
          <div className="mt-2 text-3xl font-black text-white">{formatNum(s.totalViews)}</div>
          <div className="mt-1 text-[11px] text-slate-500">{formatNum(s.publishedCount)} konten terpublikasi</div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#0D1524] p-5">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-400">
            <Heart className="h-4 w-4" /> Engagement
          </div>
          <div className="mt-2 text-3xl font-black text-white">{formatNum(totalEngagement)}</div>
          <div className="mt-1 text-[11px] text-slate-500">
            {formatNum(totalLikes)} like • {formatNum(s.totalSaves)} save • {formatNum(s.totalShares)} share
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#0D1524] p-5">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-purple-400">
            <Clock className="h-4 w-4" /> Avg Watch Time
          </div>
          <div className="mt-2 text-3xl font-black text-white">{s.avgWatchSeconds}s</div>
          <div className="mt-1 text-[11px] text-slate-500">
            {retentionPct}% dari target viral {watchBenchmark}s
          </div>
        </div>
      </div>

      {/* 2. PRIMARY CHARTS ROW — Views Trend + Retention & Engagement Donuts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Views Trend Area/Bar SVG Chart */}
        <section className="rounded-2xl border border-slate-800 bg-[#0D1524] p-6 lg:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2 text-sm font-extrabold text-white">
                <Activity className="h-4 w-4 text-emerald-400" />
                Grafik Views per Konten
              </div>
              <p className="mt-0.5 text-xs text-slate-400">
                Tren views dari setiap konten yang sudah tayang di Instagram (auto-update tiap 22:00 WIB).
              </p>
            </div>
            <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
              {timeline.length} Post
            </span>
          </div>

          {points.length === 0 ? (
            <div className="mt-6 flex h-48 items-center justify-center rounded-xl border border-dashed border-slate-800 text-xs text-slate-500">
              Grafik otomatis terisi begitu ada konten yang terpublikasi ke Instagram.
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <svg
                viewBox={`0 0 ${chartW} ${chartH}`}
                className="h-52 w-full min-w-[360px]"
                role="img"
                aria-label="Views trend chart"
              >
                <defs>
                  <linearGradient id="viewsAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10B981" stopOpacity="0.38" />
                    <stop offset="100%" stopColor="#10B981" stopOpacity="0.02" />
                  </linearGradient>
                </defs>

                {/* Horizontal grid lines */}
                {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                  const y = padT + plotH - ratio * plotH;
                  const val = Math.round(maxViews * ratio);
                  return (
                    <g key={ratio}>
                      <line
                        x1={padL}
                        x2={chartW - padR}
                        y1={y}
                        y2={y}
                        stroke="#1E293B"
                        strokeDasharray="3 3"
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

                {/* Soft vertical bars behind each point */}
                {points.map((pt, idx) => {
                  const barW = Math.min(36, Math.max(14, plotW / Math.max(2, points.length * 1.8)));
                  const barH = Math.max(4, padT + plotH - pt.y);
                  return (
                    <rect
                      key={`bar-${idx}`}
                      x={pt.x - barW / 2}
                      y={pt.y}
                      width={barW}
                      height={barH}
                      rx={6}
                      fill="#10B981"
                      fillOpacity={points.length === 1 ? 0.35 : 0.16}
                    />
                  );
                })}

                {/* Area & Line */}
                {areaPath && <path d={areaPath} fill="url(#viewsAreaGrad)" />}
                {points.length > 1 && (
                  <path
                    d={linePath}
                    fill="none"
                    stroke="#34D399"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}

                {/* Data Points + Labels */}
                {points.map((pt, idx) => (
                  <g key={`pt-${idx}`}>
                    <circle cx={pt.x} cy={pt.y} r="5" fill="#070C14" stroke="#34D399" strokeWidth="2.5">
                      <title>{`${pt.title} (${formatDateID(pt.date)}): ${formatNum(pt.views)} views • ${pt.avgWatch}s`}</title>
                    </circle>
                    <text
                      x={pt.x}
                      y={pt.y - 10}
                      textAnchor="middle"
                      fill="#E2E8F0"
                      fontSize="10"
                      fontWeight="800"
                    >
                      {formatNum(pt.views)}
                    </text>
                    <text
                      x={pt.x}
                      y={chartH - 10}
                      textAnchor="middle"
                      fill="#94A3B8"
                      fontSize="9.5"
                      fontWeight="600"
                    >
                      {formatDateID(pt.date).slice(0, 5)}
                    </text>
                  </g>
                ))}
              </svg>
            </div>
          )}
        </section>

        {/* Right: Retention Gauge Ring + Engagement Mix Donut */}
        <section className="rounded-2xl border border-slate-800 bg-[#0D1524] p-6 lg:col-span-5">
          <div className="flex items-center gap-2 text-sm font-extrabold text-white">
            <BarChart3 className="h-4 w-4 text-purple-400" />
            Skor Retensi &amp; Komposisi Interaksi
          </div>
          <p className="mt-0.5 text-xs text-slate-400">
            Visualisasi daya tahan tonton &amp; rasio interaksi audiens.
          </p>

          <div className="mt-5 grid grid-cols-2 gap-4">
            {/* Ring 1: Watch-Time Retention Gauge */}
            <div className="flex flex-col items-center rounded-xl border border-slate-800/80 bg-slate-900/50 p-4">
              <div className="relative flex h-28 w-28 items-center justify-center">
                <svg viewBox="0 0 100 100" className="h-28 w-28 -rotate-90">
                  <circle
                    cx="50"
                    cy="50"
                    r={ringRadius}
                    fill="none"
                    stroke="#1E293B"
                    strokeWidth="9"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r={ringRadius}
                    fill="none"
                    stroke="#A78BFA"
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeDasharray={`${retentionDash} ${ringCirc}`}
                  />
                </svg>
                <div className="absolute text-center">
                  <div className="text-lg font-black text-white">{s.avgWatchSeconds}s</div>
                  <div className="text-[9px] font-bold text-purple-300">{retentionPct}% Viral</div>
                </div>
              </div>
              <div className="mt-2 text-center text-[11px] font-bold text-slate-300">
                Retensi Tonton
              </div>
              <div className="text-[10px] text-slate-500">Benchmark {watchBenchmark}s</div>
            </div>

            {/* Ring 2: Engagement Mix Donut */}
            <div className="flex flex-col items-center rounded-xl border border-slate-800/80 bg-slate-900/50 p-4">
              <div className="relative flex h-28 w-28 items-center justify-center">
                <svg viewBox="0 0 100 100" className="h-28 w-28 -rotate-90">
                  <circle
                    cx="50"
                    cy="50"
                    r={ringRadius}
                    fill="none"
                    stroke="#1E293B"
                    strokeWidth="9"
                  />
                  {engSum > 0 &&
                    (() => {
                      let offset = 0;
                      return engSegments.map((seg) => {
                        if (seg.value <= 0) return null;
                        const len = (seg.value / engSum) * ringCirc;
                        const el = (
                          <circle
                            key={seg.label}
                            cx="50"
                            cy="50"
                            r={ringRadius}
                            fill="none"
                            stroke={seg.color}
                            strokeWidth="9"
                            strokeDasharray={`${len} ${ringCirc}`}
                            strokeDashoffset={-offset}
                          />
                        );
                        offset += len;
                        return el;
                      });
                    })()}
                </svg>
                <div className="absolute text-center">
                  <div className="text-lg font-black text-white">{formatNum(totalEngagement)}</div>
                  <div className="text-[9px] font-bold text-emerald-300">Total Aksi</div>
                </div>
              </div>
              <div className="mt-2 flex flex-wrap justify-center gap-x-2.5 gap-y-1 text-[10px]">
                {engSegments.map((seg) => (
                  <span key={seg.label} className="inline-flex items-center gap-1 text-slate-300">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: seg.color }}
                    />
                    {seg.label}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* 3. SECONDARY CHARTS — Pillar Bar Chart + Goal Strategy Coach */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-800 bg-[#0D1524] p-6 lg:col-span-6">
          <h3 className="text-sm font-extrabold text-white">Performa per Pillar Konten</h3>
          <p className="mt-0.5 text-xs text-slate-400">
            Perbandingan total views &amp; saves antar topik konten.
          </p>
          <div className="mt-4 space-y-4">
            {(data?.byPillar || []).length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-800 p-4 text-xs text-slate-400">
                Belum ada data pillar — akan muncul otomatis setelah konten tayang di IG.
              </p>
            ) : (
              data!.byPillar.map((p) => (
                <div key={p.pillar} className="space-y-1.5">
                  <div className="flex justify-between text-xs font-bold">
                    <span className="text-emerald-300">{p.pillar}</span>
                    <span className="text-slate-300">
                      {formatNum(p.views)} views • {formatNum(p.saves)} saves ({formatNum(p.count)} post)
                    </span>
                  </div>
                  <div className="h-3 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-sky-400 to-amber-400"
                      style={{ width: `${Math.max(10, (p.views / maxPillarViews) * 100)}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-purple-500/30 bg-[#0D1524] p-6 lg:col-span-6">
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-purple-300">
                <Brain className="h-4 w-4" />
                AI Bottleneck Coach ({goal.timeframeDays} Hari)
              </div>
              <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${blueprint.badgeColor}`}>
                {blueprint.strategyMode}
              </span>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-slate-300">{bottleneck}</p>
            <div className="mt-3 flex flex-wrap gap-3 text-[11px] text-slate-400">
              <span>
                <Target className="mr-1 inline h-3.5 w-3.5 text-emerald-400" />
                Target: <strong className="text-white">{formatNum(blueprint.targetAvgPerReel)} {goalMeta.unit}/konten</strong>
              </span>
              <span>• Benchmark: <strong className="text-white">{blueprint.conversionTarget}</strong></span>
            </div>
          </div>
          {onRepeatWinner && (
            <button
              onClick={() => onRepeatWinner("Auto-Plan", "Goal Optimization")}
              className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-xl bg-purple-500/20 px-4 py-2.5 text-xs font-bold text-purple-200 ring-1 ring-purple-500/40 hover:bg-purple-500/30"
            >
              <Repeat className="h-3.5 w-3.5" />
              Buka Step 1: Jalankan AI Auto-Plan
            </button>
          )}
        </div>
      </div>

      {/* 4. WINNING HOOKS LEADERBOARD */}
      <div className="rounded-2xl border border-slate-800 bg-[#0D1524] p-6">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-extrabold text-white">
            <Trophy className="h-4 w-4 text-amber-400" />
            Winning Hooks → Repeat Loop
          </div>
          <span className="text-[11px] text-slate-500">Top {data?.topHooks?.length || 0} konten terbaik</span>
        </div>

        {(data?.topHooks || []).length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-slate-800 p-4 text-xs text-slate-400">
            Belum ada data hook terpublikasi.
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            {data!.topHooks.map((h, i) => (
              <div
                key={i}
                className="flex flex-col justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/60 p-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                      #{i + 1} • {h.pillar}
                    </span>
                    <span className="text-[11px] font-bold text-white">
                      {formatNum(h.views)} views • {h.avgWatch ? `${h.avgWatch}s` : "-"}
                    </span>
                  </div>
                  <div className="mt-2 text-xs font-bold text-white">{h.title}</div>
                  {h.hook && (
                    <div className="mt-1 text-[11px] text-amber-300/90">“{h.hook}”</div>
                  )}
                </div>
                {onRepeatWinner && (
                  <button
                    onClick={() => onRepeatWinner(h.pillar, h.title)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-[11px] font-bold text-slate-200 hover:border-emerald-400 hover:text-emerald-300"
                  >
                    <Repeat className="h-3 w-3" /> Duplikasi Pola Hook Ini
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 5. COLLAPSIBLE ANTHROPIC TOKEN & BIAYA AI (Tucked neatly at bottom) */}
      <section className="overflow-hidden rounded-2xl border border-slate-800 bg-[#0D1524]">
        <button
          type="button"
          onClick={() => setShowCostPanel((v) => !v)}
          className="flex w-full items-center justify-between gap-3 px-6 py-4 text-left transition hover:bg-slate-900/50"
        >
          <div className="flex items-center gap-2 text-sm font-extrabold text-white">
            <Cpu className="h-4 w-4 text-sky-400" />
            Biaya AI &amp; Token Anthropic
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-full border border-emerald-500/35 bg-emerald-500/10 px-3 py-1 text-[11px] font-bold text-emerald-300">
              {formatRupiah(totalIdr)} • {formatNum(totalTok)} tok
            </span>
            <ChevronDown
              className={`h-5 w-5 text-slate-400 transition-transform ${
                showCostPanel ? "rotate-180" : ""
              }`}
            />
          </div>
        </button>

        {showCostPanel && (
          <div className="border-t border-slate-800 p-5">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5">
                <div className="text-[10px] font-bold uppercase text-slate-400">Total Tokens</div>
                <div className="mt-1 text-xl font-black text-sky-300">{formatNum(totalTok)}</div>
                <div className="text-[10px] text-slate-500">{formatNum(totalCalls)} panggilan AI</div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5">
                <div className="text-[10px] font-bold uppercase text-slate-400">Input / Output</div>
                <div className="mt-1 text-sm font-extrabold text-white">
                  {formatNum(totalIn)} / {formatNum(totalOut)}
                </div>
                <div className="text-[10px] text-slate-500">prompt / hasil JSON</div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5">
                <div className="text-[10px] font-bold uppercase text-slate-400">Est. Total Biaya</div>
                <div className="mt-1 text-xl font-black text-emerald-300">{formatRupiah(totalIdr)}</div>
                <div className="text-[10px] text-slate-500">kurs Rp16,200 / USD</div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5">
                <div className="text-[10px] font-bold uppercase text-slate-400">Rata-Rata / Call</div>
                <div className="mt-1 text-xl font-black text-amber-300">
                  {totalCalls > 0 ? formatRupiah(Math.round(totalIdr / totalCalls)) : "Rp0"}
                </div>
                <div className="text-[10px] text-slate-500">~Rp150–Rp500 per Reel</div>
              </div>
            </div>

            {recent.length > 0 && (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-[11px]">
                  <thead className="border-b border-slate-800 text-[10px] uppercase text-slate-500">
                    <tr>
                      <th className="py-2 pr-3">Waktu</th>
                      <th className="py-2 pr-3">Aksi</th>
                      <th className="py-2 pr-3">Model</th>
                      <th className="py-2 pr-3 text-right">Tokens</th>
                      <th className="py-2 text-right">Est. Biaya</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 text-slate-300">
                    {recent.map((r, i) => (
                      <tr key={i}>
                        <td className="py-2 pr-3 font-mono text-[10px] text-slate-400">
                          {formatDateTimeID(r.at)}
                        </td>
                        <td className="py-2 pr-3 font-semibold text-white">
                          {r.action === "first_plan"
                            ? "Step 1: First Plan"
                            : r.action === "auto_plan"
                            ? "Step 1: Auto-Plan"
                            : r.action === "daily_autoloop"
                            ? "Daily Autoloop Script"
                            : "Step 2: Script Episode"}
                        </td>
                        <td className="py-2 pr-3 font-mono text-[10px] text-sky-300">{r.model}</td>
                        <td className="py-2 pr-3 text-right font-mono">{formatNum(r.totalTokens)}</td>
                        <td className="py-2 text-right font-mono font-bold text-emerald-300">
                          {formatRupiah(r.costIdr)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
