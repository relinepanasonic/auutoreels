"use client";

import React, { useMemo, useState } from "react";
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
  ArrowRight,
} from "lucide-react";
import {
  AccountBriefConfig,
  BrandKitJson,
  ClientRow,
  PlanningCharacter,
  TopicPoolItem,
  formatNum,
  formatRupiah,
} from "@/lib/studio-types";
import { VIRAL_NICHE_POOL, ViralNichePoolItem } from "@/lib/viral-niche-pool";

export type PlanningPoolSubTab = "topics" | "characters" | "niches";

function scoreColor(score: number): string {
  if (score >= 90) return "border-emerald-500/50 bg-emerald-500/15 text-emerald-300";
  if (score >= 80) return "border-sky-500/50 bg-sky-500/15 text-sky-300";
  if (score >= 70) return "border-amber-500/50 bg-amber-500/15 text-amber-300";
  return "border-slate-700 bg-slate-800/70 text-slate-300";
}

function sourceBadge(type: TopicPoolItem["sourceType"]) {
  switch (type) {
    case "indonesia-news":
      return { label: "🇮🇩 Berita ID", cls: "bg-rose-500/15 text-rose-300 border-rose-500/30" };
    case "history-archive":
      return { label: "📚 Sejarah / Arsip", cls: "bg-amber-500/15 text-amber-300 border-amber-500/30" };
    case "evergreen-viral":
      return { label: "🔥 Evergreen Viral", cls: "bg-purple-500/15 text-purple-300 border-purple-500/30" };
    default:
      return { label: "✍️ Manual", cls: "bg-slate-800 text-slate-300 border-slate-700" };
  }
}

