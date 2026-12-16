"use client";

import React, { useEffect, useState } from "react";
import { Eye, Bookmark, Share2, Clock, Trophy, Repeat, TrendingUp } from "lucide-react";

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
  onRepeatWinner,
}: {
  clientId: string; // "all" or uuid
  onRepeatWinner?: (pillar: string, inspiredTopic: string) => void;
}) {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const url =
      clientId === "all"
        ? "/api/analytics"
        : `/api/analytics?clientId=${encodeURIComponent(clientId)}`;
    fetch(url)
      .then((r) => r.json())
      .then((d) => setData(d))
      .finally(() => setLoading(false));
  }, [clientId]);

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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-extrabold text-white">
            Step 3 & 4 — Data Results & Repeat Intelligence {clientId === "all" ? "(All Workspaces)" : ""}
          </h2>
          <p className="text-xs text-slate-400">
            Nightly 22:00 WIB Cron syncs real views, saves, shares & watch-time → top hooks automatically feed back into Claude.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-500/35 bg-purple-500/10 px-3 py-1 text-xs font-bold text-purple-300">
          <TrendingUp className="h-3.5 w-3.5" /> Save Rate: {saveRate}%
        </span>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: "Total Views", val: s.totalViews.toLocaleString(), icon: Eye, color: "text-emerald-400" },
          { label: "Total Saves", val: s.totalSaves.toLocaleString(), icon: Bookmark, color: "text-amber-400" },
          { label: "Total Shares", val: s.totalShares.toLocaleString(), icon: Share2, color: "text-sky-400" },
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
                      {p.views.toLocaleString()} views • {p.saves} saves ({p.count})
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
                        {h.views.toLocaleString()} views • {h.saves} saves • {h.shares} shares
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
