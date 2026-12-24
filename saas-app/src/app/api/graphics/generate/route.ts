import { NextResponse } from "next/server";
import { createClaudeText, parseClaudeJson, recordClientAiUsage } from "@/lib/claude";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";
import { renderGraphicSlidePng } from "@/lib/graphic-renderer";
import {
  GraphicProjectData,
  GraphicSlideSpec,
  normalizeContentPackage,
} from "@/lib/studio-types";

export const maxDuration = 120;

interface GraphicPlanOutput {
  title: string;
  hookText: string;
  caption: string;
  slides: GraphicSlideSpec[];
}

/**
 * Automatic Instagram Feed (1080x1350) & Carousel (min 5 slides, 1080x1350) Generator:
 * 1. Claude writes high-save / high-share Indonesian slide deck + caption (~Rp150)
 * 2. Next.js ImageResponse renders every 1080x1350 PNG in the client's 60-30-10 Brand Identity (Rp0!)
 * 3. Uploads PNGs to Supabase Storage & saves as `ready` in `reels_queue` for 1-click IG Auto-Publish!
 */
export async function POST(req: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 400 });
  }

  try {
    const body = await req.json();
    const {
      clientId,
      format,
      topic,
      pillar,
      slideCount: requestedSlides,
    } = body as {
      clientId?: string;
      format?: "feed" | "carousel";
      topic?: string;
      pillar?: string;
      slideCount?: number;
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

    const pkg = normalizeContentPackage(client.brand_kit?.contentPackage);
    const chosenFormat: "feed" | "carousel" = format === "feed" ? "feed" : "carousel";
    const slideCount =
      chosenFormat === "feed"
        ? 1
        : Math.max(pkg.minSlidesPerCarousel || 5, Math.min(10, Number(requestedSlides) || pkg.minSlidesPerCarousel || 5));

    const chosenPillar =
      (pillar || "").trim() ||
      (Array.isArray(client.pillars) && client.pillars[0]) ||
      "EDUKASI";

    const systemPrompt = `You are an elite Indonesian Instagram Carousel & Feed Growth Strategist.
Return ONLY valid JSON (never put unescaped double quotes inside JSON strings; use single quotes '...' inside text).

Formatting rules:
- Always write in natural, punchy, high-save Bahasa Indonesia (never stiff translation).
- Always use comma thousands (e.g., 100,000), Indonesian Rupiah 'Rp' for money (e.g., Rp500,000), and Indonesian dates DD/MM/YYYY.
- Headlines must be ultra-punchy (max 8-10 words) so they look bold and clean on 1080x1350 Instagram 4:5 graphics.
- Body text per slide must be concise (max 22-28 words) so slides never look cramped.`;

    const userPrompt =
      chosenFormat === "feed"
        ? `Create 1 high-impact Instagram Single Feed (1080x1350) post for:
- Brand: ${client.name} (${client.handle})
- Niche: ${client.niche}
- Pillar: ${chosenPillar}
- Topic: ${topic?.trim() || `Pick 1 high-save, viral educational/storytelling topic for ${client.niche}`}

Return EXACT JSON:
{
  "title": "Short post title (max 60 chars)",
  "hookText": "Main cover headline",
  "caption": "Engaging Indonesian IG caption with Save/Share CTA + 6-8 relevant hashtags",
  "slides": [
    {
      "slideNumber": 1,
      "role": "cover",
      "eyebrow": "${chosenPillar}",
      "headline": "Bold scroll-stopping Indonesian headline (max 9 words)",
      "body": "Clear punchy takeaway or curiosity hook (max 25 words)"
    }
  ]
}`
        : `Create a high-save ${slideCount}-slide Instagram Carousel (1080x1350) for:
- Brand: ${client.name} (${client.handle})
- Niche: ${client.niche}
- Pillar: ${chosenPillar}
- Topic: ${topic?.trim() || `Pick 1 high-save, swipe-worthy educational/storytelling topic for ${client.niche}`}

Structure all ${slideCount} slides cleanly:
- Slide 1 (role: "cover"): Scroll-stopping Curiosity Hook headline + short teaser that forces people to swipe right.
- Slides 2 to ${slideCount - 1} (mix of role: "content", "stat", "checklist"): Concrete insights, real numbers (statValue + statLabel), or 2-3 crisp bullets each.
- Slide ${slideCount} (role: "cta"): Summary takeaway + clear Save/Share/Follow CTA (${client.brand_kit?.defaultCta || `FOLLOW ${client.handle}`}).

Return EXACT JSON:
{
  "title": "Short carousel title (max 60 chars)",
  "hookText": "Slide 1 cover headline",
  "caption": "Engaging Indonesian IG caption encouraging Save & Share + 6-8 hashtags",
  "slides": [
    {
      "slideNumber": 1,
      "role": "cover",
      "eyebrow": "${chosenPillar}",
      "headline": "...",
      "body": "..."
    },
    {
      "slideNumber": 2,
      "role": "stat",
      "eyebrow": "FAKTA #1",
      "headline": "...",
      "statValue": "Rp500,000",
      "statLabel": "Short label for the stat",
      "body": "..."
    },
    {
      "slideNumber": 3,
      "role": "checklist",
      "eyebrow": "LANGKAH PRAKTIS",
      "headline": "...",
      "body": "...",
      "bullets": ["Poin 1 singkat", "Poin 2 singkat", "Poin 3 singkat"]
    }
  ]
}
IMPORTANT: Output EXACTLY ${slideCount} objects in the "slides" array numbered 1 through ${slideCount}.`;

    const { text, model, usage } = await createClaudeText({
      system: systemPrompt,
      userPrompt,
      maxTokens: 2800,
      preferFast: true,
    });
    const plan = parseClaudeJson<GraphicPlanOutput>(text);
    await recordClientAiUsage(client.id, "episode_script", model, usage);

    const normalizedSlides: GraphicSlideSpec[] = (plan.slides || [])
      .slice(0, slideCount)
      .map((s, idx) => ({
        slideNumber: idx + 1,
        role:
          idx === 0
            ? "cover"
            : chosenFormat === "carousel" && idx === slideCount - 1
            ? "cta"
            : s.role || "content",
        eyebrow: s.eyebrow || chosenPillar,
        headline: s.headline || plan.title,
        body: s.body || "",
        bullets: Array.isArray(s.bullets) ? s.bullets.slice(0, 4) : undefined,
        statValue: s.statValue,
        statLabel: s.statLabel,
        footerCta: s.footerCta,
      }));

    if (normalizedSlides.length === 0) {
      return NextResponse.json({ error: "Claude returned no slides." }, { status: 500 });
    }

    // Ensure public bucket exists
    await sb.storage.createBucket("reels-videos", { public: true }).catch(() => {});

    const slug = (plan.title || "graphic")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")
      .slice(0, 22);
    const episodeCode = `${chosenFormat}-${Date.now().toString().slice(-6)}-${slug || "post"}`;

    // Render all 1080x1350 PNG slides and upload to Supabase Storage
    const slideUrls: string[] = [];
    for (const slide of normalizedSlides) {
      const pngBuffer = await renderGraphicSlidePng({
        slide,
        totalSlides: normalizedSlides.length,
        brandKit: client.brand_kit,
        brandName: client.name,
        handle: client.handle,
        pillar: chosenPillar,
      });
      const storagePath = `ig-graphics/${client.client_slug}/${episodeCode}/slide-${String(
        slide.slideNumber
      ).padStart(2, "0")}.png`;

      const { error: upErr } = await sb.storage
        .from("reels-videos")
        .upload(storagePath, pngBuffer, {
          contentType: "image/png",
          upsert: true,
        });
      if (upErr) {
        return NextResponse.json({ error: `Slide upload failed: ${upErr.message}` }, { status: 500 });
      }
      const { data: pub } = sb.storage.from("reels-videos").getPublicUrl(storagePath);
      slideUrls.push(`${pub.publicUrl}?v=${Date.now()}`);
    }

    const graphicPayload: GraphicProjectData = {
      mode: "ig-graphic",
      format: chosenFormat,
      slideCount: normalizedSlides.length,
      topic: topic?.trim() || plan.title,
      slides: normalizedSlides,
      slideUrls,
      caption: plan.caption || plan.title,
    };

    const { data: savedRow, error: insErr } = await sb
      .from("reels_queue")
      .insert({
        client_id: client.id,
        episode_id: episodeCode,
        pillar: chosenFormat === "carousel" ? `CAROUSEL (${normalizedSlides.length} SLIDE)` : "IG FEED",
        title: plan.title,
        hook_text: plan.hookText || normalizedSlides[0].headline,
        caption: plan.caption || plan.title,
        thumbnail_url: slideUrls[0],
        episode_json: {
          graphic: graphicPayload,
          costBreakdown: {
            claudeIdr: usage.costIdr,
            imageGenIdr: 0,
            qcInspectIdr: 0,
            regenIdr: 0,
            videoOrTtsIdr: 0,
            totalIdr: usage.costIdr,
            detailLine: `Claude Rp${usage.costIdr.toLocaleString("en-US")} • Render Grafis Rp0`,
          },
        },
        status: "ready",
      })
      .select()
      .single();

    if (insErr) {
      return NextResponse.json({ error: insErr.message }, { status: 500 });
    }

    return NextResponse.json({ episode: savedRow, usage }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to generate Feed/Carousel." },
      { status: 500 }
    );
  }
}
