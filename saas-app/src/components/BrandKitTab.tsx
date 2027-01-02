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
  Heart,
  Share2,
  MessageCircle,
  Cpu,
  ChevronDown,
  UserCheck,
  ArrowRight,
  Star,
  Shuffle,
} from "lucide-react";
import { CharacterBoardBuilder } from "@/components/CharacterBoardBuilder";
import { StarterCharacterGallery } from "@/components/StarterCharacterGallery";
import { INDONESIAN_VOICE_PROFILES, resolveVoiceProfile } from "@/lib/voice-profiles";
import {
  BrandKitJson,
  CharacterBoardItem,
  ClientRow,
  CONTENT_PACKAGE_PRESETS,
  ConsistentCharacterConfig,
  ContentPackageConfig,
  ContentPackagePresetId,
  GOAL_META,
  GoalFocus,
  GrowthGoalConfig,
  NavPage,
  PlanningCharacter,
  STYLE_PRESETS,
  StyleCategory,
  StylePresetId,
  computeGrowthBlueprint,
  formatDateID,
  formatNum,
  normalizeContentPackage,
  normalizeGrowthGoal,
  parseFormattedNum,
} from "@/lib/studio-types";

export function BrandKitTab({
  client,
  sectionMode = "all",
  characterSlot,
  onNavigate,
  onSaved,
  onToast,
}: {
  client: ClientRow;
  sectionMode?: "all" | "setup" | "character-style";
  characterSlot?: React.ReactNode;
  onNavigate?: (page: NavPage) => void;
  onSaved: () => void;
  onToast: (msg: string) => void;
}) {
  const showSetupSections = sectionMode === "all" || sectionMode === "setup";
  const showCreativeSections = sectionMode === "all" || sectionMode === "character-style";
  const bk = client.brand_kit || {};
  const [name, setName] = useState(client.name);
  const [handle, setHandle] = useState(client.handle);
  const [niche, setNiche] = useState(client.niche);
  const [pillarsText, setPillarsText] = useState((client.pillars || []).join(", "));
  const initialPresetObj =
    STYLE_PRESETS.find((p) => p.id === bk.stylePreset) || STYLE_PRESETS[0];
  const initialMode: StyleCategory =
    bk.videoFormatMode === "motion-graphic" ||
    bk.videoFormatMode === "cartoon-conversation" ||
    bk.videoFormatMode === "human-ai"
      ? bk.videoFormatMode
      : initialPresetObj.category;
  const [stylePreset, setStylePreset] = useState<StylePresetId>(initialPresetObj.id);
  const [styleCategory, setStyleCategory] = useState<StyleCategory>(initialMode);
  const filteredPresets = STYLE_PRESETS.filter((p) =>
    Array.isArray(p.supportedModes)
      ? p.supportedModes.includes(styleCategory)
      : p.category === styleCategory
  );

  function handleSelectCategory(cat: StyleCategory) {
    setStyleCategory(cat);
    if (cat === "motion-graphic" || cat === "cartoon-conversation") {
      setPreviewSource("mode");
    } else {
      setPreviewSource("style");
    }
    const allowed = STYLE_PRESETS.filter((p) =>
      Array.isArray(p.supportedModes) ? p.supportedModes.includes(cat) : p.category === cat
    );
    if (!allowed.some((p) => p.id === stylePreset) && allowed[0]) {
      setStylePreset(allowed[0].id);
    }
  }

  // Consistent Character Board (Multi-Character 3-Panel Turnaround Sheets)
  const [charEnabled, setCharEnabled] = useState<boolean>(
    Boolean(bk.consistentCharacter?.enabled)
  );
  const initialCharacters: CharacterBoardItem[] = (() => {
    const existing = bk.consistentCharacter?.characters;
    if (Array.isArray(existing) && existing.length > 0) return existing;
    if (
      bk.consistentCharacter?.name ||
      bk.consistentCharacter?.dnaPrompt ||
      bk.consistentCharacter?.referenceImageUrl
    ) {
      return [
        {
          id: "char-main",
          name: bk.consistentCharacter.name || "Karakter Utama",
          role: "main",
          dnaPrompt: bk.consistentCharacter.dnaPrompt || "",
          boardImageUrl: bk.consistentCharacter.referenceImageUrl,
        },
      ];
    }
    return [];
  })();
  const [characters, setCharacters] = useState<CharacterBoardItem[]>(initialCharacters);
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
  const [previewSource, setPreviewSource] = useState<"style" | "mode">("style");
  const [openCards, setOpenCards] = useState({
    goal: false,
    pkg: false,
    brand: false,
    character: sectionMode === "character-style",
    style: false,
  });

  const allExpanded =
    sectionMode === "setup"
      ? openCards.goal && openCards.pkg
      : sectionMode === "character-style"
      ? openCards.brand && openCards.character && openCards.style
      : openCards.goal &&
        openCards.pkg &&
        openCards.brand &&
        openCards.character &&
        openCards.style;
  function toggleCard(key: keyof typeof openCards) {
    setOpenCards((prev) => ({ ...prev, [key]: !prev[key] }));
  }
  function toggleAllCards() {
    const next = !allExpanded;
    setOpenCards({
      goal: next,
      pkg: next,
      brand: next,
      character: next,
      style: next,
    });
  }

  const initialGoal = normalizeGrowthGoal(bk.growthGoal);
  const [goalFocus, setGoalFocus] = useState<GoalFocus>(initialGoal.focus);
  const [targetValue, setTargetValue] = useState<number>(initialGoal.targetValue);
  const [currentValue, setCurrentValue] = useState<number>(initialGoal.currentValue || 0);
  const [timeframeDays, setTimeframeDays] = useState<number>(initialGoal.timeframeDays);

  const initialPkg = normalizeContentPackage(bk.contentPackage);
  const [pkgPreset, setPkgPreset] = useState<ContentPackagePresetId>(initialPkg.preset);
  const [feedsPerMonth, setFeedsPerMonth] = useState<number>(initialPkg.feedsPerMonth);
  const [carouselsPerMonth, setCarouselsPerMonth] = useState<number>(initialPkg.carouselsPerMonth);
  const [minSlidesPerCarousel, setMinSlidesPerCarousel] = useState<number>(
    initialPkg.minSlidesPerCarousel
  );
  const [reelsPerMonth, setReelsPerMonth] = useState<number>(initialPkg.reelsPerMonth);

  function handleSelectPackage(nextPreset: ContentPackagePresetId) {
    setPkgPreset(nextPreset);
    if (nextPreset !== "custom") {
      const found = CONTENT_PACKAGE_PRESETS.find((p) => p.id === nextPreset);
      if (found) {
        setFeedsPerMonth(found.feedsPerMonth);
        setCarouselsPerMonth(found.carouselsPerMonth);
        setMinSlidesPerCarousel(found.minSlidesPerCarousel);
        setReelsPerMonth(found.reelsPerMonth);
      }
    }
  }

  const liveContentPackage: ContentPackageConfig = normalizeContentPackage({
    preset: pkgPreset,
    feedsPerMonth,
    carouselsPerMonth,
    minSlidesPerCarousel,
    reelsPerMonth,
  });
  const totalMonthlyPosts =
    liveContentPackage.feedsPerMonth +
    liveContentPackage.carouselsPerMonth +
    liveContentPackage.reelsPerMonth;
  const totalCarouselSlides =
    liveContentPackage.carouselsPerMonth * liveContentPackage.minSlidesPerCarousel;

  function handleSelectGoalFocus(nextFocus: GoalFocus) {
    setGoalFocus(nextFocus);
    setTargetValue(GOAL_META[nextFocus].defaultTarget);
  }

  const liveGoal: GrowthGoalConfig = {
    focus: goalFocus,
    targetValue,
    currentValue,
    timeframeDays,
  };
  const blueprint = computeGrowthBlueprint(liveGoal);
  const activeGoalMeta = blueprint.meta;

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
        videoFormatMode: styleCategory,
        stylePreset,
        styleNotes: styleNotes.trim(),
        growthGoal: liveGoal,
        contentPackage: liveContentPackage,
        characterPool: characterSlot ? client.brand_kit?.characterPool || poolCharacters : poolCharacters,
        consistentCharacter: {
          enabled: charEnabled,
          name: characters[0]?.name?.trim() || "",
          dnaPrompt: characters[0]?.dnaPrompt?.trim() || "",
          referenceImageUrl: characters[0]?.boardImageUrl?.trim() || undefined,
          characters,
        } satisfies ConsistentCharacterConfig,
        colors: {
          bgDark: primary,
          primary,
          primaryLight: primary,
          gold,
          goldLight: gold,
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

  const [poolCharacters, setPoolCharacters] = useState<PlanningCharacter[]>(
    bk.characterPool || []
  );

  async function handleUpdateStarterPool(nextPool: PlanningCharacter[], toastMsg: string) {
    setPoolCharacters(nextPool);
    const res = await fetch(`/api/clients/${client.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        brand_kit: {
          ...(client.brand_kit || {}),
          characterPool: nextPool,
        },
      }),
    });
    if (res.ok) {
      onToast(toastMsg);
      onSaved();
    } else {
      onToast("Gagal menyimpan perubahan Pool karakter.");
    }
  }

  const activePoolChars = poolCharacters.filter((c) => c.active);
  const mainPoolChar =
    activePoolChars.find((c) => c.isMain) ||
    poolCharacters.find((c) => c.isMain) ||
    activePoolChars[0] ||
    null;
  const allowRandomFiguran = bk.allowRandomFiguran ?? true;

  return (
    <form onSubmit={handleSave} className="space-y-3">
      <div className="flex items-center justify-end">
        <button
          type="button"
          onClick={toggleAllCards}
          className="rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 text-[11px] font-medium text-slate-300 transition hover:bg-white/[0.06] hover:text-white"
        >
          {allExpanded ? "Tutup Semua Kartu" : "Buka Semua Kartu"}
        </button>
      </div>

      {/* CARD 2: GOALS */}
      {showSetupSections && (
      <section className="overflow-hidden rounded-xl border border-white/[0.07] bg-[#0C1220]">
        <button
          type="button"
          onClick={() => toggleCard("goal")}
          className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-white/[0.02]"
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[13px] font-semibold text-white">
              <Target className="h-4 w-4 text-emerald-400" />
              2. Goals
            </div>
            <p className="mt-0.5 text-[11px] text-slate-400">
              Pilih tepat 1 target utama agar strategi Hook, Body, dan CTA AI tajam.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium tabular-nums ${blueprint.badgeColor}`}>
              {formatNum(targetValue)} {activeGoalMeta.label} • {timeframeDays} Hari
            </span>
            <ChevronDown
              className={`h-4 w-4 text-slate-400 transition-transform ${
                openCards.goal ? "rotate-180" : ""
              }`}
            />
          </div>
        </button>

        {openCards.goal && (
        <div className="border-t border-white/[0.06] p-5">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left: Single-Focus Goal Controls */}
          <div className="space-y-4 lg:col-span-6">
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Fokus Goal (Pilih 1)
              </label>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-5">
                {[
                  { id: "followers" as GoalFocus, label: "Followers", icon: Users },
                  { id: "views" as GoalFocus, label: "Views", icon: Eye },
                  { id: "likes" as GoalFocus, label: "Likes", icon: Heart },
                  { id: "shares" as GoalFocus, label: "Shares", icon: Share2 },
                  { id: "comments" as GoalFocus, label: "Comments", icon: MessageCircle },
                ].map((opt) => {
                  const active = goalFocus === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSelectGoalFocus(opt.id)}
                      className={`flex flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2.5 text-xs font-bold transition ${
                        active
                          ? "border-emerald-400 bg-emerald-500/15 text-emerald-200 ring-1 ring-emerald-400/40"
                          : "border-slate-800 bg-slate-900/60 text-slate-400 hover:border-slate-700 hover:text-white"
                      }`}
                    >
                      <opt.icon className="h-4 w-4" />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <label className={`text-xs font-bold ${activeGoalMeta.accentText}`}>
                  Target {activeGoalMeta.label}
                </label>
                <div className="flex gap-1.5">
                  {activeGoalMeta.presets.map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setTargetValue(v)}
                      className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                        targetValue === v
                          ? "bg-emerald-500 text-slate-950"
                          : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                      }`}
                    >
                      {v >= 1000000 ? `${v / 1000000}M` : `${v / 1000}K`}
                    </button>
                  ))}
                </div>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  value={formatNum(targetValue)}
                  onChange={(e) => setTargetValue(parseFormattedNum(e.target.value))}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm font-bold text-white outline-none"
                />
                <input
                  type="text"
                  inputMode="numeric"
                  value={currentValue > 0 ? formatNum(currentValue) : ""}
                  onChange={(e) => setCurrentValue(parseFormattedNum(e.target.value))}
                  placeholder={`${activeGoalMeta.label} saat ini`}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-300 outline-none"
                />
              </div>
              <div className="mt-1 flex justify-between text-[10px] text-slate-500">
                <span>Target {activeGoalMeta.label}</span>
                <span>Posisi saat ini (opsional)</span>
              </div>
            </div>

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
                Strategi AI Khusus {activeGoalMeta.label} ({timeframeDays} Hari • s/d{" "}
                {formatDateID(new Date(Date.now() + timeframeDays * 86400000))})
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2">
                <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5">
                  <div className="text-[10px] font-semibold text-slate-400">Jadwal</div>
                  <div className="mt-0.5 text-sm font-black text-white">
                    {blueprint.recommendedPostsPerWeek}× / mgg
                  </div>
                  <div className="text-[10px] text-slate-500">~{formatNum(blueprint.totalPlannedReels)} Reels</div>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5">
                  <div className="text-[10px] font-semibold text-slate-400">Target / Reel</div>
                  <div className={`mt-0.5 text-sm font-black ${activeGoalMeta.accentText}`}>
                    {formatNum(blueprint.targetAvgPerReel)}
                  </div>
                  <div className="text-[10px] text-slate-500">{activeGoalMeta.unit}</div>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5">
                  <div className="text-[10px] font-semibold text-slate-400">Est. Views</div>
                  <div className="mt-0.5 text-sm font-black text-amber-300">
                    {formatNum(blueprint.targetAvgViewsPerReel)}
                  </div>
                  <div className="text-[10px] text-slate-500">rata-rata / Reel</div>
                </div>
              </div>

              <div className="mt-3 space-y-1.5">
                <div className="text-[11px] font-bold text-slate-300">
                  Playbook Hook • Body • CTA otomatis untuk Content Plan:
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
              Benchmark: <strong className="text-slate-200">{blueprint.conversionTarget}</strong> • Klik <strong>Simpan</strong> di bawah agar AI memakai strategi ini.
            </div>
          </div>
        </div>
        </div>
        )}
      </section>
      )}

      {/* CARD 3: PACKAGE */}
      {showSetupSections && (
      <section className="overflow-hidden rounded-xl border border-white/[0.07] bg-[#0C1220]">
        <button
          type="button"
          onClick={() => toggleCard("pkg")}
          className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-white/[0.02]"
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[13px] font-semibold text-white">
              <Cpu className="h-4 w-4 text-sky-400" />
              3. Package
            </div>
            <p className="mt-0.5 text-[11px] text-slate-400">
              Pilih komposisi Feed, Carousel &amp; Reels per bulan untuk workspace ini.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span className="rounded-md border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 text-[11px] font-medium tabular-nums text-sky-300">
              {CONTENT_PACKAGE_PRESETS.find((p) => p.id === pkgPreset)?.name || "Custom"} • {formatNum(totalMonthlyPosts)} Konten/bln
            </span>
            <ChevronDown
              className={`h-4 w-4 text-slate-400 transition-transform ${
                openCards.pkg ? "rotate-180" : ""
              }`}
            />
          </div>
        </button>

        {openCards.pkg && (
        <div className="border-t border-white/[0.06] p-5">

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {CONTENT_PACKAGE_PRESETS.map((p) => {
            const active = pkgPreset === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => handleSelectPackage(p.id)}
                className={`flex flex-col justify-between rounded-xl border p-3.5 text-left transition ${
                  active
                    ? "border-sky-400 bg-sky-500/12 ring-1 ring-sky-400/50"
                    : "border-white/[0.07] bg-slate-900/50 hover:border-white/[0.14]"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold text-white">
                      {p.number}. {p.name}
                    </span>
                    {active && <CheckCircle2 className="h-4 w-4 shrink-0 text-sky-400" />}
                  </div>
                  <span className="mt-1 inline-block rounded bg-white/[0.06] px-1.5 py-0.5 text-[10px] font-medium text-amber-300">
                    {p.badge}
                  </span>
                  <p className="mt-2 text-[11px] leading-relaxed text-slate-400">{p.summary}</p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Custom Inputs when Custom is selected */}
        {pkgPreset === "custom" && (
          <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-sky-500/30 bg-slate-950/70 p-4 sm:grid-cols-4">
            <div>
              <label className="text-[11px] font-semibold text-slate-400">Feed / bulan</label>
              <input
                type="number"
                min={0}
                max={120}
                value={feedsPerMonth}
                onChange={(e) => setFeedsPerMonth(Math.max(0, Number(e.target.value) || 0))}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm font-bold text-white outline-none focus:border-sky-400"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-400">Carousel / bulan</label>
              <input
                type="number"
                min={0}
                max={120}
                value={carouselsPerMonth}
                onChange={(e) => setCarouselsPerMonth(Math.max(0, Number(e.target.value) || 0))}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm font-bold text-white outline-none focus:border-sky-400"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-400">
                Min. Gambar / Carousel
              </label>
              <input
                type="number"
                min={5}
                max={20}
                value={minSlidesPerCarousel}
                onChange={(e) => setMinSlidesPerCarousel(Math.max(5, Number(e.target.value) || 5))}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm font-bold text-white outline-none focus:border-sky-400"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-400">Reels / bulan</label>
              <input
                type="number"
                min={0}
                max={120}
                value={reelsPerMonth}
                onChange={(e) => setReelsPerMonth(Math.max(0, Number(e.target.value) || 0))}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm font-bold text-white outline-none focus:border-sky-400"
              />
            </div>
          </div>
        )}

        {/* Live Monthly Breakdown Bar */}
        <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-white/[0.06] bg-slate-950/60 px-3.5 py-2 text-xs text-slate-300">
          <span className="font-semibold text-white">Komposisi Aktif:</span>
          <span className="rounded-md bg-white/[0.04] px-2 py-0.5 font-medium text-slate-200 tabular-nums">
            {formatNum(liveContentPackage.feedsPerMonth)} Feed
          </span>
          <span className="rounded-md bg-white/[0.04] px-2 py-0.5 font-medium text-sky-300 tabular-nums">
            {formatNum(liveContentPackage.carouselsPerMonth)} Carousel
            {liveContentPackage.carouselsPerMonth > 0
              ? ` (min ${liveContentPackage.minSlidesPerCarousel} slide • ${formatNum(totalCarouselSlides)}+)`
              : ""}
          </span>
          <span className="rounded-md bg-white/[0.04] px-2 py-0.5 font-medium text-emerald-300 tabular-nums">
            {formatNum(liveContentPackage.reelsPerMonth)} Reels
          </span>
        </div>
        </div>
        )}
      </section>
      )}

      {/* CARD: BRAND ID */}
      {showCreativeSections && (
      <section className="overflow-hidden rounded-xl border border-white/[0.07] bg-[#0C1220]">
        <button
          type="button"
          onClick={() => toggleCard("brand")}
          className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-white/[0.02]"
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[13px] font-semibold text-white">
              <Palette className="h-4 w-4 text-amber-400" />
              {sectionMode === "character-style" ? "1. Brand ID" : "4. Brand ID"}
            </div>
            <p className="mt-0.5 text-[11px] text-slate-400">
              Nama brand, handle, niche, pilar konten, warna 60-30-10, suara &amp; CTA penutup.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <div className="hidden h-3.5 w-16 overflow-hidden rounded-full border border-white/[0.12] sm:flex">
              <div style={{ width: "60%", backgroundColor: primary }} />
              <div style={{ width: "30%", backgroundColor: gold }} />
              <div style={{ width: "10%", backgroundColor: accent }} />
            </div>
            <span className="rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-0.5 text-[11px] font-medium text-slate-300">
              {handle}
            </span>
            <ChevronDown
              className={`h-4 w-4 text-slate-400 transition-transform ${
                openCards.brand ? "rotate-180" : ""
              }`}
            />
          </div>
        </button>

        {openCards.brand && (
        <div className="space-y-4 border-t border-white/[0.06] p-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-slate-400">Brand Name</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-white/[0.08] bg-slate-950/70 px-3 py-2 text-xs text-white outline-none focus:border-emerald-400"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-400">Social Handle</label>
              <input
                value={handle}
                onChange={(e) => setHandle(e.target.value)}
                className="mt-1 w-full rounded-lg border border-white/[0.08] bg-slate-950/70 px-3 py-2 text-xs text-white outline-none focus:border-emerald-400"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-400">Niche / Positioning</label>
            <input
              value={niche}
              onChange={(e) => setNiche(e.target.value)}
              className="mt-1 w-full rounded-lg border border-white/[0.08] bg-slate-950/70 px-3 py-2 text-xs text-white outline-none focus:border-emerald-400"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-400">Content Pillars (comma separated)</label>
            <input
              value={pillarsText}
              onChange={(e) => setPillarsText(e.target.value)}
              className="mt-1 w-full rounded-lg border border-white/[0.08] bg-slate-950/70 px-3 py-2 text-xs text-white outline-none focus:border-emerald-400"
            />
          </div>

          {/* Live 60-30-10 Brand Identity Color Ratio Preview */}
          <div className="space-y-2.5 rounded-xl border border-white/[0.06] bg-slate-950/60 p-3.5">
            <div className="flex items-center justify-between text-[11px] font-semibold">
              <span className="text-slate-200">Warna Brand (60% Base • 30% Brand • 10% Pop Accent)</span>
              <span className="text-[10px] text-emerald-300">Langsung dipakai di Cloud Render</span>
            </div>
            <div className="flex h-3.5 w-full overflow-hidden rounded-full border border-white/[0.1]">
              <div style={{ width: "60%", backgroundColor: primary }} title="60% Base / Canvas" />
              <div style={{ width: "30%", backgroundColor: gold }} title="30% Brand Primary" />
              <div style={{ width: "10%", backgroundColor: accent }} title="10% Pop Accent" />
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {[
                ["60% Base / Canvas", primary, setPrimary],
                ["30% Brand Primary", gold, setGold],
                ["10% Pop Accent", accent, setAccent],
              ].map(([label, val, setter]) => (
                <div
                  key={String(label)}
                  className="flex items-center justify-between rounded-lg border border-white/[0.07] bg-slate-900/70 px-3 py-2"
                >
                  <span className="text-[11px] font-medium text-slate-300">{String(label)}</span>
                  <input
                    type="color"
                    value={String(val)}
                    onChange={(e) => (setter as (v: string) => void)(e.target.value)}
                    className="h-6 w-8 cursor-pointer rounded border-0 bg-transparent"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="text-xs font-semibold text-slate-400">
                Suara Default (Google Gemini • Indonesia Lokal)
              </label>
              <div className="mt-1 flex items-center gap-1.5">
                <select
                  value={resolveVoiceProfile(voice).id}
                  onChange={(e) => setVoice(e.target.value)}
                  className="w-full rounded-lg border border-white/[0.08] bg-slate-950/70 px-2.5 py-2 text-xs text-white outline-none"
                >
                  <optgroup label="Suara Pria (Indonesia Lokal)" className="bg-slate-900">
                    {INDONESIAN_VOICE_PROFILES.filter((v) => v.gender === "man").map((v) => (
                      <option key={v.id} value={v.id} className="bg-slate-900 text-white">
                        {v.label}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Suara Wanita (Indonesia Lokal)" className="bg-slate-900">
                    {INDONESIAN_VOICE_PROFILES.filter((v) => v.gender === "woman").map((v) => (
                      <option key={v.id} value={v.id} className="bg-slate-900 text-white">
                        {v.label}
                      </option>
                    ))}
                  </optgroup>
                </select>
                <button
                  type="button"
                  onClick={async () => {
                    const vp = resolveVoiceProfile(voice);
                    try {
                      const res = await fetch("/api/planning/character-intro", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ voice: vp.id, text: vp.sampleLine }),
                      });
                      if (!res.ok) return onToast("Gagal memuat sample suara.");
                      const blob = await res.blob();
                      const url = URL.createObjectURL(blob);
                      const a = new Audio(url);
                      a.onended = () => URL.revokeObjectURL(url);
                      await a.play();
                    } catch {
                      onToast("Gagal memutar sample suara.");
                    }
                  }}
                  title="Test Suara"
                  className="shrink-0 rounded-lg border border-emerald-500/35 bg-emerald-500/15 px-2.5 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-400">Voice Pace</label>
              <select
                value={defaultRate}
                onChange={(e) => setDefaultRate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-white/[0.08] bg-slate-950/70 px-3 py-2 text-xs text-white outline-none"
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
                className="mt-1 w-full rounded-lg border border-white/[0.08] bg-slate-950/70 px-3 py-2 text-xs text-white outline-none"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-400">Outro CTA Pill</label>
            <input
              value={defaultCta}
              onChange={(e) => setDefaultCta(e.target.value)}
              className="mt-1 w-full rounded-lg border border-white/[0.08] bg-slate-950/70 px-3 py-2 text-xs text-white outline-none"
            />
          </div>

          {stylePreset === "dark-studio" && (
            <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-white/[0.07] bg-slate-900/50 p-3">
              <input
                type="checkbox"
                checked={useHostOutro}
                onChange={(e) => setUseHostOutro(e.target.checked)}
                className="h-4 w-4 accent-emerald-500"
              />
              <div>
                <div className="text-xs font-semibold text-white">Include 3D Male Prof Outro Sign-Off</div>
                <div className="text-[11px] text-slate-400">
                  Uncheck for 100% faceless motion-graphics Reels.
                </div>
              </div>
            </label>
          )}
        </div>
        )}
      </section>
      )}

      {/* CARD: CHARACTER */}
      {showCreativeSections && (
      <section className="overflow-hidden rounded-xl border border-white/[0.07] bg-[#0C1220]">
        <button
          type="button"
          onClick={() => toggleCard("character")}
          className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-white/[0.02]"
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[13px] font-semibold text-white">
              <UserCheck className="h-4 w-4 text-violet-400" />
              {sectionMode === "character-style" ? "2. Character" : "5. Character"}
            </div>
            <p className="mt-0.5 text-[11px] text-slate-400">
              Karakter utama, multi-cast pool, arahan gaya karakter &amp; Character Board 3-Sudut.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span className="rounded-md border border-violet-500/30 bg-violet-500/10 px-2 py-0.5 text-[11px] font-medium text-violet-300">
              {mainPoolChar
                ? `${mainPoolChar.emoji} ${mainPoolChar.name}${activePoolChars.length > 1 ? ` +${activePoolChars.length - 1}` : ""}`
                : characters.length > 0
                ? `${characters.length} Board Aktif`
                : "Belum diatur"}
            </span>
            <ChevronDown
              className={`h-4 w-4 text-slate-400 transition-transform ${
                openCards.character ? "rotate-180" : ""
              }`}
            />
          </div>
        </button>

        {openCards.character && (
        <div className="space-y-4 border-t border-white/[0.06] p-5">
          {characterSlot ? (
            characterSlot
          ) : (
            <>
              {/* Active Character Pool Summary + Direct Jump */}
              <div className="rounded-xl border border-white/[0.07] bg-slate-950/60 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold text-white">
                      Pool Karakter Akun ({activePoolChars.length} aktif dari {poolCharacters.length})
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      Pilih Karakter Utama, aktifkan multi-cast, random figuran &amp; dengar sample intro 5 detik.
                    </p>
                  </div>
                  {onNavigate && (
                    <button
                      type="button"
                      onClick={() => onNavigate("characters")}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-violet-500/30 bg-violet-500/15 px-3 py-1.5 text-[11px] font-semibold text-violet-200 transition hover:bg-violet-500/25"
                    >
                      Kelola Pool &amp; Intro 5s
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {poolCharacters.length > 0 ? (
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {poolCharacters.map((ch) => (
                      <span
                        key={ch.id}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] font-medium ${
                          ch.isMain
                            ? "border-amber-400/40 bg-amber-500/10 text-amber-200"
                            : ch.active
                            ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
                            : "border-white/[0.06] bg-white/[0.02] text-slate-500"
                        }`}
                      >
                        {ch.avatarUrl ? (
                          <img
                            src={ch.avatarUrl}
                            alt={ch.name}
                            className="h-5 w-5 rounded-md object-cover"
                          />
                        ) : (
                          <span>{ch.emoji}</span>
                        )}
                        <span>{ch.name}</span>
                        {ch.isMain && <Star className="h-3 w-3 fill-amber-400 text-amber-400" />}
                      </span>
                    ))}
                    {allowRandomFiguran && (
                      <span className="inline-flex items-center gap-1 rounded-lg border border-sky-500/25 bg-sky-500/10 px-2.5 py-1 text-[11px] font-medium text-sky-300">
                        <Shuffle className="h-3 w-3" />
                        Random Figuran ON
                      </span>
                    )}
                  </div>
                ) : (
                  <div className="mt-3 rounded-lg border border-dashed border-white/[0.08] px-3 py-2.5 text-[11px] text-slate-400">
                    Belum ada karakter di Pool. Pilih langsung dari <strong className="text-slate-200">Katalog Karakter di bawah</strong> (2 Pria &amp; 2 Wanita per style).
                  </div>
                )}
              </div>

              {/* 28 Starter Characters Gallery (4 per Style: 2 Men + 2 Women + Workspace Exclusives) */}
              <StarterCharacterGallery
                clientSlug={client.client_slug}
                currentPool={poolCharacters}
                activeStylePreset={stylePreset}
                activeStyleCategory={styleCategory}
                onUpdatePool={handleUpdateStarterPool}
                onToast={onToast}
                compact
              />
            </>
          )}

          {/* Character & Story Direction Notes */}
          <div>
            <label className="text-xs font-semibold text-slate-400">
              Arahan Karakter &amp; Gaya Cerita (Dikirim ke AI Script &amp; Scene Generator)
            </label>
            <textarea
              rows={2}
              value={styleNotes}
              onChange={(e) => setStyleNotes(e.target.value)}
              placeholder="Contoh: Karakter pakai hoodie batik modern, pembawaan cepat & blak-blakan, relatable dengan UMKM..."
              className="mt-1 w-full rounded-lg border border-white/[0.08] bg-slate-950/70 px-3 py-2 text-xs text-white outline-none focus:border-violet-400"
            />
          </div>

          {/* 3-Angle Character Board (for Human AI / Visual Consistency) */}
          <CharacterBoardBuilder
            clientId={client.id}
            clientSlug={client.client_slug}
            styleCategory={styleCategory}
            enabled={charEnabled}
            characters={characters}
            onChangeEnabled={setCharEnabled}
            onChangeCharacters={setCharacters}
            onReloadClient={onSaved}
            onToast={onToast}
          />
        </div>
        )}
      </section>
      )}

      {/* CARD: VIDEO STYLE */}
      {showCreativeSections && (
      <section className="overflow-hidden rounded-xl border border-white/[0.07] bg-[#0C1220]">
        <button
          type="button"
          onClick={() => toggleCard("style")}
          className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-white/[0.02]"
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[13px] font-semibold text-white">
              <Sparkles className="h-4 w-4 text-amber-400" />
              {sectionMode === "character-style" ? "3. Video Style" : "6. Video Style"}
            </div>
            <p className="mt-0.5 text-[11px] text-slate-400">
              Pilih konsep video: <strong className="text-slate-200">Motion Graphic</strong>, <strong className="text-slate-200">Cartoon Conversation</strong>, atau <strong className="text-slate-200">Human AI</strong>.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
              {styleCategory === "motion-graphic"
                ? "Motion Graphic"
                : styleCategory === "cartoon-conversation"
                ? "Cartoon Dialog"
                : "Human AI"}{" "}
              • {activePreset.previewEmoji} {activePreset.name}
            </span>
            <ChevronDown
              className={`h-4 w-4 text-slate-400 transition-transform ${
                openCards.style ? "rotate-180" : ""
              }`}
            />
          </div>
        </button>

        {openCards.style && (
        <div className="border-t border-white/[0.06] p-5">

        {/* 3 Sub-Cards: 1. Motion Graphic (1-way) | 2. Cartoon Conversation (2-person) | 3. Human AI */}
        <div className="mb-4 grid grid-cols-1 gap-3 md:grid-cols-3">
          <button
            type="button"
            onClick={() => handleSelectCategory("motion-graphic")}
            className={`flex items-start justify-between gap-2.5 rounded-xl border p-3.5 text-left transition ${
              styleCategory === "motion-graphic"
                ? "border-emerald-400 bg-emerald-500/12 ring-1 ring-emerald-400/50"
                : "border-white/[0.07] bg-slate-900/50 hover:border-white/[0.14]"
            }`}
          >
            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-base">🎨</span>
                <span className="text-[13px] font-semibold text-white">1. Motion Graphic</span>
              </div>
              <span className="mt-1 inline-block rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-medium text-emerald-300">
                1-Way Story • 20% Cartoon / 80% Motion
              </span>
              <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
                Narasi 1 arah (edukasi, cerita &amp; data seperti @GarisPustaka • Render Rp0).
              </p>
            </div>
            {styleCategory === "motion-graphic" && (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            )}
          </button>

          <button
            type="button"
            onClick={() => handleSelectCategory("cartoon-conversation")}
            className={`flex items-start justify-between gap-2.5 rounded-xl border p-3.5 text-left transition ${
              styleCategory === "cartoon-conversation"
                ? "border-sky-400 bg-sky-500/12 ring-1 ring-sky-400/50"
                : "border-white/[0.07] bg-slate-900/50 hover:border-white/[0.14]"
            }`}
          >
            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-base">💬</span>
                <span className="text-[13px] font-semibold text-white">2. Cartoon Conversation</span>
              </div>
              <span className="mt-1 inline-block rounded bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-medium text-sky-300">
                2-Person Dialog • 1 Human + 1 Icon
              </span>
              <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
                Percakapan 2 karakter (1 manusia + 1 ikon, 2 suara berbeda • Render Rp0).
              </p>
            </div>
            {styleCategory === "cartoon-conversation" && (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-sky-400" />
            )}
          </button>

          <button
            type="button"
            onClick={() => handleSelectCategory("human-ai")}
            className={`flex items-start justify-between gap-2.5 rounded-xl border p-3.5 text-left transition ${
              styleCategory === "human-ai"
                ? "border-amber-400 bg-amber-500/12 ring-1 ring-amber-400/50"
                : "border-white/[0.07] bg-slate-900/50 hover:border-white/[0.14]"
            }`}
          >
            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-base">🧑</span>
                <span className="text-[13px] font-semibold text-white">3. Human AI</span>
              </div>
              <span className="mt-1 inline-block rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-medium text-amber-300">
                Full Human AI • Influencer &amp; UGC
              </span>
              <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
                AI Influencer &amp; Video Produk Real 8s (kunci wajah di kartu 5. Character).
              </p>
            </div>
            {styleCategory === "human-ai" && (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-amber-400" />
            )}
          </button>
        </div>

        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1fr_280px]">
          {/* Left: Compact Scalable Tile Grid */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <span>
                Pilih Gaya Visual ({filteredPresets.length} Konsep)
              </span>
              <span className="normal-case font-medium text-slate-500">
                {styleCategory === "motion-graphic"
                  ? "Format: 1 Narator (Edukasi / Cerita)"
                  : styleCategory === "cartoon-conversation"
                  ? "Format: Dialog 2 Suara (1 Human + 1 Icon)"
                  : "Format: Full Human AI"}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {filteredPresets.map((preset) => {
                const selected = stylePreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setStylePreset(preset.id);
                      setPreviewSource("style");
                    }}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition ${
                      selected
                        ? styleCategory === "human-ai"
                          ? "border-amber-400 bg-amber-500/15 ring-1 ring-amber-400/50"
                          : styleCategory === "cartoon-conversation"
                          ? "border-sky-400 bg-sky-500/15 ring-1 ring-sky-400/50"
                          : "border-emerald-400 bg-emerald-500/15 ring-1 ring-emerald-400/50"
                        : "border-white/[0.07] bg-slate-900/50 hover:border-white/[0.14]"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-800/90 text-base">
                        {preset.previewEmoji}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold text-white">
                          {preset.name}
                        </div>
                        <div className="truncate text-[9px] font-medium text-slate-400">
                          {preset.tag}
                        </div>
                      </div>
                    </div>
                    {selected && (
                      <CheckCircle2
                        className={`h-3.5 w-3.5 shrink-0 ${
                          styleCategory === "human-ai"
                            ? "text-amber-400"
                            : styleCategory === "cartoon-conversation"
                            ? "text-sky-400"
                            : "text-emerald-400"
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Selected Style 1-Line Summary */}
            <div className="rounded-xl border border-white/[0.06] bg-slate-950/60 px-3.5 py-2.5 text-xs text-slate-300">
              <span className="font-semibold text-white">
                {activePreset.previewEmoji} {activePreset.name}:
              </span>{" "}
              {activePreset.bestFor}{" "}
              <span className="text-[11px] text-slate-500">({activePreset.references})</span>
            </div>

            {styleCategory === "human-ai" && (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3.5 text-xs text-slate-300">
                <div className="font-semibold text-amber-300">
                  Human AI Studio (5. Produksi &amp; Tayang → Buat Manual):
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span className="rounded bg-slate-900 px-2 py-0.5 font-medium text-white">1. Script</span>
                  <span className="text-slate-500">→</span>
                  <span className="rounded bg-slate-900 px-2 py-0.5 font-medium text-white">2. Storyboard</span>
                  <span className="text-slate-500">→</span>
                  <span className="rounded bg-slate-900 px-2 py-0.5 font-medium text-white">3. Text-to-Image + QC</span>
                  <span className="text-slate-500">→</span>
                  <span className="rounded bg-amber-500/20 px-2 py-0.5 font-semibold text-amber-300">4. Image-to-Video 8s</span>
                </div>
              </div>
            )}
          </div>

          {/* Right: Live 9:16 Phone Sample right beside the chosen buttons */}
          <div className="flex flex-col items-center rounded-xl border border-white/[0.07] bg-slate-950/70 p-3.5">
            <div className="mb-2.5 flex w-full items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-1.5 text-xs font-semibold text-slate-300">
                <Smartphone className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                <span className="truncate">
                  {previewSource === "mode" && styleCategory !== "human-ai"
                    ? styleCategory === "cartoon-conversation"
                      ? "Sample: 2-Person Dialog"
                      : "Sample: Motion Graphic"
                    : activePreset.name}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMuted(!muted)}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-white/[0.08] bg-slate-900 px-2 py-1 text-[10px] font-medium text-slate-200 hover:bg-slate-800"
              >
                {muted ? (
                  <VolumeX className="h-3 w-3 text-slate-400" />
                ) : (
                  <Volume2 className="h-3 w-3 text-emerald-400" />
                )}
                {muted ? "Unmute" : "Sound ON"}
              </button>
            </div>

            {styleCategory !== "human-ai" && (
              <div className="mb-2.5 grid w-full grid-cols-2 gap-1 rounded-lg border border-white/[0.07] bg-slate-900/80 p-1 text-[10px] font-semibold">
                <button
                  type="button"
                  onClick={() => setPreviewSource("style")}
                  className={`rounded-md py-1 transition ${
                    previewSource === "style"
                      ? "bg-slate-800 text-white"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  Gaya: {activePreset.name}
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewSource("mode")}
                  className={`rounded-md py-1 transition ${
                    previewSource === "mode"
                      ? styleCategory === "cartoon-conversation"
                        ? "bg-sky-500/20 text-sky-300"
                        : "bg-emerald-500/20 text-emerald-300"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {styleCategory === "cartoon-conversation"
                    ? "Demo 2 Karakter"
                    : "Demo 1 Narator"}
                </button>
              </div>
            )}

            {(() => {
              const videoSrc =
                previewSource === "mode" && styleCategory === "motion-graphic"
                  ? "/samples/sample_motion_graphic.mp4"
                  : previewSource === "mode" && styleCategory === "cartoon-conversation"
                  ? "/samples/concept6_dialog_3d.mp4"
                  : activePreset.sampleVideo;
              return (
                <div className="relative aspect-[9/16] w-56 overflow-hidden rounded-[22px] border-4 border-slate-700 bg-black shadow-2xl">
                  <video
                    key={videoSrc}
                    src={videoSrc}
                    autoPlay
                    loop
                    muted={muted}
                    playsInline
                    controls
                    className="h-full w-full object-cover"
                  />
                </div>
              );
            })()}
          </div>
        </div>
        </div>
        )}
      </section>
      )}

      {/* Always-visible Save Bar so you can save after editing any card */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/25 bg-[#0C1220] px-4 py-3">
        <div className="text-[11px] text-slate-400">
          Klik kartu mana saja di atas untuk ubah pengaturan, lalu simpan sekaligus di sini.
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50"
        >
          <Save className="h-3.5 w-3.5" />
          {saving
            ? "Menyimpan..."
            : sectionMode === "character-style"
            ? "Simpan Brand ID & Style"
            : "Simpan Pengaturan Akun"}
        </button>
      </div>
    </form>
  );
}
