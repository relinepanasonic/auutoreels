"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Sparkles,
  Newspaper,
  Users,
  Globe2,
  Plus,
  Trash2,
  Save,
  CheckSquare,
  Square,
  Zap,
  ExternalLink,
  TrendingUp,
  Award,
  Search,
  Loader2,
  ChevronDown,
  Rocket,
  FolderPlus,
  Check,
  X,
  Star,
  Shuffle,
  Play,
  Square as StopIcon,
  Volume2,
  ArrowRight,
} from "lucide-react";
import {
  AccountBriefConfig,
  BrandKitJson,
  ClientRow,
  NavPage,
  PlanningCharacter,
  TopicPoolItem,
  formatNum,
  formatRupiah,
} from "@/lib/studio-types";
import { VIRAL_NICHE_POOL, ViralNichePoolItem } from "@/lib/viral-niche-pool";
import { StarterCharacterGallery } from "@/components/StarterCharacterGallery";
import { INDONESIAN_VOICE_PROFILES, resolveVoiceProfile } from "@/lib/voice-profiles";

export type PlanningPoolSubTab = "ideas" | "characters";

function scoreColor(score: number): string {
  if (score >= 90) return "border-emerald-500/50 bg-emerald-500/15 text-emerald-300";
  if (score >= 80) return "border-sky-500/50 bg-sky-500/15 text-sky-300";
  if (score >= 70) return "border-amber-500/50 bg-amber-500/15 text-amber-300";
  return "border-slate-700 bg-slate-800/70 text-slate-300";
}

function sourceBadge(type: TopicPoolItem["sourceType"]) {
  switch (type) {
    case "indonesia-news":
      return { label: "🇮🇩 Berita ID" };
    case "history-archive":
      return { label: "📚 Sejarah / Arsip" };
    case "evergreen-viral":
      return { label: "🔥 Evergreen Viral" };
    default:
      return { label: "✍️ Manual" };
  }
}

