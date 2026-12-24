"use client";

import React, { useEffect, useState } from "react";
import { Lock, Plus, Sparkles, Trash2, Upload, Loader2, User } from "lucide-react";
import { CharacterBoardItem, StyleCategory } from "@/lib/studio-types";

export function CharacterBoardBuilder({
  clientId,
  clientSlug,
  styleCategory,
  enabled,
  characters,
  onChangeEnabled,
  onChangeCharacters,
  onReloadClient,
  onToast,
}: {
  clientId: string;
  clientSlug: string;
  styleCategory: StyleCategory;
  enabled: boolean;
  characters: CharacterBoardItem[];
  onChangeEnabled: (v: boolean) => void;
  onChangeCharacters: (next: CharacterBoardItem[]) => void;
  onReloadClient: () => void;
  onToast: (msg: string) => void;
}) {
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [generatingId, setGeneratingId] = useState<string | null>(null);
  const [pollBaseline, setPollBaseline] = useState<string>("");

  // Auto-poll Supabase via /api/clients every 5s while AI is generating a Character Board
  useEffect(() => {
    if (!generatingId) return;
    let attempts = 0;
    const timer = setInterval(async () => {
      attempts += 1;
      try {
        const res = await fetch("/api/clients");
        const data = await res.json();
        const foundClient = (data.clients || []).find((c: { id: string }) => c.id === clientId);
        const remoteChars: CharacterBoardItem[] =
          foundClient?.brand_kit?.consistentCharacter?.characters || [];
        const target = remoteChars.find((ch) => ch.id === generatingId);
        if (target?.boardImageUrl && target.boardImageUrl !== pollBaseline) {
          onChangeCharacters(remoteChars);
          onChangeEnabled(true);
          onReloadClient();
          setGeneratingId(null);
          onToast(`✅ Character Board 3-sudut untuk "${target.name}" sudah jadi!`);
          clearInterval(timer);
          return;
        }
      } catch {
        // continue polling
      }
      if (attempts >= 24) {
        setGeneratingId(null);
        onToast("Character Board masih diproses di cloud — klik Sync sebentar lagi.");
        clearInterval(timer);
      }
    }, 5000);
    return () => clearInterval(timer);
  }, [generatingId, pollBaseline, clientId, onChangeCharacters, onChangeEnabled, onReloadClient, onToast]);

  function addCharacter() {
    const idx = characters.length + 1;
    const next: CharacterBoardItem = {
      id: `char-${Date.now().toString().slice(-6)}`,
      name: idx === 1 ? "Karakter Utama" : `Lawan Bicara ${idx}`,
      role: idx === 1 ? "main" : "co-host",
      dnaPrompt: "",
    };
    onChangeCharacters([...characters, next]);
    onChangeEnabled(true);
  }

  function updateChar(id: string, patch: Partial<CharacterBoardItem>) {
    onChangeCharacters(characters.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  }

  function removeChar(id: string) {
    onChangeCharacters(characters.filter((c) => c.id !== id));
  }

  async function handleUploadImage(
    charId: string,
    field: "boardImageUrl" | "seedPhotoUrl",
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingId(`${charId}-${field}`);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("clientSlug", clientSlug);
      const res = await fetch("/api/ugc/upload", { method: "POST", body: fd });
      const data = await res.json();
      const uploadedUrl = data.imageUrl || data.url;
      if (!res.ok || !uploadedUrl) {
        onToast(`Upload gagal: ${data.error || "No URL returned"}`);
      } else {
        updateChar(charId, { [field]: uploadedUrl });
        onChangeEnabled(true);
        onToast(
          field === "boardImageUrl"
            ? "Character Board berhasil di-upload! Klik Simpan untuk mengunci."
            : "Foto wajah awal ter-upload! Sekarang klik 'Generate Board AI'."
        );
      }
    } finally {
      setUploadingId(null);
    }
  }

  async function handleGenerateBoard(ch: CharacterBoardItem) {
    if (!ch.dnaPrompt.trim()) {
      onToast("Isi dulu Character DNA (ciri wajah, rambut, baju) sebelum generate Board AI.");
      return;
    }
    setGeneratingId(ch.id);
    setPollBaseline(ch.boardImageUrl || "");
    try {
      const res = await fetch("/api/character-board/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId,
          charId: ch.id,
          name: ch.name || "Karakter Utama",
          dnaPrompt: ch.dnaPrompt,
          styleCategory,
          seedPhotoUrl: ch.seedPhotoUrl || "",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setGeneratingId(null);
        onToast(`Generate Board error: ${data.error}`);
      } else {
        onToast("✨ Sedang membuat Character Board 3-sudut (Depan | 3/4 | Full Body) ~25 detik...");
      }
    } catch (err) {
      setGeneratingId(null);
      onToast(`Error: ${err instanceof Error ? err.message : "Network error"}`);
    }
  }

  return (
    <div className="mt-4 rounded-2xl border border-purple-500/35 bg-purple-500/5 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 text-xs font-extrabold text-purple-200">
            <Lock className="h-3.5 w-3.5 text-purple-400" />
            Character Board — Kunci Karakter Konsisten (3-Sudut seperti Google Flow)
          </div>
          <p className="mt-0.5 text-[11px] text-slate-400">
            Upload Character Board sendiri <strong>atau</strong> klik <strong>Generate Board AI (~Rp500)</strong> untuk bikin lembar referensi 3 sudut (Depan • 3/4 • Full Body). Mendukung multi-karakter untuk <strong>Cartoon Conversation</strong> &amp; <strong>Human AI</strong>.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-purple-500/30 bg-slate-900/80 px-2.5 py-1 text-[11px] font-bold text-slate-200">
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => onChangeEnabled(e.target.checked)}
              className="h-3.5 w-3.5 accent-purple-500"
            />
            {enabled ? "🔒 ON" : "OFF"}
          </label>
          <button
            type="button"
            onClick={addCharacter}
            className="inline-flex items-center gap-1 rounded-lg bg-purple-500/20 px-2.5 py-1 text-[11px] font-bold text-purple-200 ring-1 ring-purple-500/40 hover:bg-purple-500/30"
          >
            <Plus className="h-3.5 w-3.5" /> Tambah Karakter
          </button>
        </div>
      </div>

      {characters.length === 0 ? (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-purple-500/30 bg-slate-950/50 p-4">
          <span className="text-xs text-slate-400">
            Belum ada Character Board. Tambahkan Karakter Utama agar wajah &amp; outfit 100% konsisten di setiap video.
          </span>
          <button
            type="button"
            onClick={addCharacter}
            className="inline-flex items-center gap-1.5 rounded-lg bg-purple-500 px-3 py-1.5 text-xs font-extrabold text-slate-950 hover:bg-purple-400"
          >
            <Plus className="h-3.5 w-3.5" /> Buat Character Board Pertama
          </button>
        </div>
      ) : (
        <div className="mt-3 space-y-3">
          {characters.map((ch, idx) => {
            const isGen = generatingId === ch.id;
            return (
              <div
                key={ch.id}
                className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-purple-500/20 text-[11px] font-black text-purple-300">
                      #{idx + 1}
                    </span>
                    <input
                      value={ch.name}
                      onChange={(e) => updateChar(ch.id, { name: e.target.value })}
                      placeholder="Nama Karakter (cth: Mbak Rina / Prof UMKM)"
                      className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs font-bold text-white outline-none focus:border-purple-400"
                    />
                    <select
                      value={ch.role}
                      onChange={(e) =>
                        updateChar(ch.id, {
                          role: e.target.value as CharacterBoardItem["role"],
                        })
                      }
                      className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-slate-200 outline-none"
                    >
                      <option value="main">Karakter Utama</option>
                      <option value="co-host">Lawan Bicara (Co-Host)</option>
                      <option value="customer">Pelanggan / Talent</option>
                      <option value="location">🏠 Ruangan / Lokasi Konsisten</option>
                    </select>
                  </div>
                  {characters.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeChar(ch.id)}
                      className="rounded-lg p-1 text-slate-500 hover:bg-red-500/15 hover:text-red-300"
                      title="Hapus karakter"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <textarea
                  rows={3}
                  value={ch.dnaPrompt}
                  onChange={(e) => updateChar(ch.id, { dnaPrompt: e.target.value })}
                  placeholder="Character / Room DNA (ciri wajah, rambut, tanda lahir, tato, outfit, atau detail kamar/smart home)"
                  className="mt-2.5 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white outline-none focus:border-purple-400"
                />

                {ch.role !== "location" && (
                  <textarea
                    rows={2}
                    value={ch.negativePrompt || ""}
                    onChange={(e) => updateChar(ch.id, { negativePrompt: e.target.value })}
                    placeholder="Negative Prompt (opsional — aktif di setiap generate, cth: plastic skin, cartoon, distorted hands, watermark)"
                    className="mt-2 w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-1.5 text-[11px] text-rose-200/90 outline-none placeholder:text-slate-600 focus:border-rose-400"
                  />
                )}

                {/* Wide 16:9 Character Board Preview (3-Panel Turnaround Sheet) */}
                <div className="mt-3">
                  {ch.boardImageUrl ? (
                    <a
                      href={ch.boardImageUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="group relative block overflow-hidden rounded-xl border border-purple-400/40 bg-slate-900"
                    >
                      <img
                        src={ch.boardImageUrl}
                        alt={`Character Board ${ch.name}`}
                        className="aspect-[16/9] w-full object-cover transition group-hover:opacity-95"
                      />
                      <span className="absolute bottom-2 right-2 rounded-md bg-black/75 px-2 py-0.5 text-[10px] font-bold text-purple-200">
                        3-Panel Character Board • Klik untuk perbesar
                      </span>
                    </a>
                  ) : (
                    <div className="flex aspect-[16/7] w-full flex-col items-center justify-center rounded-xl border border-dashed border-slate-700 bg-slate-900/60 p-4 text-center">
                      {isGen ? (
                        <>
                          <Loader2 className="h-6 w-6 animate-spin text-purple-400" />
                          <div className="mt-2 text-xs font-bold text-purple-200">
                            Sedang generate Character Board 3-sudut (Depan • 3/4 • Full Body)...
                          </div>
                          <div className="mt-0.5 text-[10px] text-slate-400">
                            Estimasi ~25 detik • Muncul otomatis di sini
                          </div>
                        </>
                      ) : (
                        <>
                          <User className="h-6 w-6 text-slate-600" />
                          <div className="mt-1.5 text-xs font-semibold text-slate-400">
                            Preview Character Board (Depan • 3/4 Samping • Full Body)
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </div>

                {/* Action Bar: Upload Board | Optional Seed Face | 1-Click AI Generate */}
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-[11px] font-bold text-slate-200 hover:border-purple-400 hover:text-white">
                    <Upload className="h-3.5 w-3.5 text-purple-300" />
                    {uploadingId === `${ch.id}-boardImageUrl`
                      ? "Uploading..."
                      : ch.boardImageUrl
                      ? "Ganti Board"
                      : "Upload Board Sendiri"}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleUploadImage(ch.id, "boardImageUrl", e)}
                      className="hidden"
                    />
                  </label>

                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-[11px] font-semibold text-slate-300 hover:border-sky-400 hover:text-white">
                    <Upload className="h-3.5 w-3.5 text-sky-300" />
                    {uploadingId === `${ch.id}-seedPhotoUrl`
                      ? "Uploading..."
                      : ch.seedPhotoUrl
                      ? "✓ Foto Wajah Awal"
                      : "Foto Wajah Awal (Opsional)"}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleUploadImage(ch.id, "seedPhotoUrl", e)}
                      className="hidden"
                    />
                  </label>

                  <button
                    type="button"
                    disabled={isGen}
                    onClick={() => handleGenerateBoard(ch)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-purple-500 px-3.5 py-1.5 text-[11px] font-extrabold text-slate-950 transition hover:bg-purple-400 disabled:opacity-60"
                  >
                    {isGen ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5" />
                    )}
                    {isGen ? "Generating (~25s)..." : "Generate Board AI (~Rp500)"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
