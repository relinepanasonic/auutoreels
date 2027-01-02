export type AutomationStatus = "sample" | "active" | "suspended";

/** Format integer/number with comma thousand separator: 100,000 */
export function formatNum(value: number | string | null | undefined): string {
  const num = Number(value ?? 0);
  if (!Number.isFinite(num)) return "0";
  return Math.round(num).toLocaleString("en-US");
}

/** Parse a comma-formatted numeric input string back into an integer */
export function parseFormattedNum(raw: string): number {
  const digits = raw.replace(/[^0-9]/g, "");
  return digits ? Number(digits) : 0;
}

/** Format currency strictly in Indonesian Rupiah with comma thousands: Rp500,000 */
export function formatRupiah(amount: number | string | null | undefined): string {
  return `Rp${formatNum(amount)}`;
}

/** Format date strictly as Indonesian DD/MM/YYYY (e.g. 20/12/2026) */
export function formatDateID(input?: string | Date | null): string {
  if (!input) return "-";
  const d = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(d.getTime())) return "-";
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

/** Format date + time as DD/MM/YYYY HH:mm WIB */
export function formatDateTimeID(input?: string | Date | null): string {
  if (!input) return "-";
  const d = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(d.getTime())) return "-";
  const hh = String(d.getHours()).padStart(2, "0");
  const min = String(d.getMinutes()).padStart(2, "0");
  return `${formatDateID(d)} ${hh}:${min} WIB`;
}

export type StyleCategory = "motion-graphic" | "cartoon-conversation" | "human-ai";

export interface CharacterBoardItem {
  id: string;
  name: string;
  role: "main" | "co-host" | "customer" | "location";
  dnaPrompt: string;
  negativePrompt?: string;
  boardImageUrl?: string;
  seedPhotoUrl?: string;
}

export interface ConsistentCharacterConfig {
  enabled: boolean;
  name: string;
  dnaPrompt: string;
  negativePrompt?: string;
  referenceImageUrl?: string;
  characters?: CharacterBoardItem[];
}

export interface ContentCostBreakdown {
  claudeIdr: number;
  imageGenIdr: number;
  qcInspectIdr: number;
  regenIdr: number;
  videoOrTtsIdr: number;
  totalIdr: number;
  detailLine?: string;
}

export interface QcShotResult {
  shotIndex: number;
  score: number;
  passed: boolean;
  characterScore?: number;
  brandOrRoomScore?: number;
  artifactScore?: number;
  retriesUsed: number;
  issues: string[];
  fixApplied?: string;
}

export interface QcReportData {
  passed: boolean;
  overallScore: number; // 0-100
  totalRetries: number;
  summary: string;
  checkedAt: string;
  shots?: QcShotResult[];
}

export interface InfluencerPostData {
  mode: "human-ai-influencer";
  format: "story" | "feed" | "carousel" | "reel";
  theme: string;
  scenePrompt: string;
  useHomeLocation: boolean;
  slideCount: number;
  imageUrls: string[];
  caption: string;
}

export type StylePresetId =
  | "dark-studio"
  | "stickman-lore"
  | "sketchbook-fable"
  | "pixar-3d-story"
  | "kurzgesagt-vector"
  | "dialog-3d"
  | "massive-ecommerce-talking"
  | "massive-ecommerce-aesthetic"
  | "massive-ecommerce-problem";

export function isRealityPreset(id?: string | null): boolean {
  return Boolean(id && id.startsWith("massive-ecommerce-"));
}

export interface StylePresetMeta {
  id: StylePresetId;
  category: StyleCategory;
  supportedModes?: StyleCategory[];
  conceptNumber: number;
  name: string;
  tag: string;
  markets: string;
  characterSpec: string;
  worldSpec: string;
  captionSpec: string;
  engineMode:
    | "Procedural Remotion + Blender"
    | "AI Scene Frames + Remotion"
    | "Fal.ai Image-to-Video (10s Real UGC)";
  references: string;
  bestFor: string;
  previewBg: string;
  previewCard: string;
  previewText: string;
  previewEmoji: string;
  sampleVideo: string;
  captionStyle: "pill-gold" | "yellow-stroke" | "ink-top" | "cinematic-pop" | "vector-bold";
}

export interface UgcStoryboardShot {
  timeRange: string;
  visual: string;
  camera: string;
  spokenLine: string;
}

