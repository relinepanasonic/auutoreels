"use client";

import React, { useEffect, useState } from "react";
import {
  Sparkles,
  Plus,
  Trash2,
  Save,
  Brain,
  Trophy,
  Zap,
  ChevronDown,
  ChevronUp,
  Settings2,
  X,
} from "lucide-react";
import {
  AwarenessLevel,
  BodyFormat,
  ClientRow,
  ContentPlanRecord,
  HookSource,
  computeGrowthBlueprint,
  formatDateTimeID,
  formatNum,
  formatRupiah,
} from "@/lib/studio-types";
import { PlanningPoolsPanel, PlanningPoolSubTab } from "@/components/PlanningPoolsPanel";

const HOOK_SOURCES: HookSource[] = [
  "Best Organic",
  "Winning Past Content",
  "Viral Organic Posts",
  "Competitor Ads",
  "Ad Library",
];

const AWARENESS_LEVELS: AwarenessLevel[] = [
  "Belum sadar masalah",
  "Sadar masalah",
  "Kenal solusi",
  "Siap beli",
];

const BODY_FORMATS: BodyFormat[] = [
  "Storytelling",
  "Edukasi",
  "Demo Produk",
  "Testimoni",
  "Faceless",
];

export function ModularPlanningView({
  client,
  onClientUpdated,
  onWorkspaceCreated,
  onToast,
  onEpisodeDrafted,
}: {
  client: ClientRow;
  onClientUpdated?: () => void;
  onWorkspaceCreated?: (newClientId: string) => void;
  onToast: (msg: string) => void;
  onEpisodeDrafted: () => void;
}) {
  const [planningTab, setPlanningTab] = useState<PlanningPoolSubTab | "matrix">("topics");
  const [plan, setPlan] = useState<ContentPlanRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [aiLoading, setAiLoading] = useState<"first_plan" | "auto_plan" | null>(null);
  const [drafting, setDrafting] = useState<"first_plan" | "auto_plan" | null>(null);
  const [progressTask, setProgressTask] = useState<{
    label: string;
    percent: number;
    elapsedSec: number;
    stage: string;
    state: "running" | "done" | "error";
    errorMsg?: string;
  } | null>(null);

  useEffect(() => {
    if (!progressTask || progressTask.state !== "running") return;
    const t = setInterval(() => {
      setProgressTask((prev) => {
        if (!prev || prev.state !== "running") return prev;
        const nextSec = prev.elapsedSec + 1;
        // Smooth asymptotic meter up to 94% until server responds
        const nextPct = Math.min(94, Math.round(12 + (82 * (1 - Math.exp(-nextSec / 10)))));
        const stage =
          nextSec < 3
            ? "Menghubungkan Claude AI & membaca Step 0 Goal..."
            : nextSec < 9
            ? "Menulis Stakes + Big Question + Plot Twist (A→B)..."
            : nextSec < 18
            ? "Menyusun struktur JSON & Re-Hook..."
            : "Hampir selesai, memfinalisasi respons Claude...";
        return { ...prev, elapsedSec: nextSec, percent: nextPct, stage };
      });
    }, 1000);
    return () => clearInterval(t);
  }, [progressTask?.state]);

  // Collapsible drawers so the page stays calm & uncluttered
  const [showSettings, setShowSettings] = useState(false);
  const [addingBlock, setAddingBlock] = useState<"hook" | "body" | "cta" | null>(null);

  // Add-item inputs (only shown when user clicks "+ Tambah")
  const [newHookText, setNewHookText] = useState("");
  const [newHookSource, setNewHookSource] = useState<HookSource>("Best Organic");
  const [newHookAwareness, setNewHookAwareness] = useState<AwarenessLevel>("Belum sadar masalah");

  const [newBodyTitle, setNewBodyTitle] = useState("");
  const [newBodyFormat, setNewBodyFormat] = useState<BodyFormat>("Storytelling");
  const [newBodyOutline, setNewBodyOutline] = useState("");

  const [newCtaLabel, setNewCtaLabel] = useState("");
  const [newCtaWhat, setNewCtaWhat] = useState("");
  const [newCtaWhy, setNewCtaWhy] = useState("");
  const [newCtaNext, setNewCtaNext] = useState("");

  async function loadPlan() {
    setLoading(true);
    try {
      const res = await fetch(`/api/plans?clientId=${encodeURIComponent(client.id)}`);
      const data = await res.json();
      setPlan(data.plan);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPlan();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [client.id]);

  async function savePlan(nextPlan: ContentPlanRecord, silent = false) {
    setSaving(true);
    try {
      const res = await fetch("/api/plans", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nextPlan),
      });
      const data = await res.json();
      if (!res.ok) {
        onToast(`Save notice: ${data.error}`);
      } else {
        setPlan(data.plan);
        if (!silent) onToast("Plan tersimpan!");
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleAiGenerate(mode: "first_plan" | "auto_plan") {
    if (!plan) return;
    setAiLoading(mode);
    setProgressTask({
      label: mode === "first_plan" ? "Claude AI — Membuat First Plan" : "Claude AI — Review Data Auto-Plan",
      percent: 12,
      elapsedSec: 0,
      stage: "Menghubungkan Claude AI & membaca Step 0 Goal...",
      state: "running",
    });
    try {
      const res = await fetch("/api/plans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          client_id: client.id,
          mode,
          goal: plan.goal,
          funnel_type: plan.funnel_type,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || "Gagal memanggil Claude";
        setProgressTask({
          label: mode === "first_plan" ? "Generate First Plan Gagal" : "Review Data AI Gagal",
          percent: 100,
          elapsedSec: 0,
          stage: msg,
          state: "error",
          errorMsg: msg,
        });
        onToast(`AI error: ${msg}`);
        return;
      }
      const g = data.generated;
      const updated: ContentPlanRecord =
        mode === "first_plan"
          ? {
              ...plan,
              first_plan: {
                hooks: g.hooks || plan.first_plan.hooks,
                bodies: g.bodies || plan.first_plan.bodies,
                ctas: g.ctas || plan.first_plan.ctas,
              },
            }
          : {
              ...plan,
              auto_plan: {
                diagnosis: g.diagnosis || null,
                hooks: g.hooks || [],
                bodies: g.bodies || [],
                ctas: g.ctas || [],
                updatedAt: new Date().toISOString(),
              },
            };
      setPlan(updated);
      await savePlan(updated, true);
      const usageNote = data.usage
        ? ` • ${formatNum(data.usage.totalTokens)} tokens (${formatRupiah(data.usage.costIdr)})`
        : "";
      setProgressTask({
        label: mode === "first_plan" ? "First Plan Selesai! (100%)" : "Auto-Plan Selesai! (100%)",
        percent: 100,
        elapsedSec: 0,
        stage: `Tersimpan otomatis ke Supabase (${data.model || "Claude"})${usageNote}.`,
        state: "done",
      });
      onToast(
        mode === "first_plan"
          ? "First Plan selesai dibuat oleh Claude!"
          : "Auto-Plan selesai dianalisis oleh Claude!"
      );
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Koneksi terputus";
      setProgressTask({
        label: "Proses AI Terputus",
        percent: 100,
        elapsedSec: 0,
        stage: msg,
        state: "error",
        errorMsg: msg,
      });
      onToast(`AI error: ${msg}`);
    } finally {
      setAiLoading(null);
    }
  }

  async function handleDraftFromPlan(source: "first_plan" | "auto_plan") {
    if (!plan) return;
    const block = source === "first_plan" ? plan.first_plan : plan.auto_plan;
    const hook = block.hooks[0];
    const body = block.bodies[0];
    const cta = block.ctas[0];
    if (!hook || !body) {
      onToast("Minimal perlu 1 Hook & 1 Body dulu sebelum dikirim ke Step 2.");
      return;
    }
    setDrafting(source);
    setProgressTask({
      label: "Claude AI — Membuat Script 5-Beat Episode",
      percent: 14,
      elapsedSec: 0,
      stage: "Menghubungkan Claude AI & membaca Dopamine Loop...",
      state: "running",
    });
    try {
      const topic = `[${source === "first_plan" ? "FIRST PLAN" : "AUTO-PLAN"}] HOOK: "${hook.text}" | BODY (${body.format}): ${body.title} — ${body.outline} | CTA: ${cta ? `${cta.whatToDo} (${cta.whyImportant})` : "Follow & Save"}`;
      const res = await fetch("/api/episodes/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId: client.id,
          pillar: client.pillars?.[0] || "ARSIP DIGITAL",
          topic,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || "Gagal membuat script episode";
        setProgressTask({
          label: "Draft Episode Gagal",
          percent: 100,
          elapsedSec: 0,
          stage: msg,
          state: "error",
          errorMsg: msg,
        });
        onToast(`Draft error: ${msg}`);
      } else {
        const uNote = data.usage
          ? ` (${formatNum(data.usage.totalTokens)} tok • ${formatRupiah(data.usage.costIdr)})`
          : "";
        setProgressTask({
          label: "Script 5-Beat Siap! (100%)",
          percent: 100,
          elapsedSec: 0,
          stage: `Membuka Step 2: Execution...${uNote}`,
          state: "done",
        });
        onToast(`Script 5-beat siap${uNote}! Membuka Step 2: Execution...`);
        onEpisodeDrafted();
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Koneksi terputus";
      setProgressTask({
        label: "Draft Episode Gagal",
        percent: 100,
        elapsedSec: 0,
        stage: msg,
        state: "error",
        errorMsg: msg,
      });
      onToast(`Draft error: ${msg}`);
    } finally {
      setDrafting(null);
    }
  }

  if (loading || !plan) {
    return (
      <div className="py-12 text-center text-sm text-slate-400">
        Memuat rencana konten...
      </div>
    );
  }

  const step0Blueprint = computeGrowthBlueprint(client.brand_kit?.growthGoal || {});
  const step0Goal = step0Blueprint.goal;

  const fpCombos =
    plan.first_plan.hooks.length *
    Math.max(1, plan.first_plan.bodies.length) *
    Math.max(1, plan.first_plan.ctas.length);
  const apCombos =
    plan.auto_plan.hooks.length *
    Math.max(1, plan.auto_plan.bodies.length) *
    Math.max(1, plan.auto_plan.ctas.length);

  const topicCount = Array.isArray(client.brand_kit?.topicPool)
    ? client.brand_kit!.topicPool!.length
    : 0;
  const charCount = Array.isArray(client.brand_kit?.characterPool)
    ? client.brand_kit!.characterPool!.filter((c) => c.active).length
    : 0;

  return (
    <div className="space-y-6">
      {/* SINGLE CLEAN UNDERLINE TAB BAR (ZERO NESTED TABS) */}
      <div className="flex flex-wrap items-center gap-1 border-b border-slate-800/90">
        {(
          [
            ["topics", "Ide & Berita", topicCount],
            ["characters", "Karakter", charCount],
            ["niches", "Niche Viral Dunia", 15],
            ["matrix", "Hook & CTA", null],
          ] as const
        ).map(([key, label, count]) => {
          const active = planningTab === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setPlanningTab(key)}
              className={`relative flex items-center gap-2 px-4 py-3 text-xs font-bold transition sm:text-[13px] ${
                active ? "text-white" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <span>{label}</span>
              {count !== null && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    active ? "bg-emerald-500/20 text-emerald-300" : "bg-slate-800/90 text-slate-400"
                  }`}
                >
                  {count}
                </span>
              )}
              {active && (
                <span className="absolute bottom-0 left-3 right-3 h-0.5 rounded-full bg-emerald-400" />
              )}
            </button>
          );
        })}
      </div>

      {planningTab !== "matrix" ? (
        <PlanningPoolsPanel
          key={`${client.id}-${planningTab}`}
          client={client}
          activeView={planningTab}
          onSwitchTab={(t) => setPlanningTab(t)}
          onClientUpdated={() => onClientUpdated?.()}
          onWorkspaceCreated={onWorkspaceCreated}
          onToast={onToast}
          onEpisodesDrafted={onEpisodeDrafted}
        />
      ) : (
        <div className="space-y-5">
      {/* 1. COMPACT TOP SUMMARY BAR (Single calm row) */}
      <div className="rounded-2xl border border-slate-800 bg-[#0D1524] p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <span className={`font-extrabold ${step0Blueprint.meta.accentText}`}>
              🎯 {formatNum(step0Goal.targetValue)} {step0Blueprint.meta.label}
            </span>
            <span className="text-slate-600">•</span>
            <span className="text-slate-300">{step0Blueprint.strategyMode}</span>
            <span className="text-slate-600">•</span>
            <span className="text-amber-300 font-semibold">⚡ Dopamine Loop Aktif</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowSettings(!showSettings)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:text-white"
            >
              <Settings2 className="h-3.5 w-3.5" />
              Funnel
              {showSettings ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>
            <button
              onClick={() => savePlan(plan)}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? "Menyimpan..." : "Simpan"}
            </button>
          </div>
        </div>

        {/* Collapsible Funnel Settings (Hidden by default for clean UI) */}
        {showSettings && (
          <div className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-800 pt-4 sm:grid-cols-2">
            <div>
              <label className="text-[11px] font-semibold text-slate-400">Catatan Goal Campaign</label>
              <input
                value={plan.goal}
                onChange={(e) => setPlan({ ...plan, goal: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-400">CTA Funnel Mode</label>
              <select
                value={plan.funnel_type}
                onChange={(e) =>
                  setPlan({
                    ...plan,
                    funnel_type: e.target.value as ContentPlanRecord["funnel_type"],
                  })
                }
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-white outline-none"
              >
                <option value="standard">Organic Growth (Follow + Save + Series)</option>
                <option value="lead_dm">Lead Gen (Komen / DM Keyword)</option>
                <option value="high_ticket_video_page">High-Ticket (CTA → Video Page)</option>
              </select>
            </div>
          </div>
        )}
      </div>

      {/* 2. LIVE PROGRESS METER (Shows exact %, timer & status while AI runs) */}
      {progressTask && (
        <div
          className={`rounded-2xl border p-4 shadow-lg ${
            progressTask.state === "running"
              ? "border-amber-400/50 bg-amber-500/10"
              : progressTask.state === "done"
              ? "border-emerald-400/50 bg-emerald-500/10"
              : "border-red-400/50 bg-red-500/10"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold">
            <span
              className={
                progressTask.state === "running"
                  ? "text-amber-300"
                  : progressTask.state === "done"
                  ? "text-emerald-300"
                  : "text-red-300"
              }
            >
              {progressTask.state === "running" ? "⏳ " : progressTask.state === "done" ? "✅ " : "❌ "}
              {progressTask.label}
            </span>
            <div className="flex items-center gap-3">
              {progressTask.state === "running" && (
                <span className="font-mono text-amber-200">
                  {String(Math.floor(progressTask.elapsedSec / 60)).padStart(2, "0")}:
                  {String(progressTask.elapsedSec % 60).padStart(2, "0")} • {progressTask.percent}%
                </span>
              )}
              {progressTask.state !== "running" && (
                <button
                  type="button"
                  onClick={() => setProgressTask(null)}
                  className="rounded p-0.5 text-slate-400 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-900">
            <div
              className={`h-full rounded-full transition-all duration-700 ${
                progressTask.state === "running"
                  ? "bg-gradient-to-r from-amber-400 to-emerald-400"
                  : progressTask.state === "done"
                  ? "bg-emerald-400"
                  : "bg-red-500"
              }`}
              style={{ width: `${progressTask.percent}%` }}
            />
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300">
            <span>{progressTask.stage}</span>
            {progressTask.state === "running" && (
              <span className="font-semibold text-amber-200">
                Estimasi 8–20 detik • Mohon jangan pindah halaman
              </span>
            )}
          </div>
        </div>
      )}

      {/* 3. SIMPLE 3-STEP GUIDE */}
      <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-slate-400">
        <span className="rounded-full bg-slate-900 px-3 py-1 font-semibold text-slate-200">
          ① Klik Generate AI
        </span>
        <span>→</span>
        <span className="rounded-full bg-slate-900 px-3 py-1 font-semibold text-slate-200">
          ② Cek Hook, Body &amp; CTA
        </span>
        <span>→</span>
        <span className="rounded-full bg-slate-900 px-3 py-1 font-semibold text-slate-200">
          ③ Kirim ke Step 2: Execution
        </span>
      </div>

      {/* 3. SIDE-BY-SIDE ON PC (lg:grid-cols-2) | STACKED ON PHONE (grid-cols-1) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* ================= LEFT: FIRST PLAN (RENCANA AWAL) ================= */}
        <section className="flex flex-col justify-between space-y-5 rounded-2xl border border-emerald-500/30 bg-[#0D1524] p-5">
          <div className="space-y-5">
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-4">
              <div>
                <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-400">
                  A • First Plan (Rencana Awal)
                </div>
                <div className="mt-0.5 text-xs text-slate-400">
                  {formatNum(fpCombos)} kombinasi konten siap produksi
                </div>
              </div>
              <button
                onClick={() => handleAiGenerate("first_plan")}
                disabled={aiLoading !== null}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-black text-slate-950 hover:bg-amber-300 disabled:opacity-50"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {aiLoading === "first_plan" ? "Membuat..." : "Generate AI"}
              </button>
            </div>

            {/* HOOKS */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-amber-300">
                  1. Hooks ({plan.first_plan.hooks.length})
                </span>
                <button
                  type="button"
                  onClick={() => setAddingBlock(addingBlock === "hook" ? null : "hook")}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-2 py-1 text-[11px] font-bold text-slate-300 hover:border-amber-400 hover:text-amber-300"
                >
                  {addingBlock === "hook" ? <X className="h-3 w-3" /> : <Plus className="h-3 w-3" />}
                  {addingBlock === "hook" ? "Tutup" : "Tambah"}
                </button>
              </div>

              {addingBlock === "hook" && (
                <div className="space-y-2 rounded-xl border border-amber-500/30 bg-slate-950 p-3">
                  <input
                    value={newHookText}
                    onChange={(e) => setNewHookText(e.target.value)}
                    placeholder="Tulis Hook pembuka (Stakes + Big Question)..."
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white outline-none"
                  />
                  <div className="flex flex-wrap gap-2">
                    <select
                      value={newHookAwareness}
                      onChange={(e) => setNewHookAwareness(e.target.value as AwarenessLevel)}
                      className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-[11px] text-slate-200"
                    >
                      {AWARENESS_LEVELS.map((a) => (
                        <option key={a} value={a}>{a}</option>
                      ))}
                    </select>
                    <select
                      value={newHookSource}
                      onChange={(e) => setNewHookSource(e.target.value as HookSource)}
                      className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-[11px] text-slate-200"
                    >
                      {HOOK_SOURCES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        if (!newHookText.trim()) return;
                        setPlan({
                          ...plan,
                          first_plan: {
                            ...plan.first_plan,
                            hooks: [
                              ...plan.first_plan.hooks,
                              {
                                id: `h-${Date.now()}`,
                                text: newHookText.trim(),
                                source: newHookSource,
                                awareness: newHookAwareness,
                              },
                            ],
                          },
                        });
                        setNewHookText("");
                        setAddingBlock(null);
                      }}
                      className="rounded-lg bg-amber-400 px-3 py-1.5 text-[11px] font-black text-slate-950"
                    >
                      Simpan
                    </button>
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                {plan.first_plan.hooks.map((h) => (
                  <div
                    key={h.id}
                    className="group flex items-start justify-between gap-2 rounded-xl border border-slate-800/90 bg-slate-900/50 px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-medium leading-relaxed text-white">“{h.text}”</div>
                      <span className="mt-1 inline-block rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-slate-400">
                        {h.awareness}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setPlan({
                          ...plan,
                          first_plan: {
                            ...plan.first_plan,
                            hooks: plan.first_plan.hooks.filter((x) => x.id !== h.id),
                          },
                        })
                      }
                      className="text-slate-600 opacity-60 hover:text-red-400 hover:opacity-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* BODIES */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-sky-300">
                  2. Body / Cerita ({plan.first_plan.bodies.length})
                </span>
                <button
                  type="button"
                  onClick={() => setAddingBlock(addingBlock === "body" ? null : "body")}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-2 py-1 text-[11px] font-bold text-slate-300 hover:border-sky-400 hover:text-sky-300"
                >
                  {addingBlock === "body" ? <X className="h-3 w-3" /> : <Plus className="h-3 w-3" />}
                  {addingBlock === "body" ? "Tutup" : "Tambah"}
                </button>
              </div>

              {addingBlock === "body" && (
                <div className="space-y-2 rounded-xl border border-sky-500/30 bg-slate-950 p-3">
                  <div className="flex gap-2">
                    <input
                      value={newBodyTitle}
                      onChange={(e) => setNewBodyTitle(e.target.value)}
                      placeholder="Judul topik / cerita..."
                      className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white outline-none"
                    />
                    <select
                      value={newBodyFormat}
                      onChange={(e) => setNewBodyFormat(e.target.value as BodyFormat)}
                      className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-[11px] text-slate-200"
                    >
                      {BODY_FORMATS.map((f) => (
                        <option key={f} value={f}>{f}</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex gap-2">
                    <input
                      value={newBodyOutline}
                      onChange={(e) => setNewBodyOutline(e.target.value)}
                      placeholder="Alur singkat + Plot Twist A→B..."
                      className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newBodyTitle.trim()) return;
                        setPlan({
                          ...plan,
                          first_plan: {
                            ...plan.first_plan,
                            bodies: [
                              ...plan.first_plan.bodies,
                              {
                                id: `b-${Date.now()}`,
                                title: newBodyTitle.trim(),
                                format: newBodyFormat,
                                outline: newBodyOutline.trim(),
                              },
                            ],
                          },
                        });
                        setNewBodyTitle("");
                        setNewBodyOutline("");
                        setAddingBlock(null);
                      }}
                      className="rounded-lg bg-sky-400 px-3 py-1.5 text-[11px] font-black text-slate-950"
                    >
                      Simpan
                    </button>
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                {plan.first_plan.bodies.map((b) => (
                  <div
                    key={b.id}
                    className="flex items-start justify-between gap-2 rounded-xl border border-slate-800/90 bg-slate-900/50 px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-bold text-sky-300">
                          {b.format}
                        </span>
                        <span className="truncate text-xs font-bold text-white">{b.title}</span>
                      </div>
                      {b.outline && (
                        <p className="mt-1 line-clamp-2 text-[11px] text-slate-400">{b.outline}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setPlan({
                          ...plan,
                          first_plan: {
                            ...plan.first_plan,
                            bodies: plan.first_plan.bodies.filter((x) => x.id !== b.id),
                          },
                        })
                      }
                      className="text-slate-600 opacity-60 hover:text-red-400 hover:opacity-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* CTAs */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-emerald-300">
                  3. CTA / Re-Hook ({plan.first_plan.ctas.length})
                </span>
                <button
                  type="button"
                  onClick={() => setAddingBlock(addingBlock === "cta" ? null : "cta")}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-2 py-1 text-[11px] font-bold text-slate-300 hover:border-emerald-400 hover:text-emerald-300"
                >
                  {addingBlock === "cta" ? <X className="h-3 w-3" /> : <Plus className="h-3 w-3" />}
                  {addingBlock === "cta" ? "Tutup" : "Tambah"}
                </button>
              </div>

              {addingBlock === "cta" && (
                <div className="space-y-2 rounded-xl border border-emerald-500/30 bg-slate-950 p-3">
                  <input
                    value={newCtaLabel}
                    onChange={(e) => setNewCtaLabel(e.target.value)}
                    placeholder="Nama CTA (mis: Follow Part 2)"
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white outline-none"
                  />
                  <input
                    value={newCtaWhat}
                    onChange={(e) => setNewCtaWhat(e.target.value)}
                    placeholder="Aksi penonton (mis: Klik Follow & Save sekarang)"
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white outline-none"
                  />
                  <div className="flex gap-2">
                    <input
                      value={newCtaWhy}
                      onChange={(e) => setNewCtaWhy(e.target.value)}
                      placeholder="Alasan / Cliffhanger Part 2..."
                      className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newCtaLabel.trim() || !newCtaWhat.trim()) return;
                        setPlan({
                          ...plan,
                          first_plan: {
                            ...plan.first_plan,
                            ctas: [
                              ...plan.first_plan.ctas,
                              {
                                id: `c-${Date.now()}`,
                                label: newCtaLabel.trim(),
                                whatToDo: newCtaWhat.trim(),
                                whyImportant: newCtaWhy.trim() || "Biar nggak kelewat episode berikutnya",
                                whenToDo: "Sekarang",
                                howEasy: "1 klik",
                                whatNext: newCtaNext.trim() || "Lanjut Part 2 besok",
                              },
                            ],
                          },
                        });
                        setNewCtaLabel("");
                        setNewCtaWhat("");
                        setNewCtaWhy("");
                        setNewCtaNext("");
                        setAddingBlock(null);
                      }}
                      className="rounded-lg bg-emerald-500 px-3 py-1.5 text-[11px] font-black text-slate-950"
                    >
                      Simpan
                    </button>
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                {plan.first_plan.ctas.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-start justify-between gap-2 rounded-xl border border-slate-800/90 bg-slate-900/50 px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-emerald-300">{c.label}</div>
                      <div className="mt-0.5 text-[11px] text-slate-300">
                        {c.whatToDo} — <span className="text-slate-400">{c.whyImportant}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setPlan({
                          ...plan,
                          first_plan: {
                            ...plan.first_plan,
                            ctas: plan.first_plan.ctas.filter((x) => x.id !== c.id),
                          },
                        })
                      }
                      className="text-slate-600 opacity-60 hover:text-red-400 hover:opacity-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <button
            onClick={() => handleDraftFromPlan("first_plan")}
            disabled={drafting !== null}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-black text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
          >
            <Zap className="h-4 w-4" />
            {drafting === "first_plan" ? "Membuat Script..." : "Kirim First Plan → Step 2: Execution"}
          </button>
        </section>

        {/* ================= RIGHT: AUTO-PLAN (HASIL REVIEW AI) ================= */}
        <section className="flex flex-col justify-between space-y-5 rounded-2xl border border-purple-500/30 bg-[#0D1524] p-5">
          <div className="space-y-5">
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-4">
              <div>
                <div className="text-xs font-extrabold uppercase tracking-wider text-purple-300">
                  B • Auto-Plan (Review Data AI)
                </div>
                <div className="mt-0.5 text-xs text-slate-400">
                  {plan.auto_plan.hooks.length > 0
                    ? `${formatNum(apCombos)} variasi pemenang${
                        plan.auto_plan.updatedAt
                          ? ` • ${formatDateTimeID(plan.auto_plan.updatedAt)}`
                          : ""
                      }`
                    : "Otomatis dibuat dari performa Step 3"}
                </div>
              </div>
              <button
                onClick={() => handleAiGenerate("auto_plan")}
                disabled={aiLoading !== null}
                className="inline-flex items-center gap-1.5 rounded-xl bg-purple-500 px-3.5 py-2 text-xs font-black text-white hover:bg-purple-400 disabled:opacity-50"
              >
                <Brain className="h-3.5 w-3.5" />
                {aiLoading === "auto_plan" ? "Menganalisis..." : "Review Data AI"}
              </button>
            </div>

            {plan.auto_plan.hooks.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-purple-500/30 bg-slate-950/50 px-6 py-14 text-center">
                <Brain className="h-8 w-8 text-purple-400/80" />
                <div className="mt-3 text-sm font-bold text-white">
                  Belum Ada Auto-Plan
                </div>
                <p className="mt-1 max-w-xs text-xs leading-relaxed text-slate-400">
                  Setelah video tayang, klik <strong>Review Data AI</strong> agar Claude membaca hasil Step 3 dan membuat variasi Hook pemenang secara otomatis.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {plan.auto_plan.diagnosis && (
                  <div className="rounded-xl border border-purple-500/30 bg-purple-950/25 p-3.5">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
                      <Trophy className="h-3.5 w-3.5" />
                      Ringkasan Diagnosis AI
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
                      {plan.auto_plan.diagnosis.summary}
                    </p>
                  </div>
                )}

                <div className="space-y-1.5">
                  <div className="text-xs font-extrabold text-amber-300">
                    1. Winning Hooks ({plan.auto_plan.hooks.length})
                  </div>
                  {plan.auto_plan.hooks.map((h) => (
                    <div
                      key={h.id}
                      className="rounded-xl border border-purple-500/20 bg-slate-900/50 px-3 py-2 text-xs text-white"
                    >
                      “{h.text}”
                    </div>
                  ))}
                </div>

                <div className="space-y-1.5">
                  <div className="text-xs font-extrabold text-sky-300">
                    2. Winning Bodies ({plan.auto_plan.bodies.length})
                  </div>
                  {plan.auto_plan.bodies.map((b) => (
                    <div
                      key={b.id}
                      className="rounded-xl border border-purple-500/20 bg-slate-900/50 px-3 py-2"
                    >
                      <div className="text-xs font-bold text-white">{b.title}</div>
                      <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-400">{b.outline}</p>
                    </div>
                  ))}
                </div>

                {plan.auto_plan.ctas.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-xs font-extrabold text-emerald-300">
                      3. Winning CTAs ({plan.auto_plan.ctas.length})
                    </div>
                    {plan.auto_plan.ctas.map((c) => (
                      <div
                        key={c.id}
                        className="rounded-xl border border-purple-500/20 bg-slate-900/50 px-3 py-2 text-xs text-slate-200"
                      >
                        <strong className="text-emerald-300">{c.label}:</strong> {c.whatToDo}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <button
            onClick={() => handleDraftFromPlan("auto_plan")}
            disabled={drafting !== null || plan.auto_plan.hooks.length === 0}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-purple-500 px-4 py-2.5 text-xs font-black text-white hover:bg-purple-400 disabled:opacity-40"
          >
            <Zap className="h-4 w-4" />
            {drafting === "auto_plan" ? "Membuat Script..." : "Kirim Auto-Plan → Step 2: Execution"}
          </button>
        </section>
      </div>
        </div>
      )}
    </div>
  );
}
