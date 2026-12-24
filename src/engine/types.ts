export type StylePresetId =
  | 'dark-studio'
  | 'stickman-lore'
  | 'sketchbook-fable'
  | 'pixar-3d-story'
  | 'kurzgesagt-vector'
  | 'dialog-3d'
  | 'clean-white'
  | 'cartoon-comic'
  | 'paper-cutout'
  | 'kinetic-bold';

export type VideoFormatMode = 'motion-graphic' | 'cartoon-conversation' | 'human-ai';

export interface BrandKit {
  clientId: string;
  name: string;
  handle: string; // e.g. "@UMKMmenujuDigital"
  watermarkText: string; // e.g. "UMKMMENUJUDIGITAL"
  videoFormatMode?: VideoFormatMode;
  stylePreset?: StylePresetId;
  styleNotes?: string;
  colors: {
    bgDark: string;
    primary: string;      // e.g. emerald #10B981
    primaryLight: string; // e.g. #34D399
    gold: string;         // e.g. #F5B82E
    goldLight: string;    // e.g. #FDE047
    accent: string;       // e.g. orange #F97316
    danger: string;       // e.g. red #EF4444
    info: string;         // e.g. cyan #38BDF8
  };
  hostVideo?: string; // e.g. "3d/host_medium.mp4" (optional — omit for 100% faceless motion graphics)
  audio: {
    ttsProvider: 'edge' | 'gemini';
    voice: string;      // e.g. "id-ID-ArdiNeural"
    defaultRate: string; // e.g. "+12%"
    bgmBpm: number;     // e.g. 122
    bgmVolume: number;  // e.g. 0.24
  };
  defaultCta: string;   // e.g. "FOLLOW @UMKMMENUJUDIGITAL"
}

export type SceneType =
  | 'question'
  | 'strike_list'
  | 'checklist'
  | 'icon_cards'
  | 'map_route'
  | 'kinetic_reveal'
  | 'bar_chart'
  | 'slang_pair'
  | 'flow_circuit'
  | 'metric_gauge'
  | 'alert_stamp'
  | 'prof_outro';

export interface SceneSpec {
  /** Scene visual template */
  type: SceneType;
  /** Fraction of beat duration (0..1) where this scene starts; if omitted, scenes split evenly (3-4s each) */
  startFrac?: number;
  /** Optional accent color key: primary | gold | accent | danger | info */
  tone?: 'primary' | 'gold' | 'accent' | 'danger' | 'info';
  /** Flexible template payload */
  eyebrow?: string;
  headline?: string;
  highlight?: string;
  subline?: string;
  sub?: string;
  emoji?: string;
  badge?: string;
  /** For strike_list, checklist, icon_cards, slang_pair */
  items?: Array<{
    icon?: string;
    title: string;
    subtitle?: string;
    color?: string;
  }>;
  /** For map_route */
  year?: string;
  origin?: string;
  destination?: string;
  /** For bar_chart */
  bars?: Array<{
    label: string;
    sublabel?: string;
    value: number; // 0..100
    tone?: 'primary' | 'gold' | 'accent' | 'danger' | 'info';
  }>;
  /** For flow_circuit */
  nodes?: [string, string, string];
  centerSub?: string;
  /** For metric_gauge */
  fromValue?: number;
  toValue?: number;
  suffix?: string;
  showBar?: boolean;
  /** For prof_outro */
  ctaText?: string;
}

export type DialogSpeaker = 'human' | 'icon' | 'narrator';

export interface SentenceSpec {
  tts: string;
  display: string;
  speaker?: DialogSpeaker;
  rate?: string;
  pause?: number;
}

export interface BeatSpec {
  id: string;
  label: string;
  sfx?: 'whoosh' | 'pop' | 'cash_chime' | 'alert_ping' | 'stamp_slam';
  highlights?: string[];
  sentences: SentenceSpec[];
  /** Rapid 3-4s motion-graphic scenes within this beat */
  scenes: SceneSpec[];
}

export interface EpisodeSpec {
  episodeId: string;
  clientId: string;
  pillar: 'ARSIP DIGITAL' | 'RADAR UMKM' | 'DI BALIK KARYA' | string;
  title: string;
  fps?: number;
  conversationMode?: boolean;
  beats: BeatSpec[];
}

export interface WordTiming {
  word: string;
  start: number;
  end: number;
  highlight: boolean;
  speaker?: DialogSpeaker;
}

export interface CaptionChunk {
  start: number;
  end: number;
  speaker?: DialogSpeaker;
  words: WordTiming[];
}

export interface BeatTiming {
  id: string;
  label: string;
  start: number;
  end: number;
  sfx?: string;
}

export interface AudioManifest {
  episodeId: string;
  clientId: string;
  fps: number;
  durationSeconds: number;
  durationFrames: number;
  audioDir: string; // relative to public/, e.g. "clients/umkm-menuju-digital/ep02-bhinneka"
  conversationMode?: boolean;
  beats: BeatTiming[];
  captionChunks: CaptionChunk[];
}

export interface UniversalReelProps {
  brand: BrandKit;
  episode: EpisodeSpec;
  manifest: AudioManifest;
}
