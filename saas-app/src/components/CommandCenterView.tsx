"use client";

import React from "react";
import {
  Sparkles,
  Clapperboard,
  CloudUpload,
  BarChart3,
  ArrowRight,
  RefreshCw,
  Globe,
  CheckCircle2,
  AlertTriangle,
  Plus,
} from "lucide-react";
import {
  AutomationStatus,
  ClientRow,
  EpisodeRow,
  NavPage,
  getEffectiveAutomationStatus,
} from "@/lib/studio-types";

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

  const drafts = episodes.filter((e) => e.status === "draft" || e.status === "approved");
  const rendering = episodes.filter((e) => e.status === "rendering");
  const ready = episodes.filter((e) => e.status === "ready");
  const published = episodes.filter((e) => e.status === "published");
  const failed = episodes.filter((e) => e.status === "failed");

  const loopSteps = [
    {
      num: "00",
      title: "GOALS, BRAND & CHANNELS",
      metric: `${clients.length} Workspace`,
      desc: "Set Follower/View goal, pilih gaya video & connect IG/YT/TT",
      icon: CloudUpload,
      color: "from-sky-500/20 to-sky-500/5 border-sky-500/35 text-sky-300",
      target: "brand" as NavPage,
    },
    {
      num: "01",
      title: "PLANNING (AI MATRIX)",
      metric: `${drafts.length} Drafts`,
      desc: "First Plan vs AI Auto-Plan (Hook × Body × CTA) sesuai Goal",
      icon: Sparkles,
      color: "from-amber-500/20 to-amber-500/5 border-amber-500/35 text-amber-300",
      target: "plan" as NavPage,
    },
    {
      num: "02",
      title: "EXECUTION & PUBLISH",
      metric: `${rendering.length} Rendering • ${ready.length} Ready • ${published.length} Live`,
      desc: "Studio Indonesian VO + Cloud Render 1080p + Auto-Upload",
      icon: Clapperboard,
      color: "from-emerald-500/20 to-emerald-500/5 border-emerald-500/35 text-emerald-300",
      target: "execute" as NavPage,
    },
    {
      num: "03",
      title: "DATA & REPEAT ↺",
      metric: "Nightly 22:00 WIB",
      desc: "Progress menuju Goal Follower/View → AI perbaiki Step 01",
      icon: BarChart3,
      color: "from-purple-500/20 to-purple-500/5 border-purple-500/35 text-purple-300",
      target: "results" as NavPage,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Interactive 4-Stage Closed-Loop Architecture Strip */}
      <section className="rounded-2xl border border-slate-800 bg-[#0D1524] p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <img
              src="/logo.png"
              alt="Automation Cartoon Reels"
              className="h-10 w-10 shrink-0 rounded-xl shadow-md shadow-emerald-500/20 ring-1 ring-emerald-500/30"
            />
            <div>
              <h2 className="text-base font-extrabold text-white">
                Closed-Loop Growth Engine {isAll ? "(All Workspaces)" : `— ${activeClient?.name}`}
              </h2>
              <p className="text-xs text-slate-400">
                Click any stage to jump directly into Plan, Execution, Channels, or Data Results.
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[11px] font-bold text-emerald-300">
            <RefreshCw className="h-3 w-3" /> Self-Improving Loop Active
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
          {loopSteps.map((s) => (
            <button
              key={s.num}
              onClick={() => onNavigate(s.target)}
              className={`group relative rounded-2xl border bg-gradient-to-b p-4 text-left transition hover:-translate-y-0.5 ${s.color}`}
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-black tracking-wider">
                  <s.icon className="h-4 w-4" />
                  STEP {s.num}
                </span>
                <ArrowRight className="h-3.5 w-3.5 opacity-50 transition group-hover:translate-x-0.5 group-hover:opacity-100" />
              </div>
              <div className="mt-2.5 text-sm font-extrabold text-white">{s.title}</div>
              <div className="mt-1 text-lg font-black text-white">{s.metric}</div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-slate-300/80">{s.desc}</p>
            </button>
          ))}
        </div>
      </section>

      {/* ALL WORKSPACES: Agency Client Matrix */}
      {isAll ? (
        <section className="rounded-2xl border border-slate-800 bg-[#0D1524] p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Globe className="h-5 w-5 text-emerald-400" />
              <div>
                <h3 className="text-base font-extrabold text-white">
                  All Client Workspaces ({clients.length})
                </h3>
                <p className="text-xs text-slate-400">
                  Monitor every brand&apos;s production buffer, auto-publish state, and jump into any workspace.
                </p>
              </div>
            </div>
            <button
              onClick={onOpenNewClient}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400"
            >
              <Plus className="h-4 w-4" /> Onboard Client
            </button>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            {clients.map((c) => {
              const cEps = episodes.filter((e) => e.client_id === c.id);
              const cReady = cEps.filter((e) => e.status === "ready").length;
              const cPub = cEps.filter((e) => e.status === "published").length;
              const cDraft = cEps.filter((e) => e.status === "draft").length;
              const lowBuffer = cReady + cDraft < 2;
              const primary = c.brand_kit?.colors?.primary || "#10B981";
              const gold = c.brand_kit?.colors?.gold || "#F5B82E";

              return (
                <div
                  key={c.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/60 p-5 transition hover:border-slate-700"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div
                          className="flex h-10 w-10 items-center justify-center rounded-xl font-black text-slate-950"
                          style={{ background: `linear-gradient(135deg, ${primary}, ${gold})` }}
                        >
                          {c.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <div className="text-sm font-extrabold text-white">{c.name}</div>
                          <div className="text-xs text-slate-400">{c.handle}</div>
                        </div>
                      </div>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                          getEffectiveAutomationStatus(c) === "active"
                            ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                            : getEffectiveAutomationStatus(c) === "suspended"
                            ? "border-red-500/40 bg-red-500/15 text-red-300"
                            : "border-amber-500/40 bg-amber-500/15 text-amber-300"
                        }`}
                      >
                        {getEffectiveAutomationStatus(c) === "active"
                          ? "🟢 Automated"
                          : getEffectiveAutomationStatus(c) === "suspended"
                          ? "🔴 Suspended"
                          : "🟡 Sample Mode"}
                      </span>
                    </div>

                    <p className="mt-3 text-xs text-slate-400">{c.niche}</p>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {(c.pillars || []).map((p) => (
                        <span
                          key={p}
                          className="rounded-md border border-slate-700 bg-slate-950 px-2 py-0.5 text-[10px] font-bold text-slate-300"
                        >
                          {p}
                        </span>
                      ))}
                    </div>

                    <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-center">
                      <div>
                        <div className="text-base font-black text-amber-300">{cDraft}</div>
                        <div className="text-[10px] text-slate-500">Drafts</div>
                      </div>
                      <div>
                        <div className="text-base font-black text-emerald-300">{cReady}</div>
                        <div className="text-[10px] text-slate-500">Ready MP4</div>
                      </div>
                      <div>
                        <div className="text-base font-black text-purple-300">{cPub}</div>
                        <div className="text-[10px] text-slate-500">Published</div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-800 pt-3">
                    {lowBuffer ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300">
                        <AlertTriangle className="h-3.5 w-3.5" /> Low queue — draft next batch
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Queue healthy
                      </span>
                    )}
                    <div className="flex items-center gap-2">
                      {getEffectiveAutomationStatus(c) === "active" ? (
                        <button
                          onClick={() => onChangeAutomationStatus(c.id, "suspended")}
                          className="rounded-lg border border-red-500/40 bg-red-500/10 px-2.5 py-1.5 text-[11px] font-bold text-red-300 hover:bg-red-500/20"
                        >
                          Suspend
                        </button>
                      ) : (
                        <button
                          onClick={() => onChangeAutomationStatus(c.id, "active")}
                          className="rounded-lg bg-emerald-500/15 px-2.5 py-1.5 text-[11px] font-bold text-emerald-300 hover:bg-emerald-500/25"
                        >
                          {getEffectiveAutomationStatus(c) === "sample"
                            ? "Approve Sample"
                            : "Resume"}
                        </button>
                      )}
                      <button
                        onClick={() => {
                          onSelectWorkspace(c.id);
                          onNavigate("plan");
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-700"
                      >
                        Open <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ) : (
        /* SINGLE WORKSPACE: Action Checklist + Quick Shortcuts */
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-slate-800 bg-[#0D1524] p-6 lg:col-span-7">
            <h3 className="text-base font-extrabold text-white">Today&apos;s Action Checklist</h3>
            <p className="mt-1 text-xs text-slate-400">
              Recommended next actions to keep {activeClient?.name} posting consistently on autopilot.
            </p>
            <div className="mt-4 space-y-3">
              {failed.length > 0 && (
                <div className="flex items-center justify-between rounded-xl border border-red-500/35 bg-red-500/10 p-3.5">
                  <div className="text-xs font-semibold text-red-200">
                    ⚠️ {failed.length} render job(s) failed — inspect error & retry in Execution Pipeline.
                  </div>
                  <button
                    onClick={() => onNavigate("execute")}
                    className="rounded-lg bg-red-500/20 px-3 py-1.5 text-xs font-bold text-red-200 hover:bg-red-500/30"
                  >
                    Inspect
                  </button>
                </div>
              )}
              {drafts.length > 0 ? (
                <div className="flex items-center justify-between rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5">
                  <div className="text-xs font-semibold text-amber-200">
                    🎬 {drafts.length} drafted script(s) waiting for review & Cloud Render.
                  </div>
                  <button
                    onClick={() => onNavigate("execute")}
                    className="rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-300"
                  >
                    Review & Render
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5">
                  <div className="text-xs font-semibold text-emerald-200">
                    ✨ Queue is clear — draft your next episode from the Content Plan!
                  </div>
                  <button
                    onClick={() => onNavigate("plan")}
                    className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-400"
                  >
                    Open Content Plan
                  </button>
                </div>
              )}
              {ready.length > 0 && (
                <div className="flex items-center justify-between rounded-xl border border-sky-500/30 bg-sky-500/10 p-3.5">
                  <div className="text-xs font-semibold text-sky-200">
                    🚀 {ready.length} rendered 1080p MP4(s) ready to publish now or via 11:00 WIB Cron.
                  </div>
                  <button
                    onClick={() => onNavigate("execute")}
                    className="rounded-lg bg-sky-400 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-sky-300"
                  >
                    Publish Queue
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-[#0D1524] p-6 lg:col-span-5">
            <h3 className="text-base font-extrabold text-white">Workspace Spec Summary</h3>
            <div className="mt-4 space-y-2.5 text-xs">
              <div className="flex justify-between rounded-lg bg-slate-900/70 px-3 py-2">
                <span className="text-slate-400">Handle</span>
                <span className="font-bold text-white">{activeClient?.handle}</span>
              </div>
              <div className="flex justify-between rounded-lg bg-slate-900/70 px-3 py-2">
                <span className="text-slate-400">Voice Profile</span>
                <span className="font-bold text-emerald-300">
                  {activeClient?.brand_kit?.audio?.voice || "id-ID-ArdiNeural"} ({activeClient?.brand_kit?.audio?.defaultRate || "+12%"})
                </span>
              </div>
              <div className="flex justify-between rounded-lg bg-slate-900/70 px-3 py-2">
                <span className="text-slate-400">Visual Style</span>
                <span className="font-bold text-amber-300">
                  3–4s Rapid Motion + {activeClient?.brand_kit?.hostVideo ? "3D Prof Outro" : "100% Faceless"}
                </span>
              </div>
              <div className="flex justify-between rounded-lg bg-slate-900/70 px-3 py-2">
                <span className="text-slate-400">Auto-Publish</span>
                <span className="font-bold text-white">
                  {activeClient?.auto_publish ? "ON (Daily 11:00 WIB)" : "Manual Approval"}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