export function PlanningPoolsPanel({
  client,
  activeView,
  onSwitchTab,
  onClientUpdated,
  onWorkspaceCreated,
  onToast,
  onEpisodesDrafted,
}: {
  client: ClientRow;
  activeView: PlanningPoolSubTab;
  onSwitchTab?: (tab: PlanningPoolSubTab) => void;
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

  // === 2. Topic Pool State ===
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

  // === 3. Character Pool State ===
  const [characters, setCharacters] = useState<PlanningCharacter[]>(
    Array.isArray(bk.characterPool) ? bk.characterPool : []
  );
  const [suggestingChars, setSuggestingChars] = useState(false);
  const [showAddChar, setShowAddChar] = useState(false);
  const [cName, setCName] = useState("");
  const [cRole, setCRole] = useState<PlanningCharacter["role"]>("host");
  const [cEmoji, setCEmoji] = useState("🧑‍💻");
  const [cVoice, setCVoice] = useState<PlanningCharacter["voice"]>("id-ID-ArdiNeural");
  const [cVisual, setCVisual] = useState("");
  const [cPersonality, setCPersonality] = useState("");

  // === 4. Global Viral Niche Pool State (Multi-Select Pool + Clear Apply Flow) ===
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

  const currentBriefPayload: AccountBriefConfig = {
    brief: brief.trim(),
    newsKeywords: newsKeywords.trim(),
    includeIndonesiaNews,
    includeHistoryEvergreen,
    regionFocus: "Indonesia",
    tone: tone.trim(),
  };

  async function persistBrandKitPatch(patch: Partial<BrandKitJson>, extraClientFields?: Record<string, unknown>) {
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
    if (!res.ok) {
      throw new Error(data.error || "Gagal menyimpan perubahan");
    }
    onClientUpdated();
  }

  async function handleSaveBrief() {
    setSavingBrief(true);
    try {
      await persistBrandKitPatch({ accountBrief: currentBriefPayload });
      onToast("Brief & keyword riset berita Indonesia tersimpan!");
      setBriefOpen(false);
    } catch (e) {
      onToast(`Error: ${e instanceof Error ? e.message : "gagal simpan"}`);
    } finally {
      setSavingBrief(false);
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
      const usageNote = data.usage ? ` • ${formatRupiah(data.usage.costIdr)}` : "";
      onToast(
        `Berhasil! +${data.addedCount} ide judul ber-skor dari ${data.liveNewsCount} berita Indonesia hari ini + arsip sejarah${usageNote}.`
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
        `Judul ditambahkan! Viral Score: ${data.item?.score?.total ?? "-"}/100 (${data.item?.score?.tier || "A"}-Tier).`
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
        ? (onToast("Maksimal 5 judul sekali bulk generate agar cepat & stabil."), prev)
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
        onToast(`Bulk generate error: ${data.error}`);
        return;
      }
      setTopics(data.topicPool || topics);
      setSelectedTopicIds([]);
      const okCount = data.created?.length || 0;
      onToast(
        `🎉 ${okCount} script konten selesai dibuat pakai Character Pool & masuk ke Step 2 Execution!`
      );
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
      onToast(`+${data.addedCount} karakter konsisten ditambahkan ke Character Pool!`);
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
      active: true,
    };
    const next = [...characters, nextChar];
    setCharacters(next);
    setCName("");
    setCVisual("");
    setCPersonality("");
    setShowAddChar(false);
    await persistBrandKitPatch({ characterPool: next });
    onToast(`Karakter "${nextChar.name}" disimpan ke Pool!`);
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

  // === Toggle & Apply Global Viral Niches (Multi-select + Explicit Apply) ===
  async function handleToggleNiche(nicheId: string) {
    const nextIds = selectedNicheIds.includes(nicheId)
      ? selectedNicheIds.filter((id) => id !== nicheId)
      : [...selectedNicheIds, nicheId];
    setSelectedNicheIds(nextIds);
    try {
      await persistBrandKitPatch({ selectedViralNicheIds: nextIds });
    } catch {
      // keep optimistic UI
    }
  }

  async function handleApplySelectedNiches(andJumpToIdeas = true) {
    const chosen = VIRAL_NICHE_POOL.filter((n) => selectedNicheIds.includes(n.id));
    if (chosen.length === 0) {
      onToast("Pilih minimal 1 niche di daftar bawah terlebih dahulu.");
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
      onToast(
        `✅ ${chosen.length} Niche diterapkan ke Brief & Keyword Berita ${client.name}! Sekarang klik "Riset Berita ID + Sejarah" untuk menghasilkan judul.`
      );
      if (andJumpToIdeas) {
        onSwitchTab?.("topics");
      }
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
        onToast(`Gagal membuat workspace: ${data.error || "error"}`);
        return;
      }
      const newId = data.client.id as string;
      const seededChars: PlanningCharacter[] = niche.starterCharacters.map((c, idx) => ({
        ...c,
        id: `char-niche-${Date.now()}-${idx}`,
      }));
      await fetch(`/api/clients/${newId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pillars: niche.samplePillars,
          brand_kit: {
            ...(data.client.brand_kit || {}),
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
      onToast(`Workspace baru "${data.client.name}" siap dengan Brief & Character Pool!`);
      onWorkspaceCreated?.(newId);
    } finally {
      setCreatingNicheId(null);
    }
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

  // =========================================================================
  // VIEW 1: ACCOUNT BRIEF & SCORED TOPIC POOL (LIVE INDONESIA NEWS + HISTORY)
  // =========================================================================
  if (activeView === "topics") {
    const avgScore =
      topics.length > 0
        ? Math.round(topics.reduce((acc, t) => acc + (t.score?.total || 0), 0) / topics.length)
        : 0;
    const sTierCount = topics.filter((t) => (t.score?.total || 0) >= 90).length;

    return (
      <div className="space-y-4">
        {/* Collapsible Account Brief & News Research Card */}
        <section className="overflow-hidden rounded-2xl border border-slate-800 bg-[#0D1524]">
          <button
            type="button"
            onClick={() => setBriefOpen(!briefOpen)}
            className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left hover:bg-slate-900/50"
          >
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-sm font-extrabold text-white">
                <Newspaper className="h-4 w-4 text-emerald-400" />
                Brief Akun &amp; Sumber Riset Berita Indonesia — {client.name}
              </div>
              <p className="mt-0.5 truncate text-xs text-slate-400">
                {brief || "Atur arah konten, niche, dan kata kunci berita Indonesia hari ini."}
              </p>
              {selectedNicheIds.length > 0 && (
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] font-bold text-slate-500">Niche Aktif:</span>
                  {VIRAL_NICHE_POOL.filter((n) => selectedNicheIds.includes(n.id)).map((n) => (
                    <span
                      key={n.id}
                      className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-300"
                    >
                      #{n.rank} {n.name}
                    </span>
                  ))}
                </div>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {includeIndonesiaNews && (
                <span className="hidden rounded-full border border-rose-500/30 bg-rose-500/10 px-2.5 py-0.5 text-[10px] font-bold text-rose-300 sm:inline-block">
                  🇮🇩 Live Berita ID
                </span>
              )}
              {includeHistoryEvergreen && (
                <span className="hidden rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[10px] font-bold text-amber-300 sm:inline-block">
                  📚 Sejarah &amp; Evergreen
                </span>
              )}
              <ChevronDown
                className={`h-4 w-4 text-slate-400 transition-transform ${
                  briefOpen ? "rotate-180" : ""
                }`}
              />
            </div>
          </button>

          {briefOpen && (
            <div className="space-y-3 border-t border-slate-800 p-5">
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Brief &amp; Niche Akun (Arah Utama Konten)
                </label>
                <textarea
                  rows={2}
                  value={brief}
                  onChange={(e) => setBrief(e.target.value)}
                  placeholder="Contoh: Sejarah E-Commerce Indonesia dari 1999 + berita hari ini Tokopedia/Shopee/TikTok Shop + tips praktis UMKM..."
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3.5 py-2.5 text-xs text-white outline-none focus:border-emerald-400"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Kata Kunci Riset Berita Indonesia (pisahkan koma)
                  </label>
                  <input
                    value={newsKeywords}
                    onChange={(e) => setNewsKeywords(e.target.value)}
                    placeholder="e-commerce Indonesia, Shopee Tokopedia, UMKM digital"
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
                    {includeIndonesiaNews ? "✓" : "○"} 🇮🇩 Cari Berita Indonesia Hari Ini (Live)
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
                    {includeHistoryEvergreen ? "✓" : "○"} 📚 Gabung Sejarah &amp; Arsip Evergreen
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

        {/* Action Toolbar & Quick Metrics */}
        <section className="rounded-2xl border border-slate-800 bg-[#0D1524] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="flex items-center gap-2 text-base font-extrabold text-white">
                <Search className="h-4 w-4 text-sky-400" />
                Topic / Title Pool ({topics.length} Ide)
              </h3>
              <p className="mt-0.5 text-xs text-slate-400">
                AI mencari berita Indonesia hari ini + arsip sejarah sesuai Brief, menilai skor viral (0–100), dan siap dijadikan banyak konten sekaligus.
                {topics.length > 0 && (
                  <span className="ml-2 font-bold text-emerald-300">
                    Rata-rata Skor: {avgScore}/100 • {sTierCount} S-Tier
                  </span>
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowAddTopic(!showAddTopic)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-bold text-slate-200 hover:bg-slate-800"
              >
                <Plus className="h-3.5 w-3.5" />
                Judul Manual
              </button>
              <button
                type="button"
                disabled={researching}
                onClick={handleResearchTopics}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-sky-500 px-4 py-2 text-xs font-extrabold text-slate-950 hover:opacity-95 disabled:opacity-50"
              >
                {researching ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                {researching
                  ? "Meriset Berita ID & Menilai Skor..."
                  : "🔍 Riset Berita ID + Sejarah (8 Ide + Skor)"}
              </button>
            </div>
          </div>

          {/* Inline Manual Title Form */}
          {showAddTopic && (
            <div className="rounded-xl border border-slate-700 bg-slate-950/70 p-4 space-y-2.5">
              <div className="text-xs font-extrabold text-white">
                Tambah Judul Manual (Otomatis dinilai AI Score 0–100)
              </div>
              <input
                value={manualTitle}
                onChange={(e) => setManualTitle(e.target.value)}
                placeholder="Contoh: Sejarah Kaskus vs Tokopedia — Kenapa Forum Terbesar Bisa Kalah?"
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
                  {scoringManual ? "Menilai Skor..." : "Simpan & Nilai Skor AI"}
                </button>
              </div>
            </div>
          )}

          {/* Filter Pills + Bulk Generate Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  ["all", `Semua (${topics.length})`],
                  ["s-tier", `🏆 S-Tier 90+ (${sTierCount})`],
                  [
                    "indonesia-news",
                    `🇮🇩 Berita ID (${topics.filter((t) => t.sourceType === "indonesia-news").length})`,
                  ],
                  [
                    "history-archive",
                    `📚 Sejarah/Evergreen (${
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
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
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
              <button
                type="button"
                disabled={bulkGenerating}
                onClick={() => handleBulkGenerate()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-black text-slate-950 shadow-lg shadow-amber-500/20 hover:bg-amber-300 disabled:opacity-50"
              >
                {bulkGenerating ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Zap className="h-3.5 w-3.5" />
                )}
                {bulkGenerating
                  ? `Membuat ${selectedTopicIds.length} Script...`
                  : `⚡ Buat ${selectedTopicIds.length} Konten Sekaligus → Step 2`}
              </button>
            )}
          </div>

          {/* Topic Pool List — Calm, Scannable Hierarchy */}
          {filteredTopics.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-700/80 bg-slate-950/30 p-10 text-center">
              <div className="text-sm font-bold text-white">Belum ada ide judul</div>
              <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-slate-400">
                Klik tombol <strong className="text-emerald-300">Riset Berita ID + Sejarah</strong> di atas agar AI mencari berita Indonesia hari ini dan langsung memberi skor viral.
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
                    className={`p-4 sm:p-5 transition ${
                      checked ? "bg-amber-500/[0.06]" : "hover:bg-slate-900/50"
                    }`}
                  >
                    <div className="flex items-start gap-3.5">
                      <button
                        type="button"
                        onClick={() => toggleSelectTopic(item.id)}
                        className="mt-1 text-slate-500 hover:text-amber-300"
                        title="Pilih untuk buat banyak konten"
                      >
                        {checked ? (
                          <CheckSquare className="h-4 w-4 text-amber-400" />
                        ) : (
                          <Square className="h-4 w-4" />
                        )}
                      </button>

                      {/* Clean Score Pill */}
                      <div
                        className={`flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl border ${scoreColor(
                          sc.total
                        )}`}
                      >
                        <span className="text-sm font-black leading-none">{sc.total}</span>
                        <span className="mt-0.5 text-[9px] font-bold opacity-85">{sc.tier}</span>
                      </div>

                      {/* Clean 3-Line Scannable Content */}
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                          <span className="font-semibold text-slate-300">{badge.label}</span>
                          {item.sourceName && (
                            <>
                              <span>·</span>
                              <span>
                                {item.sourceName}
                                {item.sourceDate ? ` (${item.sourceDate})` : ""}
                              </span>
                            </>
                          )}
                          {item.status !== "pool" && (
                            <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                              {item.status === "queued" ? "Di Antrian" : "Live"}
                            </span>
                          )}
                        </div>

                        <div className="text-sm font-bold leading-snug text-white sm:text-[15px]">
                          {item.title}
                        </div>

                        {item.hookIdea && (
                          <div className="text-xs text-slate-300">
                            &ldquo;{item.hookIdea}&rdquo;
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-[11px] text-slate-500">
                          <span>Hook {sc.hookPower}</span>
                          <span>·</span>
                          <span>Trend {sc.trendFreshness}</span>
                          <span>·</span>
                          <span>Dopamine {sc.dopaminePotential}</span>
                          <span>·</span>
                          <span>Fit {sc.brandFit}</span>
                        </div>
                      </div>

                      {/* Single Primary Action */}
                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          disabled={bulkGenerating}
                          onClick={() => handleBulkGenerate([item.id])}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3 py-2 text-xs font-bold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50"
                        >
                          <Zap className="h-3.5 w-3.5" />
                          Buat
                        </button>
                        {item.sourceUrl && item.sourceUrl.startsWith("http") && (
                          <a
                            href={item.sourceUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded-lg p-2 text-slate-500 hover:bg-slate-800 hover:text-white"
                            title="Baca berita asli"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteTopic(item.id)}
                          className="rounded-lg p-2 text-slate-500 hover:bg-rose-500/10 hover:text-rose-400"
                          title="Hapus"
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
  // VIEW 2: CONSISTENT CHARACTER POOL PER ACCOUNT
  // =========================================================================
  if (activeView === "characters") {
    const activeCount = characters.filter((c) => c.active).length;

    return (
      <section className="rounded-2xl border border-slate-800 bg-[#0D1524] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 text-base font-extrabold text-white">
              <Users className="h-4 w-4 text-purple-400" />
              Character Pool — {client.name} ({activeCount} Aktif)
            </h3>
            <p className="mt-0.5 text-xs text-slate-400">
              Karakter tetap yang otomatis dipakai Claude di setiap script supaya akun punya ciri khas konsisten. Untuk mode <strong>Cartoon Conversation</strong>, aktifkan 1 <strong>Host (Manusia)</strong> + 1 <strong>Icon</strong> dengan suara berbeda.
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
              {suggestingChars ? "Merancang Karakter..." : "✨ AI Suggest Karakter"}
            </button>
          </div>
        </div>

        {showAddChar && (
          <div className="rounded-xl border border-purple-500/30 bg-slate-950/70 p-4 space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <input
                value={cName}
                onChange={(e) => setCName(e.target.value)}
                placeholder="Nama (mis. Mas Raka)"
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
              </select>
              <select
                value={cVoice}
                onChange={(e) => setCVoice(e.target.value as PlanningCharacter["voice"])}
                className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white outline-none"
              >
                <option value="id-ID-ArdiNeural">🎙️ Ardi (Pria Jakarta)</option>
                <option value="id-ID-GadisNeural">🎙️ Gadis (Wanita Jakarta)</option>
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
                placeholder="Ciri visual konsisten (mis. Kacamata bulat hitam, jaket kuning, cangkir kopi)"
                className="sm:col-span-5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white outline-none"
              />
            </div>
            <input
              value={cPersonality}
              onChange={(e) => setCPersonality(e.target.value)}
              placeholder="Gaya bicara & kepribadian (mis. Ceplas-ceplos, lucu, berbasis data Rupiah)"
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white outline-none"
            />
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
          <div className="rounded-xl border border-dashed border-slate-700 bg-slate-950/40 p-8 text-center">
            <div className="text-sm font-extrabold text-white">Belum ada karakter di Pool</div>
            <p className="mt-1 text-xs text-slate-400">
              Klik <strong>&ldquo;✨ AI Suggest Karakter&rdquo;</strong> untuk membuat cast karakter konsisten otomatis sesuai niche <strong>{client.name}</strong>.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {characters.map((ch) => (
              <div
                key={ch.id}
                className={`rounded-xl border p-4 space-y-2.5 transition ${
                  ch.active
                    ? "border-purple-400/50 bg-purple-500/5"
                    : "border-slate-800 bg-slate-950/50 opacity-70"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-xl">
                      {ch.emoji}
                    </span>
                    <div>
                      <div className="text-sm font-extrabold text-white">{ch.name}</div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1">
                        <span className="rounded bg-purple-500/20 px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-purple-300">
                          {ch.role}
                        </span>
                        <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[9px] font-bold text-slate-300">
                          {ch.voice.includes("Gadis") ? "🎙️ Wanita ID" : "🎙️ Pria ID"}
                        </span>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteChar(ch.id)}
                    className="rounded-lg p-1 text-slate-500 hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="text-[11px] leading-relaxed text-slate-300">
                  <span className="font-bold text-slate-400">Visual:</span> {ch.visualSignature}
                </div>
                <div className="text-[11px] leading-relaxed text-slate-400">
                  <span className="font-bold text-slate-300">Karakter:</span> {ch.personality}
                </div>

                <button
                  type="button"
                  onClick={() => handleToggleCharActive(ch.id)}
                  className={`w-full rounded-lg border py-1.5 text-[11px] font-extrabold transition ${
                    ch.active
                      ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                      : "border-slate-700 bg-slate-900 text-slate-400 hover:text-white"
                  }`}
                >
                  {ch.active ? "🟢 Aktif di Setiap Script" : "⚪ Nonaktif (Klik untuk Aktifkan)"}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    );
  }

  // =========================================================================
  // VIEW 3: GLOBAL VIRAL NICHE POOL (MULTI-SELECT + CLEAR APPLIED SUMMARY)
  // =========================================================================
  const chosenNiches = VIRAL_NICHE_POOL.filter((n) => selectedNicheIds.includes(n.id));

  return (
    <section className="space-y-4">
      {/* CLEAR STICKY SUMMARY BAR: SHOWS EXACTLY WHICH NICHES ARE CHOSEN & WHAT HAPPENS NEXT */}
      <div className="rounded-2xl border border-emerald-500/30 bg-[#0F1A2B] p-5 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-sm font-extrabold text-white">
              <Globe2 className="h-4 w-4 text-emerald-400" />
              Niche Terpilih untuk {client.name} ({chosenNiches.length})
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              1) Pilih 1 atau lebih niche di bawah → 2) Klik{" "}
              <strong className="text-emerald-300">Terapkan ke Brief &amp; Buka Ide</strong>{" "}
              untuk otomatis mengisi <strong>Brief Akun</strong>,{" "}
              <strong>Keyword Berita ID</strong>, dan <strong>Pilar Konten</strong> (gaya video kamu tetap aman).
            </p>
          </div>

          <button
            type="button"
            disabled={applyingNiches || chosenNiches.length === 0}
            onClick={() => handleApplySelectedNiches(true)}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg shadow-emerald-500/15 transition hover:bg-emerald-400 disabled:opacity-40"
          >
            {applyingNiches ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Rocket className="h-4 w-4" />
            )}
            {applyingNiches
              ? "Menerapkan..."
              : `Terapkan ${chosenNiches.length > 0 ? chosenNiches.length : ""} Niche ke Brief & Buka Ide`}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {chosenNiches.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-700/80 bg-slate-950/40 px-4 py-3 text-xs text-slate-400">
            Belum ada niche dipilih. Klik tombol <strong className="text-white">+ Pilih</strong> pada niche di daftar bawah untuk menandainya.
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            {chosenNiches.map((n) => (
              <span
                key={n.id}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-200"
              >
                <span className="text-amber-300">#{n.rank}</span>
                <span>{n.name}</span>
                <button
                  type="button"
                  onClick={() => handleToggleNiche(n.id)}
                  className="ml-0.5 rounded-full p-0.5 text-emerald-300 hover:bg-emerald-500/20 hover:text-white"
                  title="Hapus pilihan"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* FILTER & SORT TOOLBAR */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {nicheCategories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setNicheCategory(cat)}
              className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                nicheCategory === cat
                  ? "border-amber-400/50 bg-amber-500/15 text-amber-200"
                  : "border-slate-800 bg-slate-900/60 text-slate-400 hover:text-white"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 rounded-xl border border-slate-800 bg-[#0F172A] p-1 text-xs font-semibold">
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
                  ? "bg-amber-400 text-slate-950 font-bold"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Clean Ranked Leaderboard Table/List */}
      <div className="divide-y divide-slate-800/70 overflow-hidden rounded-2xl border border-slate-800/80 bg-[#0B1221]">
        {sortedNiches.map((n) => {
          const isSelected = selectedNicheIds.includes(n.id);
          return (
            <div
              key={n.id}
              className={`flex flex-col gap-3 p-4 sm:p-5 transition lg:flex-row lg:items-center lg:justify-between ${
                isSelected ? "bg-emerald-500/[0.07]" : "hover:bg-slate-900/50"
              }`}
            >
              <div className="flex items-start gap-3.5 min-w-0 flex-1">
                <div className="flex shrink-0 flex-col items-center gap-1 pt-0.5">
                  <span className="text-sm font-black text-amber-300">#{n.rank}</span>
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
                    <span className="text-sm font-bold text-white sm:text-[15px]">{n.name}</span>
                    {isSelected && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                        <Check className="h-3 w-3" /> Dipilih
                      </span>
                    )}
                    <span className="text-[11px] font-medium text-slate-400">· {n.category}</span>
                  </div>
                  <p className="text-xs text-slate-400">{n.whyItWorks}</p>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs text-slate-400">
                    <span>
                      <TrendingUp className="mr-1 inline h-3.5 w-3.5 text-emerald-400" />
                      <strong className="text-white">{formatNum(n.monthlyViewsVolume)}</strong> views/bln
                    </span>
                    <span>
                      <strong className="text-amber-300">{formatRupiah(n.monetizationRpmIdr)}</strong> / 1M views
                    </span>
                    <span>
                      Kompetisi <strong className="text-slate-200">{n.competition}</strong>
                    </span>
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
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                    isSelected
                      ? "border border-emerald-400/60 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30"
                      : "bg-emerald-500 text-slate-950 hover:bg-emerald-400"
                  }`}
                >
                  {isSelected ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Dipilih
                    </>
                  ) : (
                    <>
                      <Plus className="h-3.5 w-3.5" />
                      Pilih
                    </>
                  )}
                </button>
                {onWorkspaceCreated && (
                  <button
                    type="button"
                    disabled={creatingNicheId === n.id}
                    onClick={() => handleCreateWorkspaceFromNiche(n)}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-700/80 px-3 py-2 text-xs font-semibold text-slate-300 transition hover:bg-slate-800 hover:text-white disabled:opacity-50"
                    title="Buat akun baru khusus untuk niche ini"
                  >
                    {creatingNicheId === n.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <FolderPlus className="h-3.5 w-3.5 text-amber-400" />
                    )}
                    Akun Baru
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
