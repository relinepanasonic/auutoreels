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
    label: "Penthouse Smart-Home Morning",
    themes: [
      {
        theme:
          "Waking up inside her architectural white smart-home penthouse bedroom with warm golden morning light, ivory silk set, iced matcha & smart curtains opening automatically",
        useHome: true,
      },
      {
        theme:
          "Getting ready at her travertine marble vanity & backlit glass designer handbag walk-in closet in her white smart-home penthouse",
        useHome: true,
      },
    ],
  },
  {
    slot: 1, // ~11:30 WIB
    label: "Private Padel Club & Elite Hyrox",
    themes: [
      {
        theme:
          "Ultra-exclusive sunlit glass padel club session wearing designer white tennis couture, diamond studs & luxury sports tote — enviable old-money athletic aura",
        useHome: false,
      },
      {
        theme:
          "Private penthouse gym & Hyrox elite training session with latest titanium smartwatch and minimalist designer activewear",
        useHome: false,
      },
    ],
  },
  {
    slot: 2, // ~14:30 WIB
    label: "Private Jet Tarmac & Unreleased Flagship Tech",
    themes: [
      {
        theme:
          "Boarding a private jet (Bombardier Global 7500 airstairs) on a sunlit tarmac with a luxury structured leather travel bag and first-class international departure energy",
        useHome: false,
      },
      {
        theme:
          "First-in-Indonesia unboxing of an unreleased flagship titanium smartphone & luxury tech gadget at her white smart-home travertine desk",
        useHome: true,
      },
    ],
  },
  {
    slot: 3, // ~18:00 WIB
    label: "60m Superyacht Sunset & Couture Cafe",
    themes: [
      {
        theme:
          "Golden hour sunset aboard a 60-meter private superyacht off turquoise cliffs wearing flowing resort silk couture & diamond jewelry — billionaire-muse soft life",
        useHome: false,
      },
      {
        theme:
          "Private terrace afternoon espresso & patisserie at an ultra-exclusive Parisian/Milanese luxury hotel cafe with rare designer mini bag",
        useHome: false,
      },
    ],
  },
  {
    slot: 4, // ~20:30 WIB
    label: "Paris Front Row Gala & Michelin Skyline Dinner",
    themes: [
      {
        theme:
          "Paparazzi 35mm Contax T2 flash arrival stepping out of a black Maybach SUV to a Paris/Milan Fashion Week front-row gala in sculpted haute couture gown",
        useHome: false,
      },
      {
        theme:
          "Candlelit Michelin 3-star skyline rooftop fine dining & VIP black-tie afterparty with candid supermodel laugh and diamond high jewelry",
        useHome: false,
      },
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
 * Cadence:
 *   - Random 1–3 Main Posts/day (Feed & Carousel photos)
 *   - Random 3–5 IG Stories/day
 *   - STRICTLY MAX 1 Video Reel PER WEEK (Hollywood Veo 3.1 Lite • Text + Luxury Music) for testing!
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
  const sevenDaysAgoIso = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

  const slotIdx =
    wibHour < 10 ? 0 : wibHour < 13 ? 1 : wibHour < 16 ? 2 : wibHour < 19 ? 3 : 4;
  const windowCfg = LIFESTYLE_WINDOWS[slotIdx];

  const { data: clients } = await sb.from("clients").select("*");
  const results: Array<Record<string, unknown>> = [];

  for (const c of clients || []) {
    const status = c.automation_status || (c.auto_publish ? "active" : "sample");
    const pkg = normalizeContentPackage(c.brand_kit?.contentPackage);
    if (status !== "active" || pkg.preset !== "influencer-daily") {
      continue;
    }

    const seed = dailyHash(`${c.id}-${wibDateKey}`);
    const minPosts = pkg.dailyPostsMin ?? 1;
    const maxPosts = pkg.dailyPostsMax ?? 3;
    const minStories = pkg.dailyStoriesMin ?? 3;
    const maxStories = pkg.dailyStoriesMax ?? 5;

    const targetPostsToday = minPosts + (seed % Math.max(1, maxPosts - minPosts + 1)); // 1..3
    const targetStoriesToday =
      minStories + ((seed >> 3) % Math.max(1, maxStories - minStories + 1)); // 3..5

    const storySlots = [0, 1, 2, 3, 4].slice(0, targetStoriesToday);
    const postSlotPool = [0, 2, 4, 1, 3];
    const postSlots = postSlotPool.slice(0, targetPostsToday);

    const chosenThemeObj = windowCfg.themes[(seed + slotIdx) % windowCfg.themes.length];
    const fired: string[] = [];

    // 1. Fire IG Story (3–5/day)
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

    // 2. Fire Main Post (1–3/day: Feed & Carousel, PLUS max 1 Hollywood Veo Reel per week!)
    if (postSlots.includes(slotIdx)) {
      let chosenFormat: "feed" | "carousel" | "reel" =
        (seed + slotIdx) % 2 === 0 ? "feed" : "carousel";

      // Check weekly Reel quota (strictly 1 Reel / 7 days, triggered on prime evening slot 3 or 4)
      if (slotIdx >= 3) {
        const { count: recentReels } = await sb
          .from("reels_queue")
          .select("id", { count: "exact", head: true })
          .eq("client_id", c.id)
          .ilike("pillar", "%REEL%")
          .gte("created_at", sevenDaysAgoIso);
        if ((recentReels ?? 0) === 0) {
          chosenFormat = "reel";
        }
      }

      const res = await fetch(`${appUrl}/api/influencer/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId: c.id,
          format: chosenFormat,
          reelStyle: "hollywood-editorial",
          videoEngine: "veo31-lite",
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
      todayQuota: { mainPosts: targetPostsToday, stories: targetStoriesToday, reelsPerWeekMax: 1 },
      fired,
    });
  }

  return NextResponse.json({ ok: true, slotIdx, window: windowCfg.label, results });
}
