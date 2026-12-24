"use client";

import React, { useState } from "react";
import { Sparkles, Send, Trash2, Loader2, Home, Lock, Film, Image as ImageIcon, Layers, Smartphone, ShieldCheck } from "lucide-react";
import { ClientRow, ContentCostBreakdown, EpisodeRow, InfluencerPostData, QcReportData, formatDateID, formatRupiah } from "@/lib/studio-types";

const LIFESTYLE_PRESETS = [
  {
    id: "home-morning",
    emoji: "🏠",
    label: "Smart Home & White Bedroom",
    useHome: true,
    theme: "Morning wake-up, iced matcha & skincare routine inside her white luxury smart-home bedroom & marble vanity",
  },
  {
    id: "gadget-unboxing",
    emoji: "📱",
    label: "Newest Gadget Unboxing",
    useHome: true,
    theme: "Unboxing the latest flagship smartphone & luxury tech electronics at her white travertine smart-home studio desk",
  },
  {
    id: "gala-catwalk",
    emoji: "✨",
    label: "Fashion Catwalk & Gala",
    useHome: false,
    theme: "Front-row luxury fashion runway catwalk & black-tie red carpet gala evening in couture gown",
  },
  {
    id: "fine-dining",
    emoji: "🥂",
    label: "High-End Resto & Cafe",
    useHome: false,
    theme: "Chic afternoon coffee at a high-end luxury cafe & Michelin candlelit fine-dining dinner",
  },
  {
    id: "yacht-firstclass",
    emoji: "🛥️",
    label: "Yacht & First-Class Flight",
    useHome: false,
    theme: "Golden hour sunset aboard a private luxury yacht & international first-class flight suite abroad",
  },
  {
    id: "padel-hyrox",
    emoji: "🎾",
    label: "Padel, Gym & Hyrox",
    useHome: false,
    theme: "Upscale sunlit padel tennis match, private luxury gym & Hyrox endurance training in chic activewear",
  },
];

