import { PlanningCharacter } from "@/lib/studio-types";
import { CharacterVoiceId } from "@/lib/voice-profiles";

export type StarterStyleId =
  | "dark-studio"
  | "stickman-lore"
  | "sketchbook-fable"
  | "pixar-3d-story"
  | "kurzgesagt-vector"
  | "dialog-3d"
  | "human-ai";

export interface StarterStyleMeta {
  id: StarterStyleId;
  label: string;
  tag: string;
  emoji: string;
  accent: string;
}

export const STARTER_STYLES: StarterStyleMeta[] = [
  { id: "dark-studio", label: "Komik Kantor", tag: "2.5D Diorama", emoji: "💼", accent: "emerald" },
  { id: "stickman-lore", label: "Stikman", tag: "Anime Lore", emoji: "😤", accent: "amber" },
  { id: "sketchbook-fable", label: "Dongeng", tag: "Cat Air & Tinta", emoji: "🦊", accent: "orange" },
  { id: "pixar-3d-story", label: "Prof 3D", tag: "3D Sinematik", emoji: "🎬", accent: "sky" },
  { id: "kurzgesagt-vector", label: "Infografis", tag: "Vektor Modern", emoji: "📊", accent: "cyan" },
  { id: "dialog-3d", label: "Dialog 3D", tag: "Cozy Indie 3D", emoji: "🗣️", accent: "violet" },
  { id: "human-ai", label: "Human AI", tag: "Realistis ID", emoji: "🧑", accent: "rose" },
];

export interface StarterCharacterPreset {
  id: string;
  slug: string;
  styleId: StarterStyleId;
  gender: "man" | "woman" | "icon";
  name: string;
  title: string;
  role: PlanningCharacter["role"];
  emoji: string;
  voice: CharacterVoiceId;
  avatarUrl: string;
  introVideoUrl?: string;
  visualSignature: string;
  personality: string;
  introLine: string;
  onlyForClientSlugs?: string[];
  isExclusiveMascot?: boolean;
}

const INTRO_VIDEO_CDN =
  "https://hpkyfajlarkfyskloxhq.supabase.co/storage/v1/object/public/reels-videos/character-intros";

