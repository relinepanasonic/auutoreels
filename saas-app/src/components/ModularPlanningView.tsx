"use client";

import React, { useEffect, useState } from "react";
import {
  Target,
  Sparkles,
  Plus,
  Trash2,
  Save,
  Brain,
  Trophy,
  Zap,
  Layers,
  CheckCircle2,
  ArrowRight,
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
  getEffectiveAutomationStatus,
} from "@/lib/studio-types";

const HOOK_SOURCES: HookSource[] = [
  "Winning Past Content",
  "Best Organic",
  "Competitor Ads",
  "Viral Organic Posts",
  "Ad Library",
];

const AWARENESS_LEVELS: AwarenessLevel[] = [
  "Belum sadar masalah",
  "Sadar masalah",
  "Kenal solusi",
  "Siap beli",
];

const BODY_FORMATS: BodyFormat[] = [
  "Edukasi",
  "Storytelling",
  "Demo Produk",
  "Testimoni",
  "Faceless",
];

export function ModularPlanningView({
  client,
  onToast,
  onEpisodeDrafted,
}: {
  client: ClientRow;
  onToast: (msg: string) => void;
  onEpisodeDrafted: () => void;
}) {
  const [plan, setPlan] = useState<ContentPlanRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [aiLoading, setAiLoading] = useState<"first_plan" | "auto_plan" | null>(null);
  const [drafting, setDrafting] = useState(false);

  // Quick-add form inputs for First Plan
  const [newHookText, setNewHookText] = useState("");
  const [newHookSource, setNewHookSource] = useState<HookSource>("Best Organic");
  const [newHookAwareness, setNewHookAwareness] = useState<AwarenessLevel>("Belum sadar masalah");

  const [newBodyTitle, setNewBodyTitle] = useState("");
  const [newBodyFormat, setNewBodyFormat] = useState<BodyFormat>("Storytelling");
  const [newBodyOutline, setNewBodyOutline] = useState("");

  const [newCtaLabel, setNewCtaLabel] = useState("");
  const [newCtaWhat, setNewCtaWhat] = useState("");
  const [newCtaWhy, setNewCtaWhy] = useState("");
  const [newCtaWhen, setNewCtaWhen] = useState("Sekarang sebelum ke-scroll");
  const [newCtaEasy, setNewCtaEasy] = useState("Cuma 1 klik");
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
        onToast(`Plan save notice: ${data.error} (Run 03.modular_planning.sql in Supabase first)`);
      } else if (!silent) {
        onToast("Saved Modular Content Plan!");
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleAiGenerate(mode: "first_plan" | "auto_plan") {
    if (!plan) return;
    setAiLoading(mode);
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
        onToast(`AI Plan error: ${data.error}`);
        return;
      }

      const updated: ContentPlanRecord =
        mode === "first_plan"
          ? {
              ...plan,
              first_plan: {
                hooks: data.generated.hooks || plan.first_plan.hooks,
                bodies: data.generated.bodies || plan.first_plan.bodies,
                ctas: data.generated.ctas || plan.first_plan.ctas,
              },
            }
          : {
              ...plan,
              auto_plan: {
                diagnosis: data.generated.diagnosis || null,
                hooks: data.generated.hooks || [],
                bodies: data.generated.bodies || [],
                ctas: data.generated.ctas || [],
                updatedAt: new Date().toISOString(),
              },
            };

      setPlan(updated);
      await savePlan(updated, true);
      onToast(
        mode === "first_plan"
          ? "Claude generated your First Plan (Hooks × Bodies × CTAs)!"
          : "Claude reviewed Data Results and built your new Auto-Plan!"
      );
    } finally {
      setAiLoading(null);
    }
  }

  async function handleSendCombinationToExecution(source: "first_plan" | "auto_plan") {
    if (!plan) return;
    const block = source === "first_plan" ? plan.first_plan : plan.auto_plan;
    const h = block.hooks[0];
    const b = block.bodies[0];
    const c = block.ctas[0];
    if (!h || !b) {
      onToast("Add at least 1 Hook and 1 Body first.");
      return;
    }
    setDrafting(true);
    try {
      const topic = `[${source === "auto_plan" ? "AUTO-PLAN" : "FIRST PLAN"}] Hook: "${h.text}" | Body (${b.format}): ${b.title} — ${b.outline} | CTA: ${c ? `${c.whatToDo} (${c.whyImportant} -> ${c.whatNext})` : "Follow for Part 2"}`;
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
        onToast(`Draft error: ${data.error}`);
      } else {
        onToast(`Sent "${data.episode.title}" to Step 3: Execution!`);
        onEpisodeDrafted();
      }
    } finally {
      setDrafting(false);
    }
  }

  if (loading || !plan) {
    return <div className="py-12 text-center text-sm text-slate-400">Loading Modular Plan...</div>;
  }

  const fpCombos =
    plan.first_plan.hooks.length *
    Math.max(1, plan.first_plan.bodies.length) *
    Math.max(1, plan.first_plan.ctas.length);

  const apCombos =
    plan.auto_plan.hooks.length *
    Math.max(1, plan.auto_plan.bodies.length) *
    Math.max(1, plan.auto_plan.ctas.length);

  const autoStatus = getEffectiveAutomationStatus(client);
  const step0Blueprint = computeGrowthBlueprint(client.brand_kit?.growthGoal || {});
  const step0Goal = step0Blueprint.goal;

  return (
    <div className="space-y-6">
      {/* Step 0 Connected Goal Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-5 py-3.5">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="rounded-md bg-emerald-500/20 px-2 py-0.5 font-extrabold text-emerald-300">
            STEP 0 FOKUS GOAL
          </span>
          <span className={`font-extrabold ${step0Blueprint.meta.accentText}`}>
            🎯 {formatNum(step0Goal.targetValue)} {step0Blueprint.meta.label}
          </span>
          <span className="text-slate-400">dalam {step0Goal.timeframeDays} hari</span>
        </div>
        <span className={`rounded-full border px-3 py-0.5 text-[11px] font-bold ${step0Blueprint.badgeColor}`}>
          AI Mode: {step0Blueprint.strategyMode} ({step0Blueprint.recommendedPostsPerWeek}×/mgg)
        </span>
      </div>

      {/* 4-Step Dopamine Loop Engine Indicator */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/25 bg-amber-500/8 px-4 py-2.5 text-[11px]">
        <span className="font-extrabold text-amber-300">
          ⚡ DOPAMINE LOOP ENGINE AKTIF (Uncertainty + A→B Contrast):
        </span>
        <div className="flex flex-wrap items-center gap-2 font-bold text-slate-300">
          <span className="rounded bg-slate-900 px-2 py-0.5 text-emerald-300">1. Stakes (Tokoh+Risiko+Urgensi)</span>
          <span className="text-slate-600">→</span>
          <span className="rounded bg-slate-900 px-2 py-0.5 text-sky-300">2. Big Question</span>
          <span className="text-slate-600">→</span>
          <span className="rounded bg-slate-900 px-2 py-0.5 text-amber-300">3. Head Fake (A→B)</span>
          <span className="text-slate-600">→</span>
          <span className="rounded bg-slate-900 px-2 py-0.5 text-purple-300">4. Re-Hook Loop</span>
        </div>
      </div>

      {/* TOP BAR: Campaign Goals & Funnel Filter */}
      <section className="rounded-2xl border border-slate-800 bg-[#0D1524] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-base font-extrabold text-white">
            <Target className="h-5 w-5 text-emerald-400" />
            Campaign Goals &amp; Funnel Strategy — {client.name}
          </div>
          <button
            onClick={() => savePlan(plan)}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? "Saving..." : "Save Plan"}
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="md:col-span-6">
            <label className="text-xs font-semibold text-slate-400">Primary Campaign Goal</label>
            <input
              value={plan.goal}
              onChange={(e) => setPlan({ ...plan, goal: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-sm text-white outline-none focus:border-emerald-500"
            />
          </div>
          <div className="md:col-span-6">
            <label className="text-xs font-semibold text-slate-400">
              CTA Funnel Mode (@wasjiher / Hormozi Filter)
            </label>
            <select
              value={plan.funnel_type}
              onChange={(e) =>
                setPlan({
                  ...plan,
                  funnel_type: e.target.value as ContentPlanRecord["funnel_type"],
                })
              }
              className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-sm font-semibold text-white outline-none"
            >
              <option value="standard">Organic Growth (Follow + Save + Next Episode)</option>
              <option value="lead_dm">Lead Gen (Comment / DM Keyword Automation)</option>
              <option value="high_ticket_video_page">
                High-Ticket Filter (CTA → Video Page first to pre-qualify leads)
              </option>
            </select>
          </div>
        </div>
      </section>

      {/* ========================================================================
          RESPONSIVE SPLIT: SIDE-BY-SIDE ON PC (lg:grid-cols-2), STACKED ON PHONE!
          LEFT = FIRST PLAN (Manual Baseline) | RIGHT = AUTO-PLAN (AI Data Review)
         ======================================================================== */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* ================= LEFT COLUMN: FIRST PLAN (BASELINE) ================= */}
        <section className="flex flex-col space-y-5 rounded-2xl border border-amber-500/30 bg-[#0D1524] p-5">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-4">
            <div>
              <span className="rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-amber-300">
                A • FIRST PLAN (INITIAL BASELINE)
              </span>
              <h3 className="mt-2 text-base font-extrabold text-white">
                Modular Matrix: {plan.first_plan.hooks.length} Hooks × {plan.first_plan.bodies.length} Bodies ×{" "}
                {plan.first_plan.ctas.length} CTAs ={" "}
                <span className="text-amber-300">{fpCombos} Videos</span>
              </h3>
              <p className="mt-0.5 text-[11px] text-slate-400">
                Write modular parts, not isolated scripts. Spread hooks across awareness levels.
              </p>
            </div>
            <button
              onClick={() => handleAiGenerate("first_plan")}
              disabled={aiLoading !== null}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3 py-2 text-xs font-black text-slate-950 hover:bg-amber-300 disabled:opacity-50"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {aiLoading === "first_plan" ? "Drafting..." : "AI Suggest Matrix"}
            </button>
          </div>

          {/* 1. HOOK BANK */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                1. HOOKS ({plan.first_plan.hooks.length}) — 5 Sources × Awareness
              </span>
            </div>
            <div className="space-y-2">
              {plan.first_plan.hooks.map((h) => (
                <div
                  key={h.id}
                  className="flex items-start justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/70 p-3"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap gap-1.5">
                      <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[9px] font-bold text-amber-300">
                        {h.source}
                      </span>
                      <span className="rounded bg-sky-500/15 px-1.5 py-0.5 text-[9px] font-bold text-sky-300">
                        {h.awareness}
                      </span>
                    </div>
                    <div className="text-xs font-semibold text-white">“{h.text}”</div>
                  </div>
                  <button
                    onClick={() =>
                      setPlan({
                        ...plan,
                        first_plan: {
                          ...plan.first_plan,
                          hooks: plan.first_plan.hooks.filter((x) => x.id !== h.id),
                        },
                      })
                    }
                    className="rounded p-1 text-slate-500 hover:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>

            {/* Quick Add Hook */}
            <div className="rounded-xl border border-dashed border-slate-700 bg-slate-950/60 p-3 space-y-2">
              <input
                value={newHookText}
                onChange={(e) => setNewHookText(e.target.value)}
                placeholder="Add new 3-second hook..."
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white outline-none"
              />
              <div className="flex flex-wrap gap-2">
                <select
                  value={newHookSource}
                  onChange={(e) => setNewHookSource(e.target.value as HookSource)}
                  className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-200"
                >
                  {HOOK_SOURCES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
                <select
                  value={newHookAwareness}
                  onChange={(e) => setNewHookAwareness(e.target.value as AwarenessLevel)}
                  className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-200"
                >
                  {AWARENESS_LEVELS.map((a) => (
                    <option key={a} value={a}>{a}</option>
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
                  }}
                  className="ml-auto inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1 text-[11px] font-bold text-amber-300 hover:bg-slate-700"
                >
                  <Plus className="h-3 w-3" /> Add Hook
                </button>
              </div>
            </div>
          </div>

          {/* 2. BODY / MEAT BANK */}
          <div className="space-y-2.5">
            <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-300">
              2. BODY / MEAT ({plan.first_plan.bodies.length}) — Rotate 5 Formats
            </span>
            <div className="space-y-2">
              {plan.first_plan.bodies.map((b) => (
                <div
                  key={b.id}
                  className="flex items-start justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/70 p-3"
                >
                  <div>
                    <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[9px] font-bold text-emerald-300">
                      {b.format}
                    </span>
                    <div className="mt-1 text-xs font-bold text-white">{b.title}</div>
                    <div className="text-[11px] text-slate-400">{b.outline}</div>
                  </div>
                  <button
                    onClick={() =>
                      setPlan({
                        ...plan,
                        first_plan: {
                          ...plan.first_plan,
                          bodies: plan.first_plan.bodies.filter((x) => x.id !== b.id),
                        },
                      })
                    }
                    className="rounded p-1 text-slate-500 hover:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-dashed border-slate-700 bg-slate-950/60 p-3 space-y-2">
              <div className="flex gap-2">
                <input
                  value={newBodyTitle}
                  onChange={(e) => setNewBodyTitle(e.target.value)}
                  placeholder="Body topic title..."
                  className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white outline-none"
                />
                <select
                  value={newBodyFormat}
                  onChange={(e) => setNewBodyFormat(e.target.value as BodyFormat)}
                  className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-200"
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
                  placeholder="Short value / story outline..."
                  className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white outline-none"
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
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1 text-[11px] font-bold text-emerald-300 hover:bg-slate-700"
                >
                  <Plus className="h-3 w-3" /> Add Body
                </button>
              </div>
            </div>
          </div>

          {/* 3. CTA BANK (5 CTA QUESTIONS) */}
          <div className="space-y-2.5">
            <span className="text-xs font-extrabold uppercase tracking-wider text-sky-300">
              3. CTAs ({plan.first_plan.ctas.length}) — Answers All 5 Questions
            </span>
            <div className="space-y-2">
              {plan.first_plan.ctas.map((c) => (
                <div
                  key={c.id}
                  className="rounded-xl border border-slate-800 bg-slate-900/70 p-3 text-[11px]"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sky-300">{c.label}</span>
                    <button
                      onClick={() =>
                        setPlan({
                          ...plan,
                          first_plan: {
                            ...plan.first_plan,
                            ctas: plan.first_plan.ctas.filter((x) => x.id !== c.id),
                          },
                        })
                      }
                      className="text-slate-500 hover:text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="mt-1.5 grid grid-cols-1 gap-1 text-slate-300 sm:grid-cols-2">
                    <div><strong>1. Apa:</strong> {c.whatToDo}</div>
                    <div><strong>2. Kenapa:</strong> {c.whyImportant}</div>
                    <div><strong>3. Kapan:</strong> {c.whenToDo}</div>
                    <div><strong>4. Gampang:</strong> {c.howEasy}</div>
                    <div className="sm:col-span-2"><strong>5. Habis itu:</strong> {c.whatNext}</div>
                  </div>
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-dashed border-slate-700 bg-slate-950/60 p-3 space-y-2">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <input
                  value={newCtaLabel}
                  onChange={(e) => setNewCtaLabel(e.target.value)}
                  placeholder="CTA Label (e.g. Pre-Qualify Video)"
                  className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white outline-none"
                />
                <input
                  value={newCtaWhat}
                  onChange={(e) => setNewCtaWhat(e.target.value)}
                  placeholder="1. Apa yg dilakuin?"
                  className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white outline-none"
                />
                <input
                  value={newCtaWhy}
                  onChange={(e) => setNewCtaWhy(e.target.value)}
                  placeholder="2. Kenapa penting?"
                  className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white outline-none"
                />
                <input
                  value={newCtaNext}
                  onChange={(e) => setNewCtaNext(e.target.value)}
                  placeholder="5. Habis itu apa?"
                  className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white outline-none"
                />
              </div>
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
                          whyImportant: newCtaWhy.trim() || "Biar tidak ketinggalan",
                          whenToDo: newCtaWhen,
                          howEasy: newCtaEasy,
                          whatNext: newCtaNext.trim() || "Lanjut ke video berikutnya",
                        },
                      ],
                    },
                  });
                  setNewCtaLabel("");
                  setNewCtaWhat("");
                  setNewCtaWhy("");
                  setNewCtaNext("");
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1 text-[11px] font-bold text-sky-300 hover:bg-slate-700"
              >
                <Plus className="h-3 w-3" /> Add CTA
              </button>
            </div>
          </div>

          <button
            onClick={() => handleSendCombinationToExecution("first_plan")}
            disabled={drafting}
            className="mt-auto inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-emerald-400 px-4 py-2.5 text-xs font-black text-slate-950 hover:opacity-95 disabled:opacity-50"
          >
            <Zap className="h-4 w-4" />
            {drafting ? "Drafting Episode..." : "Send First Plan Combo → Step 2: Execution"}
          </button>
        </section>

        {/* ================= RIGHT COLUMN: AUTO-PLAN (AI DATA REVIEW) ================= */}
        <section className="flex flex-col space-y-5 rounded-2xl border border-purple-500/35 bg-gradient-to-b from-purple-950/25 via-[#0D1524] to-[#0D1524] p-5">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-4">
            <div>
              <span className="inline-flex items-center gap-1 rounded-full border border-purple-500/40 bg-purple-500/15 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-purple-300">
                <Brain className="h-3 w-3" /> B • AUTO-PLAN (AI REVIEW FROM RESULTS)
              </span>
              <h3 className="mt-2 text-base font-extrabold text-white">
                Next-Cycle Matrix:{" "}
                <span className="text-purple-300">
                  {plan.auto_plan.hooks.length > 0 ? `${apCombos} AI Variations` : "Waiting for Review"}
                </span>
              </h3>
              <p className="mt-0.5 text-[11px] text-slate-400">
                Separate from First Plan — built automatically from your winning Hook, Body &amp; CTA metrics.
                {plan.auto_plan.updatedAt && (
                  <span className="ml-1.5 text-purple-300">
                    • Updated {formatDateTimeID(plan.auto_plan.updatedAt)}
                  </span>
                )}
              </p>
            </div>
            <button
              onClick={() => handleAiGenerate("auto_plan")}
              disabled={aiLoading !== null}
              className="inline-flex items-center gap-1.5 rounded-xl bg-purple-500 px-3 py-2 text-xs font-black text-white hover:bg-purple-400 disabled:opacity-50"
            >
              <Brain className="h-3.5 w-3.5" />
              {aiLoading === "auto_plan" ? "Analyzing..." : "Run AI Data Review"}
            </button>
          </div>

          {/* Module Diagnosis Summary */}
          {plan.auto_plan.diagnosis ? (
            <div className="rounded-xl border border-purple-500/30 bg-purple-950/30 p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-extrabold text-purple-200">
                <Trophy className="h-4 w-4 text-amber-400" />
                AI Review Diagnosis (From Step 3 Analytics)
              </div>
              <div className="grid grid-cols-1 gap-2 text-[11px] sm:grid-cols-3">
                <div className="rounded-lg bg-slate-950/70 p-2.5">
                  <div className="text-[9px] font-bold uppercase text-amber-400">Winning Hook</div>
                  <div className="mt-0.5 font-semibold text-white">
                    {plan.auto_plan.diagnosis.bestHook}
                  </div>
                </div>
                <div className="rounded-lg bg-slate-950/70 p-2.5">
                  <div className="text-[9px] font-bold uppercase text-emerald-400">Winning Body</div>
                  <div className="mt-0.5 font-semibold text-white">
                    {plan.auto_plan.diagnosis.bestBodyFormat}
                  </div>
                </div>
                <div className="rounded-lg bg-slate-950/70 p-2.5">
                  <div className="text-[9px] font-bold uppercase text-sky-400">Winning CTA</div>
                  <div className="mt-0.5 font-semibold text-white">
                    {plan.auto_plan.diagnosis.bestCta}
                  </div>
                </div>
              </div>
              {plan.auto_plan.diagnosis.summary && (
                <p className="text-xs leading-relaxed text-slate-300">
                  {plan.auto_plan.diagnosis.summary}
                </p>
              )}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-purple-500/30 bg-slate-950/40 p-6 text-center">
              <Layers className="mx-auto h-7 w-7 text-purple-400/70" />
              <div className="mt-2 text-xs font-bold text-white">No Auto-Plan Generated Yet</div>
              <p className="mt-1 text-[11px] text-slate-400">
                Click <strong>Run AI Data Review</strong> above — Claude reads your top views, saves &amp; watch-time from Step 4 and generates winning Hook × Body × CTA variations without overwriting your First Plan.
              </p>
            </div>
          )}

          {/* Auto-Plan Modules List */}
          {plan.auto_plan.hooks.length > 0 && (
            <div className="space-y-3">
              <div>
                <div className="mb-1.5 text-[11px] font-extrabold uppercase tracking-wider text-purple-300">
                  AI Winning Hook Variations ({plan.auto_plan.hooks.length})
                </div>
                <div className="space-y-1.5">
                  {plan.auto_plan.hooks.map((h) => (
                    <div
                      key={h.id}
                      className="rounded-xl border border-purple-500/20 bg-slate-900/70 p-2.5 text-xs text-white"
                    >
                      <span className="mr-2 rounded bg-purple-500/20 px-1.5 py-0.5 text-[9px] font-bold text-purple-300">
                        {h.awareness}
                      </span>
                      “{h.text}”
                    </div>
                  ))}
                </div>
              </div>

              {plan.auto_plan.bodies.length > 0 && (
                <div>
                  <div className="mb-1.5 text-[11px] font-extrabold uppercase tracking-wider text-emerald-300">
                    AI Recommended Bodies ({plan.auto_plan.bodies.length})
                  </div>
                  <div className="space-y-1.5">
                    {plan.auto_plan.bodies.map((b) => (
                      <div
                        key={b.id}
                        className="rounded-xl border border-slate-800 bg-slate-900/70 p-2.5 text-xs"
                      >
                        <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[9px] font-bold text-emerald-300">
                          {b.format}
                        </span>
                        <span className="ml-2 font-bold text-white">{b.title}</span>
                        <div className="mt-0.5 text-[11px] text-slate-400">{b.outline}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Auto-Plan Gate Footer */}
          <div className="mt-auto space-y-2.5 border-t border-slate-800 pt-4">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-400">Workspace Lifecycle Gate:</span>
              <span className="inline-flex items-center gap-1 font-bold text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {autoStatus === "active"
                  ? "🟢 Automated (Auto-feeds Execution)"
                  : autoStatus === "suspended"
                  ? "🔴 Suspended (Paused)"
                  : "🟡 Sample Mode (Manual Approve Required)"}
              </span>
            </div>
            <button
              onClick={() => handleSendCombinationToExecution("auto_plan")}
              disabled={drafting || plan.auto_plan.hooks.length === 0}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-purple-500 px-4 py-2.5 text-xs font-black text-white hover:bg-purple-400 disabled:opacity-40"
            >
              Approve Auto-Plan Combo → Step 3: Execution <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
