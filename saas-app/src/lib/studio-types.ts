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
    name: "Concept 1: 2.5D Cartoon Diorama Storyteller",
    tag: "REFERENCE #0 (@GarisPustaka)",
    markets: "🇮🇩 ID & 🌍 Global",
    characterSpec: "Expressive thick-outlined 2.5D cartoon characters with exaggerated eyes, uniforms & office props",
    worldSpec: "3D-depth office/street diorama scenes with floating Rp badges, contracts & calendars",
    captionSpec: "Bold white center pop words with thick black outline",
    engineMode: "AI Scene Frames + Remotion",
    references: "@GarisPustaka, Indonesian Workplace & UMKM Drama Shorts",
    bestFor: "Relatable UMKM & Office Drama, Business Case Studies, Financial Lessons",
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
    name: "Concept 2: 2D Stickman-Lore Storyteller",
    tag: "REFERENCE #1 (@Aryuzaanimation)",
    markets: "🇮🇩 ID & 🌍 Global",
    characterSpec: "Expressive round-headed white 2D stickman with anime eyes, blush cheeks & detailed costumes",
    worldSpec: "Rich painted atmospheric 2D scenes (streets, offices, historical rooms) with snappy 2–3s cuts",
    captionSpec: "Bold yellow center subtitles with thick black outline",
    engineMode: "AI Scene Frames + Remotion",
    references: "@Aryuzaanimation, OverSimplified, Sam O'Nella, Vernalta",
    bestFor: "Viral History, Business Drama, Brand Rivalries, Relatable Comedy",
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
    name: "Concept 3: Hand-Drawn Sketchbook Fable",
    tag: "REFERENCE #2 (@thesimpletruth)",
    markets: "🌍 Global & 🇮🇩 ID",
    characterSpec: "Hand-drawn pencil-ink & watercolor animal/metaphor characters (fox, owl, monster, traveler)",
    worldSpec: "Warm off-white sketchbook paper with cross-hatched ink lines & expressive watercolor splashes",
    captionSpec: "Clean black editorial narration text at top of frame",
    engineMode: "AI Scene Frames + Remotion",
    references: "@thesimpletruth.official, Psych2Go, Aesop Modern Fables",
    bestFor: "Psychology, Mindset, Life & Business Wisdom, High-Save Motivational Parables",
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
    name: "Concept 4: 3D Prof / Pixar Micro-Fable",
    tag: "VIRAL GLOBAL #1",
    markets: "🌍 Global & 🇮🇩 ID",
    characterSpec: "Expressive stylized 3D character (our Blender 3D Prof or custom Pixar-style 3D avatar)",
    worldSpec: "Cinematic 3D depth-of-field studio with dramatic push-ins, order bursts & plot-twist endings",
    captionSpec: "Bold white-to-gold pop captions with heavy drop shadow",
    engineMode: "Procedural Remotion + Blender",
    references: "Zack D. Films 3D, Our 3D Prof Studio, Viral 3D Shorts",
    bestFor: "Business History (Arsip Digital), E-Commerce News (Radar UMKM), Product Origin Twists",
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
    name: "Concept 5: Flat-Vector Human Explainer",
    tag: "VIRAL GLOBAL #2",
    markets: "🌍 Global & 🇮🇩 ID",
    characterSpec: "Friendly stylized 2D flat-vector human presenter (glasses, teal blazer, animated hand gestures)",
    worldSpec: "Clean modern indigo-teal infographic studio with animated growth charts & floating data cards",
    captionSpec: "Ultra-clean high-contrast white + neon cyan/amber badges",
    engineMode: "Procedural Remotion + Blender",
    references: "Kok Bisa?, Vox Human Explainer, TED-Ed, Corporate Motion",
    bestFor: "Business Data, Financial Education, B2B Explainers & High-Trust Brands",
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
