"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Check, Play, Plus, Square, Star, Users, Volume2 } from "lucide-react";
import {
  STARTER_STYLES,
  StarterCharacterPreset,
  StarterStyleId,
  getStarterCharactersForClient,
  starterToPlanningCharacter,
} from "@/lib/starter-characters";
import { PlanningCharacter } from "@/lib/studio-types";
import {
  INDONESIAN_VOICE_PROFILES,
  LUMEN_INTRO_SCRIPT,
  UNIFORM_CHARACTER_INTRO_SCRIPT,
  resolveVoiceProfile,
} from "@/lib/voice-profiles";

function resolveInitialStyle(stylePreset?: string, styleCategory?: string): StarterStyleId {
  if (styleCategory === "human-ai" || stylePreset?.startsWith("massive-ecommerce-")) {
    return "human-ai";
  }
  const found = STARTER_STYLES.find((s) => s.id === stylePreset);
  return found ? found.id : "dark-studio";
}

export function StarterCharacterGallery({
  clientSlug,
  currentPool,
  activeStylePreset,
  activeStyleCategory,
  lockToActiveStyle = false,
  onUpdatePool,
  onToast,
  compact = false,
}: {
  clientSlug?: string;
  currentPool: PlanningCharacter[];
  activeStylePreset?: string;
  activeStyleCategory?: string;
  lockToActiveStyle?: boolean;
  onUpdatePool: (nextPool: PlanningCharacter[], toastMsg: string) => Promise<void> | void;
  onToast: (msg: string) => void;
  compact?: boolean;
}) {
  const [selectedStyle, setSelectedStyle] = useState<StarterStyleId>(() =>
    resolveInitialStyle(activeStylePreset, activeStyleCategory)
  );
  const [genderFilter, setGenderFilter] = useState<"all" | "man" | "woman" | "icon">("all");
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [progress, setProgress] = useState<number>(0);
  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const [totalSec, setTotalSec] = useState<number>(5);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [voiceOverrides, setVoiceOverrides] = useState<Record<string, string>>({});
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Automatically sync visible characters whenever the user switches Video Style above!
  useEffect(() => {
    const resolved = resolveInitialStyle(activeStylePreset, activeStyleCategory);
    setSelectedStyle(resolved);
    setGenderFilter("all");
  }, [activeStylePreset, activeStyleCategory]);

  function getAllowedVoicesForPreset(preset: StarterCharacterPreset) {
    if (preset.gender === "man") {
      return INDONESIAN_VOICE_PROFILES.filter((v) => v.gender === "man");
    }
    if (preset.gender === "woman") {
      return INDONESIAN_VOICE_PROFILES.filter((v) => v.gender === "woman");
    }
    return INDONESIAN_VOICE_PROFILES;
  }

  function getSelectedVoice(preset: StarterCharacterPreset, poolEntry?: PlanningCharacter): string {
    const raw = voiceOverrides[preset.id] || poolEntry?.voice || preset.voice;
    const allowed = getAllowedVoicesForPreset(preset);
    const resolved = resolveVoiceProfile(raw);
    if (allowed.some((v) => v.id === resolved.id)) return resolved.id;
    return allowed[0]?.id || resolved.id;
  }

  async function handleSelectVoice(
    preset: StarterCharacterPreset,
    newVoice: string,
    poolEntry?: PlanningCharacter
  ) {
    setVoiceOverrides((prev) => ({ ...prev, [preset.id]: newVoice }));
    if (poolEntry) {
      const next = currentPool.map((c) =>
        c.id === poolEntry.id ? { ...c, voice: newVoice } : c
      );
      const vp = resolveVoiceProfile(newVoice);
      await onUpdatePool(next, `🎙️ Suara "${preset.name}" diubah ke ${vp.label}`);
    }
    // If this card is currently playing intro, immediately audition the newly picked voice!
    if (playingId === preset.id) {
      handlePlayIntro(preset, newVoice, true);
    }
  }

  const availableCharacters = useMemo(
    () => getStarterCharactersForClient(clientSlug),
    [clientSlug]
  );

  const styleMeta = useMemo(
    () => STARTER_STYLES.find((s) => s.id === selectedStyle) || STARTER_STYLES[0],
    [selectedStyle]
  );

  const styleCharacters = useMemo(
    () => availableCharacters.filter((c) => c.styleId === selectedStyle),
    [availableCharacters, selectedStyle]
  );

  const hasExclusiveIconInStyle = useMemo(
    () => styleCharacters.some((c) => c.gender === "icon"),
    [styleCharacters]
  );

  const visiblePresets = useMemo(() => {
    const filtered = styleCharacters.filter(
      (c) => genderFilter === "all" || c.gender === genderFilter
    );
    // Put exclusive brand mascot first when viewing this workspace's style
    return [...filtered].sort((a, b) => Number(Boolean(b.isExclusiveMascot)) - Number(Boolean(a.isExclusiveMascot)));
  }, [styleCharacters, genderFilter]);

  function stopAudio() {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setPlayingId(null);
    setProgress(0);
    setElapsedSec(0);
  }

  async function handlePlayIntro(
    preset: StarterCharacterPreset,
    selectedVoice: string,
    forceRestart = false
  ) {
    if (playingId === preset.id && !forceRestart) {
      stopAudio();
      return;
    }
    stopAudio();
    setPlayingId(preset.id);
    setProgress(2);
    setElapsedSec(0);

    const vp = resolveVoiceProfile(selectedVoice);
    const defaultVp = resolveVoiceProfile(preset.voice);

    // If this character has a frame-exact audio-driven lip-synced MP4 AND we're on its synced default voice,
    // let the <video> element play its OWN embedded lip-synced Google Gemini audio track directly (0ms drift!).
    if (preset.introVideoUrl && vp.id === defaultVp.id) {
      setTotalSec(6);
      return;
    }

    const introScript =
      preset.slug === "ruang-iman-mascot" && vp.geminiVoice === "Orus"
        ? LUMEN_INTRO_SCRIPT
        : UNIFORM_CHARACTER_INTRO_SCRIPT;
    try {
      const res = await fetch("/api/planning/character-intro", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: preset.name,
          voice: selectedVoice,
          slug: preset.slug,
          introLine: introScript,
        }),
      });
      if (!res.ok) {
        stopAudio();
        onToast("Gagal memuat audio intro 5 detik.");
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audioRef.current = audio;
      audio.onloadedmetadata = () => {
        if (audio.duration && Number.isFinite(audio.duration)) {
          setTotalSec(Math.max(4, Math.round(audio.duration)));
        }
      };
      audio.onended = () => {
        URL.revokeObjectURL(url);
        stopAudio();
      };
      audio.onerror = () => {
        URL.revokeObjectURL(url);
        stopAudio();
      };
      timerRef.current = setInterval(() => {
        if (audio.duration && Number.isFinite(audio.duration)) {
          setElapsedSec(Math.floor(audio.currentTime));
          setTotalSec(Math.max(4, Math.round(audio.duration)));
          setProgress(Math.min(100, Math.round((audio.currentTime / audio.duration) * 100)));
        }
      }, 90);
      await audio.play();
    } catch {
      stopAudio();
      onToast("Gagal memutar intro karakter.");
    }
  }

  async function handleToggleInPool(preset: StarterCharacterPreset) {
    setBusyId(preset.id);
    try {
      const exists = currentPool.some(
        (c) => c.id === preset.id || c.name.toLowerCase() === preset.name.toLowerCase()
      );
      if (exists) {
        const next = currentPool.filter(
          (c) => c.id !== preset.id && c.name.toLowerCase() !== preset.name.toLowerCase()
        );
        await onUpdatePool(next, `"${preset.name}" dihapus dari Pool karakter.`);
      } else {
        const chosenVoice = voiceOverrides[preset.id] || preset.voice;
        const nextChar = {
          ...starterToPlanningCharacter(preset, currentPool.length === 0),
          voice: chosenVoice,
        };
        const next = [...currentPool, nextChar];
        await onUpdatePool(
          next,
          `✨ "${preset.name}" (${styleMeta.label}) ditambahkan ke Pool karakter!`
        );
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleSetAsMain(preset: StarterCharacterPreset) {
    setBusyId(`main-${preset.id}`);
    try {
      const exists = currentPool.some(
        (c) => c.id === preset.id || c.name.toLowerCase() === preset.name.toLowerCase()
      );
      let next: PlanningCharacter[];
      if (exists) {
        next = currentPool.map((c) => {
          const match = c.id === preset.id || c.name.toLowerCase() === preset.name.toLowerCase();
          return {
            ...c,
            avatarUrl: match ? preset.avatarUrl : c.avatarUrl,
            gender: match ? preset.gender : c.gender,
            styleId: match ? preset.styleId : c.styleId,
            isMain: match,
            active: match ? true : c.active,
          };
        });
      } else {
        const chosenVoice = voiceOverrides[preset.id] || preset.voice;
        const demoted = currentPool.map((c) => ({ ...c, isMain: false }));
        next = [{ ...starterToPlanningCharacter(preset, true), voice: chosenVoice }, ...demoted];
      }
      await onUpdatePool(
        next,
        `⭐ "${preset.name}" (${styleMeta.label}) ditetapkan sebagai Karakter Utama!`
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleAddAllStyle() {
    setBusyId("add-all");
    try {
      const existingIds = new Set(currentPool.map((c) => c.id));
      const existingNames = new Set(currentPool.map((c) => c.name.toLowerCase()));
      const toAdd = styleCharacters.filter(
        (p) => !existingIds.has(p.id) && !existingNames.has(p.name.toLowerCase())
      );
      if (toAdd.length === 0) {
        onToast(`Semua ${styleCharacters.length} karakter ${styleMeta.label} sudah ada di Pool.`);
        return;
      }
      const hasMain = currentPool.some((c) => c.isMain);
      const converted = toAdd.map((p, idx) =>
        starterToPlanningCharacter(p, !hasMain && idx === 0)
      );
      await onUpdatePool(
        [...currentPool, ...converted],
        `✅ ${converted.length} karakter ${styleMeta.label} masuk ke Pool!`
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="rounded-xl border border-white/[0.07] bg-slate-950/60 p-4 space-y-3.5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-white">
            <Users className="h-3.5 w-3.5 text-violet-400" />
            {lockToActiveStyle
              ? `Karakter Style ${styleMeta.label} (${styleCharacters.length} Pilihan)`
              : `Katalog Karakter Siap Pakai (${availableCharacters.length} Karakter · 7 Style)`}
          </div>
          <p className="mt-0.5 text-[11px] text-slate-400">
            {lockToActiveStyle ? (
              <>
                Hanya menampilkan karakter <strong className="text-slate-200">{styleMeta.label}</strong> sesuai Video Style yang dipilih di atas (2 Pria &amp; 2 Wanita{hasExclusiveIconInStyle ? " + 1 Maskot Eksklusif" : ""}).
              </>
            ) : (
              <>
                Tiap style punya <strong className="text-slate-200">4 karakter awal (2 Pria &amp; 2 Wanita)</strong> lengkap dengan DNA visual &amp; sample suara 5 detik.
              </>
            )}
          </p>
        </div>

        <button
          type="button"
          disabled={busyId === "add-all"}
          onClick={handleAddAllStyle}
          className="inline-flex items-center gap-1.5 rounded-lg border border-violet-500/35 bg-violet-500/15 px-2.5 py-1.5 text-[11px] font-semibold text-violet-200 transition hover:bg-violet-500/25 disabled:opacity-50"
        >
          <Plus className="h-3.5 w-3.5" />
          Pakai Semua {styleCharacters.length} ({styleMeta.label})
        </button>
      </div>

      {/* Style Badge (when locked to chosen Video Style) OR Full Style Tabs + Gender Filter */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        {lockToActiveStyle ? (
          <div className="inline-flex items-center gap-2 rounded-lg border border-violet-400/40 bg-violet-500/15 px-3 py-1 text-[11px] font-semibold text-violet-100">
            <span>{styleMeta.emoji}</span>
            <span>Style Aktif: {styleMeta.label}</span>
            <span className="text-[10px] font-normal text-violet-300/80">· {styleMeta.tag}</span>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-1.5">
            {STARTER_STYLES.map((st) => {
              const active = selectedStyle === st.id;
              const inStyleCount = currentPool.filter((c) => c.styleId === st.id).length;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => {
                    setSelectedStyle(st.id);
                    setGenderFilter("all");
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                    active
                      ? "border-violet-400/60 bg-violet-500/20 text-white"
                      : "border-white/[0.07] bg-white/[0.02] text-slate-400 hover:border-white/[0.14] hover:text-slate-200"
                  }`}
                >
                  <span>{st.emoji}</span>
                  <span>{st.label}</span>
                  {inStyleCount > 0 && (
                    <span className="rounded bg-emerald-500/20 px-1 py-0.2 text-[9px] font-semibold text-emerald-300">
                      {inStyleCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        <div className="flex items-center gap-1 rounded-lg border border-white/[0.07] bg-slate-900/80 p-0.5 text-[10px] font-semibold">
          {(
            [
              ["all", `Semua (${styleCharacters.length})`],
              ["man", "Pria (2)"],
              ["woman", "Wanita (2)"],
              ...(hasExclusiveIconInStyle ? ([["icon", "Maskot (1)"]] as const) : []),
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setGenderFilter(val)}
              className={`rounded-md px-2 py-1 transition ${
                genderFilter === val
                  ? "bg-white/[0.1] text-white"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* 4-Character Grid (2 Men + 2 Women) */}
      <div
        className={`grid grid-cols-1 gap-3 sm:grid-cols-2 ${
          compact ? "lg:grid-cols-4" : "xl:grid-cols-4"
        }`}
      >
        {visiblePresets.map((preset) => {
          const poolEntry = currentPool.find(
            (c) => c.id === preset.id || c.name.toLowerCase() === preset.name.toLowerCase()
          );
          const isInPool = Boolean(poolEntry);
          const isMain = Boolean(poolEntry?.isMain);
          const isPlaying = playingId === preset.id;
          const activeVoice = getSelectedVoice(preset, poolEntry);
          const voiceProfile = resolveVoiceProfile(activeVoice);

          return (
            <div
              key={preset.id}
              className={`group flex flex-col overflow-hidden rounded-xl border transition ${
                isMain
                  ? "border-amber-400/60 bg-amber-500/[0.06]"
                  : isInPool
                  ? "border-emerald-500/40 bg-emerald-500/[0.04]"
                  : "border-white/[0.07] bg-[#0C1220] hover:border-white/[0.15]"
              }`}
            >
              {/* Portrait Image OR Real Veo 3.1 Lite Talking Intro Video when Playing! */}
              <div
                className={`relative aspect-square w-full overflow-hidden bg-slate-900 ${
                  isPlaying ? "ring-2 ring-inset ring-emerald-400/80" : ""
                }`}
              >
                {isPlaying && preset.introVideoUrl ? (() => {
                  const useEmbeddedSyncedAudio =
                    voiceProfile.id === resolveVoiceProfile(preset.voice).id;
                  return (
                    <video
                      key={`${preset.id}-${activeVoice}`}
                      src={preset.introVideoUrl}
                      poster={preset.avatarUrl}
                      autoPlay
                      muted={!useEmbeddedSyncedAudio}
                      loop={!useEmbeddedSyncedAudio}
                      playsInline
                      onLoadedMetadata={(e) => {
                        if (useEmbeddedSyncedAudio) {
                          const d = e.currentTarget.duration;
                          if (d && Number.isFinite(d)) setTotalSec(Math.max(4, Math.round(d)));
                        }
                      }}
                      onTimeUpdate={(e) => {
                        if (useEmbeddedSyncedAudio) {
                          const v = e.currentTarget;
                          if (v.duration && Number.isFinite(v.duration)) {
                            setElapsedSec(Math.floor(v.currentTime));
                            setProgress(Math.min(100, Math.round((v.currentTime / v.duration) * 100)));
                          }
                        }
                      }}
                      onEnded={() => {
                        if (useEmbeddedSyncedAudio) stopAudio();
                      }}
                      className="h-full w-full object-cover"
                    />
                  );
                })() : (
                  <img
                    src={preset.avatarUrl}
                    alt={preset.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                  />
                )}

                {/* Subtle bottom gradient for subtitle legibility during playback */}
                {isPlaying && (
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent" />
                )}

                {/* Top Left Gender / Exclusive Badge OR Live Intro Video Indicator */}
                {isPlaying ? (
                  <span className="absolute left-2 top-2 inline-flex items-center gap-1.5 rounded-md border border-emerald-400/60 bg-slate-950/85 px-2 py-0.5 text-[10px] font-semibold text-emerald-300 backdrop-blur-md">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-ping" />
                    {preset.introVideoUrl ? "VEO LIVE" : "INTRO"} 0:0{Math.min(9, elapsedSec)} / 0:0{Math.min(9, totalSec)}
                  </span>
                ) : (
                  <span
                    className={`absolute left-2 top-2 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold backdrop-blur-md ${
                      preset.isExclusiveMascot
                        ? "border-amber-400/60 bg-amber-950/85 text-amber-200"
                        : preset.gender === "man"
                        ? "border-sky-400/40 bg-slate-950/75 text-sky-300"
                        : "border-rose-400/40 bg-slate-950/75 text-rose-300"
                    }`}
                  >
                    {preset.isExclusiveMascot
                      ? "✦ Eksklusif"
                      : preset.gender === "man"
                      ? "Pria"
                      : "Wanita"}
                  </span>
                )}

                {/* Top Right Active / Main Status */}
                {isMain ? (
                  <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-md border border-amber-400/60 bg-amber-500/90 px-1.5 py-0.5 text-[10px] font-bold text-slate-950 shadow">
                    <Star className="h-2.5 w-2.5 fill-slate-950" />
                    Utama
                  </span>
                ) : isInPool ? (
                  <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-md border border-emerald-400/50 bg-emerald-500/85 px-1.5 py-0.5 text-[10px] font-bold text-slate-950 shadow">
                    <Check className="h-2.5 w-2.5" />
                    Di Pool
                  </span>
                ) : null}

                {/* Live Video-Style Talking Subtitles + Equalizer while Playing */}
                {isPlaying && (() => {
                  const scriptText =
                    preset.slug === "ruang-iman-mascot" && voiceProfile.geminiVoice === "Orus"
                      ? LUMEN_INTRO_SCRIPT
                      : UNIFORM_CHARACTER_INTRO_SCRIPT;
                  const words = scriptText.split(" ");
                  const activeWordIdx = Math.min(
                    words.length - 1,
                    Math.floor((progress / 100) * words.length)
                  );
                  const windowStart = Math.max(0, activeWordIdx - 3);
                  const visibleChunk = words.slice(windowStart, windowStart + 9);

                  return (
                    <div className="pointer-events-none absolute inset-x-2 bottom-10 flex flex-col items-center gap-1.5">
                      {/* Animated 6-Bar Equalizer */}
                      <div className="flex h-3.5 items-end gap-0.5 rounded-full bg-slate-950/75 px-2 py-0.5 backdrop-blur-md">
                        {[0, 0.12, 0.24, 0.08, 0.2, 0.15].map((delay, idx) => (
                          <span
                            key={idx}
                            style={{ animationDelay: `${delay}s` }}
                            className="animate-eq-bar h-2.5 w-0.5 rounded-full bg-emerald-400"
                          />
                        ))}
                      </div>
                      {/* Reels-Style Karaoke Floating Subtitle Pill */}
                      <div className="max-w-full rounded-lg border border-white/15 bg-slate-950/85 px-2.5 py-1.5 text-center text-[10.5px] font-semibold leading-snug text-white shadow-lg backdrop-blur-md">
                        {visibleChunk.map((w, i) => {
                          const globalIdx = windowStart + i;
                          const isCurrent = globalIdx === activeWordIdx;
                          const isPast = globalIdx < activeWordIdx;
                          return (
                            <span
                              key={globalIdx}
                              className={
                                isCurrent
                                  ? "text-amber-300 font-bold"
                                  : isPast
                                  ? "text-white"
                                  : "text-slate-400"
                              }
                            >
                              {w}{" "}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}

                {/* Bottom Overlay Play Video Intro Button */}
                <button
                  type="button"
                  onClick={() => handlePlayIntro(preset, activeVoice)}
                  className={`absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-semibold backdrop-blur-md transition ${
                    isPlaying
                      ? "border-emerald-400 bg-emerald-500 text-slate-950"
                      : "border-white/15 bg-slate-950/80 text-white hover:bg-slate-900"
                  }`}
                >
                  {isPlaying ? (
                    <>
                      <Square className="h-2.5 w-2.5 fill-current" />
                      Stop
                    </>
                  ) : (
                    <>
                      <Play className="h-2.5 w-2.5 fill-current" />
                      Video Intro
                    </>
                  )}
                </button>

                {isPlaying && (
                  <div className="absolute bottom-0 left-0 right-0 h-1 bg-slate-900/80">
                    <div
                      className="h-full bg-emerald-400 transition-all duration-100"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                )}
              </div>

              {/* Card Body */}
              <div className="flex flex-1 flex-col justify-between p-3 space-y-2">
                <div>
                  <div className="flex items-center justify-between gap-1">
                    <span className="truncate text-[13px] font-semibold text-white">
                      {preset.name}
                    </span>
                    <span className="shrink-0 text-[10px] text-slate-400">
                      {voiceProfile.shortLabel}
                    </span>
                  </div>
                  <div className="mt-0.5 line-clamp-1 text-[11px] font-medium text-slate-400">
                    {preset.title}
                  </div>
                  <p className="mt-1 line-clamp-2 text-[10px] leading-relaxed text-slate-500">
                    {preset.personality}
                  </p>
                </div>

                {/* Built-in Gender-Matched Native Indonesian Voice Selector (Man -> Male Voices, Woman -> Female Voices) */}
                <div className="flex items-center gap-1 rounded-lg border border-white/[0.07] bg-slate-950/70 px-2 py-1">
                  <Volume2 className="h-3 w-3 shrink-0 text-emerald-400" />
                  <select
                    aria-label={`Pilih suara ${preset.name}`}
                    value={voiceProfile.id}
                    onChange={(e) => handleSelectVoice(preset, e.target.value, poolEntry)}
                    className="w-full bg-transparent text-[10px] font-medium text-slate-200 outline-none cursor-pointer"
                  >
                    {preset.gender === "man" ? (
                      INDONESIAN_VOICE_PROFILES.filter((v) => v.gender === "man").map((v) => (
                        <option key={v.id} value={v.id} className="bg-slate-900 text-white">
                          {v.label}
                        </option>
                      ))
                    ) : preset.gender === "woman" ? (
                      INDONESIAN_VOICE_PROFILES.filter((v) => v.gender === "woman").map((v) => (
                        <option key={v.id} value={v.id} className="bg-slate-900 text-white">
                          {v.label}
                        </option>
                      ))
                    ) : (
                      <>
                        <optgroup label="Suara Pria (Indonesia Lokal)" className="bg-slate-900 text-slate-200">
                          {INDONESIAN_VOICE_PROFILES.filter((v) => v.gender === "man").map((v) => (
                            <option key={v.id} value={v.id} className="bg-slate-900 text-white">
                              {v.label}
                            </option>
                          ))}
                        </optgroup>
                        <optgroup label="Suara Wanita (Indonesia Lokal)" className="bg-slate-900 text-slate-200">
                          {INDONESIAN_VOICE_PROFILES.filter((v) => v.gender === "woman").map((v) => (
                            <option key={v.id} value={v.id} className="bg-slate-900 text-white">
                              {v.label}
                            </option>
                          ))}
                        </optgroup>
                      </>
                    )}
                  </select>
                </div>

                {/* Action Buttons */}
                <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                  <button
                    type="button"
                    disabled={busyId === preset.id}
                    onClick={() => handleToggleInPool(preset)}
                    className={`inline-flex items-center justify-center gap-1 rounded-lg border py-1.5 text-[11px] font-medium transition ${
                      isInPool
                        ? "border-emerald-500/35 bg-emerald-500/15 text-emerald-300 hover:bg-rose-500/15 hover:border-rose-400/40 hover:text-rose-300"
                        : "border-white/[0.08] bg-white/[0.03] text-slate-200 hover:border-white/[0.18] hover:bg-white/[0.06]"
                    }`}
                  >
                    {isInPool ? (
                      <>
                        <Check className="h-3 w-3" />
                        Dipakai
                      </>
                    ) : (
                      <>
                        <Plus className="h-3 w-3" />
                        Tambah
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={busyId === `main-${preset.id}`}
                    onClick={() => handleSetAsMain(preset)}
                    className={`inline-flex items-center justify-center gap-1 rounded-lg border py-1.5 text-[11px] font-medium transition ${
                      isMain
                        ? "border-amber-400/60 bg-amber-400/20 text-amber-200"
                        : "border-white/[0.08] bg-white/[0.03] text-slate-300 hover:border-amber-400/50 hover:text-amber-200"
                    }`}
                  >
                    <Star
                      className={`h-3 w-3 ${isMain ? "fill-amber-400 text-amber-400" : ""}`}
                    />
                    Utama
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
