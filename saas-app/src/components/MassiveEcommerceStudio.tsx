"use client";

import React, { useEffect, useState } from "react";
import {
  Upload,
  Sparkles,
  Image as ImageIcon,
  Film,
  Send,
  RefreshCw,
  CheckCircle2,
  Lock,
  Download,
  Clapperboard,
  Plus,
  Loader2,
} from "lucide-react";
import {
  ClientRow,
  EpisodeRow,
  UgcProjectData,
  UgcVideoModelId,
  formatDateID,
} from "@/lib/studio-types";

const VIDEO_MODELS: Array<{
  id: UgcVideoModelId;
  label: string;
  estCost: string;
  desc: string;
}> = [
  {
    id: "fal-ai/kling-video/v2.6/pro/image-to-video",
    label: "Kling 2.6 Pro • 10s Native Audio (Rekomendasi)",
    estCost: "~Rp22,600 / video",
    desc: "Tepat 10 detik, gerakan tangan & produk sangat rapi + audio/lip-sync native.",
  },
  {
    id: "fal-ai/veo3.1/lite/image-to-video",
    label: "Veo 3.1 Lite • 8s Hemat (Skala Massal)",
    estCost: "~Rp6,500 / video",
    desc: "Paling hemat untuk testing puluhan variasi produk sekaligus.",
  },
  {
    id: "bytedance/seedance-2.5/image-to-video",
    label: "Seedance 2.5 • 10s Multi-Shot Native Audio",
    estCost: "~Rp48,000 / video",
    desc: "Multi-shot sinematik halus dalam 1 klip 10 detik.",
  },
  {
    id: "fal-ai/veo3.1/image-to-video",
    label: "Veo 3.1 Full • Cinema Lip-Sync",
    estCost: "~Rp52,000 / video",
    desc: "Kualitas realisme & lip-sync tertinggi untuk hero ad.",
  },
];

const TALENT_PRESETS = [
  "Wanita Indonesia berhijab pastel (usia 23–28), natural di kamar terang siang hari",
  "Wanita Indonesia muda tanpa hijab (usia 22–27), kasual rumahan cahaya jendela",
  "Pria Indonesia kasual kaos putih (usia 25–32), meja kerja / balkon apartemen cerah",
  "Ibu muda Indonesia hangat & ekspresif (usia 28–35), ruang keluarga modern",
  "Hands-Only Aesthetic (tangan mulus wanita Indonesia, fokus penuh pada kemasan & tekstur produk)",
];

function getUgcData(ep?: EpisodeRow | null): UgcProjectData | null {
  if (!ep?.episode_json) return null;
  const ugc = (ep.episode_json as { ugc?: UgcProjectData }).ugc;
  return ugc?.mode === "massive-ecommerce" ? ugc : null;
}

