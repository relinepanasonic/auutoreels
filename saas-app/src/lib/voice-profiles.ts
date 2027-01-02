export type CharacterVoiceId =
  | "gemini:Puck"
  | "gemini:Charon"
  | "gemini:Fenrir"
  | "gemini:Orus"
  | "gemini:Aoede"
  | "gemini:Kore"
  | "gemini:Leda"
  | "gemini:Zephyr"
  | "id-ID-ArdiNeural"
  | "id-ID-GadisNeural";

export interface IndonesianVoiceProfile {
  id: Exclude<CharacterVoiceId, "id-ID-ArdiNeural" | "id-ID-GadisNeural">;
  geminiVoice: "Puck" | "Charon" | "Fenrir" | "Orus" | "Aoede" | "Kore" | "Leda" | "Zephyr";
  gender: "man" | "woman";
  label: string;
  shortLabel: string;
  persona: string;
  accentNote: string;
  edgeVoice: "id-ID-ArdiNeural" | "id-ID-GadisNeural";
  edgePitch: string;
  edgeRate: string;
  sampleUrl: string;
  sampleLine: string;
  geminiStylePrompt: string;
}

export const INDONESIAN_VOICE_PROFILES: IndonesianVoiceProfile[] = [
  // === 4 SUARA PRIA INDONESIA LOKAL (JAKARTA) ===
  {
    id: "gemini:Puck",
    geminiVoice: "Puck",
    gender: "man",
    label: "Pria — Ceria & Kreator (Puck)",
    shortLabel: "Pria · Ceria",
    persona: "Kreator edukasi & bisnis muda Jakarta, santai, ekspresif, mengalir natural",
    accentNote: "Logat Indonesia Jakarta Asli",
    edgeVoice: "id-ID-ArdiNeural",
    edgePitch: "+4Hz",
    edgeRate: "+8%",
    sampleUrl: "/voices/puck.mp3",
    sampleLine:
      "Halo semuanya! Yuk kita bedah strategi konten dan bisnis yang beneran jalan di Indonesia, santai tapi ngena banget.",
    geminiStylePrompt:
      "Berbicara sebagai konten kreator pria Indonesia asli Jakarta usia 26 tahun. Logat Bahasa Indonesia lokal yang 100% asli, ramah, ceria, santai, ekspresif seperti YouTuber edukasi bisnis Indonesia. Sama sekali bukan aksen bule atau Inggris, bukan logat Melayu, dan bukan suara robot.",
  },
  {
    id: "gemini:Charon",
    geminiVoice: "Charon",
    gender: "man",
    label: "Pria — Berwibawa & Dalam (Charon)",
    shortLabel: "Pria · Berwibawa",
    persona: "Mentor senior, profesor & konsultan terpercaya dengan suara bariton tenang",
    accentNote: "Logat Indonesia Jakarta Asli",
    edgeVoice: "id-ID-ArdiNeural",
    edgePitch: "-8Hz",
    edgeRate: "+0%",
    sampleUrl: "/voices/charon.mp3",
    sampleLine:
      "Selamat datang. Dalam membangun merek yang dipercaya pembeli, konsistensi dan kejujuran jauh lebih kuat dari sekadar viral sesaat.",
    geminiStylePrompt:
      "Berbicara sebagai mentor bisnis dan profesor pria Indonesia asli Jakarta usia 38 tahun dengan suara bariton dalam, tenang, berwibawa, dan meyakinkan. Logat Bahasa Indonesia lokal yang 100% asli dan jernih. Sama sekali bukan aksen bule atau Inggris, bukan logat Melayu.",
  },
  {
    id: "gemini:Fenrir",
    geminiVoice: "Fenrir",
    gender: "man",
    label: "Pria — Tegas & Storytelling (Fenrir)",
    shortLabel: "Pria · Tegas",
    persona: "Pencerita sejarah, drama bisnis & plot twist dengan energi tajam",
    accentNote: "Logat Indonesia Jakarta Asli",
    edgeVoice: "id-ID-ArdiNeural",
    edgePitch: "-3Hz",
    edgeRate: "+12%",
    sampleUrl: "/voices/fenrir.mp3",
    sampleLine:
      "Tahukah kamu? Di balik perang merek besar yang kita lihat tiap hari, ada satu keputusan nekat yang mengubah segalanya.",
    geminiStylePrompt:
      "Berbicara sebagai narator storytelling pria Indonesia asli Jakarta yang tegas, dramatis, cepat, dan bikin penasaran seperti channel sejarah bisnis viral Indonesia. Logat Bahasa Indonesia lokal 100% asli. Sama sekali bukan aksen bule atau Inggris, bukan logat Melayu.",
  },
  {
    id: "gemini:Orus",
    geminiVoice: "Orus",
    gender: "man",
    label: "Pria — Hangat & Teman Ngobrol (Orus)",
    shortLabel: "Pria · Hangat",
    persona: "Suara akrab untuk Dialog 3D, dongeng, refleksi malam & maskot Ruang Iman",
    accentNote: "Logat Indonesia Jakarta Asli",
    edgeVoice: "id-ID-ArdiNeural",
    edgePitch: "+0Hz",
    edgeRate: "+2%",
    sampleUrl: "/voices/orus.mp3",
    sampleLine:
      "Eh, duduk sebentar yuk. Kadang di tengah hari yang melelahkan, kita cuma butuh satu obrolan hangat biar hati lebih tenang.",
    geminiStylePrompt:
      "Berbicara sebagai sahabat pria Indonesia asli Jakarta yang hangat, lembut, santai, dan menenangkan seperti obrolan akrab di meja belajar malam hari. Logat Bahasa Indonesia lokal 100% asli dan tulus. Sama sekali bukan aksen bule atau Inggris, bukan logat Melayu.",
  },

  // === 4 SUARA WANITA INDONESIA LOKAL (JAKARTA) ===
  {
    id: "gemini:Aoede",
    geminiVoice: "Aoede",
    gender: "woman",
    label: "Wanita — Ramah & Natural (Aoede)",
    shortLabel: "Wanita · Ramah",
    persona: "Kreator review jujur & lifestyle Indonesia, ceria, hangat, dekat dengan penonton",
    accentNote: "Logat Indonesia Jakarta Asli",
    edgeVoice: "id-ID-GadisNeural",
    edgePitch: "+3Hz",
    edgeRate: "+6%",
    sampleUrl: "/voices/aoede.mp3",
    sampleLine:
      "Hai semuanya! Hari ini aku mau kasih lihat cara paling simpel biar konten harianmu makin rapi dan bikin orang betah nonton.",
    geminiStylePrompt:
      "Berbicara sebagai konten kreator wanita Indonesia asli Jakarta usia 25 tahun. Logat Bahasa Indonesia lokal yang 100% asli, ramah, natural, santai dan meyakinkan seperti review jujur di Instagram Indonesia. Sama sekali bukan aksen bule atau Inggris, bukan logat Melayu.",
  },
  {
    id: "gemini:Kore",
    geminiVoice: "Kore",
    gender: "woman",
    label: "Wanita — Elegan & Profesional (Kore)",
    shortLabel: "Wanita · Elegan",
    persona: "Konsultan brand, presenter data & edukator bisnis dengan artikulasi tajam",
    accentNote: "Logat Indonesia Jakarta Asli",
    edgeVoice: "id-ID-GadisNeural",
    edgePitch: "-4Hz",
    edgeRate: "+4%",
    sampleUrl: "/voices/kore.mp3",
    sampleLine:
      "Halo, saya Clara. Mari kita lihat data sebenarnya di balik keputusan pembeli sebelum kamu mengeluarkan budget iklan lebih besar.",
    geminiStylePrompt:
      "Berbicara sebagai konsultan brand dan presenter berita wanita Indonesia asli Jakarta usia 30 tahun. Suara elegan, tegas, cerdas, dan terpercaya dengan logat Bahasa Indonesia lokal 100% asli. Sama sekali bukan aksen bule atau Inggris, bukan logat Melayu.",
  },
  {
    id: "gemini:Leda",
    geminiVoice: "Leda",
    gender: "woman",
    label: "Wanita — Lembut & Empatik (Leda)",
    shortLabel: "Wanita · Lembut",
    persona: "Pencerita dongeng, refleksi iman, keluarga & curhat tenang yang menyentuh",
    accentNote: "Logat Indonesia Jakarta Asli",
    edgeVoice: "id-ID-GadisNeural",
    edgePitch: "-2Hz",
    edgeRate: "-2%",
    sampleUrl: "/voices/leda.mp3",
    sampleLine:
      "Tarik napas pelan ya. Tidak semua hal harus selesai hari ini, yang penting kamu tetap melangkah dengan hati yang damai.",
    geminiStylePrompt:
      "Berbicara sebagai pendongeng wanita Indonesia asli Jakarta yang lembut, tulus, empatik, dan menenangkan hati. Logat Bahasa Indonesia lokal 100% asli, intonasi halus dan hangat. Sama sekali bukan aksen bule atau Inggris, bukan logat Melayu.",
  },
  {
    id: "gemini:Zephyr",
    geminiVoice: "Zephyr",
    gender: "woman",
    label: "Wanita — Cepat & Antusias (Zephyr)",
    shortLabel: "Wanita · Antusias",
    persona: "Pengungkap fakta cepat, tren viral & UGC enerjik yang langsung menangkap perhatian",
    accentNote: "Logat Indonesia Jakarta Asli",
    edgeVoice: "id-ID-GadisNeural",
    edgePitch: "+6Hz",
    edgeRate: "+12%",
    sampleUrl: "/voices/zephyr.mp3",
    sampleLine:
      "Tunggu dulu, jangan di-scroll! Ternyata ada satu rahasia tren tahun ini yang bikin penjualan naik tiga kali lipat!",
    geminiStylePrompt:
      "Berbicara sebagai kreator TikTok dan Reels wanita Indonesia asli Jakarta usia 23 tahun yang enerjik, antusias, cepat, dan ekspresif. Logat Bahasa Indonesia lokal 100% asli. Sama sekali bukan aksen bule atau Inggris, bukan logat Melayu.",
  },
];

export function resolveVoiceProfile(voice?: string | null): IndonesianVoiceProfile {
  const raw = (voice || "").trim();
  const exact = INDONESIAN_VOICE_PROFILES.find(
    (v) => v.id.toLowerCase() === raw.toLowerCase() || v.geminiVoice.toLowerCase() === raw.toLowerCase()
  );
  if (exact) return exact;
  if (/gadis|female|woman|wanita/i.test(raw)) {
    return INDONESIAN_VOICE_PROFILES.find((v) => v.id === "gemini:Aoede")!;
  }
  return INDONESIAN_VOICE_PROFILES.find((v) => v.id === "gemini:Puck")!;
}
