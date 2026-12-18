"use client";

import React, { useState } from "react";
import {
  Palette,
  Save,
  Smartphone,
  Sparkles,
  Volume2,
  VolumeX,
  CheckCircle2,
  Target,
  Users,
  Eye,
  Flame,
  Cpu,
} from "lucide-react";
import {
  BrandKitJson,
  ClientRow,
  DEFAULT_GROWTH_GOAL,
  GoalFocus,
  GrowthGoalConfig,
  STYLE_PRESETS,
  StylePresetId,
  computeGrowthBlueprint,
} from "@/lib/studio-types";

export function BrandKitTab({
  client,
  onSaved,
  onToast,
}: {
  client: ClientRow;
  onSaved: () => void;
  onToast: (msg: string) => void;
}) {
  const bk = client.brand_kit || {};
  const [name, setName] = useState(client.name);
  const [handle, setHandle] = useState(client.handle);
  const [niche, setNiche] = useState(client.niche);
  const [pillarsText, setPillarsText] = useState((client.pillars || []).join(", "));
  const [stylePreset, setStylePreset] = useState<StylePresetId>(
    (STYLE_PRESETS.some((p) => p.id === bk.stylePreset)
      ? bk.stylePreset
      : "dark-studio") as StylePresetId
  );
  const [styleNotes, setStyleNotes] = useState(bk.styleNotes || "");
  const [primary, setPrimary] = useState(bk.colors?.primary || "#10B981");
  const [gold, setGold] = useState(bk.colors?.gold || "#F5B82E");
  const [accent, setAccent] = useState(bk.colors?.accent || "#F97316");
  const [voice, setVoice] = useState(bk.audio?.voice || "id-ID-ArdiNeural");
  const [defaultRate, setDefaultRate] = useState(bk.audio?.defaultRate || "+12%");
  const [bgmBpm, setBgmBpm] = useState(bk.audio?.bgmBpm || 122);
  const [useHostOutro, setUseHostOutro] = useState(Boolean(bk.hostVideo));
  const [defaultCta, setDefaultCta] = useState(
    bk.defaultCta || `FOLLOW ${client.handle.toUpperCase()}`
  );
  const [saving, setSaving] = useState(false);
  const [muted, setMuted] = useState(true);

  const initialGoal: GrowthGoalConfig = {
    ...DEFAULT_GROWTH_GOAL,
    ...(bk.growthGoal || {}),
  };
  const [goalFocus, setGoalFocus] = useState<GoalFocus>(initialGoal.focus);
  const [targetFollowers, setTargetFollowers] = useState<number>(initialGoal.targetFollowers);
  const [targetViews, setTargetViews] = useState<number>(initialGoal.targetViews);
  const [timeframeDays, setTimeframeDays] = useState<number>(initialGoal.timeframeDays);
  const [currentFollowers, setCurrentFollowers] = useState<number>(initialGoal.currentFollowers || 0);

  const liveGoal: GrowthGoalConfig = {
    focus: goalFocus,
    targetFollowers,
    targetViews,
    timeframeDays,
    currentFollowers,
  };
  const blueprint = computeGrowthBlueprint(liveGoal);

  const activePreset = STYLE_PRESETS.find((p) => p.id === stylePreset) || STYLE_PRESETS[0];

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const pillars = pillarsText
        .split(",")
        .map((p) => p.trim())
        .filter(Boolean);

      const nextBrandKit: BrandKitJson = {
        ...(client.brand_kit || {}),
        clientId: client.client_slug,
        name,
        handle,
        watermarkText: handle.replace(/^@/, "").toUpperCase(),
        stylePreset,
        styleNotes: styleNotes.trim(),
        growthGoal: liveGoal,
        colors: {
          bgDark: activePreset.previewBg,
          primary,
          primaryLight: "#34D399",
          gold,
          goldLight: "#FDE047",
          accent,
          danger: "#EF4444",
          info: "#38BDF8",
        },
        hostVideo: useHostOutro ? "3d/host_medium.mp4" : "",
        audio: {
          ttsProvider: "edge",
          voice,
          defaultRate,
          bgmBpm: Number(bgmBpm) || 122,
          bgmVolume: 0.24,
        },
        defaultCta,
      };

      const res = await fetch(`/api/clients/${client.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, handle, niche, pillars, brand_kit: nextBrandKit }),
      });
      const data = await res.json();
      if (!res.ok) {
        onToast(`Save error: ${data.error}`);
      } else {
        onToast(`Saved "${activePreset.name}" for ${name}! Next script & render uses this Character + World concept.`);
        onSaved();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {/* STEP 0: GROWTH GOALS (FOLLOWERS / VIEWS) + LIVE AI BLUEPRINT */}
      <section className="rounded-2xl border border-slate-800 bg-[#0D1524] p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 text-base font-extrabold text-white">
              <Target className="h-4 w-4 text-emerald-400" />
              Step 0 — Growth Goal &amp; AI Blueprint
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              Tentukan target Follower dan/atau Views — AI di Step 1 &amp; Step 3 otomatis menyesuaikan strategi Hook, Series, dan CTA.
            </p>
          </div>
          <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${blueprint.badgeColor}`}>
            <Cpu className="h-3.5 w-3.5" />
            {blueprint.strategyMode}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left: Goal Controls */}
          <div className="space-y-4 lg:col-span-6">
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Pilih Fokus Goal
              </label>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {[
                  { id: "followers" as GoalFocus, label: "Followers", icon: Users },
                  { id: "views" as GoalFocus, label: "Views", icon: Eye },
                  { id: "both" as GoalFocus, label: "Keduanya", icon: Flame },
                ].map((opt) => {
                  const active = goalFocus === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setGoalFocus(opt.id)}
                      className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                        active
                          ? "border-emerald-400 bg-emerald-500/15 text-emerald-200 ring-1 ring-emerald-400/40"
                          : "border-slate-800 bg-slate-900/60 text-slate-400 hover:border-slate-700 hover:text-white"
                      }`}
                    >
                      <opt.icon className="h-3.5 w-3.5" />
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {(goalFocus === "followers" || goalFocus === "both") && (
              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-bold text-emerald-300">Target Followers</label>
                  <div className="flex gap-1.5">
                    {[10000, 50000, 100000].map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => setTargetFollowers(v)}
                        className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                          targetFollowers === v
                            ? "bg-emerald-500 text-slate-950"
                            : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                        }`}
                      >
                        {v / 1000}K
                      </button>
                    ))}
                  </div>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min={100}
                    step={1000}
                    value={targetFollowers}
                    onChange={(e) => setTargetFollowers(Number(e.target.value) || 0)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm font-bold text-white outline-none"
                  />
                  <input
                    type="number"
                    min={0}
                    value={currentFollowers}
                    onChange={(e) => setCurrentFollowers(Number(e.target.value) || 0)}
                    placeholder="Followers saat ini"
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-300 outline-none"
                  />
                </div>
                <div className="mt-1 flex justify-between text-[10px] text-slate-500">
                  <span>Target akhir</span>
                  <span>Followers saat ini (opsional)</span>
                </div>
              </div>
            )}

            {(goalFocus === "views" || goalFocus === "both") && (
              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-bold text-sky-300">Target Total Views</label>
                  <div className="flex gap-1.5">
                    {[500000, 1000000, 5000000].map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => setTargetViews(v)}
                        className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                          targetViews === v
                            ? "bg-sky-400 text-slate-950"
                            : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                        }`}
                      >
                        {v >= 1000000 ? `${v / 1000000}M` : `${v / 1000}K`}
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  type="number"
                  min={10000}
                  step={100000}
                  value={targetViews}
                  onChange={(e) => setTargetViews(Number(e.target.value) || 0)}
                  className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm font-bold text-white outline-none"
                />
              </div>
            )}

            <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/60 px-3.5 py-2.5">
              <span className="text-xs font-bold text-slate-300">Target Waktu</span>
              <div className="flex gap-1.5">
                {[30, 60, 90].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setTimeframeDays(d)}
                    className={`rounded-lg px-3 py-1 text-xs font-bold ${
                      timeframeDays === d
                        ? "bg-amber-400 text-slate-950"
                        : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                    }`}
                  >
                    {d} Hari
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Live Reverse-Engineered AI Growth Blueprint */}
          <div className="flex flex-col justify-between rounded-xl border border-emerald-500/25 bg-slate-950/80 p-4 lg:col-span-6">
            <div>
              <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-400">
                Reverse-Engineered AI Plan ({timeframeDays} Hari)
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2.5">
                <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5">
                  <div className="text-[10px] font-semibold text-slate-400">Jadwal Posting</div>
                  <div className="mt-0.5 text-base font-black text-white">
                    {blueprint.recommendedPostsPerWeek}× / minggu
                  </div>
                  <div className="text-[10px] text-slate-500">~{blueprint.totalPlannedReels} Reels total</div>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5">
                  <div className="text-[10px] font-semibold text-slate-400">Target Views/Reel</div>
                  <div className="mt-0.5 text-base font-black text-amber-300">
                    {blueprint.targetAvgViewsPerReel.toLocaleString()}
                  </div>
                  <div className="text-[10px] text-slate-500">atau {blueprint.breakoutReelsNeeded} video viral</div>
                </div>
              </div>

              <div className="mt-3 space-y-1.5">
                <div className="text-[11px] font-bold text-slate-300">
                  Taktik AI yang otomatis aktif di Step 1:
                </div>
                {blueprint.aiTactics.map((t, i) => (
                  <div key={i} className="flex items-start gap-2 text-[11px] leading-relaxed text-slate-300">
                    <span className="mt-0.5 text-emerald-400">✦</span>
                    <span>{t}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-3 border-t border-slate-800 pt-2.5 text-[10px] text-slate-400">
              Benchmark: <strong className="text-slate-200">{blueprint.conversionTarget}</strong> • Klik <strong>Simpan</strong> di bawah agar AI Step 1 memakai goal ini.
            </div>
          </div>
        </div>
      </section>

      {/* 5 Video Concepts (Left: Compact Picker Buttons | Right: Live 9:16 Phone Preview) */}
      <section className="rounded-2xl border border-slate-800 bg-[#0D1524] p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 text-base font-extrabold text-white">
              <Sparkles className="h-4 w-4 text-amber-400" />
              Pilih Gaya Video
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              Klik salah satu gaya di kiri untuk langsung menonton contohnya di kanan.
            </p>
          </div>
          <span className="rounded-full border border-emerald-500/35 bg-emerald-500/10 px-3 py-1 text-xs font-bold text-emerald-300">
            Dipilih: {activePreset.previewEmoji} {activePreset.name}
          </span>
        </div>

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_300px]">
          {/* Left: Clean Simplified Concept Buttons */}
          <div className="space-y-2.5">
            {STYLE_PRESETS.map((preset) => {
              const selected = stylePreset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setStylePreset(preset.id)}
                  className={`flex w-full items-center justify-between gap-4 rounded-xl border px-4 py-3.5 text-left transition ${
                    selected
                      ? "border-emerald-400 bg-emerald-500/12 ring-1 ring-emerald-400/50"
                      : "border-slate-800 bg-slate-900/60 hover:border-slate-700 hover:bg-slate-900"
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-800/90 text-2xl">
                      {preset.previewEmoji}
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-extrabold text-white">{preset.name}</span>
                        <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                          {preset.tag}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-400">{preset.bestFor}</p>
                    </div>
                  </div>
                  {selected && (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Right: Live 9:16 Phone Sample right beside the chosen buttons */}
          <div className="flex flex-col items-center rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
            <div className="mb-3 flex w-full items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-300">
                <Smartphone className="h-3.5 w-3.5 text-emerald-400" />
                {activePreset.name}
              </div>
              <button
                type="button"
                onClick={() => setMuted(!muted)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-bold text-slate-200 hover:bg-slate-800"
              >
                {muted ? (
                  <VolumeX className="h-3.5 w-3.5 text-slate-400" />
                ) : (
                  <Volume2 className="h-3.5 w-3.5 text-emerald-400" />
                )}
                {muted ? "Unmute" : "Sound ON"}
              </button>
            </div>

            <div className="relative aspect-[9/16] w-60 overflow-hidden rounded-[26px] border-4 border-slate-700 bg-black shadow-2xl">
              <video
                key={activePreset.sampleVideo}
                src={activePreset.sampleVideo}
                autoPlay
                loop
                muted={muted}
                playsInline
                controls
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Brand Details & Audio Engine */}
      <div className="space-y-4 rounded-2xl border border-slate-800 bg-[#0D1524] p-6">
          <div className="flex items-center gap-2 text-base font-extrabold text-white">
            <Palette className="h-4 w-4 text-amber-400" />
            Workspace Brand Kit &amp; Character Notes — {client.client_slug}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-slate-400">Brand Name</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-sm text-white outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-400">Social Handle</label>
              <input
                value={handle}
                onChange={(e) => setHandle(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-sm text-white outline-none"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-400">Niche / Positioning</label>
            <input
              value={niche}
              onChange={(e) => setNiche(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-sm text-white outline-none"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-400">Content Pillars (comma separated)</label>
            <input
              value={pillarsText}
              onChange={(e) => setPillarsText(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-sm text-white outline-none"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-400">
              Character &amp; Story Direction Notes (Sent to Claude + Scene Generator)
            </label>
            <textarea
              rows={2}
              value={styleNotes}
              onChange={(e) => setStyleNotes(e.target.value)}
              placeholder="e.g. Character wears Indonesian batik hoodie, dramatic cliffhanger hook, relatable UMKM story..."
              className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-sm text-white outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[
              ["Primary", primary, setPrimary],
              ["Gold Highlight", gold, setGold],
              ["Accent / Alert", accent, setAccent],
            ].map(([label, val, setter]) => (
              <div
                key={String(label)}
                className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-2"
              >
                <span className="text-[11px] font-semibold text-slate-300">{String(label)}</span>
                <input
                  type="color"
                  value={String(val)}
                  onChange={(e) => (setter as (v: string) => void)(e.target.value)}
                  className="h-6 w-8 cursor-pointer rounded border-0 bg-transparent"
                />
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="text-xs font-semibold text-slate-400">Voiceover (+0Hz Clean)</label>
              <select
                value={voice}
                onChange={(e) => setVoice(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white outline-none"
              >
                <option value="id-ID-ArdiNeural">Ardi (Indonesian Male)</option>
                <option value="id-ID-GadisNeural">Gadis (Indonesian Female)</option>
                <option value="en-US-AndrewNeural">Andrew (English Global)</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-400">Voice Pace</label>
              <select
                value={defaultRate}
                onChange={(e) => setDefaultRate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white outline-none"
              >
                <option value="+6%">+6% (Calm)</option>
                <option value="+12%">+12% (Recommended)</option>
                <option value="+16%">+16% (Fast)</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-400">BGM Tempo (BPM)</label>
              <input
                type="number"
                value={bgmBpm}
                onChange={(e) => setBgmBpm(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white outline-none"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-400">Outro CTA Pill</label>
            <input
              value={defaultCta}
              onChange={(e) => setDefaultCta(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-sm text-white outline-none"
            />
          </div>

          {stylePreset === "dark-studio" && (
            <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-800 bg-slate-900/60 p-3.5">
              <input
                type="checkbox"
                checked={useHostOutro}
                onChange={(e) => setUseHostOutro(e.target.checked)}
                className="h-4 w-4 accent-emerald-500"
              />
              <div>
                <div className="text-sm font-bold text-white">Include 3D Male Prof Outro Sign-Off</div>
                <div className="text-xs text-slate-400">
                  Uncheck for 100% faceless motion-graphics Reels.
                </div>
              </div>
            </label>
          )}

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {saving ? "Saving..." : `Simpan Gaya "${activePreset.name}" & Brand Kit`}
          </button>
      </div>
    </form>
  );
}
