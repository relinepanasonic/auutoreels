import { NextResponse } from "next/server";
import { createClaudeText, parseClaudeJson, recordClientAiUsage } from "@/lib/claude";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";
import { UgcProjectData, UgcVideoModelId } from "@/lib/studio-types";

export const maxDuration = 120;

interface UgcPlanOutput {
  title: string;
  script: {
    hook: string;
    demo: string;
    cta: string;
    fullDialogue: string;
    caption: string;
  };
  storyboard: {
    shots: Array<{
      timeRange: string;
      visual: string;
      camera: string;
      spokenLine: string;
    }>;
    textToImagePrompt: string;
    imageToVideoPrompt: string;
  };
}

/**
 * Massive E-Commerce Video — Stage 1 (Script) + Stage 2 (Storyboard)
 * Generates a tight 10-second Indonesian UGC script, 4-shot storyboard,
 * product-preserving Text-to-Image anchor prompt, and 10-second Image-to-Video prompt.
 */
export async function POST(req: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 400 });
  }

  try {
    const body = await req.json();
    const {
      clientId,
      episodeRowId,
      productName,
      productBenefit,
      productImageUrl,
      talentStyle,
      adAngle,
      ctaText,
      videoModel,
    } = body as {
      clientId?: string;
      episodeRowId?: string;
      productName?: string;
      productBenefit?: string;
      productImageUrl?: string;
      talentStyle?: string;
      adAngle?: "talking-demo" | "multi-shot-aesthetic" | "problem-solution";
      ctaText?: string;
      videoModel?: UgcVideoModelId;
    };

    if (!clientId || !productName?.trim()) {
      return NextResponse.json(
        { error: "clientId and productName are required." },
        { status: 400 }
      );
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

    const chosenAngle = adAngle || "talking-demo";
    const chosenTalent = talentStyle || "Wanita Indonesia muda natural (usia 24–28, pencahayaan rumah siang realistis)";
    const chosenCta = ctaText || "Klik keranjang kuning sekarang sebelum kehabisan!";
    const chosenModel: UgcVideoModelId = videoModel || "bytedance/seedance-2.5/image-to-video";

    const angleGuide =
      chosenAngle === "multi-shot-aesthetic"
        ? "4-shot aesthetic commercial flow: Shot 1 hand picks up product on cozy table -> Shot 2 close-up packaging/label -> Shot 3 gentle real-skin application -> Shot 4 hero product beauty finale."
        : chosenAngle === "problem-solution"
        ? "Relatable Indonesian creator shows everyday frustration (0-2.5s) -> grabs exact product as solution (2.5-5s) -> close-up hands using product smoothly (5-7.5s) -> smiles & points down to keranjang kuning (7.5-10s)."
        : "Direct-to-camera authentic Indonesian UGC creator holding exact product -> opens/demonstrates product on face/hand while speaking naturally -> enthusiastic smile holding product up for CTA.";

    const systemPrompt = `You are an elite Indonesian TikTok Shop, Shopee Video & Instagram Reels Massive E-Commerce UGC Director.
Return ONLY valid JSON (never put unescaped double quotes inside JSON strings; use single quotes inside Indonesian dialogue).

Rules for 10-second Real Human UGC ads:
1. Total spoken Indonesian dialogue MUST be 20 to 26 words MAX so it fits cleanly inside 10.0 seconds with natural human pacing & lip-sync.
2. Natural conversational Indonesian (casual, relatable, persuasive — never stiff robotic translation).
3. textToImagePrompt (in English): Photorealistic 9:16 vertical smartphone UGC anchor frame. Explicitly instruct to keep the EXACT uploaded product packaging, logo, shape, and color held naturally in the Indonesian creator's hand in realistic daylight indoor Indonesian home setting (iPhone 16 Pro candid look, no studio CGI look).
4. imageToVideoPrompt (in English + exact quoted Indonesian dialogue): Concrete 10-second sequential choreography (0-2.5s, 2.5-5s, 5-7.5s, 7.5-10s) specifying hand motion, product interaction, natural camera handheld micro-movement, facial expressions, and the exact Indonesian spoken dialogue for native audio & lip-sync.`;

    const userPrompt = `Create a Massive E-Commerce 10-second UGC Video Plan for:
- Brand / Store: ${client.name} (${client.handle})
- Product Name: ${productName}
- Key Benefit / USP: ${productBenefit || "Kualitas premium, praktis dipakai sehari-hari, hasil langsung terasa"}
- Talent Archetype: ${chosenTalent}
- Ad Format Angle: ${chosenAngle} (${angleGuide})
- CTA: ${chosenCta}
- Real Product Photo Provided: ${productImageUrl ? "YES (preserve exact packaging & label)" : "NO (generate realistic product)"}

Return EXACT JSON:
{
  "title": "Short punchy campaign title (Indonesian, max 60 chars)",
  "script": {
    "hook": "0-2.5s opening hook line (Indonesian, 5-7 words)",
    "demo": "2.5-7.5s demo & proof line (Indonesian, 10-13 words)",
    "cta": "7.5-10s CTA line (Indonesian, 5-7 words)",
    "fullDialogue": "Complete 10-second spoken Indonesian script combined (20-26 words total)",
    "caption": "Instagram/TikTok caption with hashtags & CTA"
  },
  "storyboard": {
    "shots": [
      { "timeRange": "0.0s – 2.5s", "visual": "What happens visually", "camera": "Shot framing & movement", "spokenLine": "Exact spoken line in this beat" },
      { "timeRange": "2.5s – 5.0s", "visual": "...", "camera": "...", "spokenLine": "..." },
      { "timeRange": "5.0s – 7.5s", "visual": "...", "camera": "...", "spokenLine": "..." },
      { "timeRange": "7.5s – 10.0s", "visual": "...", "camera": "...", "spokenLine": "..." }
    ],
    "textToImagePrompt": "Detailed English prompt for 9:16 photorealistic anchor frame preserving exact uploaded product",
    "imageToVideoPrompt": "Detailed English 10-second Image-to-Video motion + camera + exact Indonesian dialogue prompt"
  }
}`;

    const { text, model, usage } = await createClaudeText({
      system: systemPrompt,
      userPrompt,
      maxTokens: 2400,
      preferFast: true,
    });
    const plan = parseClaudeJson<UgcPlanOutput>(text);

    await recordClientAiUsage(client.id, "episode_script", model, usage);

    const ugcPayload: UgcProjectData = {
      mode: "massive-ecommerce",
      productName: productName.trim(),
      productBenefit: (productBenefit || "").trim(),
      productImageUrl: productImageUrl || "",
      talentStyle: chosenTalent,
      adAngle: chosenAngle,
      ctaText: chosenCta,
      durationSeconds: 10,
      videoModel: chosenModel,
      script: plan.script,
      storyboard: plan.storyboard,
      regenCount: 0,
      maxRegens: 1,
      videoGenerated: false,
    };

    const slug = productName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")
      .slice(0, 24);
    const episodeCode = `ugc-${Date.now().toString().slice(-6)}-${slug || "product"}`;

    let savedRow;
    if (episodeRowId) {
      // Preserve existing anchorImageUrl & regenCount if updating existing draft
      const { data: existing } = await sb
        .from("reels_queue")
        .select("episode_json")
        .eq("id", episodeRowId)
        .single();
      const prevUgc = (existing?.episode_json as { ugc?: UgcProjectData } | null)?.ugc;
      if (prevUgc) {
        ugcPayload.anchorImageUrl = prevUgc.anchorImageUrl;
        ugcPayload.regenCount = prevUgc.regenCount ?? 0;
        ugcPayload.videoGenerated = prevUgc.videoGenerated ?? false;
      }

      const { data, error } = await sb
        .from("reels_queue")
        .update({
          title: plan.title,
          hook_text: plan.script.hook,
          caption: plan.script.caption,
          episode_json: { ugc: ugcPayload },
          updated_at: new Date().toISOString(),
        })
        .eq("id", episodeRowId)
        .select()
        .single();
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      savedRow = data;
    } else {
      const { data, error } = await sb
        .from("reels_queue")
        .insert({
          client_id: client.id,
          episode_id: episodeCode,
          pillar: "MASSIVE E-COMMERCE",
          title: plan.title,
          hook_text: plan.script.hook,
          caption: plan.script.caption,
          episode_json: { ugc: ugcPayload },
          status: "draft",
        })
        .select()
        .single();
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      savedRow = data;
    }

    return NextResponse.json({ episode: savedRow, usage }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to generate UGC Script & Storyboard." },
      { status: 500 }
    );
  }
}