export const STARTER_CHARACTERS: StarterCharacterPreset[] = [
  // =========================================================================
  // 1. KOMIK KANTOR (dark-studio — 2.5D Diorama)
  // =========================================================================
  {
    id: "starter-dark-studio-mas-dimas",
    slug: "mas-dimas",
    styleId: "dark-studio",
    gender: "man",
    name: "Mas Dimas",
    title: "Strategis UMKM & Pebisnis Praktis",
    role: "host",
    emoji: "💼",
    voice: "gemini:Puck",
    avatarUrl: "/characters/dark-studio/mas-dimas.jpg",
    visualSignature:
      "Warm 2.5D diorama cartoon Indonesian man late 20s, neat dark hair, thin square glasses, rolled-up navy plaid flannel shirt, confident friendly smile",
    personality: "To-the-point, relatable, pakai bahasa tongkrongan bisnis yang mudah dicerna",
    introLine:
      "Halo, aku Mas Dimas! Kita bongkar trik bisnis dan UMKM yang beneran jalan, tanpa teori ribet.",
  },
  {
    id: "starter-dark-studio-pak-hendra",
    slug: "pak-hendra",
    styleId: "dark-studio",
    gender: "man",
    name: "Pak Hendra",
    title: "Mentor Bisnis & Pemilik Toko Senior",
    role: "co-host",
    emoji: "☕",
    voice: "gemini:Charon",
    avatarUrl: "/characters/dark-studio/pak-hendra.jpg",
    visualSignature:
      "Warm 2.5D diorama cartoon Indonesian man early 40s, neat short mustache, brown knit vest over crisp white shirt, wise welcoming fatherly smile",
    personality: "Tenang, berpengalaman, penuh analogi jualan lapangan dan hitung-hitungan margin",
    introLine:
      "Saya Pak Hendra. Dua puluh tahun di lapangan, saya ajarin cara biar toko kamu gak cuma ramai tapi juga untung.",
  },
  {
    id: "starter-dark-studio-mbak-sari",
    slug: "mbak-sari",
    styleId: "dark-studio",
    gender: "woman",
    name: "Mbak Sari",
    title: "Manajer Operasional & Pakar Omzet",
    role: "host",
    emoji: "📋",
    voice: "gemini:Aoede",
    avatarUrl: "/characters/dark-studio/mbak-sari.jpg",
    visualSignature:
      "Warm 2.5D diorama cartoon Indonesian woman mid 20s wearing soft cream hijab, casual mustard yellow blazer over white top, warm cheerful smile",
    personality: "Ceria, terstruktur, jago bikin checklist langkah demi langkah yang bikin penonton langsung Save",
    introLine:
      "Hai, aku Mbak Sari! Siap bantu rapiin operasional dan naikin omzet jualanmu dengan langkah simpel.",
  },
  {
    id: "starter-dark-studio-nadia",
    slug: "nadia",
    styleId: "dark-studio",
    gender: "woman",
    name: "Nadia",
    title: "Digital Marketer & Analis Tren",
    role: "co-host",
    emoji: "📈",
    voice: "gemini:Zephyr",
    avatarUrl: "/characters/dark-studio/nadia.jpg",
    visualSignature:
      "Warm 2.5D diorama cartoon Indonesian woman mid 20s with sleek black bob hair, sage green turtleneck sweater, sharp enthusiastic expression",
    personality: "Cepat tanggap tren, blak-blakan soal algoritma dan iklan digital, enerjik",
    introLine:
      "Aku Nadia! Tiap hari aku pantau tren pasar biar konten dan iklanmu selalu selangkah di depan kompetitor.",
  },

  // =========================================================================
  // 2. STIKMAN (stickman-lore — Anime Lore)
  // =========================================================================
  {
    id: "starter-stickman-lore-raka-lore",
    slug: "raka-lore",
    styleId: "stickman-lore",
    gender: "man",
    name: "Raka Lore",
    title: "Pencerita Sejarah & Drama Bisnis",
    role: "host",
    emoji: "🔥",
    voice: "gemini:Fenrir",
    avatarUrl: "/characters/stickman-lore/raka-lore.jpg",
    visualSignature:
      "Anime-styled white round-head stickman male character, sharp determined anime eyes, black hoodie with gold batik collar trim, energetic grin",
    personality: "Dramatis, cepat, bikin penonton penasaran sampai detik terakhir dengan plot twist",
    introLine:
      "Yo, aku Raka! Siap-siap aku bongkar kisah gila di balik perang brand dan sejarah bisnis dunia.",
  },
  {
    id: "starter-stickman-lore-bima-strategi",
    slug: "bima-strategi",
    styleId: "stickman-lore",
    gender: "man",
    name: "Bima Strategi",
    title: "Analis Rivalitas & Taktik Pasar",
    role: "co-host",
    emoji: "♟️",
    voice: "gemini:Charon",
    avatarUrl: "/characters/stickman-lore/bima-strategi.jpg",
    visualSignature:
      "Anime-styled white round-head stickman male character, glowing rectangular anime glasses, dark navy strategist trench coat with popped collar, clever smirk",
    personality: "Tajam, analitis, suka membedah langkah catur brand besar dengan gaya keren",
    introLine:
      "Aku Bima. Di balik tiap brand raksasa, selalu ada satu langkah rahasia yang jarang orang sadari.",
  },
  {
    id: "starter-stickman-lore-tara-sparks",
    slug: "tara-sparks",
    styleId: "stickman-lore",
    gender: "woman",
    name: "Tara Sparks",
    title: "Pengungkap Fakta Cepat & Plot Twist",
    role: "host",
    emoji: "⚡",
    voice: "gemini:Zephyr",
    avatarUrl: "/characters/stickman-lore/tara-sparks.jpg",
    visualSignature:
      "Anime-styled white round-head stickman female character, bright expressive anime eyes, high maroon ponytail ribbon, cream bomber jacket, excited smile",
    personality: "Cepat, lincah, jago membuka video dengan fakta mengejutkan dalam 2 detik",
    introLine:
      "Halo, aku Tara! Dalam dua puluh detik aku kasih tahu fakta tersembunyi yang bikin kamu melongo.",
  },
  {
    id: "starter-stickman-lore-kiki-insight",
    slug: "kiki-insight",
    styleId: "stickman-lore",
    gender: "woman",
    name: "Kiki Insight",
    title: "Penanya Kritis & Pembaca Data Viral",
    role: "co-host",
    emoji: "💡",
    voice: "gemini:Aoede",
    avatarUrl: "/characters/stickman-lore/kiki-insight.jpg",
    visualSignature:
      "Anime-styled white round-head stickman female character, curious sparkling anime eyes, yellow headband, crimson scarf over dark sweater",
    personality: "Penasaran, mewakili pertanyaan penonton, kritis namun fun",
    introLine:
      "Hai, aku Kiki! Kalau ada hal viral yang kelihatan mustahil, aku yang bakal tanya kenapa itu bisa terjadi.",
  },

  // =========================================================================
  // 3. DONGENG (sketchbook-fable — Cat Air & Tinta)
  // =========================================================================
  {
    id: "starter-sketchbook-fable-kang-aris",
    slug: "kang-aris",
    styleId: "sketchbook-fable",
    gender: "man",
    name: "Kang Aris",
    title: "Pendongeng Hangat & Reflektif",
    role: "host",
    emoji: "📖",
    voice: "gemini:Orus",
    avatarUrl: "/characters/sketchbook-fable/kang-aris.jpg",
    visualSignature:
      "Hand-drawn watercolor and fine ink storybook illustration of warm Indonesian man late 20s, wavy dark hair, earthy brown knit cardigan over cream shirt, gentle storyteller smile",
    personality: "Hangat, puitis tapi tetap membumi, menyentuh emosi sehingga tinggi Save & Share",
    introLine:
      "Halo, saya Kang Aris. Duduk sebentar yuk, ada satu kisah kecil yang mungkin bikin hatimu lebih tenang hari ini.",
  },
  {
    id: "starter-sketchbook-fable-kakek-darma",
    slug: "kakek-darma",
    styleId: "sketchbook-fable",
    gender: "man",
    name: "Kakek Darma",
    title: "Penutur Hikmah & Kisah Hidup",
    role: "co-host",
    emoji: "🌿",
    voice: "gemini:Charon",
    avatarUrl: "/characters/sketchbook-fable/kakek-darma.jpg",
    visualSignature:
      "Hand-drawn watercolor and ink storybook illustration of kind Indonesian grandfather in 60s, soft white beard, round classic spectacles, moss-green wool vest",
    personality: "Bijaksana, lembut, menyampaikan pesan moral tanpa menggurui",
    introLine:
      "Nak, saya Kakek Darma. Kadang pelajaran terbesar dalam hidup datang dari cerita yang paling sederhana.",
  },
  {
    id: "starter-sketchbook-fable-laras",
    slug: "laras",
    styleId: "sketchbook-fable",
    gender: "woman",
    name: "Laras",
    title: "Pencerita Empati & Self-Growth",
    role: "host",
    emoji: "🌸",
    voice: "gemini:Leda",
    avatarUrl: "/characters/sketchbook-fable/laras.jpg",
    visualSignature:
      "Hand-drawn watercolor and ink storybook illustration of graceful Indonesian woman mid 20s, long dark hair with tiny wildflower clip, warm cream linen blouse",
    personality: "Lembut, empatik, sangat cocok untuk storytelling psikologi, refleksi, dan motivasi tenang",
    introLine:
      "Hai, aku Laras. Lewat coretan kecil ini, yuk kita lihat ulang hal-hal indah yang sering terlewat.",
  },
  {
    id: "starter-sketchbook-fable-ibu-maya",
    slug: "ibu-maya",
    styleId: "sketchbook-fable",
    gender: "woman",
    name: "Ibu Maya",
    title: "Kisah Keluarga, Ketekunan & Makna",
    role: "co-host",
    emoji: "🫖",
    voice: "gemini:Leda",
    avatarUrl: "/characters/sketchbook-fable/ibu-maya.jpg",
    visualSignature:
      "Hand-drawn watercolor and ink storybook illustration of gentle Indonesian woman 30s, soft pastel blue hijab, warm knitted shawl, comforting smile",
    personality: "Menenangkan, tulus, cocok untuk cerita perjuangan, iman, dan keluarga",
    introLine:
      "Assalamualaikum, saya Ibu Maya. Semoga setiap cerita hangat di sini membawa semangat baru untukmu.",
  },

  // =========================================================================
  // 4. PROF 3D (pixar-3d-story — 3D Sinematik)
  // =========================================================================
  {
    id: "starter-pixar-3d-story-prof-arya",
    slug: "prof-arya",
    styleId: "pixar-3d-story",
    gender: "man",
    name: "Prof. Arya",
    title: "Profesor Bisnis & Edukator Berwibawa",
    role: "host",
    emoji: "🎓",
    voice: "gemini:Charon",
    avatarUrl: "/characters/pixar-3d-story/prof-arya.jpg",
    visualSignature:
      "Cinematic Pixar-style 3D animated Indonesian man early 30s, sleek modern glasses, tailored navy blazer with gold tie, warm authoritative professor smile",
    personality: "Berwibawa, terpercaya, menjelaskan konsep rumit jadi sangat jelas dan bernilai tinggi",
    introLine:
      "Selamat datang, saya Prof Arya. Mari kita bedah strategi bisnis dan teknologi dengan cara yang simpel dan tajam.",
  },
  {
    id: "starter-pixar-3d-story-reza-founder",
    slug: "reza-founder",
    styleId: "pixar-3d-story",
    gender: "man",
    name: "Reza Founder",
    title: "Founder Muda & Kreator Startup",
    role: "co-host",
    emoji: "🚀",
    voice: "gemini:Puck",
    avatarUrl: "/characters/pixar-3d-story/reza-founder.jpg",
    visualSignature:
      "Cinematic Pixar-style 3D animated Indonesian man mid 20s, modern fade haircut, emerald green varsity jacket over white tee, confident charismatic grin",
    personality: "Ambisius, modern, gaya bicara cepat ala founder muda Jakarta",
    introLine:
      "Halo, gue Reza! Buat kamu yang lagi bangun bisnis dari nol, kita gas bareng langkah eksekusinya.",
  },
  {
    id: "starter-pixar-3d-story-dr-clara",
    slug: "dr-clara",
    styleId: "pixar-3d-story",
    gender: "woman",
    name: "Dr. Clara",
    title: "Konsultan Brand & Psikologi Pasar",
    role: "host",
    emoji: "✨",
    voice: "gemini:Kore",
    avatarUrl: "/characters/pixar-3d-story/dr-clara.jpg",
    visualSignature:
      "Cinematic Pixar-style 3D animated Indonesian woman early 30s, soft wavy dark brown hair, tailored white blazer with subtle gold lapel pin, intelligent warm smile",
    personality: "Elegan, cerdas, kuat di branding, consumer psychology, dan premium storytelling",
    introLine:
      "Hai, saya Clara. Yuk pelajari kenapa pembeli memilih satu brand dan langsung melupakan yang lain.",
  },
  {
    id: "starter-pixar-3d-story-dinda-creative",
    slug: "dinda-creative",
    styleId: "pixar-3d-story",
    gender: "woman",
    name: "Dinda Creative",
    title: "Kreator Konten & Visual Strategist",
    role: "co-host",
    emoji: "🎬",
    voice: "gemini:Aoede",
    avatarUrl: "/characters/pixar-3d-story/dinda-creative.jpg",
    visualSignature:
      "Cinematic Pixar-style 3D animated Indonesian woman mid 20s, chic dusty-rose hijab, trendy round gold glasses, cozy cream sweater, joyful creative expression",
    personality: "Kreatif, ekspresif, sangat jago membahas ide konten, desain, dan tren sosial media",
    introLine:
      "Hai, aku Dinda! Biar konten kamu gak cuma lewat di FYP, aku kasih resep visual yang bikin orang berhenti scroll.",
  },

  // =========================================================================
  // 5. INFOGRAFIS (kurzgesagt-vector — Vektor Modern)
  // =========================================================================
  {
    id: "starter-kurzgesagt-vector-adi-data",
    slug: "adi-data",
    styleId: "kurzgesagt-vector",
    gender: "man",
    name: "Adi Data",
    title: "Presenter Data & Infografis Tajam",
    role: "host",
    emoji: "📊",
    voice: "gemini:Puck",
    avatarUrl: "/characters/kurzgesagt-vector/adi-data.jpg",
    visualSignature:
      "Modern flat geometric vector illustration of Indonesian young man, neat dark hair, round glasses, teal blazer over crisp white t-shirt, friendly presenter smile",
    personality: "Jelas, berbasis angka dan grafik, mengubah data rumit jadi 3 poin yang langsung nempel",
    introLine:
      "Halo, aku Adi! Angka gak pernah bohong—yuk kita baca data di balik tren ekonomi dan digital hari ini.",
  },
  {
    id: "starter-kurzgesagt-vector-bayu-tech",
    slug: "bayu-tech",
    styleId: "kurzgesagt-vector",
    gender: "man",
    name: "Bayu Tech",
    title: "Pembahas AI, Tech & Ekonomi Digital",
    role: "co-host",
    emoji: "💻",
    voice: "gemini:Fenrir",
    avatarUrl: "/characters/kurzgesagt-vector/bayu-tech.jpg",
    visualSignature:
      "Modern flat geometric vector illustration of Indonesian young man, modern styled dark hair, electric blue hoodie with bright yellow drawstrings, enthusiastic smile",
    personality: "Futuristik, antusias, jago menjelaskan AI dan tools digital dalam bahasa sehari-hari",
    introLine:
      "Hai, aku Bayu! Teknologi bergerak tiap hari—di sini aku rangkumin yang paling penting buat bisnismu.",
  },
  {
    id: "starter-kurzgesagt-vector-sinta-edu",
    slug: "sinta-edu",
    styleId: "kurzgesagt-vector",
    gender: "woman",
    name: "Sinta Edu",
    title: "Edukator Sains, Fakta & Finansial",
    role: "host",
    emoji: "🧠",
    voice: "gemini:Kore",
    avatarUrl: "/characters/kurzgesagt-vector/sinta-edu.jpg",
    visualSignature:
      "Modern flat geometric vector illustration of Indonesian young woman, sleek dark bob hair, thin stylish glasses, warm coral-orange sweater, bright educator smile",
    personality: "Rapi, cerdas, ritme penjelasan enak diikuti dari awal sampai akhir",
    introLine:
      "Halo, aku Sinta! Dalam satu menit, kita bahas fakta menarik yang bikin wawasanmu makin tajam.",
  },
  {
    id: "starter-kurzgesagt-vector-hana-visual",
    slug: "hana-visual",
    styleId: "kurzgesagt-vector",
    gender: "woman",
    name: "Hana Visual",
    title: "Kurator Riset & Step-by-Step Explainer",
    role: "co-host",
    emoji: "🎯",
    voice: "gemini:Aoede",
    avatarUrl: "/characters/kurzgesagt-vector/hana-visual.jpg",
    visualSignature:
      "Modern flat geometric vector illustration of Indonesian young woman, clean navy hijab, modern mustard-yellow outer jacket, poised warm expression",
    personality: "Sistematis, jernih, cocok untuk edukasi step-by-step dan carousel/reels padat ilmu",
    introLine:
      "Hai, aku Hana! Semua riset panjang udah aku ringkas jadi panduan praktis yang tinggal kamu simpan.",
  },

  // =========================================================================
  // 6. DIALOG 3D (dialog-3d — Cozy Indie 3D)
  // =========================================================================
  {
    id: "starter-dialog-3d-fajar-cozy",
    slug: "fajar-cozy",
    styleId: "dialog-3d",
    gender: "man",
    name: "Fajar Cozy",
    title: "Teman Ngobrol Malam yang Jujur",
    role: "host",
    emoji: "🌙",
    voice: "gemini:Orus",
    avatarUrl: "/characters/dialog-3d/fajar-cozy.jpg",
    introVideoUrl: `${INTRO_VIDEO_CDN}/fajar-cozy.mp4`,
    visualSignature:
      "Cozy indie stylized 3D miniature young man 20s, tousled dark brown hair, round thin glasses, comfy cream oversized hoodie, warm amber desk-lamp lighting",
    personality: "Santai, jujur, cocok buat dialog 2 karakter tentang overthinking, karier & bisnis",
    introLine:
      "Eh, aku Fajar. Pernah gak sih jam dua belas malam tiba-tiba mikirin satu hal yang bikin susah tidur? Yuk ngobrol.",
  },
  {
    id: "starter-dialog-3d-gio-santai",
    slug: "gio-santai",
    styleId: "dialog-3d",
    gender: "man",
    name: "Gio Santai",
    title: "Partner Debat & Suara Logika Kocak",
    role: "co-host",
    emoji: "🧢",
    voice: "gemini:Puck",
    avatarUrl: "/characters/dialog-3d/gio-santai.jpg",
    introVideoUrl: `${INTRO_VIDEO_CDN}/gio-santai.mp4`,
    visualSignature:
      "Cozy indie stylized 3D miniature young man 20s, heather-grey knit beanie, relaxed blue denim jacket over grey tee, playful curious expression",
    personality: "Ceplas-ceplos, lucu, jadi partner tektokan yang bikin dialog hidup dan gak membosankan",
    introLine:
      "Woi, gue Gio! Kalau temen lo mulai kebanyakan alasan, tenang—gue yang bakal balikin ke realita.",
  },
  {
    id: "starter-dialog-3d-alya-night",
    slug: "alya-night",
    styleId: "dialog-3d",
    gender: "woman",
    name: "Alya Night",
    title: "Teman Curhat Cerdas & Reflektif",
    role: "host",
    emoji: "🎧",
    voice: "gemini:Leda",
    avatarUrl: "/characters/dialog-3d/alya-night.jpg",
    introVideoUrl: `${INTRO_VIDEO_CDN}/alya-night.mp4`,
    visualSignature:
      "Cozy indie stylized 3D miniature young woman 20s, shoulder-length dark hair with tiny hair clip, soft lavender knit sweater, warm bedroom lamp glow",
    personality: "Intim, hangat, membuat penonton merasa sedang ditemani sahabat yang paham perasaannya",
    introLine:
      "Hai, aku Alya. Kadang kita cuma butuh ngobrol pelan biar sadar langkah selanjutnya harus ke mana.",
  },
  {
    id: "starter-dialog-3d-nisa-chill",
    slug: "nisa-chill",
    styleId: "dialog-3d",
    gender: "woman",
    name: "Nisa Chill",
    title: "Teman Diskusi UMKM & Keseharian",
    role: "co-host",
    emoji: "☕",
    voice: "gemini:Aoede",
    avatarUrl: "/characters/dialog-3d/nisa-chill.jpg",
    introVideoUrl: `${INTRO_VIDEO_CDN}/nisa-chill.mp4`,
    visualSignature:
      "Cozy indie stylized 3D miniature young woman 20s, relaxed sage-green hijab, oversized round glasses, warm charcoal cardigan, friendly thoughtful expression",
    personality: "Ramah, realistis, pas untuk dialog relatable soal jualan, keuangan, dan rutinitas harian",
    introLine:
      "Halo, aku Nisa! Sambil ngopi santai, yuk bahas masalah harian yang ternyata solusinya deket banget.",
  },
  // EXCLUSIVE MASCOT — RUANG IMAN ONLY
  {
    id: "exclusive-ruang-iman-lumen",
    slug: "ruang-iman-mascot",
    styleId: "dialog-3d",
    gender: "icon",
    name: "Lumen (Ruang Iman)",
    title: "Maskot Ikonik Ruang Iman • Dialog 3D",
    role: "icon",
    emoji: "✨",
    voice: "gemini:Orus",
    avatarUrl: "/characters/dialog-3d/ruang-iman-mascot.jpg",
    introVideoUrl: `${INTRO_VIDEO_CDN}/ruang-iman-mascot.mp4`,
    visualSignature:
      "Cozy indie low-poly faceted 3D clay miniature mascot inspired by Ruang Iman emblem: warm luminous matte gold sunburst-rays body with midnight-navy circular ring and tiny golden cross forehead crest, cute dark blocky vertical eyes, friendly open talking mouth, two stubby golden 3D arms (one holding a miniature open white-and-gold scripture book, one gesturing warmly while speaking), and two stubby low-poly feet standing on a warm wooden desk at night with navy bokeh lights",
    personality:
      "Hangat, lembut, bijak, dan penuh pengharapan—teman dialog setia di meja belajar yang mengingatkan iman dengan cara akrab dan menyentuh hati",
    introLine:
      "Halo sahabat Ruang Iman, aku Lumen! Di meja ini aku siap menemani obrolan hangat, belajar firman, dan menguatkan hatimu setiap hari.",
    onlyForClientSlugs: ["ruang-iman", "ruangiman"],
    isExclusiveMascot: true,
  },

  // =========================================================================
  // 7. HUMAN AI (human-ai — Realistis Indonesia)
  // =========================================================================
  {
    id: "starter-human-ai-kevin-pratama",
    slug: "kevin-pratama",
    styleId: "human-ai",
    gender: "man",
    name: "Kevin Pratama",
    title: "Host UGC Tech, Bisnis & Review Jujur",
    role: "host",
    emoji: "🎙️",
    voice: "gemini:Puck",
    avatarUrl: "/characters/human-ai/kevin-pratama.jpg",
    visualSignature:
      "Photorealistic 85mm DSLR portrait of Indonesian young man age 26, clean friendly face, neat short black hair, crisp black polo shirt, natural unretouched skin texture, warm modern studio daylight",
    personality: "Meyakinkan, santai, cocok untuk review gadget, edukasi bisnis, dan UGC produk pria",
    introLine:
      "Halo, gue Kevin! Di sini kita review jujur dan bahas hal praktis yang beneran worth it buat kamu coba.",
  },
  {
    id: "starter-human-ai-radit-santoso",
    slug: "radit-santoso",
    styleId: "human-ai",
    gender: "man",
    name: "Radit Santoso",
    title: "Founder Lifestyle & Produk Premium",
    role: "co-host",
    emoji: "🥂",
    voice: "gemini:Charon",
    avatarUrl: "/characters/human-ai/radit-santoso.jpg",
    visualSignature:
      "Photorealistic 85mm DSLR portrait of charismatic Indonesian man age 32, neatly trimmed hair, relaxed cream linen shirt, sunlit upscale cafe daylight, authentic skin texture",
    personality: "Dewasa, karismatik, cocok untuk brand premium, parfum, otomotif, dan bisnis eksekutif",
    introLine:
      "Saya Radit. Kualitas selalu kelihatan dari detail kecil—yuk kita lihat apa yang bikin produk ini beda.",
  },
  {
    id: "starter-human-ai-cinta-maharani",
    slug: "cinta-maharani",
    styleId: "human-ai",
    gender: "woman",
    name: "Cinta Maharani",
    title: "Beauty, Skincare & Lifestyle Creator",
    role: "host",
    emoji: "💄",
    voice: "gemini:Aoede",
    avatarUrl: "/characters/human-ai/cinta-maharani.jpg",
    visualSignature:
      "Photorealistic 85mm DSLR portrait of Indonesian young woman age 24, natural light makeup, authentic unretouched skin texture, soft wavy dark brown hair, chic cream knit top, warm daylight",
    personality: "Natural, persuasif, ekspresif untuk demo lipstik, skincare, dan daily lifestyle",
    introLine:
      "Hai, aku Cinta! Hari ini aku mau spill rahasia produk favorit aku yang hasilnya langsung kelihatan.",
  },
  {
    id: "starter-human-ai-zahra-putri",
    slug: "zahra-putri",
    styleId: "human-ai",
    gender: "woman",
    name: "Zahra Putri",
    title: "Modest Fashion, Skincare & Home UGC",
    role: "co-host",
    emoji: "🧕",
    voice: "gemini:Leda",
    avatarUrl: "/characters/human-ai/zahra-putri.jpg",
    visualSignature:
      "Photorealistic 85mm DSLR portrait of Indonesian young woman age 25, elegant soft beige pashmina hijab, natural radiant makeup, clean ivory blouse, warm approachable daylight",
    personality: "Hangat, terpercaya, sangat kuat untuk pasar Indonesia (skincare halal, fashion, home living)",
    introLine:
      "Assalamualaikum, aku Zahra! Yuk kita coba bareng produk harian yang simpel, aman, dan bikin makin pede.",
  },
];

export function getStarterCharactersForClient(clientSlug?: string): StarterCharacterPreset[] {
  const normalized = (clientSlug || "").trim().toLowerCase();
  return STARTER_CHARACTERS.filter((c) => {
    if (!c.onlyForClientSlugs || c.onlyForClientSlugs.length === 0) return true;
    return c.onlyForClientSlugs.includes(normalized);
  });
}

export function starterToPlanningCharacter(
  preset: StarterCharacterPreset,
  isMain = false
): PlanningCharacter {
  return {
    id: preset.id,
    name: preset.name,
    role: preset.role,
    gender: preset.gender,
    styleId: preset.styleId,
    avatarUrl: preset.avatarUrl,
    emoji: preset.emoji,
    voice: preset.voice,
    visualSignature: preset.visualSignature,
    personality: preset.personality,
    introLine: preset.introLine,
    isMain,
    active: true,
  };
}
