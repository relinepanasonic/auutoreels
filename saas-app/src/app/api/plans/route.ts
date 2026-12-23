import { NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";
import { computeGrowthBlueprint, normalizeContentPackage } from "@/lib/studio-types";
import { createClaudeText, parseClaudeJson, recordClientAiUsage } from "@/lib/claude";

export const maxDuration = 120;

const DEFAULT_PLAN = {
  goal: "Awareness & High-Retention Growth (Follows + Saves)",
  funnel_type: "standard" as const,
  awareness_levels: ["Belum sadar masalah", "Sadar masalah", "Kenal solusi"],
  first_plan: {
    hooks: [
      {
        id: "h1",
        text: "Pernah mikir nggak, gimana orang belanja online sebelum Shopee & Tokopedia?",
        source: "Best Organic",
        awareness: "Belum sadar masalah",
      },
      {
        id: "h2",
        text: "Banyak UMKM nggak sadar biaya admin naik — margin profit pelan-pelan habis!",
        source: "Viral Organic Posts",
        awareness: "Sadar masalah",
      },
      {
        id: "h3",
        text: "Modal 1 HP doang dari bengkel kecil, kok bisa tembus ekspor?",
        source: "Competitor Ads",
        awareness: "Kenal solusi",
      },
    ],
    bodies: [
      {
        id: "b1",
        title: "Arsip Digital: Sejarah E-Commerce Indonesia",
        format: "Storytelling",
        outline: "Kronologi 3–4s visual cuts dari masalah awal → titik balik → pelajaran UMKM.",
      },
      {
        id: "b2",
        title: "Radar UMKM: Bedah Biaya Admin & Algoritma Terbaru",
        format: "Edukasi",
        outline: "Data angka perbandingan + 3 langkah cepat jaga margin profit.",
      },
    ],
    ctas: [
      {
        id: "c1",
        label: "Follow Series Ep Berikutnya",
        whatToDo: "Klik Follow & Save video ini",
        whyImportant: "Biar nggak ketinggalan Episode berikutnya & update aturan marketplace",
        whenToDo: "Sekarang sebelum ke-scroll",
        howEasy: "Cuma 1 klik di kanan layar",
        whatNext: "Besok lanjut Episode baru di Arsip Digital",
      },
    ],
  },
  auto_plan: {
    diagnosis: null,
    hooks: [],
    bodies: [],
    ctas: [],
    updatedAt: null,
  },
};

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const clientId = searchParams.get("clientId");
  if (!clientId || !isSupabaseConfigured()) {
    return NextResponse.json({ plan: { client_id: clientId || "demo", ...DEFAULT_PLAN } });
  }

  const sb = getSupabaseAdmin();
  const { data, error } = await sb
    .from("content_plans")
    .select("*")
    .eq("client_id", clientId)
    .maybeSingle();

  if (error) {
    // Graceful fallback if 03.modular_planning.sql not yet run
    return NextResponse.json({
      plan: { client_id: clientId, ...DEFAULT_PLAN },
      warning: "Run 03.modular_planning.sql in Supabase to persist Modular Plans.",
    });
  }

  return NextResponse.json({
    plan: data || { client_id: clientId, ...DEFAULT_PLAN },
  });
}

export async function PUT(req: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 400 });
  }
  const body = await req.json();
  if (!body.client_id) {
    return NextResponse.json({ error: "client_id is required" }, { status: 400 });
  }

  const sb = getSupabaseAdmin();
  const { data, error } = await sb
    .from("content_plans")
    .upsert(
      {
        client_id: body.client_id,
        goal: body.goal || DEFAULT_PLAN.goal,
        funnel_type: body.funnel_type || "standard",
        awareness_levels: body.awareness_levels || DEFAULT_PLAN.awareness_levels,
        first_plan: body.first_plan || DEFAULT_PLAN.first_plan,
        auto_plan: body.auto_plan || DEFAULT_PLAN.auto_plan,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "client_id" }
    )
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ plan: data });
}

/**
 * POST /api/plans — AI generates either:
 *   mode = "first_plan": 5 Hooks x 3 Bodies x 2 CTAs tailored to client niche & goals
 *   mode = "auto_plan": Reviews real `reels_metrics` & builds winning next-cycle Auto-Plan!
 */