export type UgcVideoModelId =
  | "bytedance/omnihuman/v2"
  | "fal-ai/bytedance/omnihuman/v1.5"
  | "fal-ai/veo3.1/lite/image-to-video"
  | "fal-ai/veo3.1/image-to-video"
  | "fal-ai/kling-video/v2.6/pro/image-to-video";

export interface UgcProjectData {
  mode: "massive-ecommerce";
  productName: string;
  productBenefit: string;
  productImageUrl: string;
  talentStyle: string;
  adAngle: "talking-demo" | "multi-shot-aesthetic" | "problem-solution";
  ctaText: string;
  durationSeconds: 10;
  videoModel: UgcVideoModelId;
  script?: {
    hook: string;
    demo: string;
    cta: string;
    fullDialogue: string;
    caption: string;
  };
  storyboard?: {
    shots: UgcStoryboardShot[];
    textToImagePrompt: string;
    imageToVideoPrompt: string;
  };
  anchorImageUrl?: string;
  videoGenerated?: boolean;
  regenCount: number;
  maxRegens: number;
  lastFalRequestId?: string;
}

export const STYLE_PRESETS: StylePresetMeta[] = [
  {
    id: "dark-studio",
    category: "motion-graphic",
    supportedModes: ["motion-graphic", "cartoon-conversation"],
    conceptNumber: 1,
    name: "Komik Kantor",
    tag: "2.5D DIORAMA",
    markets: "🇮🇩 ID & 🌍 Global",
    characterSpec: "Karakter kartun 2.5D ekspresif dengan latar kantor & properti 3D nyata",
    worldSpec: "Diorama meja kantor hangat & dinamika kerja UMKM",
    captionSpec: "Teks putih tebal bergaris hitam di tengah bawah",
    engineMode: "AI Scene Frames + Remotion",
    references: "@GarisPustaka",
    bestFor: "Cerita kantor, bisnis & UMKM yang lucu dan dekat",
    previewBg: "#1F140E",
    previewCard: "rgba(45,24,16,0.95)",
    previewText: "#FFFFFF",
    previewEmoji: "💼",
    sampleVideo: "/samples/concept1_diorama_cartoon.mp4",
    captionStyle: "pill-gold",
  },
  {
    id: "stickman-lore",
    category: "cartoon-conversation",
    supportedModes: ["motion-graphic", "cartoon-conversation"],
    conceptNumber: 2,
    name: "Stikman",
    tag: "ANIME LORE",
    markets: "🇮🇩 ID & 🌍 Global",
    characterSpec: "Stikman kepala bulat putih dengan mata anime tajam & hoodie batik",
    worldSpec: "Latar malam berlampin & ruang strategi bersejarah",
    captionSpec: "Subtitle kuning tegas bergaris hitam",
    engineMode: "AI Scene Frames + Remotion",
    references: "@Aryuzaanimation, OverSimplified",
    bestFor: "Sejarah, drama bisnis & rivalitas merek yang bikin nagih",
    previewBg: "#1C1412",
    previewCard: "rgba(42,24,18,0.92)",
    previewText: "#FEF08A",
    previewEmoji: "😤",
    sampleVideo: "/samples/concept2_stickman_lore.mp4",
    captionStyle: "yellow-stroke",
  },
  {
    id: "sketchbook-fable",
    category: "motion-graphic",
    supportedModes: ["motion-graphic", "cartoon-conversation"],
    conceptNumber: 3,
    name: "Dongeng",
    tag: "CAT AIR & TINTA",
    markets: "🌍 Global & 🇮🇩 ID",
    characterSpec: "Ilustrasi rubah & karakter metafora tinta tangan cat air",
    worldSpec: "Kertas sketsa krem hangat bergaya buku dongeng",
    captionSpec: "Teks narasi editorial bersih di bagian atas",
    engineMode: "AI Scene Frames + Remotion",
    references: "@thesimpletruth.official",
    bestFor: "Cerita hangat & emosional — tinggi Save & Share",
    previewBg: "#FAF6EE",
    previewCard: "#FFFDF8",
    previewText: "#1C1917",
    previewEmoji: "🦊",
    sampleVideo: "/samples/concept3_sketchbook_fable.mp4",
    captionStyle: "ink-top",
  },
  {
    id: "pixar-3d-story",
    category: "motion-graphic",
    supportedModes: ["motion-graphic", "cartoon-conversation"],
    conceptNumber: 4,
    name: "Prof 3D",
    tag: "3D SINEMATIK",
    markets: "🌍 Global & 🇮🇩 ID",
    characterSpec: "Karakter Prof 3D sinematik di studio modern",
    worldSpec: "Studio 3D dengan kedalaman ruang & pencahayaan hangat",
    captionSpec: "Teks tebal putih-emas dengan bayangan tegas",
    engineMode: "Procedural Remotion + Blender",
    references: "Zack D. Films 3D",
    bestFor: "Visual 3D premium — merek langsung dipercaya pembeli",
    previewBg: "#0F172A",
    previewCard: "rgba(30,41,59,0.92)",
    previewText: "#FFFFFF",
    previewEmoji: "🎬",
    sampleVideo: "/samples/concept4_pixar_3d.mp4",
    captionStyle: "cinematic-pop",
  },
  {
    id: "kurzgesagt-vector",
    category: "motion-graphic",
    supportedModes: ["motion-graphic", "cartoon-conversation"],
    conceptNumber: 5,
    name: "Infografis",
    tag: "VEKTOR MODERN",
    markets: "🌍 Global & 🇮🇩 ID",
    characterSpec: "Presenter manusia vektor modern berkacamata & blazer teal",
    worldSpec: "Studio infografis modern dengan grafik pertumbuhan",
    captionSpec: "Teks putih bersih & aksen biru-emas modern",
    engineMode: "Procedural Remotion + Blender",
    references: "Kok Bisa?, Vox",
    bestFor: "Edukasi data, angka & konten bisnis profesional",
    previewBg: "#0B1124",
    previewCard: "rgba(23,37,84,0.92)",
    previewText: "#FFFFFF",
    previewEmoji: "🧑‍💼",
    sampleVideo: "/samples/concept5_vector_human.mp4",
    captionStyle: "vector-bold",
  },
  {
    id: "dialog-3d",
    category: "cartoon-conversation",
    supportedModes: ["motion-graphic", "cartoon-conversation"],
    conceptNumber: 6,
    name: "Dialog 3D",
    tag: "HUMAN + ICON",
    markets: "🌍 Global & 🇮🇩 ID",
    characterSpec: "1 karakter 3D low-poly hangat berkacamata ngobrol bareng 1 ikon mungil di meja malam",
    worldSpec: "Kamar malam hangat dengan lampu bokeh & gelembung teks dialog",
    captionSpec: "Pil dialog minimalis gelap melayang di atas karakter",
    engineMode: "Procedural Remotion + Blender",
    references: "@canwebuildthis",
    bestFor: "Obrolan 2 karakter (1 manusia + 1 ikon/suara hati) yang relatable & tinggi Share",
    previewBg: "#111622",
    previewCard: "rgba(24,30,48,0.92)",
    previewText: "#FFFFFF",
    previewEmoji: "🗣️",
    sampleVideo: "/samples/concept6_dialog_3d.mp4",
    captionStyle: "pill-gold",
  },
  // === REALITY (MASSIVE E-COMMERCE VIDEO — 10s REAL HUMAN UGC) ===
  {
    id: "massive-ecommerce-talking",
    category: "human-ai",
    conceptNumber: 6,
    name: "Talking Demo UGC",
    tag: "MASSIVE E-COMMERCE • 10S",
    markets: "🇮🇩 Shopee • TikTok • IG",
    characterSpec: "Talent manusia asli Indonesia bicara ke kamera + demo langsung pegang & pakai produk asli",
    worldSpec: "Kamar / meja rias natural dengan cahaya siang realistis (720×1280 24fps)",
    captionSpec: "Audio + Lip-Sync native langsung dari Image-to-Video",
    engineMode: "Fal.ai Image-to-Video (10s Real UGC)",
    references: "Massive E-Commerce (Skincare / Kosmetik)",
    bestFor: "Skincare, lipstik, serum & produk yang wajib dipakai langsung di wajah/tangan",
    previewBg: "#1F1916",
    previewCard: "rgba(42,35,30,0.95)",
    previewText: "#FFFFFF",
    previewEmoji: "🧕",
    sampleVideo: "/samples/reality_talking_demo.mp4",
    captionStyle: "pill-gold",
  },
  {
    id: "massive-ecommerce-aesthetic",
    category: "human-ai",
    conceptNumber: 7,
    name: "Multi-Shot Aesthetic",
    tag: "MASSIVE E-COMMERCE • 10S",
    markets: "🇮🇩 Shopee • TikTok • IG",
    characterSpec: "4-shot sinematik: ambil produk → close-up box/label → pemakaian di kulit → hero shot",
    worldSpec: "Kamar tidur hangat aesthetic / lampu meja natural",
    captionSpec: "Voiceover lembut + efek visual kemasan asli 100% akurat",
    engineMode: "Fal.ai Image-to-Video (10s Real UGC)",
    references: "Massive E-Commerce (Oil / Parfum / Wellness)",
    bestFor: "Parfum, essential oil, suplemen & produk lifestyle premium",
    previewBg: "#1C1720",
    previewCard: "rgba(40,32,46,0.95)",
    previewText: "#FFFFFF",
    previewEmoji: "✨",
    sampleVideo: "/samples/reality_aesthetic.mp4",
    captionStyle: "ink-top",
  },
  {
    id: "massive-ecommerce-problem",
    category: "human-ai",
    conceptNumber: 8,
    name: "Problem → Keranjang Kuning",
    tag: "MASSIVE E-COMMERCE • 10S",
    markets: "🇮🇩 TikTok Shop • Shopee Video",
    characterSpec: "Kreator Indonesia demo masalah nyata → solusi produk asli → tunjuk keranjang kuning",
    worldSpec: "Meja kerja / balkon rumah terang bergaya review jujur",
    captionSpec: "Lip-sync natural + CTA keranjang kuning langsung konversi",
    engineMode: "Fal.ai Image-to-Video (10s Real UGC)",
    references: "Massive E-Commerce (Gadget / Home / UMKM)",
    bestFor: "Gadget, aksesoris, peralatan rumah & produk problem-solver",
    previewBg: "#141B1F",
    previewCard: "rgba(25,38,44,0.95)",
    previewText: "#FFFFFF",
    previewEmoji: "🛒",
    sampleVideo: "/samples/reality_keranjang.mp4",
    captionStyle: "yellow-stroke",
  },
];

