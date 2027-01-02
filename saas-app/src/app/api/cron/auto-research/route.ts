import { NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";
import { generateEpisodeWithClaude } from "@/lib/script-generator";
import { dispatchCloudRender } from "@/lib/github-dispatch";
import { createClaudeText, parseClaudeJson, recordClientAiUsage } from "@/lib/claude";
import { renderGraphicSlidePng } from "@/lib/graphic-renderer";
import {
  BrandKitJson,
  ContentPackageConfig,
  GraphicProjectData,
  GraphicSlideSpec,
  TopicPoolItem,
  normalizeContentPackage,
} from "@/lib/studio-types";

export const maxDuration = 120;

type DailyFormat = "reel" | "feed" | "carousel";

interface GraphicPlanOutput {
  title: string;
  hookText: string;
  caption: string;
  slides: GraphicSlideSpec[];
}

/**
 * Deterministic daily format selector matching Step 0 Content Package:
 * - Full Reels (25 Reels): always "reel"
 * - Full Carousel (30 Carousel): always "carousel"
 * - Regular IG (10 Feed | 5 Carousel | 15 Reels = 30/mo):
 *     Odd days = Reel (15), even days % 6 == 0 = Carousel (5), other even days = Feed (10)
 * - Custom: evenly distributed across the configured monthly mix
 */
function pickDailyContentFormat(pkg: ContentPackageConfig, dayOfMonth: number): DailyFormat {
  const reels = Math.max(0, pkg.reelsPerMonth || 0);
  const feeds = Math.max(0, pkg.feedsPerMonth || 0);
  const carousels = Math.max(0, pkg.carouselsPerMonth || 0);

  if (pkg.preset === "full-reels" || (feeds === 0 && carousels === 0)) {
    return "reel";
  }
  if (pkg.preset === "full-carousel" || (reels === 0 && feeds === 0)) {
    return "carousel";
  }
  if (pkg.preset === "regular-ig") {
    if (dayOfMonth % 2 === 1) return "reel";
    if (dayOfMonth % 6 === 0) return "carousel";
    return "feed";
  }

  const total = reels + feeds + carousels;
  if (total === 0) return "reel";

  // Balanced slot assignment for Custom package
  const slots: DailyFormat[] = [];
  const counts: Record<DailyFormat, number> = { reel: reels, feed: feeds, carousel: carousels };
  const remaining = { ...counts };
  const order: DailyFormat[] = ["reel", "feed", "carousel"];
  while (slots.length < total) {
    for (const fmt of order) {
      if (remaining[fmt] > 0) {
        slots.push(fmt);
        remaining[fmt] -= 1;
      }
    }
  }
  return slots[(Math.max(1, dayOfMonth) - 1) % slots.length] || "reel";
}

/**
 * Daily AI Producer Cron (02:00 UTC / 09:00 WIB):
 * For every workspace with automation_status = 'active' (skips 'sample' & 'suspended'):
 *   1. Checks queue depth (< 3 upcoming ready/rendering episodes)
 *   2. Reads Step 0 Content Package (Regular IG / Full Reels / Full Carousel / Custom)
 *   3. Pulls Step 0 Goal + Step 1 Auto-Plan/First Plan + Step 3 Top Analytics
 *   4. Produces today's format:
 *      - Reel -> Claude 5-beat Dopamine-Loop script + GitHub Actions Cloud Render (Gemini 3.8 Flash TTS)
 *      - Feed / Carousel -> Claude Indonesian copy + 1080x1350 60-30-10 PNGs saved directly as `ready`!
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
  const { data: clients } = await sb.from("clients").select("*");
  const appUrl =
    process.env.NEXT_PUBLIC_APP_URL || "https://automation-cartoon-reels.vercel.app";
  const summary: Array<Record<string, unknown>> = [];

  // Use WIB date for consistent daily rotation in Indonesia
  const nowWib = new Date(Date.now() + 7 * 60 * 60 * 1000);
  const dayIdx = nowWib.getUTCDate();

  for (const c of clients || []) {
    const status = c.automation_status || (c.auto_publish ? "active" : "sample");
    if (status !== "active") {
      summary.push({ client: c.client_slug, status, skipped: true });
      continue;
    }

    const { count } = await sb
      .from("reels_queue")
      .select("id", { count: "exact", head: true })
      .eq("client_id", c.id)
      .in("status", ["draft", "approved", "rendering", "ready"]);

    const queued = count ?? 0;
    if (queued >= 3) {
      summary.push({ client: c.client_slug, status, queued, action: "queue_full" });
      continue;
    }

    try {
      const pkg = normalizeContentPackage(c.brand_kit?.contentPackage);
      if (pkg.preset === "influencer-daily") {
        summary.push({ client: c.client_slug, status, action: "handled_by_influencer_pulse" });
        continue;
      }
      const todayFormat = pickDailyContentFormat(pkg, dayIdx);

      // Pull Step 1 Plan + Step 3 Analytics
      const { data: planRow } = await sb
        .from("content_plans")
        .select("first_plan, auto_plan, goal")
        .eq("client_id", c.id)
        .maybeSingle();

      const { data: topMetrics } = await sb
        .from("reels_metrics")
        .select("views, shares, saves, avg_watch_seconds, reels_queue(title, hook_text, pillar)")
        .eq("client_id", c.id)
        .order("views", { ascending: false })
        .limit(5);

      const analyticsContext =
        topMetrics && topMetrics.length > 0
          ? topMetrics
              .map((m: Record<string, unknown>, i: number) => {
                const rq = m.reels_queue as Record<string, string> | null;
                return `#${i + 1} [${rq?.pillar || ""}] "${rq?.hook_text || rq?.title}" -> ${m.views} views, ${m.shares} shares, ${m.saves} saves`;
              })
              .join("\n")
          : undefined;

      const ap = planRow?.auto_plan as
        | {
            hooks?: Array<{ text: string }>;
            bodies?: Array<{ title: string; format: string; outline: string }>;
            ctas?: Array<{ whatToDo: string }>;
          }
        | undefined;
      const fp = planRow?.first_plan as
        | {
            hooks?: Array<{ text: string }>;
            bodies?: Array<{ title: string; format: string; outline: string }>;
            ctas?: Array<{ whatToDo: string }>;
          }
        | undefined;
      const sourceBlock = ap?.hooks && ap.hooks.length > 0 ? ap : fp;

      const hook = sourceBlock?.hooks?.[dayIdx % Math.max(1, sourceBlock.hooks.length)];
      const body = sourceBlock?.bodies?.[dayIdx % Math.max(1, sourceBlock.bodies.length)];
      const cta = sourceBlock?.ctas?.[0];

      const bkFull = (c.brand_kit || {}) as BrandKitJson;
      const unusedPoolTopics = (bkFull.topicPool || [])
        .filter((t) => t.status === "pool")
        .sort((a, b) => (b.score?.total || 0) - (a.score?.total || 0));
      const pickedPoolTopic: TopicPoolItem | undefined = unusedPoolTopics[0];

      const pillars: string[] =
        Array.isArray(c.pillars) && c.pillars.length > 0 ? c.pillars : ["ARSIP DIGITAL"];
      const pillar = pickedPoolTopic?.pillar || pillars[dayIdx % pillars.length];
      const topic = pickedPoolTopic
        ? `${pickedPoolTopic.title}${
            pickedPoolTopic.hookIdea ? ` — Sudut hook: ${pickedPoolTopic.hookIdea}` : ""
          }`
        : hook && body
        ? `${body.title} — Hook: ${hook.text} | CTA: ${cta?.whatToDo || "Save & Komen"}`
        : `Topik viral terbaru & studi kasus nyata untuk ${c.niche} (${pillar})`;

      const markPickedTopicUsed = async () => {
        if (!pickedPoolTopic || !Array.isArray(bkFull.topicPool)) return;
        const nextPool = bkFull.topicPool.map((t) =>
          t.id === pickedPoolTopic.id ? { ...t, status: "used" as const } : t
        );
        await sb
          .from("clients")
          .update({ brand_kit: { ...bkFull, topicPool: nextPool } })
          .eq("id", c.id);
      };

      // ── BRANCH A: Automatic 4:5 Feed or Multi-Slide Carousel (Rp0 render!) ──
      if (todayFormat === "feed" || todayFormat === "carousel") {
        const slideCount =
          todayFormat === "feed" ? 1 : Math.max(5, pkg.minSlidesPerCarousel || 5);

        const systemPrompt = `You are an elite Indonesian Instagram Carousel & Feed Growth Strategist.
Return ONLY valid JSON (never put unescaped double quotes inside JSON strings; use single quotes '...' inside text).
Formatting rules:
- Write natural, punchy, high-save Bahasa Indonesia.
- Always use comma thousands (100,000), Rupiah 'Rp' (Rp500,000), and DD/MM/YYYY dates.
- Headlines max 9 words, body text max 25 words per slide.`;

        const userPrompt =
          todayFormat === "feed"
            ? `Create 1 high-impact Instagram Single Feed (1080x1350) post for ${c.name} (${c.handle}), niche: ${c.niche}, pillar: ${pillar}.
Topic direction: ${topic}
Return EXACT JSON:
{
  "title": "Short post title (max 60 chars)",
  "hookText": "Main cover headline",
  "caption": "Engaging Indonesian IG caption with Save/Share CTA + 6-8 hashtags",
  "slides": [
    { "slideNumber": 1, "role": "cover", "eyebrow": "${pillar}", "headline": "...", "body": "..." }
  ]
}`
            : `Create a high-SAVE ${slideCount}-slide Instagram Carousel (1080x1350) for ${c.name} (${c.handle}), niche: ${c.niche}, pillar: ${pillar}.
Topic direction: ${topic}
SAVE-BAIT FORMULA:
- Slide 1 (role: "cover"): Scroll-stopping Indonesian Curiosity Hook + bold Rp number or controversy (NEVER use English outline text!).
- Slides 2..${slideCount - 1} (mix of "stat", "checklist", "content"): concrete Indonesian Rupiah comparison numbers, step-by-step checklist, or hidden trap sellers MUST SAVE for later.
- Slide ${slideCount} (role: "cta"): Explicit SAVE & SHARE CTA ("Save tabel ini sebelum jualan besok + tulis pilihanmu di komen!").
Return EXACT JSON with "title", "hookText", "caption", and "slides" array of EXACTLY ${slideCount} slides.`;

        const { text, model, usage } = await createClaudeText({
          system: systemPrompt,
          userPrompt,
          maxTokens: 2800,
          preferFast: true,
        });
        const plan = parseClaudeJson<GraphicPlanOutput>(text);
        await recordClientAiUsage(c.id, "daily_autoloop", model, usage);

        const normalizedSlides: GraphicSlideSpec[] = (plan.slides || [])
          .slice(0, slideCount)
          .map((s, idx) => ({
            slideNumber: idx + 1,
            role:
              idx === 0
                ? "cover"
                : todayFormat === "carousel" && idx === slideCount - 1
                ? "cta"
                : s.role || "content",
            eyebrow: s.eyebrow || pillar,
            headline: s.headline || plan.title,
            body: s.body || "",
            bullets: Array.isArray(s.bullets) ? s.bullets.slice(0, 4) : undefined,
            statValue: s.statValue,
            statLabel: s.statLabel,
            footerCta: s.footerCta,
          }));

        if (normalizedSlides.length === 0) {
          throw new Error("Claude returned no slides for daily graphic post.");
        }

        await sb.storage.createBucket("reels-videos", { public: true }).catch(() => {});
        const episodeCode = `auto-${todayFormat}-${Date.now().toString().slice(-6)}`;
        const slideUrls: string[] = [];

        for (const slide of normalizedSlides) {
          const pngBuffer = await renderGraphicSlidePng({
            slide,
            totalSlides: normalizedSlides.length,
            brandKit: c.brand_kit,
            brandName: c.name,
            handle: c.handle,
            pillar,
          });
          const storagePath = `ig-graphics/${c.client_slug}/${episodeCode}/slide-${String(
            slide.slideNumber
          ).padStart(2, "0")}.png`;
          const { error: upErr } = await sb.storage
            .from("reels-videos")
            .upload(storagePath, pngBuffer, { contentType: "image/png", upsert: true });
          if (upErr) throw new Error(`Slide upload failed: ${upErr.message}`);
          const { data: pub } = sb.storage.from("reels-videos").getPublicUrl(storagePath);
          slideUrls.push(`${pub.publicUrl}?v=${Date.now()}`);
        }

        const graphicPayload: GraphicProjectData = {
          mode: "ig-graphic",
          format: todayFormat,
          slideCount: normalizedSlides.length,
          topic: plan.title,
          slides: normalizedSlides,
          slideUrls,
          caption: plan.caption || plan.title,
        };

        const { data: savedGraphic, error: gErr } = await sb
          .from("reels_queue")
          .insert({
            client_id: c.id,
            episode_id: episodeCode,
            pillar:
              todayFormat === "carousel"
                ? `CAROUSEL (${normalizedSlides.length} SLIDE)`
                : "IG FEED",
            title: plan.title,
            hook_text: plan.hookText || normalizedSlides[0].headline,
            caption: plan.caption || plan.title,
            thumbnail_url: slideUrls[0],
            episode_json: { graphic: graphicPayload },
            status: "ready",
          })
          .select()
          .single();

        if (gErr || !savedGraphic) {
          throw new Error(gErr?.message || "Graphic queue insert failed");
        }

        await markPickedTopicUsed();
        summary.push({
          client: c.client_slug,
          status,
          format: todayFormat,
          slides: normalizedSlides.length,
          action: "graphic_ready",
          episode_id: savedGraphic.episode_id,
          title: savedGraphic.title,
        });
        continue;
      }

      // ── BRANCH B: Automatic 9:16 Short Punchy Reel (18-25s + A/B Test Conversation vs Motion) ──
      const epSlug = `auto-${Date.now().toString().slice(-6)}`;
      const bk = bkFull;
      // Smart A/B test: alternate 2-Person Cartoon Conversation (odd days) vs 1-Way Motion Graphic (even days)
      const baseMode = bk.videoFormatMode || "motion-graphic";
      const abFormatMode =
        baseMode === "motion-graphic" || baseMode === "cartoon-conversation"
          ? dayIdx % 2 === 1
            ? "cartoon-conversation"
            : "motion-graphic"
          : baseMode;

      const generated = await generateEpisodeWithClaude({
        clientSlug: c.client_slug,
        clientName: c.name,
        handle: c.handle,
        niche: c.niche,
        pillar,
        topic,
        episodeId: epSlug,
        videoFormatMode: abFormatMode,
        stylePreset: abFormatMode === "cartoon-conversation" ? "dialog-3d" : bk.stylePreset,
        styleNotes: bk.styleNotes,
        accountBrief: bk.accountBrief?.brief,
        characterPool: bk.characterPool,
        sourceContext: pickedPoolTopic?.factSummary,
        growthGoal: bk.growthGoal,
        analyticsContext,
      });
      await markPickedTopicUsed();

      const { _aiMeta, ...episodePayload } = generated;
      if (_aiMeta) {
        await recordClientAiUsage(c.id, "daily_autoloop", _aiMeta.model, _aiMeta.usage);
      }

      const finalEpisodeJson = {
        ...episodePayload,
        conversationMode: abFormatMode === "cartoon-conversation",
        abVariant: abFormatMode,
      };

      const { data: saved, error: insErr } = await sb
        .from("reels_queue")
        .insert({
          client_id: c.id,
          episode_id: epSlug,
          pillar,
          title: episodePayload.title || topic.slice(0, 80),
          hook_text: episodePayload.hookText || episodePayload.title || topic.slice(0, 120),
          caption: episodePayload.socialCaption || "",
          episode_json: finalEpisodeJson,
          status: "rendering",
        })
        .select()
        .single();

      if (insErr || !saved) {
        throw new Error(insErr?.message || "Insert failed");
      }

      await dispatchCloudRender({
        job_id: saved.id,
        client_id: c.client_slug,
        episode_id: saved.episode_id,
        callback_url: `${appUrl}/api/webhooks/render-complete`,
      });

      summary.push({
        client: c.client_slug,
        status,
        format: "reel",
        action: "drafted_and_rendering",
        episode_id: saved.episode_id,
        title: saved.title,
      });
    } catch (err) {
      summary.push({
        client: c.client_slug,
        status,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  return NextResponse.json({ ok: true, clients: summary });
}