export function MassiveEcommerceStudio({
  client,
  episodes,
  publishingId,
  onPublishNow,
  onReload,
  onToast,
}: {
  client: ClientRow;
  episodes: EpisodeRow[];
  publishingId: string | null;
  onPublishNow: (epId: string) => void;
  onReload: () => Promise<void>;
  onToast: (msg: string) => void;
}) {
  const ugcEpisodes = episodes.filter((e) => Boolean(getUgcData(e)));
  const [selectedEpId, setSelectedEpId] = useState<string | null>(
    ugcEpisodes[0]?.id || null
  );

  // Form state
  const [productName, setProductName] = useState("");
  const [productBenefit, setProductBenefit] = useState("");
  const [productImageUrl, setProductImageUrl] = useState("");
  const [talentStyle, setTalentStyle] = useState(TALENT_PRESETS[0]);
  const [adAngle, setAdAngle] = useState<
    "talking-demo" | "multi-shot-aesthetic" | "problem-solution"
  >(
    client.brand_kit?.stylePreset === "massive-ecommerce-aesthetic"
      ? "multi-shot-aesthetic"
      : client.brand_kit?.stylePreset === "massive-ecommerce-problem"
      ? "problem-solution"
      : "talking-demo"
  );
  const [ctaText, setCtaText] = useState("Klik keranjang kuning sekarang sebelum kehabisan!");
  const [videoModel, setVideoModel] = useState<UgcVideoModelId>(
    "fal-ai/kling-video/v2.6/pro/image-to-video"
  );
  const [textToImagePrompt, setTextToImagePrompt] = useState("");
  const [imageToVideoPrompt, setImageToVideoPrompt] = useState("");

  // Action states
  const [uploading, setUploading] = useState(false);
  const [planning, setPlanning] = useState(false);
  const [generatingImg, setGeneratingImg] = useState(false);
  const [generatingVid, setGeneratingVid] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);

  const activeEp = ugcEpisodes.find((e) => e.id === selectedEpId) || null;
  const activeUgc = getUgcData(activeEp);

  // Sync form fields when switching active UGC episode
  useEffect(() => {
    if (!activeUgc) return;
    setProductName(activeUgc.productName || "");
    setProductBenefit(activeUgc.productBenefit || "");
    setProductImageUrl(activeUgc.productImageUrl || "");
    if (activeUgc.talentStyle) setTalentStyle(activeUgc.talentStyle);
    if (activeUgc.adAngle) setAdAngle(activeUgc.adAngle);
    if (activeUgc.ctaText) setCtaText(activeUgc.ctaText);
    if (activeUgc.videoModel) setVideoModel(activeUgc.videoModel);
    setTextToImagePrompt(activeUgc.storyboard?.textToImagePrompt || "");
    setImageToVideoPrompt(activeUgc.storyboard?.imageToVideoPrompt || "");
  }, [activeEp?.id]);

  // Live timer while generating image or 10s video
  useEffect(() => {
    if (!planning && !generatingImg && !generatingVid) {
      setElapsedSec(0);
      return;
    }
    const start = Date.now();
    const t = setInterval(() => {
      setElapsedSec(Math.max(1, Math.floor((Date.now() - start) / 1000)));
    }, 1000);
    return () => clearInterval(t);
  }, [planning, generatingImg, generatingVid]);

  function startNewVideo() {
    setSelectedEpId(null);
    setProductName("");
    setProductBenefit("");
    setProductImageUrl("");
    setTextToImagePrompt("");
    setImageToVideoPrompt("");
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("clientSlug", client.client_slug);
      const res = await fetch("/api/ugc/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        onToast(`Upload gagal: ${data.error}`);
      } else {
        setProductImageUrl(data.imageUrl);
        onToast("Foto produk asli berhasil di-upload! Kemasan akan dipertahankan di Text-to-Image.");
      }
    } finally {
      setUploading(false);
    }
  }

  async function handleGenerateScriptAndStoryboard() {
    if (!productName.trim()) {
      onToast("Isi Nama Produk dulu ya.");
      return;
    }
    setPlanning(true);
    try {
      const res = await fetch("/api/ugc/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId: client.id,
          episodeRowId: activeEp?.id,
          productName,
          productBenefit,
          productImageUrl,
          talentStyle,
          adAngle,
          ctaText,
          videoModel,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onToast(`Script/Storyboard error: ${data.error}`);
      } else {
        const ep: EpisodeRow = data.episode;
        const ugc = getUgcData(ep);
        setSelectedEpId(ep.id);
        setTextToImagePrompt(ugc?.storyboard?.textToImagePrompt || "");
        setImageToVideoPrompt(ugc?.storyboard?.imageToVideoPrompt || "");
        onToast(
          `Stage 1 & 2 selesai! Script 10s + Storyboard 4-shot siap. Lanjut ke Stage 3 (Text-to-Image).`
        );
        await onReload();
      }
    } finally {
      setPlanning(false);
    }
  }

  async function handleGenerateAnchorImage() {
    if (!activeEp) {
      onToast("Buat Script & Storyboard (Stage 1 & 2) terlebih dahulu.");
      return;
    }
    setGeneratingImg(true);
    try {
      const res = await fetch("/api/ugc/image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          episodeId: activeEp.id,
          prompt: textToImagePrompt,
          productImageUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onToast(`Text-to-Image error: ${data.error}`);
      } else if (data.dispatched) {
        onToast(data.message || "Stage 3 berjalan di Cloud (Fal.ai). Anchor Frame akan muncul ~30 detik!");
        // Auto-poll 6 times every 8s until anchorImageUrl arrives
        for (let i = 0; i < 6; i++) {
          await new Promise((r) => setTimeout(r, 8000));
          await onReload();
        }
      } else {
        onToast("Stage 3 selesai! Cek Anchor Frame 9:16, lalu klik Generate 10s Video di Stage 4.");
        await onReload();
      }
    } finally {
      setGeneratingImg(false);
    }
  }

  async function handleGenerate10sVideo() {
    if (!activeEp) return;
    setGeneratingVid(true);
    try {
      const res = await fetch("/api/ugc/video", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          episodeId: activeEp.id,
          prompt: imageToVideoPrompt,
          videoModel,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onToast(`Image-to-Video notice: ${data.error}`);
      } else if (data.dispatched) {
        onToast(data.message || "Stage 4 berjalan di Cloud (Fal.ai). Video 10s otomatis muncul dalam ~2 menit!");
        await onReload();
      } else {
        onToast(
          `Stage 4 selesai! Video 10s Massive E-Commerce siap diputar & di-publish (Regenerate terpakai: ${data.regenCount}/${data.maxRegens}).`
        );
        await onReload();
      }
    } finally {
      setGeneratingVid(false);
    }
  }

  const maxRegens = activeUgc?.maxRegens ?? 1;
  const regenCount = activeUgc?.regenCount ?? 0;
  const hasVideo = Boolean(activeEp?.video_url || activeUgc?.videoGenerated);
  const regenLocked = hasVideo && regenCount >= maxRegens;

  return (
    <div className="space-y-5">
      {/* Header + Recent Massive E-Commerce Projects Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/30 bg-gradient-to-r from-amber-500/10 via-[#0D1524] to-emerald-500/5 p-5">
        <div>
          <div className="flex items-center gap-2 text-base font-black text-white">
            <Clapperboard className="h-5 w-5 text-amber-400" />
            Massive E-Commerce Video Studio (10s Real Human UGC)
          </div>
          <p className="mt-0.5 text-xs text-slate-300">
            Alur 4 Tahap: <strong className="text-white">1. Script</strong> →{" "}
            <strong className="text-white">2. Storyboard</strong> →{" "}
            <strong className="text-white">3. Text-to-Image</strong> →{" "}
            <strong className="text-amber-300">4. Image-to-Video 10s (Max 1× Regenerate)</strong>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={startNewVideo}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-black text-slate-950 hover:bg-amber-300"
          >
            <Plus className="h-3.5 w-3.5" /> Video Produk Baru
          </button>
        </div>
      </div>

      {/* Saved Massive E-Commerce Videos Switcher */}
      {ugcEpisodes.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Proyek UGC ({ugcEpisodes.length}):
          </span>
          {ugcEpisodes.map((ep) => {
            const u = getUgcData(ep);
            const active = ep.id === activeEp?.id;
            return (
              <button
                key={ep.id}
                type="button"
                onClick={() => setSelectedEpId(ep.id)}
                className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                  active
                    ? "border-amber-400 bg-amber-500/15 text-white"
                    : "border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700"
                }`}
              >
                <span>{ep.video_url ? "🎬" : u?.anchorImageUrl ? "🖼️" : "📝"}</span>
                <span className="max-w-[180px] truncate">{u?.productName || ep.title}</span>
                <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400">
                  {formatDateID(ep.created_at)}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Main 2-Column Builder: Left = 4 Stages | Right = Live Visual Preview (Product -> Anchor Frame -> 10s Video) */}
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          {/* STAGE 0 + 1 & 2: Product Brief -> Script + Storyboard */}
          <div className="rounded-2xl border border-slate-800 bg-[#0D1524] p-5">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-extrabold text-white">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-amber-400 text-xs font-black text-slate-950">
                  1
                </span>
                Brief Produk → Generate Script (10s) &amp; Storyboard
              </div>
              {activeUgc?.script && (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Script &amp; Storyboard Siap
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold text-slate-400">Nama Produk *</label>
                <input
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  placeholder="cth: VEZE Tone-Up Cream / Econic Nitea Oil"
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-sm text-white outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-400">
                  Upload Foto Produk Asli (Kemasan 100% Akurat)
                </label>
                <label className="mt-1 flex cursor-pointer items-center justify-between rounded-xl border border-dashed border-slate-700 bg-slate-900/70 px-3.5 py-2 text-xs font-semibold text-slate-300 hover:border-amber-400">
                  <span className="inline-flex items-center gap-2 truncate">
                    <Upload className="h-3.5 w-3.5 text-amber-400" />
                    {uploading
                      ? "Meng-upload..."
                      : productImageUrl
                      ? "✅ Foto Produk Terupload (klik ganti)"
                      : "Pilih PNG / JPG / WebP Produk"}
                  </span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold text-slate-400">
                  Keunggulan Utama / Masalah yang Diselesaikan
                </label>
                <input
                  value={productBenefit}
                  onChange={(e) => setProductBenefit(e.target.value)}
                  placeholder="cth: Langsung cerah natural dalam 5 detik, nggak dempul, tahan seharian"
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-sm text-white outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-400">Format Iklan 10 Detik</label>
                <select
                  value={adAngle}
                  onChange={(e) =>
                    setAdAngle(
                      e.target.value as "talking-demo" | "multi-shot-aesthetic" | "problem-solution"
                    )
                  }
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-sm text-white outline-none"
                >
                  <option value="talking-demo">🧕 Talking Demo (Pegang &amp; Pakai Produk)</option>
                  <option value="multi-shot-aesthetic">✨ Multi-Shot Aesthetic (4-Shot Komersial)</option>
                  <option value="problem-solution">🛒 Problem → Solution + Keranjang Kuning</option>
                </select>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold text-slate-400">Tipe Talent Indonesia</label>
                <select
                  value={talentStyle}
                  onChange={(e) => setTalentStyle(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white outline-none"
                >
                  {TALENT_PRESETS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-400">CTA Penutup</label>
                <input
                  value={ctaText}
                  onChange={(e) => setCtaText(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-sm text-white outline-none"
                />
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleGenerateScriptAndStoryboard}
                disabled={planning || !productName.trim()}
                className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-black text-slate-950 hover:bg-amber-300 disabled:opacity-50"
              >
                {planning ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                {planning
                  ? `Menyusun Script & Storyboard (${elapsedSec}s)...`
                  : activeUgc?.script
                  ? "Regenerate Script & Storyboard (Claude)"
                  : "Generate Stage 1 (Script) & Stage 2 (Storyboard)"}
              </button>
              <span className="text-[11px] text-slate-400">
                Est. Claude AI: ~Rp150 • Durasi pas 10 detik (20–26 kata)
              </span>
            </div>

            {/* Script & 4-Shot Storyboard Output */}
            {activeUgc?.script && activeUgc?.storyboard && (
              <div className="mt-5 space-y-3 border-t border-slate-800 pt-4">
                <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-3.5">
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-300">
                    Stage 1 — Script 10 Detik (Dialog Indonesia)
                  </div>
                  <p className="mt-1.5 text-sm font-semibold leading-relaxed text-white">
                    “{activeUgc.script.fullDialogue}”
                  </p>
                </div>

                <div>
                  <div className="mb-2 text-[11px] font-extrabold uppercase tracking-wider text-sky-300">
                    Stage 2 — Storyboard (4 Shot × 2.5 Detik)
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {activeUgc.storyboard.shots.map((s, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-slate-800 bg-slate-900/75 p-3 text-xs"
                      >
                        <div className="flex items-center justify-between font-bold text-amber-300">
                          <span>Shot {idx + 1}</span>
                          <span className="font-mono text-[10px] text-slate-400">{s.timeRange}</span>
                        </div>
                        <div className="mt-1 text-slate-200">{s.visual}</div>
                        <div className="mt-1 text-[11px] italic text-sky-300/90">
                          “{s.spokenLine}”
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* STAGE 3: Text-to-Image (Product-Preserving Anchor Frame) */}
          <div className="rounded-2xl border border-slate-800 bg-[#0D1524] p-5">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-extrabold text-white">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-sky-400 text-xs font-black text-slate-950">
                  3
                </span>
                Stage 3 — Text-to-Image (Anchor Frame 9:16 Produk Asli)
              </div>
              {activeUgc?.anchorImageUrl && (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Anchor Frame Siap
                </span>
              )}
            </div>

            <label className="text-[11px] font-semibold text-slate-400">
              Text-to-Image Prompt (bisa diedit sebelum generate gambar)
            </label>
            <textarea
              rows={3}
              value={textToImagePrompt}
              onChange={(e) => setTextToImagePrompt(e.target.value)}
              placeholder="Akan terisi otomatis dari Stage 2 Storyboard..."
              className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs text-slate-200 outline-none focus:border-sky-400"
            />

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleGenerateAnchorImage}
                disabled={generatingImg || !activeEp || !textToImagePrompt.trim()}
                className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-4 py-2 text-xs font-black text-slate-950 hover:bg-sky-400 disabled:opacity-50"
              >
                {generatingImg ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ImageIcon className="h-4 w-4" />
                )}
                {generatingImg
                  ? `Membuat Anchor Frame (${elapsedSec}s)...`
                  : activeUgc?.anchorImageUrl
                  ? "Regenerate Anchor Frame (Murah)"
                  : "Generate Anchor Frame 9:16 (Fal.ai)"}
              </button>
              <span className="text-[11px] text-slate-400">
                Cek dulu wajah, tangan &amp; kemasan sebelum lanjut ke video!
              </span>
            </div>
          </div>

          {/* STAGE 4: Image-to-Video 10s (HARD Max 1 Regenerate Guardrail) */}
          <div className="rounded-2xl border border-emerald-500/35 bg-[#0D1524] p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-extrabold text-white">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-400 text-xs font-black text-slate-950">
                  4
                </span>
                Stage 4 — Image-to-Video (10 Detik + Audio Native)
              </div>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  regenLocked
                    ? "bg-red-500/15 text-red-300"
                    : "bg-amber-500/15 text-amber-300"
                }`}
              >
                {regenLocked ? <Lock className="h-3 w-3" /> : <RefreshCw className="h-3 w-3" />}
                Regenerate Guardrail: {regenCount}/{maxRegens} terpakai
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-1">
              <div>
                <label className="text-[11px] font-semibold text-slate-400">
                  Model Image-to-Video (Fal.ai)
                </label>
                <select
                  value={videoModel}
                  onChange={(e) => setVideoModel(e.target.value as UgcVideoModelId)}
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white outline-none"
                >
                  {VIDEO_MODELS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label} — {m.estCost}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-400">
                  Image-to-Video Motion &amp; Dialogue Prompt (10 detik)
                </label>
                <textarea
                  rows={3}
                  value={imageToVideoPrompt}
                  onChange={(e) => setImageToVideoPrompt(e.target.value)}
                  placeholder="Akan terisi otomatis dari Stage 2 Storyboard..."
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs text-slate-200 outline-none focus:border-emerald-400"
                />
              </div>
            </div>

            {generatingVid && (
              <div className="mt-3 rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-3">
                <div className="flex items-center justify-between text-xs font-bold text-emerald-300">
                  <span>🎬 Fal.ai sedang merender Video 10s + Audio Native...</span>
                  <span className="font-mono">{elapsedSec}s</span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-900">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-amber-400 transition-all duration-700"
                    style={{ width: `${Math.min(95, Math.max(10, Math.round((elapsedSec / 90) * 95)))}%` }}
                  />
                </div>
              </div>
            )}

            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleGenerate10sVideo}
                disabled={
                  generatingVid ||
                  regenLocked ||
                  !activeEp ||
                  !activeUgc?.anchorImageUrl
                }
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-black text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
              >
                {generatingVid ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : regenLocked ? (
                  <Lock className="h-4 w-4" />
                ) : (
                  <Film className="h-4 w-4" />
                )}
                {generatingVid
                  ? `Rendering 10s Video (${elapsedSec}s)...`
                  : regenLocked
                  ? "Batas Max 1× Regenerate Tercapai (1/1)"
                  : hasVideo
                  ? "Regenerate 10s Video (Kesempatan Terakhir 1/1)"
                  : "Generate 10s Image-to-Video (Fal.ai)"}
              </button>

              {activeEp?.video_url && (
                <>
                  <button
                    type="button"
                    onClick={() => onPublishNow(activeEp.id)}
                    disabled={publishingId === activeEp.id}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-purple-500 px-4 py-2.5 text-xs font-bold text-white hover:bg-purple-400 disabled:opacity-50"
                  >
                    <Send className="h-3.5 w-3.5" />
                    {publishingId === activeEp.id ? "Posting ke IG..." : "Publish ke Instagram"}
                  </button>
                  <a
                    href={activeEp.video_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-xs font-bold text-slate-200 hover:bg-slate-800"
                  >
                    <Download className="h-3.5 w-3.5" /> Download MP4
                  </a>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Right Sticky Column: Live 9:16 Visual Stage Monitor */}
        <div className="space-y-4 rounded-2xl border border-slate-800 bg-[#0D1524] p-5 xl:sticky xl:top-24">
          <div className="text-xs font-extrabold uppercase tracking-wider text-slate-300">
            Live 9:16 Preview Monitor
          </div>

          {/* Real Product Thumbnail */}
          {productImageUrl && (
            <div className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900/70 p-2.5">
              <img
                src={productImageUrl}
                alt="Product"
                className="h-14 w-14 rounded-lg bg-white object-contain p-1"
              />
              <div className="min-w-0">
                <div className="truncate text-xs font-bold text-white">
                  {productName || "Produk Asli"}
                </div>
                <div className="text-[10px] text-emerald-400">
                  ✓ Foto produk asli terpasang
                </div>
              </div>
            </div>
          )}

          {/* 9:16 Phone Screen: Final 10s Video > Anchor Frame > Empty Placeholder */}
          <div className="mx-auto aspect-[9/16] w-full max-w-[270px] overflow-hidden rounded-[28px] border-4 border-slate-700 bg-slate-950 shadow-2xl">
            {activeEp?.video_url ? (
              <video
                key={activeEp.video_url}
                src={activeEp.video_url}
                controls
                autoPlay
                loop
                playsInline
                className="h-full w-full object-cover"
              />
            ) : activeUgc?.anchorImageUrl ? (
              <div className="relative h-full w-full">
                <img
                  src={activeUgc.anchorImageUrl}
                  alt="Anchor Frame"
                  className="h-full w-full object-cover"
                />
                <div className="absolute bottom-3 left-3 right-3 rounded-xl bg-black/75 px-3 py-2 text-center text-[11px] font-bold text-emerald-300 backdrop-blur-sm">
                  ✓ Stage 3 Anchor Frame Siap → Klik Generate 10s Video
                </div>
              </div>
            ) : (
              <div className="flex h-full flex-col items-center justify-center p-6 text-center">
                <Clapperboard className="h-10 w-10 text-slate-700" />
                <div className="mt-3 text-xs font-bold text-slate-400">
                  Preview 9:16 Muncul di Sini
                </div>
                <p className="mt-1 text-[11px] text-slate-500">
                  Upload produk → Generate Script &amp; Storyboard → Anchor Image → 10s Video
                </p>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-[11px] text-slate-400">
            <div className="font-bold text-slate-200">Status Guardrail Biaya:</div>
            <div className="mt-1 flex items-center justify-between">
              <span>Durasi Video</span>
              <span className="font-bold text-white">10 detik (720×1280)</span>
            </div>
            <div className="mt-0.5 flex items-center justify-between">
              <span>Max Regenerate / Video</span>
              <span className="font-bold text-amber-300">
                {regenCount} / {maxRegens} terpakai
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
