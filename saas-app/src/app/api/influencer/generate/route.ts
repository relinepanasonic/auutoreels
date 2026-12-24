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
  onScreenTexts?: Array<{ start: number; end: number; topTag?: string; line: string }>;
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
      reelStyle = "hollywood-editorial",
      videoEngine = "veo31-lite",
      theme,
      customIdea,
      useHomeLocation,
      slideCount,
      autoPublish = false,
    } = body as {
      clientId?: string;
      format?: "story" | "feed" | "carousel" | "reel";
      reelStyle?: "hollywood-editorial" | "talking-ugc";
      videoEngine?: "veo31-lite" | "kling-2.6-pro";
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
      chosenFormat === "carousel" ? Math.max(3, Math.min(5, Number(slideCount) || 4)) : 1;

    const chosenTheme =
      (theme || "").trim() ||
      "0.1% Billionaire-Tier Luxury Lifestyle (Private Jet, 60m Superyacht, Paris Front Row, White Smart-Home Penthouse, Unreleased Tech)";

    const systemPrompt = `You are the Editorial Creative Director for an iconic 0.1% ultra-luxury A-list supermodel & tech/beauty tastemaker (${client.name} / ${client.handle}) inspired by Winnie Harlow (@winnieharlow) + Vogue/Dior aspirational cinema.
Return ONLY valid JSON (never put unescaped double quotes inside JSON strings; use single quotes '...' inside text).

ASPIRATION & ENVY RULE ("WOW, I WANT TO BE HER"):
- Her lifestyle MUST feel unmistakably BEYOND average people — top 0.1% old-money / billionaire-muse tier:
  * Private jet tarmac (Bombardier Global 7500 airstairs) & international First-Class Suites
  * 60-meter superyacht anchored off turquoise cliffs / Monaco / Bali sunset
  * Paris / Milan Fashion Week front-row runway, black-tie museum galas, Maybach paparazzi night arrivals
  * Private luxury glass padel club / elite Hyrox & private trainer / penthouse infinity pool
  * Architectural pure-white smart-home penthouse & unboxing unreleased flagship titanium/luxury gadgets before the public
  * Michelin 3-star skyline rooftop candlelit dining & private couture salon fittings
- NEVER write ordinary average-person scenes or sterile AI stock studio poses!
- Use authentic real-world luxury camera styles: Contax T2 35mm direct flash for nights/galas/SUV arrivals, Leica Q3 golden hour for yachts/jets/padel, candid architectural daylight for her white smart-home penthouse.
- HIGH-ENGAGEMENT DOPAMINE RULES for Reels & Captions:
  * Hook (0-2.5s): Instant status envy / curiosity gap ("POV: jam 07:00 masih di Jakarta, jam 14:00 udah mendarat...").
  * Payoff (2.5-5.5s): Effortless ultra-luxury reveal — never brag loudly, make extraordinary wealth look casual & magnetic.
  * Engagement Trigger (5.5-8s): High-save / high-comment soft-life prompt or relatable envy question that makes women Save, Share to bestie, or Comment.
- Write all Indonesian text/captions in effortless, magnetic South-Jakarta A-list Bahasa Indonesia mixed lightly with chic English (short, poised, zero AI clichés like 'obsessed' or 'luxury vibes').`;

    const userPrompt = `Create 1 ${chosenFormat.toUpperCase()} concept for ${client.name} (${client.handle}).
Lifestyle Theme: ${chosenTheme}
Extra Direction: ${customIdea?.trim() || "Make her life look effortlessly beyond average — iconic, enviable, cinematic 0.1% luxury."}
Force Home Location (White Smart-Home Penthouse Bedroom / Vanity / Living Room): ${useHomeLocation ? "YES (must take place inside her architectural white smart-home penthouse)" : "Only if the theme naturally takes place at home"}
Number of visual shots required: ${totalShots}
${
  chosenFormat === "reel"
    ? `REEL FORMAT: 8-second Hollywood-quality silent luxury cinema film (NO voiceover, NO talking!) with 3 razor-sharp Vogue-style on-screen text beats (Hook -> Ultra-Luxury Payoff -> Save/Comment Trigger) over a luxury music bed!`
    : ""
}

Return EXACT JSON:
{
  "title": "Short iconic title (max 55 chars)",
  "hookText": "Short 1-line envy/curiosity hook",
  "caption": "${chosenFormat === "story" ? "Short chic 1-line IG Story caption" : "Effortless A-list Indonesian IG caption with subtle engagement question + 5-7 hashtags"}",
  "useHomeLocation": ${useHomeLocation ? "true" : "false (true ONLY if scene is inside her white smart-home penthouse)"},
  "shotPrompts": [
    ${Array.from({ length: totalShots })
      .map(
        (_, i) =>
          `"Shot ${i + 1}: Specific 0.1% ultra-luxury supermodel scene (wide/medium environmental storytelling so the extravagant setting shines, not just a plain face close-up!), haute couture or designer outfit, real camera style (Contax T2 35mm flash / Leica Q3 golden hour), subtle film grain, keeping her lavender wavy hair, heterochromia eyes, and signature LEFT-SIDE birthmark proudly visible"`
      )
      .join(",\n    ")}
  ]${
    chosenFormat === "reel"
      ? `,\n  "onScreenTexts": [
    { "start": 0.2, "end": 2.6, "topTag": "POV • 0.1% LIFE", "line": "Short punchy envy/curiosity hook in Indonesian (max 7 words)" },
    { "start": 2.7, "end": 5.5, "topTag": "THE MOMENT", "line": "Short aspirational payoff line (max 7 words)" },
    { "start": 5.6, "end": 7.9, "topTag": "@UNBOXINGHARIAN", "line": "Short Save/Share/Comment engagement line (max 7 words)" }
  ],\n  "videoMotionPrompt": "8-second Hollywood 35mm cinema motion: smooth sweeping camera movement showcasing BOTH her effortless graceful motion AND the extravagant ultra-luxury setting (private jet/superyacht/gala/penthouse). Keep her exact facial birthmark strictly on her LEFT cheek only — never mirror or flip. Zero talking, zero speech."`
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
        ? "HOLLYWOOD REEL (8S VEO)"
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
            onScreenTexts: Array.isArray(plan.onScreenTexts) ? plan.onScreenTexts.slice(0, 3) : [],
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