// === Modular Planning Types (Hormozi / @wasjiher HOOK x BODY x CTA Matrix) ===
export type HookSource =
  | "Winning Past Content"
  | "Best Organic"
  | "Competitor Ads"
  | "Viral Organic Posts"
  | "Ad Library";

export type AwarenessLevel =
  | "Belum sadar masalah"
  | "Sadar masalah"
  | "Kenal solusi"
  | "Siap beli";

export type BodyFormat =
  | "Edukasi"
  | "Storytelling"
  | "Demo Produk"
  | "Testimoni"
  | "Faceless";

export interface HookItem {
  id: string;
  text: string;
  source: HookSource;
  awareness: AwarenessLevel;
}

export interface BodyItem {
  id: string;
  title: string;
  format: BodyFormat;
  outline: string;
}

export interface CtaItem {
  id: string;
  label: string;
  whatToDo: string;
  whyImportant: string;
  whenToDo: string;
  howEasy: string;
  whatNext: string;
}

export interface ModularPlanBlock {
  hooks: HookItem[];
  bodies: BodyItem[];
  ctas: CtaItem[];
}

export interface AutoPlanBlock extends ModularPlanBlock {
  diagnosis?: {
    bestHook?: string;
    bestBodyFormat?: string;
    bestCta?: string;
    summary?: string;
  } | null;
  updatedAt?: string | null;
}