export async function POST(req: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 400 });
  }
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "ANTHROPIC_API_KEY not configured." }, { status: 400 });
  }

  const { client_id, mode, goal, funnel_type } = await req.json();
  const sb = getSupabaseAdmin();
  const { data: client } = await sb.from("clients").select("*").eq("id", client_id).single();
  if (!client) {
    return NextResponse.json({ error: "Client not found." }, { status: 404 });
  }

  let metricsSummary = "No published metrics yet — use proven Indonesian short-form retention benchmarks.";
  if (mode === "auto_plan") {
    const { data: metrics } = await sb
      .from("reels_metrics")
      .select("views, saves, shares, avg_watch_seconds, reels_queue(title, hook_text, pillar)")
      .eq("client_id", client_id)
      .order("views", { ascending: false })
      .limit(10);

    if (metrics && metrics.length > 0) {
      metricsSummary = metrics
        .map((m: Record<string, unknown>, i: number) => {
          const rq = m.reels_queue as { title?: string; hook_text?: string; pillar?: string } | null;
          return `#${i + 1} [${rq?.pillar}] Hook: "${rq?.hook_text || rq?.title}" -> ${m.views} views, ${m.saves} saves, ${m.shares} shares, avgWatch=${m.avg_watch_seconds ?? "?"}s`;
        })
        .join("\n");
    }
  }

  const blueprint = computeGrowthBlueprint(client.brand_kit?.growthGoal || {});
  const contentPkg = normalizeContentPackage(client.brand_kit?.contentPackage);
  const growthGoal = blueprint.goal;
  const goalDirective = `STEP 0 SINGLE-FOCUS GOAL: ${growthGoal.targetValue.toLocaleString()} ${blueprint.meta.label} in ${growthGoal.timeframeDays} days.
STEP 0 MONTHLY CONTENT PACKAGE (${contentPkg.preset}): ${contentPkg.feedsPerMonth} Feed | ${contentPkg.carouselsPerMonth} Carousel (min ${contentPkg.minSlidesPerCarousel} images/carousel) | ${contentPkg.reelsPerMonth} Reels per month.
ACTIVE AI STRATEGY MODE: ${blueprint.strategyMode} (${blueprint.recommendedPostsPerWeek} posts/week, target ~${blueprint.targetAvgPerReel.toLocaleString()} ${blueprint.meta.unit}/Reel, benchmark: ${blueprint.conversionTarget}).
MANDATORY HOOK/BODY/CTA PLAYBOOK (100% focused on maximizing ${blueprint.meta.label}):
- ${blueprint.aiTactics.join("\n- ")}

MANDATORY 4-STEP DOPAMINE LOOP FRAMEWORK (UNCERTAINTY + CONTRAST):
- Every HOOK MUST combine STAKES (1. Character to root for + 2. Something at risk + 3. Ticking-clock urgency) + THE BIG QUESTION (e.g. "17 hari lalu modal sisa 500 ribu — berhasil tembus atau malah tutup?" instead of generic openings).
- Every BODY outline MUST include a HEAD FAKE (Art of Contrast: lead viewer to expect Direction A, then SNAP sharply to unexpected Direction B!).
- Every CTA MUST act as a CASCADING RE-HOOK (deal the next card / Part 2 / cliffhanger so the dopamine loop keeps going).
- FORMATTING: Always use comma thousands (e.g. 100,000), Indonesian Rupiah 'Rp' for money (e.g. Rp500,000, never $), and Indonesian dates DD/MM/YYYY.
- JSON SAFETY: Keep each value concise (1 short sentence). NEVER use double quotes inside JSON string values — always use single quotes '...' inside text.`;

  const prompt =
    mode === "auto_plan"
      ? `You are a growth strategist reviewing Reels analytics for "${client.name}" (${client.handle}, niche: ${client.niche}).
Goal: ${goal} | Funnel: ${funnel_type}
${goalDirective}
PAST DATA RESULTS:
${metricsSummary}

Return ONLY valid JSON (no markdown, no unescaped quotes):
{
  "diagnosis": {
    "bestHook": "short summary of winning hook angle",
    "bestBodyFormat": "Storytelling | Edukasi | Demo Produk | Testimoni | Faceless",
    "bestCta": "short summary of highest-converting CTA",
    "summary": "2-sentence Indonesian action plan for next cycle tailored to hit the Step 0 Goal"
  },
  "hooks": [ 4 concise HookItem objects: { "id": "ah1", "text": "...", "source": "Winning Past Content", "awareness": "Belum sadar masalah" } ],
  "bodies": [ 2 concise BodyItem objects: { "id": "ab1", "title": "...", "format": "Storytelling", "outline": "..." } ],
  "ctas": [ 2 concise CtaItem objects: { "id": "ac1", "label": "...", "whatToDo": "...", "whyImportant": "...", "whenToDo": "...", "howEasy": "...", "whatNext": "..." } ]
}`
      : `Create an initial Modular Content Plan (Hormozi HOOK x BODY x CTA matrix) in Bahasa Indonesia for "${client.name}" (${client.handle}, niche: ${client.niche}, pillars: ${(client.pillars || []).join(", ")}).
Goal: ${goal} | Funnel: ${funnel_type}
${goalDirective}

Return ONLY valid JSON (no markdown, no unescaped quotes):
{
  "hooks": [ 5 concise HookItem objects spread across awareness levels & sources: { "id": "h1", "text": "...", "source": "Best Organic", "awareness": "Belum sadar masalah" } ],
  "bodies": [ 3 concise BodyItem objects rotating Edukasi / Storytelling / Demo Produk / Testimoni / Faceless: { "id": "b1", "title": "...", "format": "Storytelling", "outline": "..." } ],
  "ctas": [ 2 concise CtaItem objects answering all 5 CTA questions: { "id": "c1", "label": "...", "whatToDo": "...", "whyImportant": "...", "whenToDo": "...", "howEasy": "...", "whatNext": "..." } ]
}`;

  try {
    const { text, model, durationMs, usage } = await createClaudeText({
      userPrompt: prompt,
      maxTokens: 3500,
      timeoutMs: 55_000,
      preferFast: true,
    });

    const parsed = parseClaudeJson(text);
    await recordClientAiUsage(
      client_id,
      mode === "auto_plan" ? "auto_plan" : "first_plan",
      model,
      usage
    );
    return NextResponse.json({ generated: parsed, mode, model, durationMs, usage });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Gagal membuat plan AI";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
