"use client";

import React, { useState } from "react";
import { Palette, Save, Smartphone, Sparkles } from "lucide-react";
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
  const [stylePreset, setStylePreset] = useState<StylePresetId>(bk.stylePreset || "dark-studio");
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
        onToast(`Saved "${activePreset.name}" Brand Kit for ${name}! Next Cloud Render uses this style.`);
        onSaved();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {/* 5 Proven High-View YouTube Shorts Style Presets */}
      <section className="rounded-2xl border border-slate-800 bg-[#0D1524] p-6">
        <div className="flex items-center gap-2 text-base font-extrabold text-white">
          <Sparkles className="h-4 w-4 text-amber-400" />
          Visual Style Preset (Proven High-Retention YouTube Shorts &amp; Reels — 🇮🇩 ID &amp; 🌍 Global)
        </div>
        <p className="mt-1 text-xs text-slate-400">
          Pick a visual theme for this workspace. The 9:16 preview and Cloud Render engine automatically adapt!
        </p>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-5">
          {STYLE_PRESETS.map((preset) => {
            const selected = stylePreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => setStylePreset(preset.id)}
                className={`flex flex-col justify-between rounded-xl border p-3.5 text-left transition ${
                  selected
                    ? "border-emerald-400 bg-emerald-500/10 ring-1 ring-emerald-400/50"
                    : "border-slate-800 bg-slate-900/60 hover:border-slate-700"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="h-5 w-5 shrink-0 rounded-md border border-slate-600"
                      style={{
                        backgroundColor: preset.previewBg,
                        boxShadow: preset.comicShadow ? "2px 2px 0 #0F172A" : undefined,
                      }}
                    />
                    <span className="text-[10px] font-bold text-amber-300">{preset.markets}</span>
                  </div>
                  <div className="mt-2.5 text-xs font-extrabold text-white">{preset.name}</div>
                  <div className="mt-1 text-[10px] text-emerald-300/90">Ref: {preset.references}</div>
                  <p className="mt-1.5 text-[10px] leading-relaxed text-slate-400">{preset.bestFor}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 rounded-2xl border border-slate-800 bg-[#0D1524] p-6 lg:col-span-7">
          <div className="flex items-center gap-2 text-base font-extrabold text-white">
            <Palette className="h-4 w-4 text-amber-400" />
            Brand Details &amp; Audio Engine — {client.client_slug}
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
              Custom Style / Tone Reference Notes (Optional — guides Claude scripts)
            </label>
            <input
              value={styleNotes}
              onChange={(e) => setStyleNotes(e.target.value)}
              placeholder="e.g. Casual Bahasa Indonesia, bold numbers like 'Modal 50 Juta', punchy twist ending..."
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
                <option value="id-ID-ArdiNeural">Ardi (Male — Documentary)</option>
                <option value="id-ID-GadisNeural">Gadis (Female — Clear)</option>
                <option value="en-US-AndrewNeural">Andrew (English — Global)</option>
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
                Uncheck for 100% faceless cartoon/motion-graphics Reels (white-label clients).
              </div>
            </div>
          </label>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {saving ? "Saving Brand Kit..." : "Save Brand Kit & Style"}
          </button>
        </div>

        {/* Right: Live 9:16 Vertical Phone Mockup Preview (Morphs per Style Preset!) */}
        <div className="flex flex-col items-center rounded-2xl border border-slate-800 bg-[#0D1524] p-6 lg:col-span-5">
          <div className="mb-3 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-400">
            <Smartphone className="h-4 w-4 text-emerald-400" />
            Live 9:16 Preview — {activePreset.name}
          </div>

          <div
            className="relative flex aspect-[9/16] w-64 flex-col justify-between overflow-hidden rounded-[28px] border-4 border-slate-700 p-4 shadow-2xl transition-colors"
            style={{ backgroundColor: activePreset.previewBg }}
          >
            <div className="absolute left-0 right-0 top-0 h-1 bg-slate-800/30">
              <div
                className="h-full w-2/5"
                style={{ background: `linear-gradient(90deg, ${primary}, ${gold})` }}
              />
            </div>

            <div className="mt-2 flex items-center justify-between gap-1">
              <div
                className="rounded px-2 py-0.5 text-[8px] font-black tracking-wider"
                style={{
                  borderLeft: `3px solid ${primary}`,
                  backgroundColor: activePreset.previewCard,
                  color: activePreset.previewText,
                }}
              >
                {(pillarsText.split(",")[0] || "SERIES").trim()} • EP 03
              </div>
              <div
                className="rounded-full px-2 py-0.5 text-[7px] font-black tracking-wider"
                style={{
                  border: `1.5px solid ${activePreset.comicShadow ? "#0F172A" : gold}`,
                  color: activePreset.previewText,
                  backgroundColor: activePreset.previewCard,
                }}
              >
                ▲ {handle.replace(/^@/, "").toUpperCase()}
              </div>
            </div>

            <div
              className="rounded-2xl p-4 text-center"
              style={{
                border: activePreset.comicShadow
                  ? "3px solid #0F172A"
                  : `1.5px solid ${gold}`,
                backgroundColor: activePreset.previewCard,
                boxShadow: activePreset.comicShadow ? "5px 5px 0 #0F172A" : "0 12px 24px rgba(0,0,0,0.25)",
              }}
            >
              <div
                className="mx-auto mb-2 flex h-9 w-9 items-center justify-center rounded-full text-lg font-black"
                style={{ border: `2px solid ${gold}`, color: gold }}
              >
                ?
              </div>
              <div className="text-[8px] font-extrabold uppercase tracking-widest" style={{ color: primary }}>
                CURIOSITY HOOK (0–3.5s)
              </div>
              <div className="mt-1 text-xs font-black leading-tight" style={{ color: activePreset.previewText }}>
                MODAL 50 JUTA BISA
              </div>
              <div className="text-xs font-black leading-tight" style={{ color: accent }}>
                BALIK MODAL 8 BULAN?
              </div>
            </div>

            <div className="space-y-2.5 text-center">
              <div className="inline-block rounded-lg border border-amber-400/50 bg-slate-950/90 px-3 py-1 text-[10px] font-black tracking-wide text-white">
                BELANJA <span style={{ color: gold }}>ONLINE</span>
              </div>
              <div
                className="rounded-full px-3 py-1.5 text-[8px] font-black tracking-wider text-slate-950"
                style={{
                  background: `linear-gradient(90deg, ${gold}, #FDE047)`,
                  border: activePreset.comicShadow ? "2px solid #0F172A" : undefined,
                }}
              >
                {defaultCta}
              </div>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}
