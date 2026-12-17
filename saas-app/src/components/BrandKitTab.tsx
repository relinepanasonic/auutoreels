"use client";

import React, { useState } from "react";
import { Palette, Save, Smartphone, Sparkles, UserRound, Layers, Cpu } from "lucide-react";
import { BrandKitJson, ClientRow, STYLE_PRESETS, StylePresetId } from "@/lib/studio-types";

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
      {/* 5 Complete Character + World Video Concepts */}
      <section className="rounded-2xl border border-slate-800 bg-[#0D1524] p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 text-base font-extrabold text-white">
              <Sparkles className="h-4 w-4 text-amber-400" />
              5 Video Concepts (Character + World + Captions — 🇮🇩 Indonesia &amp; 🌍 Global)
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Each concept defines the complete character design, background world, caption style, and render engine — not just fonts &amp; colors.
            </p>
          </div>
          <span className="rounded-full border border-emerald-500/35 bg-emerald-500/10 px-3 py-1 text-[11px] font-bold text-emerald-300">
            Selected: Concept #{activePreset.conceptNumber}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-5">
          {STYLE_PRESETS.map((preset) => {
            const selected = stylePreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => setStylePreset(preset.id)}
                className={`flex flex-col justify-between rounded-xl border p-4 text-left transition ${
                  selected
                    ? "border-emerald-400 bg-emerald-500/10 ring-1 ring-emerald-400/50"
                    : "border-slate-800 bg-slate-900/60 hover:border-slate-700"
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="rounded bg-amber-500/15 px-2 py-0.5 text-[9px] font-black tracking-wider text-amber-300">
                      {preset.tag}
                    </span>
                    <span className="text-[10px] font-bold text-slate-300">{preset.markets}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xl">{preset.previewEmoji}</span>
                    <div className="text-xs font-extrabold leading-snug text-white">
                      {preset.name}
                    </div>
                  </div>

                  <div className="space-y-1.5 border-t border-slate-800/80 pt-2 text-[10px] leading-relaxed">
                    <div className="text-slate-300">
                      <span className="font-bold text-emerald-300">Character:</span> {preset.characterSpec}
                    </div>
                    <div className="text-slate-400">
                      <span className="font-bold text-sky-300">World:</span> {preset.worldSpec}
                    </div>
                    <div className="text-amber-300/90">
                      <span className="font-bold">Ref:</span> {preset.references}
                    </div>
                  </div>
                </div>

                <div className="mt-3 border-t border-slate-800 pt-2 text-[9px] font-bold uppercase tracking-wider text-slate-500">
                  Engine: <span className="text-slate-300">{preset.engineMode}</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Brand Details & Audio Engine */}
        <div className="space-y-4 rounded-2xl border border-slate-800 bg-[#0D1524] p-6 lg:col-span-7">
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
            {saving ? "Saving Concept..." : "Save Video Concept & Brand Kit"}
          </button>
        </div>

        {/* Right: Live 9:16 Character + Caption Preview */}
        <div className="flex flex-col items-center rounded-2xl border border-slate-800 bg-[#0D1524] p-6 lg:col-span-5">
          <div className="mb-3 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-400">
            <Smartphone className="h-4 w-4 text-emerald-400" />
            9:16 Concept Preview — #{activePreset.conceptNumber}
          </div>

          <div
            className="relative flex aspect-[9/16] w-64 flex-col justify-between overflow-hidden rounded-[28px] border-4 border-slate-700 p-4 shadow-2xl transition-colors"
            style={{ backgroundColor: activePreset.previewBg }}
          >
            {/* Top Bar */}
            <div className="mt-1 flex items-center justify-between gap-1">
              <span
                className="rounded px-2 py-0.5 text-[7px] font-black tracking-wider"
                style={{
                  backgroundColor: activePreset.previewCard,
                  color: activePreset.previewText,
                  borderLeft: `3px solid ${primary}`,
                }}
              >
                CONCEPT #{activePreset.conceptNumber}
              </span>
              <span
                className="rounded-full px-2 py-0.5 text-[7px] font-black"
                style={{
                  border: `1px solid ${gold}`,
                  color: activePreset.previewText,
                  backgroundColor: activePreset.previewCard,
                }}
              >
                ▲ {handle.replace(/^@/, "").toUpperCase()}
              </span>
            </div>

            {/* Concept-Specific Character & Layout Preview */}
            {activePreset.captionStyle === "ink-top" ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-4 py-4 text-center">
                <p className="font-serif text-xs font-bold leading-snug text-stone-900">
                  “In the forest, a Little Fire Fox learns why setting yourself on fire never warms the ungrateful...”
                </p>
                <div className="flex h-28 w-28 items-center justify-center rounded-full border-2 border-dashed border-amber-700/50 bg-amber-100/70 text-5xl">
                  🦊
                </div>
                <span className="text-[9px] font-semibold italic text-stone-600">
                  Hand-drawn ink &amp; watercolor fable
                </span>
              </div>
            ) : activePreset.captionStyle === "yellow-stroke" ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-3 py-4 text-center">
                <div className="flex h-28 w-28 items-center justify-center rounded-full border-4 border-slate-950 bg-white text-5xl shadow-xl">
                  😤
                </div>
                <div
                  className="text-sm font-black leading-tight text-yellow-300"
                  style={{ textShadow: "2px 2px 0 #000, -2px -2px 0 #000, 2px -2px 0 #000, -2px 2px 0 #000" }}
                >
                  47 SAMURAI PURA-PURA JADI PEMABUK 2 TAHUN!
                </div>
                <span className="text-[9px] text-amber-200/80">
                  Round-head costumed stickman + painted scene
                </span>
              </div>
            ) : (
              <div
                className="rounded-2xl p-4 text-center shadow-xl"
                style={{
                  border: `1.5px solid ${gold}`,
                  backgroundColor: activePreset.previewCard,
                }}
              >
                <div className="mb-1.5 text-4xl">{activePreset.previewEmoji}</div>
                <div className="text-[8px] font-extrabold uppercase tracking-widest" style={{ color: gold }}>
                  {activePreset.tag}
                </div>
                <div className="mt-1 text-xs font-black leading-tight" style={{ color: activePreset.previewText }}>
                  GIMANA CARA KERJA
                </div>
                <div className="text-xs font-black leading-tight" style={{ color: gold }}>
                  BISNIS VIRAL INI?
                </div>
              </div>
            )}

            {/* Bottom Caption / CTA */}
            <div className="space-y-2 text-center">
              <div
                className="rounded-full px-3 py-1.5 text-[8px] font-black tracking-wider text-slate-950"
                style={{ background: `linear-gradient(90deg, ${gold}, #FDE047)` }}
              >
                {defaultCta}
              </div>
            </div>
          </div>

          {/* Concept Architecture Breakdown */}
          <div className="mt-4 w-full space-y-2 rounded-xl border border-slate-800 bg-slate-900/70 p-3.5 text-[11px]">
            <div className="flex items-start gap-2 text-slate-300">
              <UserRound className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
              <span><strong>Character:</strong> {activePreset.characterSpec}</span>
            </div>
            <div className="flex items-start gap-2 text-slate-300">
              <Layers className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
              <span><strong>Captions:</strong> {activePreset.captionSpec}</span>
            </div>
            <div className="flex items-start gap-2 text-slate-300">
              <Cpu className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-400" />
              <span><strong>Pipeline:</strong> {activePreset.engineMode}</span>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}