export interface ContentPlanRecord {
  client_id: string;
  goal: string;
  funnel_type: "standard" | "lead_dm" | "high_ticket_video_page";
  awareness_levels: AwarenessLevel[];
  first_plan: ModularPlanBlock;
  auto_plan: AutoPlanBlock;
}

export type GoalFocus = "followers" | "views" | "likes" | "shares" | "comments";

export interface GrowthGoalConfig {
  focus: GoalFocus;
  targetValue: number;
  currentValue?: number;
  timeframeDays: number;
  // Legacy optional fields kept for backward compatibility with saved JSON
  targetFollowers?: number;
  targetViews?: number;
  currentFollowers?: number;
  currentViews?: number;
}

export const GOAL_META: Record<
  GoalFocus,
  {
    label: string;
    unit: string;
    presets: number[];
    defaultTarget: number;
    strategyMode: string;
    badgeColor: string;
    accentText: string;
    barGradient: string;
    conversionTarget: string;
    conversionRate: number; // estimated ratio to views for reverse-engineering views needed
    aiTactics: string[];
  }
> = {
  followers: {
    label: "Followers",
    unit: "Followers",
    presets: [10000, 50000, 100000],
    defaultTarget: 100000,
    strategyMode: "Serialized Follow Mode",
    badgeColor: "text-emerald-300 border-emerald-500/40 bg-emerald-500/10",
    accentText: "text-emerald-300",
    barGradient: "from-emerald-500 to-teal-300",
    conversionTarget: "1.5%–3.0% View→Follow (Series)",
    conversionRate: 0.015,
    aiTactics: [
      "HOOK: Gunakan format Series bernomor ('Part 1/5', 'Hari 1–30 Sejarah E-Commerce') agar penonton punya alasan jelas untuk Follow.",
      "BODY: Bangun otoritas lewat cerita kronologis cepat (cut visual tiap 3 detik) yang menyisakan 1 pertanyaan besar.",
      "CTA: Open-Loop Cliffhanger ('Di Part 2 kita bongkar strategi rahasianya — Follow biar nggak kelewat!').",
    ],
  },
  views: {
    label: "Views",
    unit: "Views",
    presets: [500000, 1000000, 5000000],
    defaultTarget: 1000000,
    strategyMode: "Reach & Rewatch Loop Mode",
    badgeColor: "text-sky-300 border-sky-500/40 bg-sky-500/10",
    accentText: "text-sky-300",
    barGradient: "from-sky-500 to-cyan-300",
    conversionTarget: ">85% Watch + >105% Loop",
    conversionRate: 1.0,
    aiTactics: [
      "HOOK: Curiosity Gap luas di 2 detik pertama ('Kenapa 90% toko online bangkrut di tahun pertama?') untuk memaksimalkan stop-scroll FYP.",
      "BODY: Pacing padat tanpa jeda kosong + visual pattern interrupt setiap 3 detik agar completion rate tembus >85%.",
      "CTA: Seamless Loop Ending (kalimat penutup nyambung langsung ke Hook awal) + Trik 3-Hook Re-Test untuk Body pemenang.",
    ],
  },
  likes: {
    label: "Likes",
    unit: "Likes",
    presets: [25000, 100000, 250000],
    defaultTarget: 100000,
    strategyMode: "Emotional Resonance Mode",
    badgeColor: "text-rose-300 border-rose-500/40 bg-rose-500/10",
    accentText: "text-rose-300",
    barGradient: "from-rose-500 to-pink-400",
    conversionTarget: "6%–12% Like-to-View Ratio",
    conversionRate: 0.08,
    aiTactics: [
      "HOOK: Buka dengan momen relatable 'Ini gue banget!' (perjuangan UMKM, drama COD, lembur packing) agar penonton langsung merasa terwakili.",
      "BODY: Alur emosi jelas: masalah nyata → titik balik yang memuaskan / 'truth bomb' yang bikin penonton mengangguk setuju.",
      "CTA: Micro-Validation CTA ('Tap 2× layar kalau kamu juga pernah ngalamin hal yang sama!').",
    ],
  },
  shares: {
    label: "Shares",
    unit: "Shares",
    presets: [5000, 25000, 100000],
    defaultTarget: 25000,
    strategyMode: "DM-Send & Virality Mode",
    badgeColor: "text-amber-300 border-amber-500/40 bg-amber-500/10",
    accentText: "text-amber-300",
    barGradient: "from-amber-500 to-yellow-300",
    conversionTarget: "2%–5% Share Rate (Roket FYP)",
    conversionRate: 0.03,
    aiTactics: [
      "HOOK: Informasi penting bernilai tinggi atau sindiran halus yang bikin penonton langsung teringat teman/partner bisnisnya.",
      "BODY: Format checklist cepat, bocoran aturan/biaya terbaru, atau fakta mengejutkan yang bikin pengirim terlihat pintar saat share.",
      "CTA: Direct Social-Send CTA ('Kirim video ini ke partner bisnismu atau grup UMKM sekarang sebelum terlambat!').",
    ],
  },
  comments: {
    label: "Comments",
    unit: "Comments",
    presets: [2000, 10000, 50000],
    defaultTarget: 10000,
    strategyMode: "Debate & Keyword Magnet Mode",
    badgeColor: "text-purple-300 border-purple-500/40 bg-purple-500/10",
    accentText: "text-purple-300",
    barGradient: "from-purple-500 to-fuchsia-400",
    conversionTarget: "1.5%–4.0% Comment Rate",
    conversionRate: 0.02,
    aiTactics: [
      "HOOK: Opini berani / polarisasi sehat ('Jualan di marketplace sekarang sudah telat — setuju atau nggak?').",
      "BODY: Tampilkan 2 sisi argumen yang kuat secara cepat + sisipkan 1 pertanyaan terbuka yang memancing orang berpendapat.",
      "CTA: Low-Friction 1-Kata CTA ('Tim Shopee atau Tim TikTok Shop? Tulis di komen!' atau 'Komen MAU untuk dapat checklist gratis').",
    ],
  },
};

