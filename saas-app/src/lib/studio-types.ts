export type AutomationStatus = "sample" | "active" | "suspended";

export type StylePresetId =
  | "dark-studio"
  | "stickman-lore"
  | "sketchbook-fable"
  | "pixar-3d-story"
  | "kurzgesagt-vector";

export interface StylePresetMeta {
  id: StylePresetId;
  conceptNumber: number;
  name: string;
  tag: string;
  markets: string;
  characterSpec: string;
  worldSpec: string;
  captionSpec: string;
  engineMode: "Procedural Remotion + Blender" | "AI Scene Frames + Remotion";
  references: string;
  bestFor: string;
  previewBg: string;
  previewCard: string;
  previewText: string;
  previewEmoji: string;
  sampleVideo: string;
  captionStyle: "pill-gold" | "yellow-stroke" | "ink-top" | "cinematic-pop" | "vector-bold";
}

export const STYLE_PRESETS: StylePresetMeta[] = [
  {
    id: "dark-studio",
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

export interface BrandKitJson {
  clientId?: string;
  name?: string;
  handle?: string;
  watermarkText?: string;
  stylePreset?: StylePresetId;
  styleNotes?: string;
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
  created_at: string;
}

export type NavPage = "command" | "brand" | "plan" | "execute" | "results";
