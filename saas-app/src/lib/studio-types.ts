export type AutomationStatus = "sample" | "active" | "suspended";

export type StylePresetId =
  | "dark-studio"
  | "clean-white"
  | "cartoon-comic"
  | "paper-cutout"
  | "kinetic-bold";

export interface StylePresetMeta {
  id: StylePresetId;
  name: string;
  markets: string;
  references: string;
  bestFor: string;
  previewBg: string;
  previewCard: string;
  previewText: string;
  comicShadow?: boolean;
}

export const STYLE_PRESETS: StylePresetMeta[] = [
  {
    id: "dark-studio",
    name: "Dark Studio Documentary",
    markets: "🇮🇩 Indonesia & 🌍 Global",
    references: "Johnny Harris, Raymond Chin, Kurzgesagt Dark",
    bestFor: "Business History (Arsip Digital), E-Commerce News (Radar UMKM), Finance, Tech",
    previewBg: "#070C14",
    previewCard: "rgba(13,25,40,0.96)",
    previewText: "#FFFFFF",
  },
  {
    id: "cartoon-comic",
    name: "2D Cartoon Comic Pop",
    markets: "🇮🇩 Indonesia & 🌍 Global",
    references: "Vernalta, Dhot Design, Infographics Show, Zack D. Films",
    bestFor: "Viral Storytelling, Business Case Studies, Relatable UMKM Comedy & Explainers",
    previewBg: "#FFFBEB",
    previewCard: "#FFFFFF",
    previewText: "#0F172A",
    comicShadow: true,
  },
  {
    id: "clean-white",
    name: "Minimalist Whiteboard / Infographic",
    markets: "🇮🇩 Indonesia & 🌍 Global",
    references: "Kok Bisa?, Vox Explainer, Stickman Lore",
    bestFor: "Numbers & Logic ('Modal 70Jt Balik Modal?'), Education, Consulting, B2B",
    previewBg: "#F8FAFC",
    previewCard: "#FFFFFF",
    previewText: "#0F172A",
  },
  {
    id: "paper-cutout",
    name: "Tactile Paper-Cutout Craft",
    markets: "🌍 Global & 🇮🇩 Indonesia",
    references: "Stop-Motion Documentary, Editorial Collage",
    bestFor: "UMKM Craft Stories (Di Balik Karya), F&B, Heritage Brands, Lifestyle",
    previewBg: "#F5EFE6",
    previewCard: "#FFFDF9",
    previewText: "#1C1917",
  },
  {
    id: "kinetic-bold",
    name: "Kinetic Bold Typography",
    markets: "🇮🇩 Indonesia & 🌍 Global",
    references: "Alex Hormozi, Iman Gadzhi, Timothy Ronald",
    bestFor: "High-Energy Personal Branding, Hot Takes, Coaching, Sales & Marketing",
    previewBg: "#000000",
    previewCard: "#0C0C0E",
    previewText: "#FFFFFF",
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
  if (c.automation_status === "active" || c.automation_status === "suspended" || c.automation_status === "sample") {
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