export function InfluencerLifestyleStudio({
  client,
  episodes,
  publishingId,
  onPublishNow,
  onDelete,
  onReload,
  onToast,
}: {
  client: ClientRow;
  episodes: EpisodeRow[];
  publishingId: string | null;
  onPublishNow: (epId: string) => void;
  onDelete: (epId: string) => void;
  onReload: () => void;
  onToast: (msg: string) => void;
}) {
  const [format, setFormat] = useState<"story" | "feed" | "carousel" | "reel">("feed");
  const [reelStyle, setReelStyle] = useState<"luxury-cinematic" | "talking-ugc">("luxury-cinematic");
  const [videoEngine, setVideoEngine] = useState<"kling-2.6-pro" | "veo31-lite">("kling-2.6-pro");
  const [selectedPreset, setSelectedPreset] = useState(LIFESTYLE_PRESETS[0]);
  const [customIdea, setCustomIdea] = useState("");
  const [useHomeLocation, setUseHomeLocation] = useState(true);
  const [slideCount, setSlideCount] = useState(4);
  const [generating, setGenerating] = useState(false);

  const cc = client.brand_kit?.consistentCharacter;
  const chars = cc?.characters || [];
  const mainChar = chars.find((c) => c.role === "main") || chars[0];
  const locChar = chars.find((c) => c.role === "location");

  const infPosts = episodes.filter(
    (e) =>
      (e.episode_json as { influencer?: InfluencerPostData } | undefined)?.influencer?.mode ===
      "human-ai-influencer"
  );

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    setGenerating(true);
    try {
      const res = await fetch("/api/influencer/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId: client.id,
          format,
          reelStyle,
          videoEngine,
          theme: selectedPreset.theme,
          customIdea: customIdea.trim(),
          useHomeLocation,
          slideCount: format === "carousel" ? slideCount : 1,
          autoPublish: false,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onToast(`Generate gagal: ${data.error}`);
      } else {
        onToast(
          `✨ Sedang memproduksi ${format.toUpperCase()} "${client.name}" di Cloud (Character Lock + Room Lock aktif)! Cek progres di bawah / Step 2.`
        );
        setCustomIdea("");
        onReload();
      }
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Character + Room Lock Status Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-purple-500/35 bg-purple-500/8 px-5 py-4">
        <div className="flex flex-wrap items-center gap-3">
          {mainChar?.seedPhotoUrl || mainChar?.boardImageUrl ? (
            <img
              src={mainChar.seedPhotoUrl || mainChar.boardImageUrl}
              alt={mainChar.name}
              className="h-12 w-12 rounded-xl border border-purple-400/50 object-cover"
            />
          ) : null}
          <div>
            <div className="flex items-center gap-2 text-sm font-black text-white">
              <Lock className="h-4 w-4 text-purple-400" />
              AI Influencer Lifestyle Studio — {mainChar?.name || client.name}
            </div>
            <p className="mt-0.5 text-xs text-slate-300">
              {mainChar?.boardImageUrl
                ? "✅ Character Board terkunci"
                : "⚠️ Belum ada Character Board di Step 0"}{" "}
              •{" "}
              {locChar?.boardImageUrl
                ? "🏠 Smart-Home White Bedroom terkunci"
                : "Tambahkan Room Board di Step 0 untuk lokasi rumah konsisten"}
            </p>
          </div>
        </div>
        <span className="rounded-full border border-emerald-500/35 bg-emerald-500/10 px-3 py-1 text-[11px] font-bold text-emerald-300">
          Auto Cadence: Random 1–3 Post + 3–5 Story / hari
        </span>
      </div>

      {/* Generator Form */}
      <form
        onSubmit={handleGenerate}
        className="space-y-4 rounded-2xl border border-slate-800 bg-[#0D1524] p-5"
      >
        <div>
          <label className="text-xs font-bold uppercase tracking-wider text-slate-400">
            1. Pilih Format Konten
          </label>
          <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {[
              { id: "story" as const, label: "IG Story (9:16)", sub: "~Rp850 • Foto + QC", icon: Smartphone },
              { id: "feed" as const, label: "IG Feed (4:5)", sub: "~Rp850 • Foto + QC", icon: ImageIcon },
              { id: "carousel" as const, label: "Carousel (4:5)", sub: "~Rp3,100 • 4 Foto + QC", icon: Layers },
              { id: "reel" as const, label: "Reel Mini-Vlog (10s)", sub: "~Rp13,500 • Kling 2.6 + VO", icon: Film },
            ].map((opt) => {
              const active = format === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFormat(opt.id)}
                  className={`flex flex-col items-start rounded-xl border p-3 text-left transition ${
                    active
                      ? "border-purple-400 bg-purple-500/15 ring-1 ring-purple-400/50"
                      : "border-slate-800 bg-slate-900/60 hover:border-slate-700"
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs font-extrabold text-white">
                    <opt.icon className="h-3.5 w-3.5 text-purple-300" />
                    {opt.label}
                  </div>
                  <div className="mt-0.5 text-[10px] text-slate-400">{opt.sub}</div>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="text-xs font-bold uppercase tracking-wider text-slate-400">
            2. Pilih Tema Lifestyle Harian
          </label>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {LIFESTYLE_PRESETS.map((p) => {
              const active = selectedPreset.id === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setSelectedPreset(p);
                    setUseHomeLocation(p.useHome);
                  }}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-bold transition ${
                    active
                      ? "border-emerald-400 bg-emerald-500/15 text-emerald-200"
                      : "border-slate-800 bg-slate-900/60 text-slate-300 hover:border-slate-700"
                  }`}
                >
                  <span className="text-base">{p.emoji}</span>
                  <span className="truncate">{p.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="md:col-span-8">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-400">
              3. Detail Tambahan / Outfit / Produk Unboxing (Opsional)
            </label>
            <input
              value={customIdea}
              onChange={(e) => setCustomIdea(e.target.value)}
              placeholder="Cth: Unboxing iPhone terbaru di meja rias putih, atau pakai dress putih di sunset yacht Bali..."
              className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-xs text-white outline-none focus:border-purple-400"
            />
          </div>
          <div className="flex flex-col justify-end gap-2 md:col-span-4">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-xs font-bold text-slate-200">
              <input
                type="checkbox"
                checked={useHomeLocation}
                onChange={(e) => setUseHomeLocation(e.target.checked)}
                className="h-3.5 w-3.5 accent-purple-500"
              />
              <Home className="h-3.5 w-3.5 text-purple-300" />
              Kunci Ruangan Rumah Putih
            </label>
          </div>
        </div>

        {format === "reel" && (
          <div className="space-y-2 rounded-xl border border-purple-500/25 bg-purple-500/5 px-3.5 py-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-slate-300">Gaya Reel:</span>
              <button
                type="button"
                onClick={() => setReelStyle("luxury-cinematic")}
                className={`rounded-lg px-3 py-1 text-xs font-extrabold transition ${
                  reelStyle === "luxury-cinematic"
                    ? "bg-purple-500 text-slate-950"
                    : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                }`}
              >
                ✨ Mini-Vlog Aktivitas + Voiceover Jakarta (Warm-Up)
              </button>
              <button
                type="button"
                onClick={() => setReelStyle("talking-ugc")}
                className={`rounded-lg px-3 py-1 text-xs font-bold transition ${
                  reelStyle === "talking-ugc"
                    ? "bg-amber-400 text-slate-950"
                    : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                }`}
              >
                🗣️ Talking / Unboxing (Sponsor)
              </button>
            </div>
            {reelStyle === "luxury-cinematic" && (
              <div className="flex flex-wrap items-center gap-2 border-t border-purple-500/15 pt-2">
                <span className="text-xs font-bold text-slate-400">Video Engine:</span>
                <button
                  type="button"
                  onClick={() => setVideoEngine("kling-2.6-pro")}
                  className={`rounded-lg px-3 py-1 text-[11px] font-extrabold transition ${
                    videoEngine === "kling-2.6-pro"
                      ? "bg-emerald-500 text-slate-950"
                      : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                  }`}
                >
                  🎥 Kling 2.6 Pro (2×5s • Fisik Paling Manusiawi)
                </button>
                <button
                  type="button"
                  onClick={() => setVideoEngine("veo31-lite")}
                  className={`rounded-lg px-3 py-1 text-[11px] font-bold transition ${
                    videoEngine === "veo31-lite"
                      ? "bg-sky-400 text-slate-950"
                      : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                  }`}
                >
                  ⚡ Veo 3.1 Lite (8s • Hemat)
                </button>
              </div>
            )}
          </div>
        )}

        {format === "carousel" && (
          <div className="flex items-center gap-3">
            <span className="text-xs font-bold text-slate-300">Jumlah Foto Carousel:</span>
            {[3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setSlideCount(n)}
                className={`rounded-lg px-3 py-1 text-xs font-bold ${
                  slideCount === n
                    ? "bg-purple-500 text-slate-950"
                    : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                }`}
              >
                {n} Foto
              </button>
            ))}
          </div>
        )}

        <button
          type="submit"
          disabled={generating}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-500 to-emerald-500 px-5 py-3 text-sm font-black text-slate-950 transition hover:opacity-95 disabled:opacity-60"
        >
          {generating ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Sparkles className="h-4 w-4" />
          )}
          {generating
            ? "Mengirim ke Cloud Worker..."
            : `Generate ${format.toUpperCase()} — ${selectedPreset.label}`}
        </button>
      </form>

      {/* Produced Influencer Gallery */}
      {infPosts.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-extrabold text-white">
            Konten AI Influencer ({infPosts.length})
          </h3>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {infPosts.map((ep) => {
              const epJson = (ep.episode_json || {}) as {
                influencer?: InfluencerPostData;
                qcReport?: QcReportData;
                costBreakdown?: ContentCostBreakdown;
              };
              const inf = epJson.influencer;
              const qc = epJson.qcReport;
              const cost = epJson.costBreakdown;
              const imgs = inf?.imageUrls || [];
              return (
                <div
                  key={ep.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-[#0D1524] p-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded bg-purple-500/20 px-2 py-0.5 text-[10px] font-bold text-purple-200">
                        {ep.pillar}
                      </span>
                      <span
                        className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                          ep.status === "published"
                            ? "bg-purple-500/20 text-purple-300"
                            : ep.status === "ready"
                            ? "bg-emerald-500/20 text-emerald-300"
                            : ep.status === "rendering"
                            ? "bg-amber-500/20 text-amber-300"
                            : "bg-red-500/20 text-red-300"
                        }`}
                      >
                        {ep.status}
                      </span>
                    </div>
                    <div className="mt-2 text-sm font-bold text-white">{ep.title}</div>
                    <div className="mt-0.5 text-[11px] text-slate-400">
                      {formatDateID(ep.created_at)}
                    </div>

                    {qc && (
                      <div
                        className={`mt-2 inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[10px] font-bold ${
                          qc.passed
                            ? qc.totalRetries > 0
                              ? "border-sky-500/35 bg-sky-500/10 text-sky-200"
                              : "border-emerald-500/35 bg-emerald-500/10 text-emerald-200"
                            : "border-amber-500/40 bg-amber-500/10 text-amber-200"
                        }`}
                      >
                        <ShieldCheck className="h-3.5 w-3.5" />
                        {qc.summary}
                      </div>
                    )}

                    {cost && cost.totalIdr > 0 && (
                      <div className="mt-2 rounded-lg border border-amber-500/25 bg-amber-500/8 px-2.5 py-1.5 text-[10px]">
                        <div className="flex items-center justify-between font-extrabold text-amber-200">
                          <span>💰 Biaya AI Konten Ini</span>
                          <span>{formatRupiah(cost.totalIdr)}</span>
                        </div>
                        {cost.detailLine && (
                          <div className="mt-0.5 text-[9px] text-amber-200/75">
                            {cost.detailLine}
                          </div>
                        )}
                      </div>
                    )}

                    {ep.video_url ? (
                      <video
                        src={ep.video_url}
                        controls
                        playsInline
                        className="mt-3 aspect-[9/16] max-h-72 w-full rounded-xl bg-black object-cover"
                      />
                    ) : imgs.length > 0 ? (
                      <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
                        {imgs.map((url, i) => (
                          <a key={i} href={url} target="_blank" rel="noreferrer" className="shrink-0">
                            <img
                              src={url}
                              alt={`Shot ${i + 1}`}
                              className="h-56 w-auto rounded-xl border border-slate-700 object-cover"
                            />
                          </a>
                        ))}
                      </div>
                    ) : ep.status === "rendering" ? (
                      <div className="mt-3 flex h-40 items-center justify-center rounded-xl border border-amber-500/30 bg-amber-500/5 text-xs font-bold text-amber-300">
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Generating di Cloud...
                      </div>
                    ) : null}

                    {ep.error_message && (
                      <div className="mt-2 rounded-lg bg-red-500/10 p-2 text-[10px] text-red-300">
                        {ep.error_message}
                      </div>
                    )}
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-800 pt-3">
                    {ep.status === "ready" && (
                      <button
                        type="button"
                        disabled={publishingId === ep.id}
                        onClick={() => onPublishNow(ep.id)}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-purple-500 px-3 py-2 text-xs font-extrabold text-white hover:bg-purple-400 disabled:opacity-60"
                      >
                        <Send className="h-3.5 w-3.5" />
                        {publishingId === ep.id ? "Publishing..." : "Publish ke IG"}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onDelete(ep.id)}
                      className="rounded-xl border border-slate-700 p-2 text-slate-400 hover:border-red-500/50 hover:text-red-300"
                      title="Hapus"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