export const DEFAULT_GROWTH_GOAL: GrowthGoalConfig = {
  focus: "followers",
  targetValue: 100000,
  currentValue: 0,
  timeframeDays: 90,
};

export function normalizeGrowthGoal(raw?: Partial<GrowthGoalConfig> | null): GrowthGoalConfig {
  const focus: GoalFocus =
    raw?.focus && raw.focus in GOAL_META ? (raw.focus as GoalFocus) : "followers";
  const meta = GOAL_META[focus];
  const fallbackTarget =
    raw?.targetValue ??
    (focus === "views" ? raw?.targetViews : raw?.targetFollowers) ??
    meta.defaultTarget;
  const fallbackCurrent =
    raw?.currentValue ??
    (focus === "views" ? raw?.currentViews : raw?.currentFollowers) ??
    0;
  return {
    focus,
    targetValue: Math.max(100, Number(fallbackTarget) || meta.defaultTarget),
    currentValue: Math.max(0, Number(fallbackCurrent) || 0),
    timeframeDays: Number(raw?.timeframeDays) || 90,
  };
}

export function computeGrowthBlueprint(rawGoal: Partial<GrowthGoalConfig>) {
  const goal = normalizeGrowthGoal(rawGoal);
  const meta = GOAL_META[goal.focus];
  const days = Math.max(14, goal.timeframeDays || 90);
  const weeks = Math.max(2, days / 7);

  const requiredTotalViews = Math.max(
    100000,
    Math.round(goal.targetValue / meta.conversionRate)
  );
  const recommendedPostsPerWeek =
    requiredTotalViews / weeks > 400000 ? 10 : requiredTotalViews / weeks > 150000 ? 7 : 5;
  const totalPlannedReels = Math.max(10, Math.round(weeks * recommendedPostsPerWeek));
  const targetAvgPerReel = Math.max(1, Math.round(goal.targetValue / totalPlannedReels));
  const targetAvgViewsPerReel = Math.round(requiredTotalViews / totalPlannedReels);
  const breakoutReelsNeeded = Math.max(2, Math.min(8, Math.ceil(requiredTotalViews / 350000)));

  return {
    goal,
    meta,
    strategyMode: meta.strategyMode,
    badgeColor: meta.badgeColor,
    recommendedPostsPerWeek,
    totalPlannedReels,
    requiredTotalViews,
    targetAvgPerReel,
    targetAvgViewsPerReel,
    breakoutReelsNeeded,
    conversionTarget: meta.conversionTarget,
    aiTactics: meta.aiTactics,
  };
}