export function PlanningPoolsPanel({
  client,
  activeView,
  overrideStylePreset,
  overrideStyleCategory,
  lockToActiveStyle = false,
  onNavigate,
  onClientUpdated,
  onWorkspaceCreated,
  onToast,
  onEpisodesDrafted,
}: {
  client: ClientRow;
  activeView: PlanningPoolSubTab;
  overrideStylePreset?: string;
  overrideStyleCategory?: string;
  lockToActiveStyle?: boolean;
  onNavigate?: (page: NavPage) => void;
  onClientUpdated: () => void;
  onWorkspaceCreated?: (newClientId: string) => void;
  onToast: (msg: string) => void;
  onEpisodesDrafted: () => void;
}) {
  const bk: BrandKitJson = client.brand_kit || {};

  // === 1. Account Brief State ===
  const defaultBrief =
    bk.accountBrief?.brief ||
    (client.client_slug === "umkm-menuju-digital"
      ? "Sejarah e-commerce Indonesia dari tahun 1999 hingga unicorn modern + berita terbaru Tokopedia, Shopee, TikTok Shop, aturan marketplace, dan strategi praktis UMKM Indonesia."
      : client.niche || "");
  const defaultKeywords =
    bk.accountBrief?.newsKeywords ||
    (client.client_slug === "umkm-menuju-digital"
      ? "e-commerce Indonesia berita hari ini, Shopee Tokopedia TikTok Shop, UMKM digital Indonesia"
      : `${client.niche || client.name} Indonesia`);

  const [brief, setBrief] = useState(defaultBrief);
  const [newsKeywords, setNewsKeywords] = useState(defaultKeywords);
  const [includeIndonesiaNews, setIncludeIndonesiaNews] = useState(
    bk.accountBrief?.includeIndonesiaNews ?? true
  );
  const [includeHistoryEvergreen, setIncludeHistoryEvergreen] = useState(
    bk.accountBrief?.includeHistoryEvergreen ?? true
  );
  const [tone, setTone] = useState(
    bk.accountBrief?.tone || "Edukatif santai, cepat, penuh plot twist & data Rupiah nyata"
  );
  const [briefOpen, setBriefOpen] = useState(!bk.accountBrief?.brief);
  const [savingBrief, setSavingBrief] = useState(false);

  // === 2. Global Viral Niche Pool (Integrated inside 2. Ide & Berita!) ===
  const [nicheDrawerOpen, setNicheDrawerOpen] = useState(false);
  const [nicheCategory, setNicheCategory] = useState<string>("Semua");
  const [nicheSort, setNicheSort] = useState<"rank" | "views" | "rpm">("rank");
  const [selectedNicheIds, setSelectedNicheIds] = useState<string[]>(() => {
    if (Array.isArray(bk.selectedViralNicheIds) && bk.selectedViralNicheIds.length > 0) {
      return bk.selectedViralNicheIds;
    }
    const matched = VIRAL_NICHE_POOL.find(
      (n) => n.name.toLowerCase() === (client.niche || "").toLowerCase()
    );
    return matched ? [matched.id] : [];
  });
  const [applyingNiches, setApplyingNiches] = useState(false);
  const [creatingNicheId, setCreatingNicheId] = useState<string | null>(null);

  // === 3. Topic Pool State ===
  const [topics, setTopics] = useState<TopicPoolItem[]>(
    Array.isArray(bk.topicPool) ? bk.topicPool : []
  );
  const [topicFilter, setTopicFilter] = useState<
    "all" | "s-tier" | "indonesia-news" | "history-archive" | "pool"
  >("all");
  const [selectedTopicIds, setSelectedTopicIds] = useState<string[]>([]);
  const [researching, setResearching] = useState(false);
  const [bulkGenerating, setBulkGenerating] = useState(false);
  const [showAddTopic, setShowAddTopic] = useState(false);
  const [manualTitle, setManualTitle] = useState("");
  const [manualFact, setManualFact] = useState("");
  const [scoringManual, setScoringManual] = useState(false);

  // === 4. Character Pool State (Multi-Char + Main + Random Figuran + 5s Intro) ===
  const [characters, setCharacters] = useState<PlanningCharacter[]>(() => {
    const raw = Array.isArray(bk.characterPool) ? bk.characterPool : [];
    const hasMain = raw.some((c) => c.isMain);
    return raw.map((c, idx) => ({
      ...c,
      isMain: hasMain ? Boolean(c.isMain) : idx === 0,
      introLine:
        c.introLine ||
        `Halo, aku ${c.name}! Siap nemenin konten ${client.name} biar makin seru dan gampang dipahami.`,
    }));
  });
  const [allowRandomFiguran, setAllowRandomFiguran] = useState<boolean>(
    Boolean(bk.allowRandomFiguran)
  );
  const [figuranNotes, setFiguranNotes] = useState<string>(
    bk.figuranNotes || "Pelanggan kaget, admin gudang, kurir ekspedisi, bos kantor"
  );
  const [suggestingChars, setSuggestingChars] = useState(false);
  const [showAddChar, setShowAddChar] = useState(false);
  const [cName, setCName] = useState("");
  const [cRole, setCRole] = useState<PlanningCharacter["role"]>("host");
  const [cEmoji, setCEmoji] = useState("🧑‍💻");
  const [cVoice, setCVoice] = useState<string>("gemini:Puck");
  const [cVisual, setCVisual] = useState("");
  const [cPersonality, setCPersonality] = useState("");
  const [cIntroLine, setCIntroLine] = useState("");

  // 5-Second Character Intro Player State
  const [playingIntroId, setPlayingIntroId] = useState<string | null>(null);
  const [introProgress, setIntroProgress] = useState<number>(0); // 0..100 over 5s
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      if (timerRef.current) clearInterval(timerRef.current);
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  function stopIntroSample() {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setPlayingIntroId(null);
    setIntroProgress(0);
  }

  async function handlePlayIntro5s(ch: PlanningCharacter) {
    if (playingIntroId === ch.id) {
      stopIntroSample();
      return;
    }
    stopIntroSample();

    const line =
      ch.introLine?.trim() ||
      `Halo, aku ${ch.name}! Siap nemenin konten ${client.name} tiap hari biar makin seru dan mudah dipahami.`;

    setPlayingIntroId(ch.id);
    setIntroProgress(8);

    try {
      const slug = ch.id === "exclusive-ruang-iman-lumen" ? "ruang-iman-mascot" : "";
      const res = await fetch("/api/planning/character-intro", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: line,
          voice: ch.voice,
          slug,
        }),
      });
      if (!res.ok) {
        stopIntroSample();
        onToast("Gagal memuat audio suara karakter.");
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audioRef.current = audio;

      timerRef.current = setInterval(() => {
        if (audio.duration && Number.isFinite(audio.duration)) {
          setIntroProgress(Math.min(100, Math.round((audio.currentTime / audio.duration) * 100)));
        }
      }, 100);

      audio.onended = () => {
        URL.revokeObjectURL(url);
        setIntroProgress(100);
        setTimeout(() => stopIntroSample(), 250);
      };
      audio.onerror = () => {
        URL.revokeObjectURL(url);
        stopIntroSample();
      };
      await audio.play();
    } catch {
      stopIntroSample();
      onToast("Gagal memutar suara karakter.");
    }
  }

  async function handleChangeCharVoice(charId: string, newVoice: string) {
    const next = characters.map((c) => (c.id === charId ? { ...c, voice: newVoice } : c));
    setCharacters(next);
    await persistBrandKitPatch({ characterPool: next });
    const vp = resolveVoiceProfile(newVoice);
    onToast(`🎙️ Suara diubah ke ${vp.label} (Google Gemini TTS — Logat Indonesia Lokal)`);
  }

  const currentBriefPayload: AccountBriefConfig = {
    brief: brief.trim(),
    newsKeywords: newsKeywords.trim(),
    includeIndonesiaNews,
    includeHistoryEvergreen,
    regionFocus: "Indonesia",
    tone: tone.trim(),
  };

  async function persistBrandKitPatch(
    patch: Partial<BrandKitJson>,
    extraClientFields?: Record<string, unknown>
  ) {
    const res = await fetch(`/api/clients/${client.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...(extraClientFields || {}),
        brand_kit: {
          ...(client.brand_kit || {}),
          ...patch,
        },
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Gagal menyimpan perubahan");
    onClientUpdated();
  }

  async function handleSaveBrief() {
    setSavingBrief(true);
    try {
      await persistBrandKitPatch({ accountBrief: currentBriefPayload });
      onToast("Brief & kata kunci berita Indonesia tersimpan!");
      setBriefOpen(false);
    } catch (e) {
      onToast(`Error: ${e instanceof Error ? e.message : "gagal simpan"}`);
    } finally {
      setSavingBrief(false);
    }
  }

  async function handleToggleNiche(nicheId: string) {
    const nextIds = selectedNicheIds.includes(nicheId)
      ? selectedNicheIds.filter((id) => id !== nicheId)
      : [...selectedNicheIds, nicheId];
    setSelectedNicheIds(nextIds);
    try {
      await persistBrandKitPatch({ selectedViralNicheIds: nextIds });
    } catch {
      // optimistic
    }
  }

  async function handleApplySelectedNiches() {
    const chosen = VIRAL_NICHE_POOL.filter((n) => selectedNicheIds.includes(n.id));
    if (chosen.length === 0) {
      onToast("Pilih minimal 1 niche terlebih dahulu.");
      return;
    }
    setApplyingNiches(true);
    try {
      const combinedBrief = chosen.map((n) => `[${n.name}] ${n.sampleBrief}`).join(" ");
      const combinedKeywords = Array.from(
        new Set(
          chosen.flatMap((n) =>
            n.sampleNewsKeywords
              .split(",")
              .map((k) => k.trim())
              .filter(Boolean)
          )
        )
      )
        .slice(0, 6)
        .join(", ");
      const combinedPillars = Array.from(
        new Set(chosen.flatMap((n) => n.samplePillars))
      ).slice(0, 6);
      const combinedNicheLabel =
        chosen.length === 1
          ? chosen[0].name
          : chosen.map((n) => n.name.split(",")[0].trim()).join(" + ");

      const nextBrief: AccountBriefConfig = {
        brief: combinedBrief,
        newsKeywords: combinedKeywords,
        includeIndonesiaNews: true,
        includeHistoryEvergreen: true,
        regionFocus: "Indonesia",
        tone: "Edukatif cepat, retensi tinggi, cocok audiens Indonesia",
      };

      const seededChars: PlanningCharacter[] =
        characters.length > 0
          ? characters
          : chosen[0].starterCharacters.map((c, idx) => ({
              ...c,
              id: `char-niche-${Date.now()}-${idx}`,
              isMain: idx === 0,
              introLine: `Halo, aku ${c.name}! Siap nemenin kamu bahas ${chosen[0].name} setiap hari.`,
            }));

      await persistBrandKitPatch(
        {
          selectedViralNicheIds: selectedNicheIds,
          accountBrief: nextBrief,
          characterPool: seededChars,
        },
        {
          niche: combinedNicheLabel.slice(0, 140),
          pillars: combinedPillars,
        }
      );

      setBrief(nextBrief.brief);
      setNewsKeywords(nextBrief.newsKeywords);
      if (characters.length === 0) setCharacters(seededChars);
      setNicheDrawerOpen(false);
      setBriefOpen(true);
      onToast(
        `✅ ${chosen.length} Niche diterapkan ke Brief & Keyword Berita! Klik "Riset Berita ID + Sejarah" untuk menghasilkan judul.`
      );
    } catch (e) {
      onToast(`Error: ${e instanceof Error ? e.message : "gagal menerapkan niche"}`);
    } finally {
      setApplyingNiches(false);
    }
  }

  async function handleCreateWorkspaceFromNiche(niche: ViralNichePoolItem) {
    setCreatingNicheId(niche.id);
    try {
      const slugHandle = `@${niche.id.replace(/[^a-z0-9]/g, "").slice(0, 16)}`;
      const res = await fetch("/api/clients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: niche.name.slice(0, 38),
          handle: slugHandle,
          niche: niche.name,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.client?.id) {
        onToast(`Gagal membuat akun: ${data.error || "error"}`);
        return;
      }
      const newId = data.client.id as string;
      const seededChars: PlanningCharacter[] = niche.starterCharacters.map((c, idx) => ({
        ...c,
        id: `char-niche-${Date.now()}-${idx}`,
        isMain: idx === 0,
        introLine: `Halo, aku ${c.name}! Host ${niche.name} yang siap bikin harimu makin seru.`,
      }));
      await fetch(`/api/clients/${newId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pillars: niche.samplePillars,
          brand_kit: {
            ...(data.client.brand_kit || {}),
            selectedViralNicheIds: [niche.id],
            videoFormatMode: niche.recommendedMode,
            stylePreset: niche.recommendedStyle,
            accountBrief: {
              brief: niche.sampleBrief,
              newsKeywords: niche.sampleNewsKeywords,
              includeIndonesiaNews: true,
              includeHistoryEvergreen: true,
              regionFocus: "Indonesia",
              tone: "Edukatif cepat, plot twist kuat",
            },
            characterPool: seededChars,
          },
        }),
      });
      onToast(`Akun baru "${data.client.name}" siap dengan Brief & Karakter!`);
      onWorkspaceCreated?.(newId);
    } finally {
      setCreatingNicheId(null);
    }
  }

  async function handleResearchTopics() {
    setResearching(true);
    try {
      const res = await fetch("/api/planning/pools", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId: client.id,
          action: "research_topics",
          accountBrief: currentBriefPayload,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onToast(`Riset error: ${data.error}`);
        return;
      }
      setTopics(data.topicPool || []);
      onClientUpdated();
      const usageNote = data.usage ? ` · ${formatRupiah(data.usage.costIdr)}` : "";
      onToast(
        `Berhasil! +${data.addedCount} judul ber-skor dari ${data.liveNewsCount} berita Indonesia hari ini + sejarah${usageNote}.`
      );
    } finally {
      setResearching(false);
    }
  }

  async function handleAddManualTopic() {
    if (!manualTitle.trim()) return;
    setScoringManual(true);
    try {
      const res = await fetch("/api/planning/pools", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId: client.id,
          action: "score_manual_topic",
          title: manualTitle.trim(),
          factSummary: manualFact.trim(),
          accountBrief: currentBriefPayload,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onToast(`Error: ${data.error}`);
        return;
      }
      setTopics(data.topicPool || []);
      setManualTitle("");
      setManualFact("");
      setShowAddTopic(false);
      onClientUpdated();
      onToast(
        `Judul ditambahkan! Skor Viral: ${data.item?.score?.total ?? "-"}/100 (${data.item?.score?.tier || "A"}).`
      );
    } finally {
      setScoringManual(false);
    }
  }

  async function handleDeleteTopic(topicId: string) {
    const next = topics.filter((t) => t.id !== topicId);
    setTopics(next);
    setSelectedTopicIds((prev) => prev.filter((id) => id !== topicId));
    await persistBrandKitPatch({ topicPool: next });
  }

  function toggleSelectTopic(topicId: string) {
    setSelectedTopicIds((prev) =>
      prev.includes(topicId)
        ? prev.filter((id) => id !== topicId)
        : prev.length >= 5
        ? (onToast("Maksimal 5 judul sekali buat."), prev)
        : [...prev, topicId]
    );
  }

  async function handleBulkGenerate(idsToRun?: string[]) {
    const ids = idsToRun || selectedTopicIds;
    if (ids.length === 0) return;
    setBulkGenerating(true);
    try {
      const res = await fetch("/api/planning/pools", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId: client.id,
          action: "bulk_generate",
          topicIds: ids,
          accountBrief: currentBriefPayload,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onToast(`Error: ${data.error}`);
        return;
      }
      setTopics(data.topicPool || topics);
      setSelectedTopicIds([]);
      const okCount = data.created?.length || 0;
      onToast(`🎉 ${okCount} script selesai dibuat & masuk ke 5. Produksi & Tayang!`);
      if (okCount > 0) onEpisodesDrafted();
    } finally {
      setBulkGenerating(false);
    }
  }

  // === Character Pool Actions ===
  async function handleSuggestCharacters() {
    setSuggestingChars(true);
    try {
      const res = await fetch("/api/planning/pools", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId: client.id,
          action: "suggest_characters",
          accountBrief: currentBriefPayload,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onToast(`Error: ${data.error}`);
        return;
      }
      setCharacters(data.characterPool || []);
      onClientUpdated();
      onToast(`+${data.addedCount} karakter konsisten + script intro 5 detik ditambahkan!`);
    } finally {
      setSuggestingChars(false);
    }
  }

  async function handleAddCharacter() {
    if (!cName.trim() || !cVisual.trim()) {
      onToast("Nama karakter dan ciri visual wajib diisi.");
      return;
    }
    const nextChar: PlanningCharacter = {
      id: `char-${Date.now()}`,
      name: cName.trim(),
      role: cRole,
      emoji: cEmoji.trim() || "🧑",
      voice: cVoice,
      visualSignature: cVisual.trim(),
      personality: cPersonality.trim() || "Ramah, tajam, natural bahasa Indonesia",
      introLine:
        cIntroLine.trim() ||
        `Halo, aku ${cName.trim()}! Siap nemenin kamu di ${client.name} biar kontennya makin seru.`,
      isMain: characters.length === 0,
      active: true,
    };
    const next = [...characters, nextChar];
    setCharacters(next);
    setCName("");
    setCVisual("");
    setCPersonality("");
    setCIntroLine("");
    setShowAddChar(false);
    await persistBrandKitPatch({ characterPool: next });
    onToast(`Karakter "${nextChar.name}" disimpan ke Pool!`);
  }

  async function handleSetMainCharacter(charId: string) {
    const next = characters.map((c) => ({
      ...c,
      isMain: c.id === charId,
      active: c.id === charId ? true : c.active,
    }));
    setCharacters(next);
    await persistBrandKitPatch({ characterPool: next });
    const picked = next.find((c) => c.id === charId);
    onToast(`⭐ "${picked?.name}" dijadikan Karakter Utama untuk ${client.name}!`);
  }

  async function handleToggleCharActive(charId: string) {
    const next = characters.map((c) => (c.id === charId ? { ...c, active: !c.active } : c));
    setCharacters(next);
    await persistBrandKitPatch({ characterPool: next });
  }

  async function handleDeleteChar(charId: string) {
    const next = characters.filter((c) => c.id !== charId);
    setCharacters(next);
    await persistBrandKitPatch({ characterPool: next });
  }

  async function handleSaveFiguranSetting(nextEnabled: boolean, nextNotes?: string) {
    setAllowRandomFiguran(nextEnabled);
    const notesVal = nextNotes ?? figuranNotes;
    await persistBrandKitPatch({
      allowRandomFiguran: nextEnabled,
      figuranNotes: notesVal,
    });
    onToast(
      nextEnabled
        ? "🎲 Random Figuran AKTIF — AI bisa menambahkan aktor figuran acak sesuai kebutuhan cerita."
        : "Random Figuran dimatikan — cerita fokus pada Karakter Utama & Cast aktif saja."
    );
  }

  const filteredTopics = useMemo(() => {
    return topics.filter((t) => {
      if (topicFilter === "s-tier") return (t.score?.total || 0) >= 90;
      if (topicFilter === "indonesia-news") return t.sourceType === "indonesia-news";
      if (topicFilter === "history-archive")
        return t.sourceType === "history-archive" || t.sourceType === "evergreen-viral";
      if (topicFilter === "pool") return t.status === "pool";
      return true;
    });
  }, [topics, topicFilter]);

  const nicheCategories = useMemo(
    () => ["Semua", ...Array.from(new Set(VIRAL_NICHE_POOL.map((n) => n.category)))],
    []
  );

  const sortedNiches = useMemo(() => {
    const base =
      nicheCategory === "Semua"
        ? [...VIRAL_NICHE_POOL]
        : VIRAL_NICHE_POOL.filter((n) => n.category === nicheCategory);
    if (nicheSort === "views") {
      return base.sort((a, b) => b.monthlyViewsVolume - a.monthlyViewsVolume);
    }
    if (nicheSort === "rpm") {
      return base.sort((a, b) => b.monetizationRpmIdr - a.monetizationRpmIdr);
    }
    return base.sort((a, b) => a.rank - b.rank);
  }, [nicheCategory, nicheSort]);

  const chosenNiches = VIRAL_NICHE_POOL.filter((n) => selectedNicheIds.includes(n.id));

  // =========================================================================
  // ROOM 2: IDE & BERITA (GLOBAL VIRAL NICHE POOL + BRIEF + LIVE NEWS + TOPICS)
  // =========================================================================
  if (activeView === "ideas") {
    const avgScore =
      topics.length > 0
        ? Math.round(topics.reduce((acc, t) => acc + (t.score?.total || 0), 0) / topics.length)
        : 0;
    const sTierCount = topics.filter((t) => (t.score?.total || 0) >= 90).length;

    return (
      <div className="space-y-5">
        {/* SECTION A: GLOBAL VIRAL NICHE POOL (COLLAPSIBLE RIGHT INSIDE IDE & BERITA!) */}
        <section className="overflow-hidden rounded-2xl border border-amber-500/30 bg-[#0F172A]/90">
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 text-sm font-extrabold text-white">
                <Globe2 className="h-4 w-4 text-amber-400" />
                Pool Niche Viral Dunia (Top {VIRAL_NICHE_POOL.length})
                {chosenNiches.length > 0 && (
                  <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                    {chosenNiches.length} Dipilih
                  </span>
                )}
              </div>
              {chosenNiches.length > 0 ? (
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  {chosenNiches.map((n) => (
                    <span
                      key={n.id}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-bold text-emerald-200"
                    >
                      <span className="text-amber-300">#{n.rank}</span> {n.name}
                      <button
                        type="button"
                        onClick={() => handleToggleNiche(n.id)}
                        className="ml-0.5 rounded p-0.5 text-emerald-300 hover:bg-emerald-500/20"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              ) : (
                <p className="mt-0.5 text-xs text-slate-400">
                  Pilih 1 atau lebih niche paling viral di dunia (lengkap Rank, Volume &amp; Score) untuk memperbarui arah Brief &amp; riset berita kapan saja.
                </p>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {chosenNiches.length > 0 && nicheDrawerOpen && (
                <button
                  type="button"
                  disabled={applyingNiches}
                  onClick={handleApplySelectedNiches}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-extrabold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
                >
                  {applyingNiches ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Rocket className="h-3.5 w-3.5" />
                  )}
                  Terapkan ke Brief
                </button>
              )}
              <button
                type="button"
                onClick={() => setNicheDrawerOpen(!nicheDrawerOpen)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/10 px-3.5 py-2 text-xs font-bold text-amber-200 hover:bg-amber-500/20"
              >
                {nicheDrawerOpen ? "Tutup Daftar Niche" : "Pilih / Update Niche"}
                <ChevronDown
                  className={`h-4 w-4 transition-transform ${
                    nicheDrawerOpen ? "rotate-180" : ""
                  }`}
                />
              </button>
            </div>
          </div>

          {nicheDrawerOpen && (
            <div className="space-y-3 border-t border-slate-800 bg-[#0B1221] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {nicheCategories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setNicheCategory(cat)}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                        nicheCategory === cat
                          ? "border-amber-400/50 bg-amber-500/15 text-amber-200"
                          : "border-slate-800 bg-slate-900/60 text-slate-400 hover:text-white"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1 rounded-xl border border-slate-800 bg-[#0F172A] p-1 text-[11px] font-semibold">
                  {(
                    [
                      ["rank", "Rank"],
                      ["views", "Views"],
                      ["rpm", "Nilai Rp"],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setNicheSort(key)}
                      className={`rounded-lg px-2.5 py-1 transition ${
                        nicheSort === key
                          ? "bg-amber-400 font-bold text-slate-950"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="max-h-[420px] divide-y divide-slate-800/70 overflow-y-auto rounded-xl border border-slate-800/80 bg-[#0D1524]">
                {sortedNiches.map((n) => {
                  const isSelected = selectedNicheIds.includes(n.id);
                  return (
                    <div
                      key={n.id}
                      className={`flex flex-col gap-3 p-4 transition lg:flex-row lg:items-center lg:justify-between ${
                        isSelected ? "bg-emerald-500/[0.07]" : "hover:bg-slate-900/50"
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        <div className="flex shrink-0 flex-col items-center gap-1">
                          <span className="text-xs font-black text-amber-300">#{n.rank}</span>
                          <span
                            className={`rounded-md border px-1.5 py-0.5 text-[10px] font-bold ${scoreColor(
                              n.viralScore
                            )}`}
                          >
                            {n.viralScore}
                          </span>
                        </div>

                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold text-white">{n.name}</span>
                            {isSelected && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                                <Check className="h-3 w-3" /> Dipilih
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-400">
                            <span>
                              <TrendingUp className="mr-1 inline h-3 w-3 text-emerald-400" />
                              <strong className="text-white">{formatNum(n.monthlyViewsVolume)}</strong> views/bln
                            </span>
                            <span>
                              <strong className="text-amber-300">
                                {formatRupiah(n.monetizationRpmIdr)}
                              </strong>{" "}
                              / 1M views
                            </span>
                            <span>Kompetisi {n.competition}</span>
                            <span className="hidden sm:inline text-slate-500">
                              Ref: {n.worldReferences.slice(0, 3).join(", ")}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleNiche(n.id)}
                          className={`inline-flex w-24 items-center justify-center gap-1 rounded-xl py-1.5 text-xs font-bold transition ${
                            isSelected
                              ? "border border-emerald-400/60 bg-emerald-500/20 text-emerald-200"
                              : "bg-emerald-500 text-slate-950 hover:bg-emerald-400"
                          }`}
                        >
                          {isSelected ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                          {isSelected ? "Dipilih" : "Pilih"}
                        </button>
                        {onWorkspaceCreated && (
                          <button
                            type="button"
                            disabled={creatingNicheId === n.id}
                            onClick={() => handleCreateWorkspaceFromNiche(n)}
                            className="inline-flex w-28 items-center justify-center gap-1 rounded-xl border border-slate-700/80 py-1.5 text-[11px] font-semibold text-slate-300 hover:bg-slate-800 hover:text-white disabled:opacity-50"
                          >
                            {creatingNicheId === n.id ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <FolderPlus className="h-3 w-3 text-amber-400" />
                            )}
                            Akun Baru
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* SECTION B: ACCOUNT BRIEF & LIVE INDONESIA NEWS KEYWORDS */}
        <section className="overflow-hidden rounded-2xl border border-slate-800/90 bg-[#0F172A]/90">
          <button
            type="button"
            onClick={() => setBriefOpen(!briefOpen)}
            className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left hover:bg-slate-900/40"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-sm font-extrabold text-white">
                <Newspaper className="h-4 w-4 text-emerald-400" />
                Brief &amp; Kata Kunci Riset Berita Indonesia — {client.name}
              </div>
              <p className="mt-0.5 truncate text-xs text-slate-400">
                {brief || "Atur arah konten dan kata kunci berita Indonesia hari ini."}
              </p>
            </div>
            <ChevronDown
              className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
                briefOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {briefOpen && (
            <div className="space-y-3 border-t border-slate-800 p-5">
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Brief Akun
                </label>
                <textarea
                  rows={2}
                  value={brief}
                  onChange={(e) => setBrief(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3.5 py-2.5 text-xs text-white outline-none focus:border-emerald-400"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Kata Kunci Berita Indonesia (pisah koma)
                  </label>
                  <input
                    value={newsKeywords}
                    onChange={(e) => setNewsKeywords(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3.5 py-2 text-xs text-white outline-none focus:border-emerald-400"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Gaya Bahasa / Tone
                  </label>
                  <input
                    value={tone}
                    onChange={(e) => setTone(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3.5 py-2 text-xs text-white outline-none focus:border-emerald-400"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIncludeIndonesiaNews(!includeIndonesiaNews)}
                    className={`rounded-lg border px-3 py-1.5 text-[11px] font-bold transition ${
                      includeIndonesiaNews
                        ? "border-rose-400/50 bg-rose-500/15 text-rose-200"
                        : "border-slate-800 bg-slate-900 text-slate-400"
                    }`}
                  >
                    {includeIndonesiaNews ? "✓" : "○"} 🇮🇩 Live Berita Indonesia Hari Ini
                  </button>
                  <button
                    type="button"
                    onClick={() => setIncludeHistoryEvergreen(!includeHistoryEvergreen)}
                    className={`rounded-lg border px-3 py-1.5 text-[11px] font-bold transition ${
                      includeHistoryEvergreen
                        ? "border-amber-400/50 bg-amber-500/15 text-amber-200"
                        : "border-slate-800 bg-slate-900 text-slate-400"
                    }`}
                  >
                    {includeHistoryEvergreen ? "✓" : "○"} 📚 Sejarah &amp; Evergreen
                  </button>
                </div>

                <button
                  type="button"
                  disabled={savingBrief}
                  onClick={handleSaveBrief}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
                >
                  <Save className="h-3.5 w-3.5" />
                  {savingBrief ? "Menyimpan..." : "Simpan Brief"}
                </button>
              </div>
            </div>
          )}
        </section>

        {/* SECTION C: SCORED TOPIC / TITLE POOL */}
        <section className="rounded-2xl border border-slate-800/90 bg-[#0F172A]/90 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="flex items-center gap-2 text-base font-extrabold text-white">
                <Search className="h-4 w-4 text-sky-400" />
                Pool Ide &amp; Judul ({topics.length})
              </h3>
              <p className="mt-0.5 text-xs text-slate-400">
                Berita Indonesia hari ini + arsip sejarah dengan Skor Viral (0–100).
                {topics.length > 0 && (
                  <span className="ml-2 font-bold text-emerald-300">
                    Rata-rata: {avgScore}/100 · {sTierCount} S-Tier
                  </span>
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowAddTopic(!showAddTopic)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-bold text-slate-200 hover:bg-slate-800"
              >
                <Plus className="h-3.5 w-3.5" />
                Judul Manual
              </button>
              <button
                type="button"
                disabled={researching}
                onClick={handleResearchTopics}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
              >
                {researching ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                {researching ? "Meriset Berita ID..." : "🔍 Riset Berita ID + Sejarah"}
              </button>
              {onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate("plan")}
                  className="inline-flex items-center gap-1 rounded-xl border border-sky-500/40 bg-sky-500/10 px-3 py-2 text-xs font-bold text-sky-300 hover:bg-sky-500/20"
                >
                  Ke Content Plan <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {showAddTopic && (
            <div className="rounded-xl border border-slate-700 bg-slate-950/70 p-4 space-y-2.5">
              <input
                value={manualTitle}
                onChange={(e) => setManualTitle(e.target.value)}
                placeholder="Tulis ide judul manual (otomatis dinilai Skor Viral 0–100 oleh AI)..."
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white outline-none focus:border-sky-400"
              />
              <input
                value={manualFact}
                onChange={(e) => setManualFact(e.target.value)}
                placeholder="Catatan fakta singkat (opsional)..."
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-200 outline-none focus:border-sky-400"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddTopic(false)}
                  className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-bold text-slate-300"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={scoringManual || !manualTitle.trim()}
                  onClick={handleAddManualTopic}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3.5 py-1.5 text-xs font-extrabold text-slate-950 disabled:opacity-50"
                >
                  {scoringManual ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Award className="h-3.5 w-3.5" />}
                  Simpan &amp; Nilai Skor
                </button>
              </div>
            </div>
          )}

          {/* Filter Pills */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  ["all", `Semua (${topics.length})`],
                  ["s-tier", `S-Tier 90+ (${sTierCount})`],
                  [
                    "indonesia-news",
                    `Berita ID (${topics.filter((t) => t.sourceType === "indonesia-news").length})`,
                  ],
                  [
                    "history-archive",
                    `Sejarah/Evergreen (${
                      topics.filter(
                        (t) => t.sourceType === "history-archive" || t.sourceType === "evergreen-viral"
                      ).length
                    })`,
                  ],
                  ["pool", `Siap Pakai (${topics.filter((t) => t.status === "pool").length})`],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTopicFilter(key)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                    topicFilter === key
                      ? "bg-slate-800 text-white"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {selectedTopicIds.length > 0 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedTopicIds([])}
                  className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-400 hover:text-white"
                >
                  Batal ({selectedTopicIds.length})
                </button>
                <button
                  type="button"
                  disabled={bulkGenerating}
                  onClick={() => handleBulkGenerate()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-extrabold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50"
                >
                  {bulkGenerating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Zap className="h-3.5 w-3.5" />}
                  Buat {selectedTopicIds.length} Script → Produksi
                </button>
              </div>
            )}
          </div>

          {filteredTopics.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-700/80 bg-slate-950/30 p-10 text-center">
              <div className="text-sm font-bold text-white">Belum ada ide judul</div>
              <p className="mx-auto mt-1.5 max-w-md text-xs text-slate-400">
                Klik <strong className="text-emerald-300">🔍 Riset Berita ID + Sejarah</strong> di atas agar AI menarik berita Indonesia hari ini dan langsung memberi skor viral.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-800/70 overflow-hidden rounded-2xl border border-slate-800/80 bg-[#0B1221]">
              {filteredTopics.map((item) => {
                const checked = selectedTopicIds.includes(item.id);
                const badge = sourceBadge(item.sourceType);
                const sc = item.score || {
                  total: 80,
                  hookPower: 80,
                  trendFreshness: 80,
                  dopaminePotential: 80,
                  brandFit: 80,
                  tier: "A",
                  rationale: "",
                };
                return (
                  <div
                    key={item.id}
                    className={`group p-4 sm:px-5 sm:py-4 transition ${
                      checked ? "bg-emerald-500/[0.06]" : "hover:bg-slate-900/50"
                    }`}
                  >
                    <div className="flex items-center gap-3.5">
                      <button
                        type="button"
                        onClick={() => toggleSelectTopic(item.id)}
                        className="shrink-0 text-slate-500 transition hover:text-emerald-300"
                      >
                        {checked ? (
                          <CheckSquare className="h-4 w-4 text-emerald-400" />
                        ) : (
                          <Square className="h-4 w-4" />
                        )}
                      </button>

                      <div
                        className={`flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl border ${scoreColor(
                          sc.total
                        )}`}
                      >
                        <span className="text-sm font-black leading-none">{sc.total}</span>
                        <span className="mt-0.5 text-[9px] font-bold opacity-85">{sc.tier}</span>
                      </div>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-400">
                          <span className="font-semibold text-slate-300">{badge.label}</span>
                          {item.sourceName && (
                            <>
                              <span className="text-slate-600">·</span>
                              {item.sourceUrl && item.sourceUrl.startsWith("http") ? (
                                <a
                                  href={item.sourceUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 text-slate-400 underline-offset-2 hover:text-sky-300 hover:underline"
                                >
                                  {item.sourceName}
                                  {item.sourceDate ? ` (${item.sourceDate})` : ""}
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                              ) : (
                                <span>
                                  {item.sourceName}
                                  {item.sourceDate ? ` (${item.sourceDate})` : ""}
                                </span>
                              )}
                            </>
                          )}
                          {item.status !== "pool" && (
                            <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                              {item.status === "queued" ? "Di Produksi" : "Live"}
                            </span>
                          )}
                        </div>

                        <div className="text-sm font-bold leading-snug text-white sm:text-[15px]">
                          {item.title}
                        </div>

                        {item.hookIdea && (
                          <div className="line-clamp-1 text-xs text-slate-400">
                            &ldquo;{item.hookIdea}&rdquo;
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 pt-0.5 text-[11px] text-slate-500">
                          <span>Hook {sc.hookPower}</span>
                          <span>·</span>
                          <span>Trend {sc.trendFreshness}</span>
                          <span>·</span>
                          <span>Dopamine {sc.dopaminePotential}</span>
                          <span>·</span>
                          <span>Fit {sc.brandFit}</span>
                        </div>
                      </div>

                      {/* Pixel-Aligned Right Action Column (Zero Zig-Zag!) */}
                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          disabled={bulkGenerating}
                          onClick={() => handleBulkGenerate([item.id])}
                          className="inline-flex w-24 items-center justify-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/12 py-2 text-xs font-bold text-emerald-300 transition hover:bg-emerald-500 hover:text-slate-950 disabled:opacity-50"
                        >
                          <Zap className="h-3.5 w-3.5" />
                          Buat
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteTopic(item.id)}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 opacity-50 transition hover:bg-rose-500/10 hover:text-rose-400 group-hover:opacity-100"
                          title="Hapus ide"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    );
  }

  // =========================================================================
  // ROOM 3: KARAKTER (MULTI-CHAR + MAIN CHARACTER + RANDOM FIGURAN + 5s INTRO)
  // =========================================================================
  const activeCount = characters.filter((c) => c.active || c.isMain).length;
  const mainChar = characters.find((c) => c.isMain);

  return (
    <div className="space-y-4">
      {/* STARTER CHARACTER LIBRARY: LOCKED TO CHOSEN VIDEO STYLE (HIDE OTHER STYLES) */}
      <StarterCharacterGallery
        clientSlug={client.client_slug}
        currentPool={characters}
        activeStylePreset={overrideStylePreset || client.brand_kit?.stylePreset}
        activeStyleCategory={overrideStyleCategory || client.brand_kit?.videoFormatMode}
        lockToActiveStyle={lockToActiveStyle}
        onUpdatePool={async (nextPool, toastMsg) => {
          setCharacters(nextPool);
          await persistBrandKitPatch({ characterPool: nextPool });
          onToast(toastMsg);
        }}
        onToast={onToast}
      />

      {/* RANDOM FIGURAN / EXTRA ACTOR CARD */}
      <section className="rounded-2xl border border-slate-800/90 bg-[#0F172A]/90 p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400">
              <Shuffle className="h-5 w-5" />
            </span>
            <div>
              <div className="text-sm font-extrabold text-white">
                Random Figuran / Aktor Tambahan
              </div>
              <p className="mt-0.5 text-xs text-slate-400">
                Aktifkan jika AI boleh memasukkan karakter figuran acak (misalnya pelanggan kaget, kurir, admin gudang, atau bos) di luar karakter tetap.
              </p>
            </div>
          </div>

          <div className="inline-flex shrink-0 rounded-xl border border-slate-800 bg-slate-950/70 p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => handleSaveFiguranSetting(true)}
              className={`rounded-lg px-3.5 py-1.5 transition ${
                allowRandomFiguran
                  ? "bg-sky-500 text-slate-950"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              ON · Acak
            </button>
            <button
              type="button"
              onClick={() => handleSaveFiguranSetting(false)}
              className={`rounded-lg px-3.5 py-1.5 transition ${
                !allowRandomFiguran
                  ? "bg-slate-700 text-white"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              OFF
            </button>
          </div>
        </div>

        {allowRandomFiguran && (
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-800 pt-3">
            <input
              value={figuranNotes}
              onChange={(e) => setFiguranNotes(e.target.value)}
              placeholder="Contoh figuran: pelanggan toko online, kurir ekspedisi, admin packing, bos kantor"
              className="min-w-[240px] flex-1 rounded-xl border border-slate-700 bg-slate-950/70 px-3.5 py-2 text-xs text-white outline-none focus:border-sky-400"
            />
            <button
              type="button"
              onClick={() => handleSaveFiguranSetting(true, figuranNotes)}
              className="rounded-xl bg-sky-500/15 border border-sky-500/40 px-3.5 py-2 text-xs font-bold text-sky-300 hover:bg-sky-500/25"
            >
              Simpan Daftar Figuran
            </button>
          </div>
        )}
      </section>

      {/* CHARACTER POOL MAIN SECTION */}
      <section className="rounded-2xl border border-slate-800/90 bg-[#0F172A]/90 p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 text-base font-extrabold text-white">
              <Users className="h-4 w-4 text-purple-400" />
              Pool Karakter — {client.name} ({activeCount} Aktif)
            </h3>
            <p className="mt-0.5 text-xs text-slate-400">
              Pilih <strong>1 ⭐ Karakter Utama</strong> + aktifkan beberapa karakter lain untuk multi-karakter. Klik <strong>▶ Intro 5 Detik</strong> untuk dengar perkenalan tiap karakter.
              {mainChar && (
                <span className="ml-2 font-bold text-amber-300">
                  Utama saat ini: {mainChar.emoji} {mainChar.name}
                </span>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowAddChar(!showAddChar)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-bold text-slate-200 hover:bg-slate-800"
            >
              <Plus className="h-3.5 w-3.5" />
              Tambah Karakter
            </button>
            <button
              type="button"
              disabled={suggestingChars}
              onClick={handleSuggestCharacters}
              className="inline-flex items-center gap-1.5 rounded-xl bg-purple-500 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-purple-400 disabled:opacity-50"
            >
              {suggestingChars ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              {suggestingChars ? "Merancang..." : "✨ AI Suggest Karakter"}
            </button>
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate("plan")}
                className="inline-flex items-center gap-1 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs font-bold text-emerald-300 hover:bg-emerald-500/20"
              >
                Lanjut ke Content Plan <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {showAddChar && (
          <div className="rounded-xl border border-purple-500/30 bg-slate-950/70 p-4 space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <input
                value={cName}
                onChange={(e) => setCName(e.target.value)}
                placeholder="Nama karakter (mis. Mas Raka)"
                className="sm:col-span-2 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white outline-none"
              />
              <select
                value={cRole}
                onChange={(e) => setCRole(e.target.value as PlanningCharacter["role"])}
                className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white outline-none"
              >
                <option value="host">Host / Manusia</option>
                <option value="icon">Icon / Maskot</option>
                <option value="co-host">Co-Host</option>
                <option value="customer">Pembeli / UMKM</option>
                <option value="antagonist">Bos / Antagonis</option>
                <option value="figuran">Figuran</option>
              </select>
              <select
                value={cVoice}
                onChange={(e) => setCVoice(e.target.value)}
                className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white outline-none"
              >
                <optgroup label="Suara Pria (Indonesia Lokal)">
                  {INDONESIAN_VOICE_PROFILES.filter((v) => v.gender === "man").map((v) => (
                    <option key={v.id} value={v.id}>
                      🎙️ {v.label}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Suara Wanita (Indonesia Lokal)">
                  {INDONESIAN_VOICE_PROFILES.filter((v) => v.gender === "woman").map((v) => (
                    <option key={v.id} value={v.id}>
                      🎙️ {v.label}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-6">
              <input
                value={cEmoji}
                onChange={(e) => setCEmoji(e.target.value)}
                placeholder="Emoji"
                className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-center text-sm text-white outline-none"
              />
              <input
                value={cVisual}
                onChange={(e) => setCVisual(e.target.value)}
                placeholder="Ciri visual konsisten (kacamata bulat, jaket kuning, cangkir kopi)"
                className="sm:col-span-5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white outline-none"
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                value={cPersonality}
                onChange={(e) => setCPersonality(e.target.value)}
                placeholder="Kepribadian & gaya bicara..."
                className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white outline-none"
              />
              <input
                value={cIntroLine}
                onChange={(e) => setCIntroLine(e.target.value)}
                placeholder="Kalimat Intro 5 Detik (opsional, otomatis diisi jika kosong)"
                className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white outline-none"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddChar(false)}
                className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-bold text-slate-300"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleAddCharacter}
                className="rounded-lg bg-purple-500 px-4 py-1.5 text-xs font-extrabold text-slate-950"
              >
                Simpan Karakter
              </button>
            </div>
          </div>
        )}

        {characters.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-950/30 p-10 text-center">
            <div className="text-sm font-bold text-white">Belum ada karakter di Pool</div>
            <p className="mt-1 text-xs text-slate-400">
              Klik <strong>✨ AI Suggest Karakter</strong> untuk membuat cast tetap lengkap dengan sample intro 5 detik.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {characters.map((ch) => {
              const isPlaying = playingIntroId === ch.id;
              const introText =
                ch.introLine ||
                `Halo, aku ${ch.name}! Siap nemenin konten ${client.name} biar makin seru.`;

              return (
                <div
                  key={ch.id}
                  className={`flex flex-col justify-between rounded-2xl border p-4 transition ${
                    ch.isMain
                      ? "border-amber-400/70 bg-amber-500/[0.06]"
                      : ch.active
                      ? "border-purple-400/50 bg-[#0B1221]"
                      : "border-slate-800 bg-[#0B1221]/60 opacity-75"
                  }`}
                >
                  <div className="space-y-3">
                    {/* Header */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3">
                        {ch.avatarUrl ? (
                          <img
                            src={ch.avatarUrl}
                            alt={ch.name}
                            className={`h-11 w-11 rounded-xl object-cover transition ${
                              isPlaying
                                ? "ring-2 ring-emerald-400"
                                : "border border-white/[0.1]"
                            }`}
                          />
                        ) : (
                          <span
                            className={`flex h-11 w-11 items-center justify-center rounded-xl text-2xl transition ${
                              isPlaying
                                ? "bg-emerald-500/20 ring-2 ring-emerald-400 animate-pulse"
                                : "bg-slate-900"
                            }`}
                          >
                            {ch.emoji}
                          </span>
                        )}
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-sm font-extrabold text-white">{ch.name}</span>
                            {ch.isMain && (
                              <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-400/20 px-2 py-0.5 text-[9px] font-black text-amber-300">
                                <Star className="h-2.5 w-2.5 fill-amber-400" /> UTAMA
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-400">
                            {ch.role.toUpperCase()} · {resolveVoiceProfile(ch.voice).shortLabel}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDeleteChar(ch.id)}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-500/10 hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="space-y-1 text-xs text-slate-300">
                      <div>
                        <span className="font-semibold text-slate-500">Visual:</span>{" "}
                        {ch.visualSignature}
                      </div>
                      <div>
                        <span className="font-semibold text-slate-500">Sifat:</span>{" "}
                        {ch.personality}
                      </div>
                    </div>

                    {/* VOICE SELECTOR + 5-SECOND SAMPLE INTRODUCTION PLAYER */}
                    <div
                      className={`rounded-xl border p-3 space-y-2.5 transition ${
                        isPlaying
                          ? "border-emerald-400/60 bg-emerald-500/10"
                          : "border-slate-800 bg-slate-950/70"
                      }`}
                    >
                      <div className="flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-slate-900/90 px-2.5 py-1.5">
                        <Volume2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                        <select
                          aria-label={`Suara ${ch.name}`}
                          value={resolveVoiceProfile(ch.voice).id}
                          onChange={(e) => handleChangeCharVoice(ch.id, e.target.value)}
                          className="w-full bg-transparent text-[11px] font-medium text-white outline-none cursor-pointer"
                        >
                          {ch.gender === "man" ? (
                            INDONESIAN_VOICE_PROFILES.filter((v) => v.gender === "man").map((v) => (
                              <option key={v.id} value={v.id} className="bg-slate-900 text-white">
                                {v.label}
                              </option>
                            ))
                          ) : ch.gender === "woman" ? (
                            INDONESIAN_VOICE_PROFILES.filter((v) => v.gender === "woman").map((v) => (
                              <option key={v.id} value={v.id} className="bg-slate-900 text-white">
                                {v.label}
                              </option>
                            ))
                          ) : (
                            <>
                              <optgroup label="Suara Pria (Google Gemini • Indonesia Lokal)" className="bg-slate-900">
                                {INDONESIAN_VOICE_PROFILES.filter((v) => v.gender === "man").map((v) => (
                                  <option key={v.id} value={v.id} className="bg-slate-900 text-white">
                                    {v.label}
                                  </option>
                                ))}
                              </optgroup>
                              <optgroup label="Suara Wanita (Google Gemini • Indonesia Lokal)" className="bg-slate-900">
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

                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => handlePlayIntro5s(ch)}
                          className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                            isPlaying
                              ? "bg-emerald-500 text-slate-950"
                              : "bg-slate-800 text-white hover:bg-slate-700"
                          }`}
                        >
                          {isPlaying ? (
                            <>
                              <StopIcon className="h-3 w-3 fill-current" />
                              Stop Intro
                            </>
                          ) : (
                            <>
                              <Play className="h-3 w-3 fill-current" />
                              Sample Intro 5s
                            </>
                          )}
                        </button>
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono text-slate-400">
                          <Volume2 className="h-3 w-3 text-emerald-400" />
                          {isPlaying
                            ? `0:0${Math.min(5, Math.floor((introProgress / 100) * 5))} / 0:05`
                            : "0:05"}
                        </span>
                      </div>

                      <p className="mt-2 text-[11px] italic leading-relaxed text-slate-300">
                        &ldquo;{introText}&rdquo;
                      </p>

                      {isPlaying && (
                        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                          <div
                            className="h-full rounded-full bg-emerald-400 transition-all duration-100"
                            style={{ width: `${introProgress}%` }}
                          />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Multi-Char + Main Character Controls */}
                  <div className="mt-4 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleSetMainCharacter(ch.id)}
                      className={`inline-flex items-center justify-center gap-1 rounded-xl border py-2 text-[11px] font-bold transition ${
                        ch.isMain
                          ? "border-amber-400/60 bg-amber-400/20 text-amber-200"
                          : "border-slate-700 bg-slate-900 text-slate-300 hover:border-amber-400/50 hover:text-amber-200"
                      }`}
                    >
                      <Star className={`h-3 w-3 ${ch.isMain ? "fill-amber-400 text-amber-400" : ""}`} />
                      {ch.isMain ? "Karakter Utama" : "Jadikan Utama"}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleToggleCharActive(ch.id)}
                      className={`inline-flex items-center justify-center gap-1 rounded-xl border py-2 text-[11px] font-bold transition ${
                        ch.active || ch.isMain
                          ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                          : "border-slate-700 bg-slate-900 text-slate-400 hover:text-white"
                      }`}
                    >
                      {ch.active || ch.isMain ? (
                        <>
                          <Check className="h-3 w-3" /> Aktif di Cast
                        </>
                      ) : (
                        "Nonaktif"
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
