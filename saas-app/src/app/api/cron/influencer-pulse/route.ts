import { NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";
import { normalizeContentPackage } from "@/lib/studio-types";

export const maxDuration = 120;

const LIFESTYLE_WINDOWS: Array<{
  slot: number;
  label: string;
  themes: Array<{ theme: string; useHome: boolean }>;
}> = [
  {
    slot: 0, // ~08:00 WIB
    label: "Morning Smart Home & White Bedroom",
    themes: [
      { theme: "Morning wake-up & skincare routine in her white smart-home bedroom with warm morning sunlight", useHome: true },
      { theme: "Morning iced matcha & checking her sleek smart-home wall panel in white luxury living room", useHome: true },
    ],
  },
  {
    slot: 1, // ~11:30 WIB
    label: "Sports & Active Luxury (Padel / Gym / Hyrox)",
    themes: [
      { theme: "Chic athletic padel tennis session at an upscale sunlit Jakarta padel club wearing luxury white tennis set", useHome: false },
      { theme: "Hyrox & luxury private gym training session with sleek smartwatch & minimalist activewear", useHome: false },
    ],
  },
  {
    slot: 2, // ~14:30 WIB
    label: "Newest Gadget Unboxing & First-Class Travel",
    themes: [
      { theme: "Unboxing the latest flagship smartphone & luxury tech gadget at her travertine smart-home vanity desk", useHome: true },
      { theme: "First-class international flight cabin suite with champagne, designer carry-on & latest noise-canceling headphones", useHome: false },
    ],
  },
  {
    slot: 3, // ~18:00 WIB
    label: "Sunset Yacht & High-End Cafe",
    themes: [
      { theme: "Golden hour sunset aboard a private luxury yacht wearing effortless resort chic dress & sunglasses", useHome: false },
      { theme: "Afternoon coffee & patisserie at an ultra-high-end European-style luxury cafe with designer handbag", useHome: false },
    ],
  },
  {
    slot: 4, // ~20:30 WIB
    label: "Fashion Catwalk, Gala & Fine Dining",
    themes: [
      { theme: "Arriving at a black-tie luxury fashion gala / front-row runway catwalk wearing couture evening gown", useHome: false },
      { theme: "Candlelit fine-dining Michelin-style high-end restaurant dinner & night wind-down in white smart bedroom", useHome: false },
    ],
  },
];

function dailyHash(seedStr: string): number {
  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Special AI Influencer Daily Pulse Cron (5 Jakarta lifestyle windows: 08:00, 11:30, 14:30, 18:00, 20:30 WIB):
 * Runs ONLY for workspaces with:
 *   - automation_status === 'active' (Auto ON!)
 *   - contentPackage.preset === 'influencer-daily'
 * Automatically produces & publishes:
 *   - Random 1–3 Main Posts/day (mix of Feed, Carousel, Reels)
 *   - Random 3–5 IG Stories/day
 * Spread organically across the 5 daily lifestyle windows!
 */
export async function GET(req: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const auth = req.headers.get("authorization");
  if (cronSecret && auth !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ skipped: true, reason: "Supabase not configured" });
  }

  const sb = getSupabaseAdmin();
  const appUrl =
    process.env.NEXT_PUBLIC_APP_URL || "https://automation-cartoon-reels.vercel.app";

  const nowWib = new Date(Date.now() + 7 * 60 * 60 * 1000);
  const wibDateKey = `${nowWib.getUTCFullYear()}-${String(nowWib.getUTCMonth() + 1).padStart(
    2,
    "0"
  )}-${String(nowWib.getUTCDate()).padStart(2, "0")}`;
  const wibHour = nowWib.getUTCHours();

  // Map current WIB hour to window slot 0..4
  const slotIdx =
    wibHour < 10 ? 0 : wibHour < 13 ? 1 : wibHour < 16 ? 2 : wibHour < 19 ? 3 : 4;
  const windowCfg = LIFESTYLE_WINDOWS[slotIdx];

  const { data: clients } = await sb.from("clients").select("*");
  const results: Array<Record<string, unknown>> = [];

  for (const c of clients || []) {
    const status = c.automation_status || (c.auto_publish ? "active" : "sample");
    const pkg = normalizeContentPackage(c.brand_kit?.contentPackage);
    if (status !== "active" || pkg.preset !== "influencer-daily") {
      continue; // Only active AI Influencer Daily workspaces
    }

    const seed = dailyHash(`${c.id}-${wibDateKey}`);
    const minPosts = pkg.dailyPostsMin ?? 1;
    const maxPosts = pkg.dailyPostsMax ?? 3;
    const minStories = pkg.dailyStoriesMin ?? 3;
    const maxStories = pkg.dailyStoriesMax ?? 5;

    const targetPostsToday = minPosts + (seed % Math.max(1, maxPosts - minPosts + 1)); // 1..3
    const targetStoriesToday = minStories + ((seed >> 3) % Math.max(1, maxStories - minStories + 1)); // 3..5

    // Pick which of the 5 slots fire a Story / Main Post today
    const storySlots = [0, 1, 2, 3, 4].slice(0, targetStoriesToday);
    const postSlotPool = [0, 2, 4, 1, 3]; // Morning, Afternoon, Evening first
    const postSlots = postSlotPool.slice(0, targetPostsToday);

    const chosenThemeObj = windowCfg.themes[(seed + slotIdx) % windowCfg.themes.length];
    const fired: string[] = [];

    // 1. Fire IG Story if this window is in today's 3-5 Story slots
    if (storySlots.includes(slotIdx)) {
      const res = await fetch(`${appUrl}/api/influencer/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId: c.id,
          format: "story",
          theme: chosenThemeObj.theme,
          useHomeLocation: chosenThemeObj.useHome,
          autoPublish: true,
        }),
      });
      fired.push(res.ok ? "story_dispatched" : `story_err_${res.status}`);
    }

    // 2. Fire Main Post (rotating Feed / Carousel / Reel) if this window is in today's 1-3 Main Post slots
    if (postSlots.includes(slotIdx)) {
      const formatCycle: Array<"feed" | "carousel" | "reel"> = ["feed", "carousel", "reel"];
      const chosenFormat = formatCycle[(seed + slotIdx) % formatCycle.length];
      const res = await fetch(`${appUrl}/api/influencer/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId: c.id,
          format: chosenFormat,
          theme: chosenThemeObj.theme,
          useHomeLocation: chosenThemeObj.useHome,
          slideCount: chosenFormat === "carousel" ? 4 : 1,
          autoPublish: true,
        }),
      });
      fired.push(res.ok ? `${chosenFormat}_dispatched` : `${chosenFormat}_err_${res.status}`);
    }

    results.push({
      client: c.client_slug,
      wibDate: wibDateKey,
      window: windowCfg.label,
      todayQuota: { mainPosts: targetPostsToday, stories: targetStoriesToday },
      fired,
    });
  }

  return NextResponse.json({ ok: true, slotIdx, window: windowCfg.label, results });
}