export interface AiUsageLogEntry {
  at: string;
  action:
    | "first_plan"
    | "auto_plan"
    | "episode_script"
    | "daily_autoloop"
    | "topic_pool_research"
    | "topic_score_manual"
    | "character_pool_suggest"
    | "bulk_pool_script"
    | "content_plan_sheet";
  model: string;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  costUsd: number;
  costIdr: number;
}

export interface AiUsageSummary {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  totalCalls: number;
  totalCostUsd: number;
  totalCostIdr: number;
  recentLogs?: AiUsageLogEntry[];
}

export type ContentPackagePresetId =
  | "regular-ig"
  | "full-reels"
  | "full-carousel"
  | "influencer-daily"
  | "custom";

export interface GraphicSlideSpec {
  slideNumber: number;
  role: "cover" | "content" | "stat" | "checklist" | "cta";
  eyebrow: string;
  headline: string;
  body: string;
  bullets?: string[];
  statValue?: string;
  statLabel?: string;
  footerCta?: string;
}

export interface GraphicProjectData {
  mode: "ig-graphic";
  format: "feed" | "carousel";
  slideCount: number;
  topic: string;
  slides: GraphicSlideSpec[];
  slideUrls: string[];
  caption: string;
}

export interface ContentPackageConfig {
  preset: ContentPackagePresetId;
  feedsPerMonth: number;
  carouselsPerMonth: number;
  minSlidesPerCarousel: number;
  reelsPerMonth: number;
  dailyPostsMin?: number;
  dailyPostsMax?: number;
  dailyStoriesMin?: number;
  dailyStoriesMax?: number;
}

