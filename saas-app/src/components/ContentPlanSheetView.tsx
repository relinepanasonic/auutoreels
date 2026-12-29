"use client";

import React, { useMemo, useState } from "react";
import {
  Sparkles,
  Copy,
  Check,
  Download,
  Send,
  Trash2,
  ChevronDown,
  ChevronUp,
  Loader2,
  Star,
  Shuffle,
  FileSpreadsheet,
  Image as ImageIcon,
  Video,
  MessageSquareText,
  CheckSquare,
  Square,
  ArrowRight,
} from "lucide-react";
import {
  BrandKitJson,
  ClientRow,
  ContentPlanSheetItem,
  NavPage,
  formatRupiah,
} from "@/lib/studio-types";

function escapeCsvCell(v: string | number | undefined): string {
  const s = String(v ?? "").replace(/\r?\n/g, "\n");
  if (/[",\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function ContentPlanSheetView({
  client,
  onClientUpdated,
  onNavigate,
  onToast,
  onSentToProduction,
}: {
  client: ClientRow;
  onClientUpdated: () => void;
  onNavigate: (page: NavPage) => void;
  onToast: (msg: string) => void;
  onSentToProduction: () => void;
}) {
  const bk: BrandKitJson = client.brand_kit || {};
  const topicPool = useMemo(() => (Array.isArray(bk.topicPool) ? bk.topicPool : []), [bk.topicPool]);
  const characterPool = useMemo(
    () => (Array.isArray(bk.characterPool) ? bk.characterPool : []),
    [bk.characterPool]
  );

  const [sheet, setSheet] = useState<ContentPlanSheetItem[]>(
    Array.isArray(bk.contentPlanSheet) ? bk.contentPlanSheet : []
  );
  const [selectedTopicIds, setSelectedTopicIds] = useState<string[]>(() =>
    topicPool
      .filter((t) => t.status === "pool")
      .slice(0, 3)
      .map((t) => t.id)
  );
  const [formatPref, setFormatPref] = useState<string>("auto");
  const [showRefBox, setShowRefBox] = useState(false);
  const [referenceSource, setReferenceSource] = useState("");
  const [generating, setGenerating] = useState(false);
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(sheet[0]?.id || null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const mainChar =
    characterPool.find((c) => c.isMain) ||
    characterPool.find((c) => c.active && c.role === "host") ||
    characterPool.find((c) => c.active);
  const activeExtras = characterPool.filter((c) => c.active && (!mainChar || c.id !== mainChar.id));
  const randomFiguran = Boolean(bk.allowRandomFiguran);

  function toggleTopicPick(id: string) {
    setSelectedTopicIds((prev) =>
      prev.includes(id)
        ? prev.filter((x) => x !== id)
        : prev.length >= 3
        ? (onToast("Pilih maksimal 3 topik sekali generate agar detail prompt & script lengkap."), prev)
        : [...prev, id]
    );
  }

  async function handleGenerateSheet() {
    setGenerating(true);
    try {
      const res = await fetch("/api/planning/content-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId: client.id,
          action: "generate_sheet",
          topicIds: selectedTopicIds,
          count: Math.max(1, selectedTopicIds.length || 3),
          formatPreference: formatPref,
          referenceSource: referenceSource.trim(),
          allowRandomFiguran: randomFiguran,
          figuranNotes: bk.figuranNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onToast(`Error Content Plan: ${data.error}`);
        return;
      }
      const nextSheet: ContentPlanSheetItem[] = data.contentPlanSheet || [];
      setSheet(nextSheet);
      if (nextSheet[0]) setExpandedId(nextSheet[0].id);
      onClientUpdated();
      const costNote = data.usage ? ` · ${formatRupiah(data.usage.costIdr)}` : "";
      onToast(
        `✅ ${data.items?.length || 0} Content Plan lengkap (Script + Prompt Image + Prompt Video) berhasil dibuat${costNote}!`
      );
    } finally {
      setGenerating(false);
    }
  }

  async function handleSendToProduction(item: ContentPlanSheetItem) {
    setSendingId(item.id);
    try {
      const res = await fetch("/api/planning/content-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId: client.id,
          action: "send_to_production",
          planItemId: item.id,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onToast(`Gagal kirim ke produksi: ${data.error}`);
        return;
      }
      setSheet(data.contentPlanSheet || sheet);
      onToast(`🚀 "${item.judul}" masuk ke 5. Produksi & Tayang!`);
      onSentToProduction();
    } finally {
      setSendingId(null);
    }
  }

  async function handleDeleteRow(id: string) {
    const next = sheet
      .filter((x) => x.id !== id)
      .map((x, idx) => ({ ...x, no: idx + 1 }));
    setSheet(next);
    await fetch(`/api/clients/${client.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        brand_kit: { ...bk, contentPlanSheet: next },
      }),
    });
    onClientUpdated();
  }

  function handleCopy(key: string, text: string) {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    onToast("Berhasil disalin ke clipboard!");
    setTimeout(() => setCopiedKey(null), 1800);
  }

  function handleExportCsv() {
    if (sheet.length === 0) return;
    const headers = [
      "No",
      "Format",
      "Judul",
      "Hook",
      "Problem / Pain",
      "Solution (+RTB)",
      "CTA",
      "Produk",
      "Prompt Image (1x — Nano Banana / Imagen)",
      "Prompt Video (1x — Google Flow / Veo)",
      "Caption + Hashtags",
    ];
    const rows = sheet.map((r, i) =>
      [
        i + 1,
        r.format,
        r.judul,
        r.hook,
        r.problemPain,
        r.solutionRtb,
        r.cta,
        r.produkTopik,
        r.promptImage,
        r.promptVideo,
        r.captionHashtags,
      ]
        .map(escapeCsvCell)
        .join(",")
    );
    const csv = "\uFEFF" + [headers.map(escapeCsvCell).join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `content-plan-${client.client_slug}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onToast("File Excel/CSV Content Plan berhasil didownload!");
  }

  return (
    <div className="space-y-6">
      {/* 1. PULL SUMMARY CARD — SHOWS CONNECTED POOLS (IDE + KARAKTER) */}
      <section className="rounded-2xl border border-slate-800/90 bg-[#0F172A]/90 p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-extrabold text-white">
              <FileSpreadsheet className="h-4 w-4 text-emerald-400" />
              Generator Content Plan — {client.name}
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Otomatis menggabungkan <strong>Ide &amp; Berita</strong> + <strong>Karakter</strong> menjadi script lengkap, Prompt Image (4-Frame), Prompt Video (Google Flow / Veo / Remotion), dan Caption sebelum masuk produksi.
            </p>
          </div>

          <button
            type="button"
            disabled={generating}
            onClick={handleGenerateSheet}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg shadow-emerald-500/15 transition hover:bg-emerald-400 disabled:opacity-50"
          >
            {generating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            {generating
              ? "Membuat Script & Prompt..."
              : `⚡ Auto-Buat ${Math.max(1, selectedTopicIds.length || 3)} Content Plan`}
          </button>
        </div>

        {/* Connected Pools Overview (2 Clean Side-by-Side Boxes) */}
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {/* Box A: Active Cast pulled from 3. Karakter */}
          <div className="rounded-xl border border-slate-800 bg-[#0B1221] p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-300">Cast dari Pool Karakter</span>
              <button
                type="button"
                onClick={() => onNavigate("characters")}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-purple-400 hover:text-purple-300"
              >
                Atur Karakter <ArrowRight className="h-3 w-3" />
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {mainChar ? (
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-500/15 px-2.5 py-1 text-xs font-bold text-amber-200">
                  <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                  Utama: {mainChar.emoji} {mainChar.name}
                </span>
              ) : (
                <span className="text-xs text-slate-500">
                  Belum ada karakter utama (AI akan pakai Host default).
                </span>
              )}
              {activeExtras.map((c) => (
                <span
                  key={c.id}
                  className="inline-flex items-center gap-1 rounded-lg border border-purple-500/30 bg-purple-500/10 px-2.5 py-1 text-xs font-semibold text-purple-200"
                >
                  {c.emoji} {c.name}
                </span>
              ))}
              {randomFiguran && (
                <span className="inline-flex items-center gap-1 rounded-lg border border-sky-500/30 bg-sky-500/10 px-2.5 py-1 text-xs font-semibold text-sky-300">
                  <Shuffle className="h-3 w-3" /> + Figuran Acak ON
                </span>
              )}
            </div>
          </div>

          {/* Box B: Format & Optional Winning Reference (Re-Engine) */}
          <div className="rounded-xl border border-slate-800 bg-[#0B1221] p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-300">Format &amp; Referensi</span>
              <button
                type="button"
                onClick={() => setShowRefBox(!showRefBox)}
                className="text-[11px] font-semibold text-sky-400 hover:text-sky-300"
              >
                {showRefBox ? "Tutup Referensi" : "+ Paste Konten Sukses (Re-Engine)"}
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                ["auto", "Auto Sesuai Gaya"],
                ["REELS · POV komedi", "REELS · POV Komedi"],
                ["REELS · Dialog 2 Karakter", "REELS · Dialog 2 Karakter"],
                ["REELS · Storytelling Edukasi", "REELS · Storytelling"],
                ["CAROUSEL · 5 Slide", "CAROUSEL 5 Slide"],
              ].map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setFormatPref(val)}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                    formatPref === val
                      ? "border-emerald-400/60 bg-emerald-500/15 text-emerald-200"
                      : "border-slate-800 bg-slate-900/70 text-slate-400 hover:text-white"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            {showRefBox && (
              <textarea
                rows={2}
                value={referenceSource}
                onChange={(e) => setReferenceSource(e.target.value)}
                placeholder="Opsional: Paste caption / rumus hook / link IG konten sukses yang ingin di-Re-Engine jadi 3 konten baru..."
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white outline-none focus:border-sky-400"
              />
            )}
          </div>
        </div>

        {/* Topic Picker Strip pulled from 2. Ide & Berita */}
        <div className="rounded-xl border border-slate-800 bg-[#0B1221] p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-300">
              Pilih Topik dari Pool Ide &amp; Berita ({selectedTopicIds.length}/3 dipilih)
            </span>
            <button
              type="button"
              onClick={() => onNavigate("ideas")}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400 hover:text-emerald-300"
            >
              Riset Ide Baru <ArrowRight className="h-3 w-3" />
            </button>
          </div>

          {topicPool.length === 0 ? (
            <p className="text-xs text-slate-500">
              Pool Ide masih kosong — kamu tetap bisa klik <strong>Auto-Buat Content Plan</strong> (AI akan buat dari Brief), atau buka <strong>2. Ide &amp; Berita</strong> untuk riset berita Indonesia dulu.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-2 md:grid-cols-2 lg:grid-cols-3">
              {topicPool.slice(0, 6).map((t) => {
                const picked = selectedTopicIds.includes(t.id);
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => toggleTopicPick(t.id)}
                    className={`flex items-start gap-2 rounded-xl border p-2.5 text-left transition ${
                      picked
                        ? "border-emerald-400/60 bg-emerald-500/10"
                        : "border-slate-800 bg-slate-900/50 hover:border-slate-700"
                    }`}
                  >
                    {picked ? (
                      <CheckSquare className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    ) : (
                      <Square className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" />
                    )}
                    <div className="min-w-0">
                      <div className="line-clamp-2 text-xs font-bold text-white">{t.title}</div>
                      <div className="mt-0.5 text-[10px] text-slate-400">
                        Skor {t.score?.total ?? 85} · {t.sourceName || t.pillar}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* 2. PRODUCTION CONTENT PLAN SHEET (11 COLUMNS MATCHING USER EXCEL!) */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold text-white">
              Tabel Content Plan Siap Produksi ({sheet.length} Konten)
            </h3>
            <p className="text-xs text-slate-400">
              Klik baris untuk buka &amp; salin <strong>Prompt Image (4-Frame)</strong>, <strong>Prompt Video + Script</strong>, dan <strong>Caption</strong>, atau langsung kirim ke Step 5.
            </p>
          </div>
          {sheet.length > 0 && (
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-bold text-slate-200 transition hover:bg-slate-800"
            >
              <Download className="h-3.5 w-3.5 text-emerald-400" />
              Export Excel (.CSV)
            </button>
          )}
        </div>

        {sheet.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-700/80 bg-[#0B1221] p-10 text-center">
            <div className="text-sm font-bold text-white">Belum ada Content Plan</div>
            <p className="mx-auto mt-1.5 max-w-md text-xs text-slate-400">
              Klik tombol hijau <strong className="text-emerald-300">⚡ Auto-Buat Content Plan</strong> di atas untuk otomatis membuat tabel produksi lengkap (Hook, Problem, Solution, CTA, Prompt Image 4-Frame, Prompt Video + Script, dan Caption).
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {sheet.map((row, idx) => {
              const isOpen = expandedId === row.id;
              return (
                <div
                  key={row.id}
                  className="overflow-hidden rounded-2xl border border-slate-800/90 bg-[#0F172A]/90"
                >
                  {/* Clean Summary Row Header */}
                  <div className="flex flex-col gap-3 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
                    <button
                      type="button"
                      onClick={() => setExpandedId(isOpen ? null : row.id)}
                      className="flex min-w-0 flex-1 items-start gap-3.5 text-left"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-800 text-xs font-black text-emerald-300">
                        #{idx + 1}
                      </span>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                          <span className="font-bold text-sky-300">{row.format}</span>
                          <span>·</span>
                          <span>Produk/Topik: <strong className="text-slate-200">{row.produkTopik}</strong></span>
                          {row.mainCharacterName && (
                            <>
                              <span>·</span>
                              <span>⭐ {row.mainCharacterName}</span>
                            </>
                          )}
                          {row.status === "sent_to_production" && (
                            <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                              ✓ Di Produksi
                            </span>
                          )}
                        </div>
                        <div className="text-sm font-extrabold text-white sm:text-base">
                          {row.judul}
                        </div>
                        <div className="text-xs text-slate-300">
                          <strong className="text-amber-300">Hook:</strong> {row.hook}
                        </div>
                      </div>
                    </button>

                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setExpandedId(isOpen ? null : row.id)}
                        className="inline-flex w-36 items-center justify-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-900 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-800"
                      >
                        {isOpen ? "Tutup Detail" : "Prompt & Script"}
                        {isOpen ? (
                          <ChevronUp className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        disabled={sendingId === row.id}
                        onClick={() => handleSendToProduction(row)}
                        className="inline-flex w-36 items-center justify-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 py-2 text-xs font-bold text-emerald-300 transition hover:bg-emerald-500 hover:text-slate-950 disabled:opacity-50"
                      >
                        {sendingId === row.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Send className="h-3.5 w-3.5" />
                        )}
                        Kirim Produksi
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteRow(row.id)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 opacity-50 transition hover:bg-rose-500/10 hover:text-rose-400 hover:opacity-100"
                        title="Hapus baris"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Expanded Full 11-Column Detail */}
                  {isOpen && (
                    <div className="space-y-4 border-t border-slate-800 bg-[#0B1221] p-5">
                      {/* 4-Column Story Structure */}
                      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
                        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                            1. Hook
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-slate-200">{row.hook}</p>
                        </div>
                        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-rose-400">
                            2. Problem / Pain
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-slate-200">
                            {row.problemPain}
                          </p>
                        </div>
                        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                            3. Solution (+RTB)
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-slate-200">
                            {row.solutionRtb}
                          </p>
                        </div>
                        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-sky-400">
                            4. CTA
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-slate-200">{row.cta}</p>
                        </div>
                      </div>

                      {/* Prompt Image + Prompt Video + Caption with 1-Click Copy */}
                      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                        {/* Prompt Image */}
                        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="flex items-center gap-1.5 text-xs font-bold text-purple-300">
                              <ImageIcon className="h-3.5 w-3.5" />
                              Prompt Image (4-Frame · Nano Banana / Imagen)
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopy(`img-${row.id}`, row.promptImage)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:bg-slate-800"
                            >
                              {copiedKey === `img-${row.id}` ? (
                                <Check className="h-3 w-3 text-emerald-400" />
                              ) : (
                                <Copy className="h-3 w-3" />
                              )}
                              Salin
                            </button>
                          </div>
                          <pre className="max-h-60 overflow-y-auto whitespace-pre-wrap font-sans text-xs leading-relaxed text-slate-300">
                            {row.promptImage}
                          </pre>
                        </div>

                        {/* Prompt Video */}
                        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
                              <Video className="h-3.5 w-3.5" />
                              Prompt Video + Script + Timing (Google Flow / Veo)
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopy(`vid-${row.id}`, row.promptVideo)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:bg-slate-800"
                            >
                              {copiedKey === `vid-${row.id}` ? (
                                <Check className="h-3 w-3 text-emerald-400" />
                              ) : (
                                <Copy className="h-3 w-3" />
                              )}
                              Salin
                            </button>
                          </div>
                          <pre className="max-h-60 overflow-y-auto whitespace-pre-wrap font-sans text-xs leading-relaxed text-slate-300">
                            {row.promptVideo}
                          </pre>
                        </div>
                      </div>

                      {/* Caption + Hashtags */}
                      <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                            <MessageSquareText className="h-3.5 w-3.5" />
                            Caption + Hashtags
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopy(`cap-${row.id}`, row.captionHashtags)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:bg-slate-800"
                          >
                            {copiedKey === `cap-${row.id}` ? (
                              <Check className="h-3 w-3 text-emerald-400" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                            Salin
                          </button>
                        </div>
                        <p className="whitespace-pre-wrap text-xs leading-relaxed text-slate-200">
                          {row.captionHashtags}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
