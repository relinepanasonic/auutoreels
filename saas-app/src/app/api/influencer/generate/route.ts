import { NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";
import { createClaudeText, parseClaudeJson, recordClientAiUsage } from "@/lib/claude";

export const maxDuration = 120;

interface InfluencerPlanOutput {
  title: string;
  hookText: string;
  caption: string;
  useHomeLocation: boolean;
  shotPrompts: string[];
  clipMotions?: string[];
  voiceoverScript?: string;
  videoMotionPrompt?: string;
}

/**
 * Generates 1 Human AI Beauty & Luxury Lifestyle Influencer post (Story / Feed / Carousel / 8s Reel):
 * 1. Claude writes authentic lifestyle scene/outfit prompts + Indonesian luxury influencer caption
 * 2. Saves to `reels_queue` (status: "rendering")
 * 3. Dispatches GitHub Actions `influencer-content-generate` (Nano Banana Edit with Character Board + Room Board -> Veo 3.1 Lite for Reels)
 */
export async function POST(req: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 400 });
  }

  try {
    const body = await req.json();
    const {
      clientId,
      format = "feed",
      reelStyle = "luxury-cinematic",
      videoEngine = "kling-2.6-pro",
      theme,
      customIdea,
      useHomeLocation,
      slideCount,
      autoPublish = false,
    } = body as {
      clientId?: string;
      format?: "story" | "feed" | "carousel" | "reel";
      reelStyle?: "luxury-cinematic" | "talking-ugc";
      videoEngine?: "kling-2.6-pro" | "veo31-lite";
      theme?: string;
      customIdea?: string;
      useHomeLocation?: boolean;
      slideCount?: number;
      autoPublish?: boolean;
    };

    if (!clientId) {
      return NextResponse.json({ error: "clientId is required." }, { status: 400 });
    }

    const sb = getSupabaseAdmin();
    const { data: client, error: cErr } = await sb
      .from("clients")
      .select("*")
      .eq("id", clientId)
      .single();

    if (cErr || !client) {
      return NextResponse.json({ error: "Workspace client not found." }, { status: 404 });
    }

    const ghToken = process.env.GITHUB_TOKEN?.trim();
    const owner = process.env.GITHUB_REPO_OWNER?.trim();
    const repo = process.env.GITHUB_REPO_NAME?.trim();
    if (!ghToken || !owner || !repo) {
      return NextResponse.json(
        { error: "GITHUB_TOKEN belum terkonfigurasi di Vercel." },
        { status: 400 }
      );
    }

    const chosenFormat: "story" | "feed" | "carousel" | "reel" =
      format === "story" || format === "carousel" || format === "reel" ? format : "feed";
    const totalShots =
      chosenFormat === "carousel"
        ? Math.max(3, Math.min(5, Number(slideCount) || 4))
        : chosenFormat === "reel" && reelStyle !== "talking-ugc"
        ? 2 // 2-Clip Mini-Vlog (2x5s Kling 2.6 Pro = 10s real daily activity vlog!)
        : 1;

    const chosenTheme =
      (theme || "").trim() || "Luxury Daily Personal Life (Smart Home, Padel, Gala, First-Class, Tech)";

    const systemPrompt = `You are the Editorial Creative Director for an iconic A-list Indonesian-Korean-Japanese supermodel & luxury beauty/tech influencer (${client.name} / ${client.handle}) modeled after the unapologetic real-life high-fashion Instagram aesthetic of Winnie Harlow (@winnieharlow).
Return ONLY valid JSON (never put unescaped double quotes inside JSON strings; use single quotes '...' inside text).

CRITICAL VISUAL BENCHMARK (WINNIE HARLOW SUPERMODEL REAL-LIFESTYLE AESTHETIC):
- NEVER write sterile, stiff stock-photo studio portraits. Every frame must feel like an authentic, lived-in A-list celebrity / supermodel Instagram post!
- Use real-world editorial photography styles depending on the scene:
  * Evening / Gala / Resto / Catwalk: Direct on-camera 35mm Contax T2 flash photography with rich dark luxury hotel/marble shadows, subtle film grain, paparazzi red-carpet energy, gleaming couture fabrics & jewelry sparkle.
  * Daytime / Yacht / Padel / Cafe / Travel: Sun-drenched Leica Q3 / 50mm f/1.4 natural golden sunlight, candid in-motion paparazzi strut or effortless lounge pose, authentic background depth (blurred crowd, resort terrace, city skyline, aircraft cabin).
  * Home / Vanity / Unboxing: Candid luxury iPhone Pro mirror selfie or warm architectural daylight inside her white smart-home house, natural lived-in luxury props.
- For Carousels (3-5 shots), choreograph a REAL CELEBRITY PHOTO DUMP with varied framing (NEVER repeat the same angle!):
  * Shot 1: Iconic power hero shot (confident supermodel stance or dynamic stride, dramatic luxury setting).
  * Shot 2: Intimate candid close-up or glam detail (showing heterochromia eyes, signature birthmark with unapologetic pride, jewelry/makeup/gadget).
  * Shot 3: Candid in-motion / behind-the-scenes lifestyle action (stepping out of luxury car, backstage glam chair, yacht rail, courtside, or table toast).
  * Shot 4+: Atmospheric candid laugh, over-the-shoulder glance, or mirror moment.
- Write the Instagram caption and any voiceover in soulful, effortless, authentic South-Jakarta luxury girl Bahasa Indonesia naturally mixed with light English (conversational, warm, understated confidence — NEVER cheesy AI clichés like "luxury vibes", "obsessed", "stunning", or stiff robotic translations).`;

    const userPrompt = `Create 1 ${chosenFormat.toUpperCase()} concept for ${client.name} (${client.handle}).
Lifestyle Theme: ${chosenTheme}
Extra Direction: ${customIdea?.trim() || "Show authentic high-end daily personal life — glamorous yet grounded, like a real A-list fashion & lifestyle creator sharing her day."}
Force Home Location (White Smart-Home Bedroom / Vanity / Living Room): ${useHomeLocation ? "YES (must take place inside her white luxury smart-home house/bedroom/vanity)" : "Only if the theme naturally takes place at home"}
Number of visual shots required: ${totalShots}
${
  chosenFormat === "reel" && reelStyle !== "talking-ugc"
    ? `REEL STRUCTURE: 10-second 2-Clip Daily Activity Mini-Vlog (Clip 1 = 5s wide/medium dynamic real-life activity, NOT a static close-up; Clip 2 = 5s different candid lifestyle angle/action) paired with a natural casual Jakarta Indonesian voiceover narrating her daily activity!`
    : ""
}

Return EXACT JSON:
{
  "title": "Short chic post title (max 55 chars)",
  "hookText": "Short 1-line hook or vibe summary",
  "caption": "${chosenFormat === "story" ? "Short chic 1-line IG Story caption" : "Understated chic Indonesian luxury influencer IG caption + 5-7 relevant hashtags"}",
  "useHomeLocation": ${useHomeLocation ? "true" : "false (true ONLY if scene is inside her white smart-home bedroom/vanity/living room)"},
  "shotPrompts": [
    ${Array.from({ length: totalShots })
      .map(
        (_, i) =>
          `"Shot ${i + 1}: ${
            chosenFormat === "reel" && totalShots === 2
              ? i === 0
                ? "WIDE or MEDIUM-WIDE dynamic daily activity starting frame (e.g. walking stride, stepping out of SUV, strolling past sunlit curtains, entering padel court — real physical motion, NOT a static face close-up), luxury outfit, real environment depth, Leica/35mm film grain"
                : "DIFFERENT candid lifestyle angle (e.g. fixing earring in mirror, sipping iced matcha/latte at marble table, candid over-the-shoulder laugh in motion), natural lived-in luxury"
              : "Specific candid supermodel pose, couture/luxury outfit details, real-world environment with authentic background depth, exact camera & lighting style (Contax T2 35mm direct flash / Leica Q3 golden hour / candid mirror shot), subtle film grain"
          }, keeping her lavender wavy hair, heterochromia eyes, and signature left-side birthmark proudly and prominently visible"`
      )
      .join(",\n    ")}
  ]${
    chosenFormat === "reel"
      ? reelStyle === "talking-ugc"
        ? `,\n  "videoMotionPrompt": "8-second smooth handheld vlog motion + short natural Jakarta Indonesian commentary"`
        : `,\n  "clipMotions": [
    "Clip 1 (5s Kling 2.6 Pro physical action): Exact natural human body movement from Shot 1 — e.g. walking forward naturally, hand brushing hair back, stepping gracefully out of car or pulling sheer curtain open, natural handheld iPhone/35mm vlog camera follow, zero lip-sync talking",
    "Clip 2 (5s Kling 2.6 Pro physical action): Exact natural human activity from Shot 2 — e.g. taking a sip of iced matcha/latte, adjusting diamond earring, glancing casually at camera with an authentic relaxed laugh, smooth handheld lifestyle camera movement, zero lip-sync talking"
  ],\n  "voiceoverScript": "Natural 8-9 second conversational South-Jakarta Indonesian daily vlog voiceover (18-24 words max, casual first-person 'aku', warm & soulful — e.g. telling what she is up to today without sounding like an ad or robot!)"`
      : ""
  }
}`;

    // Use Claude Sonnet (preferFast: false) for soulful, human luxury influencer writing & choreography!
    const { text, model, usage } = await createClaudeText({
      system: systemPrompt,
      userPrompt,
      maxTokens: 2200,
      preferFast: false,
    });
    const plan = parseClaudeJson<InfluencerPlanOutput>(text);
    await recordClientAiUsage(client.id, "episode_script", model, usage);

    const shotPrompts = Array.isArray(plan.shotPrompts) && plan.shotPrompts.length > 0
      ? plan.shotPrompts.slice(0, totalShots)
      : [plan.title || chosenTheme];

    const finalUseHome = Boolean(useHomeLocation || plan.useHomeLocation);
    const epCode = `inf-${chosenFormat}-${Date.now().toString().slice(-6)}`;
    const pillarLabel =
      chosenFormat === "story"
        ? "IG STORY (9:16)"
        : chosenFormat === "carousel"
        ? `CAROUSEL (${shotPrompts.length} FOTO)`
        : chosenFormat === "reel"
        ? videoEngine === "kling-2.6-pro"
          ? "MINI-VLOG REEL (10S KLING)"
          : "MINI-VLOG REEL (8S VEO)"
        : "IG FEED (4:5)";

    const { data: savedRow, error: insErr } = await sb
      .from("reels_queue")
      .insert({
        client_id: client.id,
        episode_id: epCode,
        pillar: pillarLabel,
        title: plan.title || chosenTheme.slice(0, 55),
        hook_text: plan.hookText || chosenTheme,
        caption: plan.caption || plan.title,
        episode_json: {
          influencer: {
            mode: "human-ai-influencer",
            format: chosenFormat,
            reelStyle,
            videoEngine,
            theme: chosenTheme,
            scenePrompt: shotPrompts[0],
            shotPrompts,
            clipMotions: Array.isArray(plan.clipMotions) ? plan.clipMotions.slice(0, 2) : [],
            voiceoverScript: plan.voiceoverScript || "",
            videoMotionPrompt: plan.videoMotionPrompt || "",
            useHomeLocation: finalUseHome,
            slideCount: shotPrompts.length,
            imageUrls: [],
            caption: plan.caption || "",
          },
          costBreakdown: {
            claudeIdr: usage.costIdr,
            imageGenIdr: 0,
            qcInspectIdr: 0,
            regenIdr: 0,
            videoOrTtsIdr: 0,
            totalIdr: usage.costIdr,
          },
        },
        status: "rendering",
      })
      .select()
      .single();

    if (insErr || !savedRow) {
      return NextResponse.json({ error: insErr?.message || "Insert failed" }, { status: 500 });
    }

    const appUrl =
      process.env.NEXT_PUBLIC_APP_URL || "https://automation-cartoon-reels.vercel.app";

    const dispRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/dispatches`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${ghToken}`,
        Accept: "application/vnd.github+json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        event_type: "influencer-content-generate",
        client_payload: {
          episode_row_id: savedRow.id,
          auto_publish: autoPublish ? "true" : "false",
          app_url: appUrl,
        },
      }),
    });

    if (!dispRes.ok) {
      const txt = await dispRes.text();
      await sb
        .from("reels_queue")
        .update({ status: "failed", error_message: `Dispatch failed: ${txt.slice(0, 200)}` })
        .eq("id", savedRow.id);
      return NextResponse.json({ error: `GitHub dispatch failed: ${txt.slice(0, 200)}` }, { status: 500 });
    }

    return NextResponse.json({ episode: savedRow, dispatched: true }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to generate influencer content." },
      { status: 500 }
    );
  }
}
