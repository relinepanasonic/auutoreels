"use client";

import React, { useEffect, useState } from "react";
import { Eye, Bookmark, Share2, Clock, Trophy, Repeat, TrendingUp, Target, Users, Brain, Cpu, RefreshCw } from "lucide-react";
import { ClientRow, computeGrowthBlueprint, formatDateTimeID, formatNum, formatRupiah } from "@/lib/studio-types";

interface AnalyticsData {
  summary: {
    totalViews: number;
    totalSaves: number;
    totalShares: number;
    avgWatchSeconds: number;
    publishedCount: number;
  };
  byPillar: Array<{ pillar: string; views: number; saves: number; count: number }>;
  topHooks: Array<{
    title: string;
    hook: string;
    pillar: string;
    platform: string;
    views: number;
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
  const [syncing, setSyncing] = useState(false);
  const [syncNote, setSyncNote] = useState<string | null>(null);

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientId]);

  async function handleSyncIgNow() {
    setSyncing(true);
    setSyncNote(null);
    try {
      const res = await fetch("/api/analytics/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clientId }),
      });
      const json = await res.json();
      if (!res.ok) {
        setSyncNote(`⚠️ Gagal sync IG: ${json.error || "Unknown error"}`);
      } else {
        const prof = json.accountProfiles?.[0];
        const folText = prof ? ` • @${prof.username}: ${formatNum(prof.followers)} followers` : "";
        setSyncNote(`✅ Berhasil sync ${json.synced}/${json.checked} post IG${folText}`);
        loadAnalytics();
        onSynced?.();
      }
    } catch (e) {
      setSyncNote(`⚠️ Error: ${e instanceof Error ? e.message : "Network error"}`);
    } finally {
      setSyncing(false);
    }
  }

  if (loading) {
    return <div className="py-12 text-center text-sm text-slate-400">Loading Reels analytics...</div>;
  }

  const s = data?.summary || {
    totalViews: 0,
    totalSaves: 0,
    totalShares: 0,
    avgWatchSeconds: 0,
    publishedCount: 0,
  };
  const maxPillarViews = Math.max(1, ...(data?.byPillar || []).map((p) => p.views));
  const saveRate = s.totalViews > 0 ? ((s.totalSaves / s.totalViews) * 100).toFixed(1) : "0.0";

  const blueprint = computeGrowthBlueprint(activeClient?.brand_kit?.growthGoal || {});
  const goal = blueprint.goal;
  const goalMeta = blueprint.meta;
  const currentProgress =
    goal.focus === "views"
      ? Math.max(goal.currentValue || 0, s.totalViews)
      : goal.focus === "shares"
      ? Math.max(goal.currentValue || 0, s.totalShares)
      : goal.currentValue || 0;
  const progressPct = goal.targetValue > 0 ? Math.min(100, (currentProgress / goal.targetValue) * 100) : 0;

  // Automatic AI Bottleneck Diagnosis tailored to the single active goal
  const bottleneck =
    s.publishedCount === 0
      ? `Belum ada video terpublikasi — mulai 5–10 video di Sample Mode dengan strategi ${blueprint.strategyMode} untuk mengejar ${formatNum(goal.targetValue)} ${goalMeta.label}.`
      : goal.focus === "followers"
      ? "Fokus Followers: pastikan setiap Reel memakai format Series bernomor (Part 1/2/3) & Cliffhanger CTA di 3 detik terakhir agar View→Follow tembus >1.5%."
      : goal.focus === "views"
      ? "Fokus Views: jika rata-rata views masih rendah, jalankan Trik 3-Hook Re-Test di Step 1 & buat kalimat akhir looping ke Hook awal."
      : goal.focus === "likes"
      ? "Fokus Likes: perkuat Hook relatable ('Ini gue banget!') dan sisipkan 1 momen 'truth bomb' di detik ke-10 + Micro-Validation CTA."
      : goal.focus === "shares"
      ? "Fokus Shares: jadikan isi konten berupa checklist/bocoran penting yang bikin penonton merasa wajib kirim ke teman/partner bisnisnya."
      : "Fokus Comments: buka dengan opini berani (A vs B) dan akhiri dengan pertanyaan pilihan 1-kata agar kolom komentar meledak.";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-extrabold text-white">
            Step 3 — Data Results &amp; Goal Progress {clientId === "all" ? "(All Workspaces)" : ""}
          </h2>
          <p className="text-xs text-slate-400">
            Nightly 22:00 WIB Cron syncs real views, saves, shares &amp; watch-time → top hooks automatically feed back into Step 1 Auto-Plan.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={syncing}
            onClick={handleSyncIgNow}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-extrabold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
            {syncing ? "Menarik Data IG..." : "Sync Data IG Sekarang"}
          </button>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-500/35 bg-purple-500/10 px-3 py-1.5 text-xs font-bold text-purple-300">
            <TrendingUp className="h-3.5 w-3.5" /> Save Rate: {saveRate}%
          </span>
        </div>
      </div>

      {syncNote && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-semibold text-emerald-200">
          {syncNote}
        </div>
      )}

      {/* Live Step 0 Single-Focus Goal Progress & AI Bottleneck Coach */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="flex flex-col justify-between space-y-3 rounded-2xl border border-emerald-500/30 bg-[#0D1524] p-5 lg:col-span-7">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-emerald-400">
              <Target className="h-4 w-4" />
              Progress ke Step 0 Goal ({goal.timeframeDays} Hari)
            </div>
            <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${blueprint.badgeColor}`}>
              {blueprint.strategyMode}
            </span>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs font-bold">
              <span className={`flex items-center gap-1.5 ${goalMeta.accentText}`}>
                <Users className="h-3.5 w-3.5" /> Target {goalMeta.label}
              </span>
              <span className="text-white">
                {formatNum(currentProgress)} / {formatNum(goal.targetValue)} ({progressPct.toFixed(1)}%)
              </span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className={`h-full rounded-full bg-gradient-to-r ${goalMeta.barGradient}`}
                style={{ width: `${Math.max(2, progressPct)}%` }}
              />
            </div>
            <div className="flex justify-between text-[11px] text-slate-400">
              <span>Target rata-rata: {formatNum(blueprint.targetAvgPerReel)} {goalMeta.unit}/Reel</span>
              <span>Benchmark: {blueprint.conversionTarget}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-purple-500/30 bg-[#0D1524] p-5 lg:col-span-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-purple-300">
              <Brain className="h-4 w-4" />
              AI Bottleneck Diagnosis
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">{bottleneck}</p>
          </div>
          {onRepeatWinner && (
            <button
              onClick={() => onRepeatWinner("Auto-Plan", "Goal Optimization")}
              className="mt-3 inline-flex items-center justify-center gap-1.5 rounded-xl bg-purple-500/20 px-3.5 py-2 text-xs font-bold text-purple-200 ring-1 ring-purple-500/40 hover:bg-purple-500/30"
            >
              <Repeat className="h-3.5 w-3.5" />
              Buka Step 1: Jalankan AI Auto-Plan
            </button>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: "Total Views", val: formatNum(s.totalViews), icon: Eye, color: "text-emerald-400" },
          { label: "Total Saves", val: formatNum(s.totalSaves), icon: Bookmark, color: "text-amber-400" },
          { label: "Total Shares", val: formatNum(s.totalShares), icon: Share2, color: "text-sky-400" },
          { label: "Avg Watch Time", val: `${s.avgWatchSeconds}s`, icon: Clock, color: "text-purple-400" },
        ].map((k) => (
          <div key={k.label} className="rounded-2xl border border-slate-800 bg-[#0D1524] p-5">
            <div className={`flex items-center gap-2 text-xs font-bold uppercase tracking-wider ${k.color}`}>
              <k.icon className="h-4 w-4" />
              {k.label}
            </div>
            <div className="mt-2 text-3xl font-black text-white">{k.val}</div>
          </div>
        ))}
      </div>

      {/* Anthropic AI Token & Rupiah Cost Tracker */}
      {(() => {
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
          <section className="rounded-2xl border border-sky-500/30 bg-[#0D1524] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-extrabold text-white">
                <Cpu className="h-4 w-4 text-sky-400" />
                Anthropic Token &amp; Biaya AI (Hanya untuk Plan &amp; Script)
              </div>
              <span className="rounded-full border border-emerald-500/35 bg-emerald-500/10 px-3 py-0.5 text-[11px] font-bold text-emerald-300">
                Render Video &amp; Suara = Rp0 (GitHub Actions)
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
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
          </section>
        );
      })()}

      {/* Pillar Showdown + Winning Hooks with 1-Click Repeat */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-800 bg-[#0D1524] p-6 lg:col-span-5">
          <h3 className="text-base font-bold text-white">Pillar Showdown</h3>
          <p className="mt-1 text-xs text-slate-400">Which content pillar drives the highest reach & saves.</p>
          <div className="mt-4 space-y-4">
            {(data?.byPillar || []).length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-800 p-4 text-xs text-slate-400">
                Publish your first Reel & let the nightly <code>/api/cron/social-sync</code> pull metrics — pillar comparison bars will populate automatically.
              </p>
            ) : (
              data!.byPillar.map((p) => (
                <div key={p.pillar} className="space-y-1.5">
                  <div className="flex justify-between text-xs font-bold">
                    <span className="text-emerald-300">{p.pillar}</span>
                    <span className="text-slate-300">
                      {formatNum(p.views)} views • {formatNum(p.saves)} saves ({formatNum(p.count)})
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-amber-400"
                      style={{ width: `${Math.max(8, (p.views / maxPillarViews) * 100)}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#0D1524] p-6 lg:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-base font-bold text-white">
              <Trophy className="h-4 w-4 text-amber-400" />
              Winning Hooks → Repeat Loop
            </div>
            <span className="text-[11px] font-semibold text-emerald-400">Auto-fed to Claude</span>
          </div>

          <div className="mt-4 space-y-3">
            {(data?.topHooks || []).length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-800 p-5 text-xs leading-relaxed text-slate-400">
                Once Reels are published, your top hooks appear here ranked by views & saves. Clicking{" "}
                <strong className="text-white">Repeat Winner</strong> sends that winning angle straight back into{" "}
                <strong className="text-emerald-300">1. Content Plan</strong> for next week&apos;s batch.
              </div>
            ) : (
              data!.topHooks.map((h, i) => (
                <div
                  key={i}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/60 p-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-bold text-emerald-400">
                        #{i + 1} • {h.pillar}
                      </span>
                      <span className="text-slate-400">
                        {formatNum(h.views)} views • {formatNum(h.saves)} saves • {formatNum(h.shares)} shares
                      </span>
                    </div>
                    <div className="mt-1 text-sm font-bold text-amber-200">
                      “{h.hook || h.title}”
                    </div>
                  </div>

                  {onRepeatWinner && (
                    <button
                      onClick={() =>
                        onRepeatWinner(
                          h.pillar,
                          `Part 2 / Follow-up inspired by winning hook: "${h.hook || h.title}"`
                        )
                      }
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-emerald-500/15 px-3 py-2 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25"
                    >
                      <Repeat className="h-3.5 w-3.5" /> Repeat Winner
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
