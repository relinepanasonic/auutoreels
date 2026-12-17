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
    name: "Concept 1: 3D Low-Poly Prof & Dark Studio",
    tag: "OUR CURRENT CONCEPT",
    markets: "🇮🇩 ID & 🌍 Global",
    characterSpec: "Low-poly 3D Male Prof (emerald jacket, gold glasses) at studio desk for Outro sign-off",
    worldSpec: "Midnight-navy glassmorphic 3–4s motion cards, animated charts, glowing circuits & bokeh",
    captionSpec: "Dark glass pill with gold/orange keyword highlight",
    engineMode: "Procedural Remotion + Blender",
    references: "Johnny Harris, Raymond Chin, UMKM Menuju Digital",
    bestFor: "Business History (Arsip Digital), E-Commerce News (Radar UMKM), Finance, Tech",
    previewBg: "#070C14",
    previewCard: "rgba(13,25,40,0.96)",
    previewText: "#FFFFFF",
    previewEmoji: "🧑‍🏫",
    sampleVideo: "/samples/concept1_dark_studio.mp4",
    captionStyle: "pill-gold",
  },
  {
    id: "stickman-lore",
    conceptNumber: 2,
    name: "Concept 2: 2D Stickman-Lore Storyteller",
    tag: "REFERENCE #1",
    markets: "🇮🇩 ID & 🌍 Global",
    characterSpec: "Expressive round-headed white 2D stickman with anime eyes, blush cheeks & detailed costumes",
    worldSpec: "Rich painted atmospheric 2D scenes (streets, offices, historical rooms) with snappy 2–3s cuts",
    captionSpec: "Bold yellow center subtitles with thick black outline",
    engineMode: "AI Scene Frames + Remotion",
    references: "@Aryuzaanimation, OverSimplified, Sam O'Nella, Vernalta",
    bestFor: "Viral History, Business Drama, Brand Rivalries, Relatable Office/UMKM Comedy",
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
    tag: "REFERENCE #2",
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
    name: "Concept 4: Pixar-Style 3D Micro-Fable",
    tag: "VIRAL GLOBAL #1",
    markets: "🌍 Global & 🇮🇩 ID",
    characterSpec: "Expressive stylized 3D character (big eyes, cinematic Pixar lighting, exaggerated emotions)",
    worldSpec: "Rich 3D depth-of-field environments with 30–50s plot-twist storytelling & seamless loop endings",
    captionSpec: "Bold white-to-gold pop captions with heavy drop shadow",
    engineMode: "AI Scene Frames + Remotion",
    references: "Zack D. Films 3D, Viral 3D AI Story Shorts (100M+ views/mo)",
    bestFor: "What-If Scenarios, Product Origin Stories, Viral Moral Twists, Kid/Family & Brand Mascots",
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
    name: "Concept 5: Kurzgesagt Flat-Vector Explainer",
    tag: "VIRAL GLOBAL #2",
    markets: "🌍 Global & 🇮🇩 ID",
    characterSpec: "Cute vibrant flat-vector geometric characters (stylized birds/humans with clean silhouettes)",
    worldSpec: "Vibrant gradient cosmos/city worlds, bold geometric icons, smooth spring-physics charts",
    captionSpec: "Ultra-clean high-contrast white + neon cyan/amber badges",
    engineMode: "Procedural Remotion + Blender",
    references: "Kurzgesagt, Kok Bisa?, The Infographics Show",
    bestFor: "Science, Economy, Big-Picture Explainers, Education & High-Trust Corporate Brands",
    previewBg: "#0B1026",
    previewCard: "rgba(23,37,84,0.92)",
    previewText: "#FFFFFF",
    previewEmoji: "🐦",
    sampleVideo: "/samples/concept5_kurzgesagt_vector.mp4",
    captionStyle: "vector-bold",
  },
];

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

export type NavPage =
  | "command"
  | "plan"
  | "execute"
  | "results"
  | "brand"
  | "channels";