export const CONTENT_PACKAGE_PRESETS: Array<{
  id: ContentPackagePresetId;
  number: number;
  name: string;
  badge: string;
  summary: string;
  feedsPerMonth: number;
  carouselsPerMonth: number;
  minSlidesPerCarousel: number;
  reelsPerMonth: number;
}> = [
  {
    id: "regular-ig",
    number: 1,
    name: "Regular IG",
    badge: "30 Konten / bln",
    summary: "10 Feed | 5 Carousel (min 5 gambar) | 15 Reels",
    feedsPerMonth: 10,
    carouselsPerMonth: 5,
    minSlidesPerCarousel: 5,
    reelsPerMonth: 15,
  },
  {
    id: "full-reels",
    number: 2,
    name: "Full Reels",
    badge: "25 Reels / bln",
    summary: "25 Reels fokus jangkauan & viralitas",
    feedsPerMonth: 0,
    carouselsPerMonth: 0,
    minSlidesPerCarousel: 5,
    reelsPerMonth: 25,
  },
  {
    id: "full-carousel",
    number: 3,
    name: "Full Carousel",
    badge: "30 Carousel / bln",
    summary: "30 Carousel (min 5 gambar / carousel) fokus Save & Edukasi",
    feedsPerMonth: 0,
    carouselsPerMonth: 30,
    minSlidesPerCarousel: 5,
    reelsPerMonth: 0,
  },
  {
    id: "influencer-daily",
    number: 4,
    name: "AI Influencer Daily",
    badge: "Random 1–3 Post + 3–5 Story / hari",
    summary: "Mix Feed, Carousel & Reels (1–3/hari) + 3–5 IG Story/hari di 5 jam lifestyle alami",
    feedsPerMonth: 22,
    carouselsPerMonth: 18,
    minSlidesPerCarousel: 4,
    reelsPerMonth: 20,
  },
  {
    id: "custom",
    number: 5,
    name: "Custom",
    badge: "Bebas Atur",
    summary: "Atur sendiri jumlah Feed, Carousel & Reels per bulan",
    feedsPerMonth: 10,
    carouselsPerMonth: 5,
    minSlidesPerCarousel: 5,
    reelsPerMonth: 15,
  },
];

export const DEFAULT_CONTENT_PACKAGE: ContentPackageConfig = {
  preset: "regular-ig",
  feedsPerMonth: 10,
  carouselsPerMonth: 5,
  minSlidesPerCarousel: 5,
  reelsPerMonth: 15,
};

export function normalizeContentPackage(
  raw?: Partial<ContentPackageConfig> | null
): ContentPackageConfig {
  const preset: ContentPackagePresetId =
    raw?.preset &&
    ["regular-ig", "full-reels", "full-carousel", "influencer-daily", "custom"].includes(raw.preset)
      ? (raw.preset as ContentPackagePresetId)
      : "regular-ig";

  const presetMeta =
    CONTENT_PACKAGE_PRESETS.find((p) => p.id === preset) || CONTENT_PACKAGE_PRESETS[0];

  if (preset === "influencer-daily") {
    return {
      preset,
      feedsPerMonth: presetMeta.feedsPerMonth,
      carouselsPerMonth: presetMeta.carouselsPerMonth,
      minSlidesPerCarousel: presetMeta.minSlidesPerCarousel,
      reelsPerMonth: presetMeta.reelsPerMonth,
      dailyPostsMin: raw?.dailyPostsMin ?? 1,
      dailyPostsMax: raw?.dailyPostsMax ?? 3,
      dailyStoriesMin: raw?.dailyStoriesMin ?? 3,
      dailyStoriesMax: raw?.dailyStoriesMax ?? 5,
    };
  }

  if (preset !== "custom") {
    return {
      preset,
      feedsPerMonth: presetMeta.feedsPerMonth,
      carouselsPerMonth: presetMeta.carouselsPerMonth,
      minSlidesPerCarousel: presetMeta.minSlidesPerCarousel,
      reelsPerMonth: presetMeta.reelsPerMonth,
    };
  }

  return {
    preset: "custom",
    feedsPerMonth: Math.max(0, Math.round(Number(raw?.feedsPerMonth ?? 10))),
    carouselsPerMonth: Math.max(0, Math.round(Number(raw?.carouselsPerMonth ?? 5))),
    minSlidesPerCarousel: Math.max(5, Math.round(Number(raw?.minSlidesPerCarousel ?? 5))),
    reelsPerMonth: Math.max(0, Math.round(Number(raw?.reelsPerMonth ?? 15))),
  };
}

export interface AccountBriefConfig {
  brief: string;
  newsKeywords: string;
  includeIndonesiaNews: boolean;
  includeHistoryEvergreen: boolean;
  regionFocus: "Indonesia" | "Global" | "Indonesia & Global";
  tone: string;
}

export interface PlanningCharacter {
  id: string;
  name: string;
  role: "host" | "icon" | "co-host" | "customer" | "antagonist" | "figuran";
  gender?: "man" | "woman" | "icon";
  styleId?: string;
  avatarUrl?: string;
  emoji: string;
  voice: "id-ID-ArdiNeural" | "id-ID-GadisNeural";
  visualSignature: string;
  personality: string;
  introLine?: string;
  isMain?: boolean;
  active: boolean;
}

export interface ContentPlanSheetItem {
  id: string;
  no: number;
  format: string;
  judul: string;
  hook: string;
  problemPain: string;
  solutionRtb: string;
  cta: string;
  produkTopik: string;
  promptImage: string;
  promptVideo: string;
  captionHashtags: string;
  mainCharacterName?: string;
  castNames?: string[];
  usesRandomFiguran?: boolean;
  sourceTopicId?: string;
  sourceRefNote?: string;
  status: "planned" | "sent_to_production";
  createdAt: string;
}

export interface TopicScoreBreakdown {
  total: number; // 0-100
  hookPower: number; // 0-100
  trendFreshness: number; // 0-100
  dopaminePotential: number; // 0-100
  brandFit: number; // 0-100
  tier: "S" | "A" | "B" | "C";
  rationale: string;
}

export interface TopicPoolItem {
  id: string;
  title: string;
  hookIdea: string;
  pillar: string;
  sourceType: "indonesia-news" | "history-archive" | "evergreen-viral" | "manual";
  sourceName?: string;
  sourceUrl?: string;
  sourceDate?: string; // DD/MM/YYYY
  factSummary: string;
  score: TopicScoreBreakdown;
  status: "pool" | "queued" | "used";
  createdAt: string;
}

export interface BrandKitJson {
  clientId?: string;
  name?: string;
  handle?: string;
  watermarkText?: string;
  videoFormatMode?: StyleCategory;
  stylePreset?: StylePresetId;
  styleNotes?: string;
  growthGoal?: GrowthGoalConfig;
  contentPackage?: ContentPackageConfig;
  consistentCharacter?: ConsistentCharacterConfig;
  accountBrief?: AccountBriefConfig;
  selectedViralNicheIds?: string[];
  characterPool?: PlanningCharacter[];
  allowRandomFiguran?: boolean;
  figuranNotes?: string;
  topicPool?: TopicPoolItem[];
  contentPlanSheet?: ContentPlanSheetItem[];
  aiUsage?: AiUsageSummary;
  colors?: {
    bgDark?: string;
    primary?: string;
    primaryLight?: string;
    gold?: string;
    goldLight?: string;
    accent?: string;
    danger?: string;
    info?: string;
  };
  hostVideo?: string;
  audio?: {
    ttsProvider?: string;
    voice?: string;
    defaultRate?: string;
    bgmBpm?: number;
    bgmVolume?: number;
  };
  defaultCta?: string;
  digitalAppsWebhookUrl?: string;
  digitalAppsEnabled?: boolean;
}

export interface ClientRow {
  id: string;
  client_slug: string;
  name: string;
  handle: string;
  niche: string;
  pillars: string[];
  brand_kit?: BrandKitJson;
  auto_publish: boolean;
  automation_status?: AutomationStatus;
  sample_approved?: boolean;
  posts_per_week: number;
  created_at?: string;
}

export function getEffectiveAutomationStatus(c: ClientRow): AutomationStatus {
  if (
    c.automation_status === "active" ||
    c.automation_status === "suspended" ||
    c.automation_status === "sample"
  ) {
    return c.automation_status;
  }
  return c.auto_publish ? "active" : "sample";
}

export interface EpisodeRow {
  id: string;
  client_id?: string;
  episode_id: string;
  pillar: string;
  title: string;
  hook_text: string;
  caption?: string;
  episode_json?: Record<string, unknown>;
  status: "draft" | "approved" | "rendering" | "ready" | "published" | "failed";
  video_url?: string | null;
  duration_seconds?: number | null;
  error_message?: string | null;
  published_at?: string | null;
  updated_at?: string | null;
  created_at: string;
}

export type NavPage =
  | "command"
  | "brand"
  | "ideas"
  | "characters"
  | "plan"
  | "execute"
  | "results";
