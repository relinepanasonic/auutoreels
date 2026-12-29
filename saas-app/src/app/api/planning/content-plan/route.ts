import { NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";
import { createClaudeText, parseClaudeJson, recordClientAiUsage } from "@/lib/claude";
import { generateEpisodeWithClaude } from "@/lib/script-generator";
import {
  BrandKitJson,
  ContentPlanSheetItem,
  PlanningCharacter,
  TopicPoolItem,
  computeGrowthBlueprint,
} from "@/lib/studio-types";

export const maxDuration = 120;

/**
 * POST /api/planning/content-plan
 * Pulls Ide & Berita Pool + Main Character & Cast + Random Figuran ->
 * Auto-creates the complete 11-column Production Content Plan Sheet
 * (Format, Judul, Hook, Problem/Pain, Solution+RTB, CTA, Produk, Prompt Image 4-Frame, Prompt Video + Full Script + Timing + Overlay, Caption+Hashtags)
 * AND can push any row directly into Step 5 (Produksi & Tayang)!
 */
export async function POST(req: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase belum dikonfigurasi." }, { status: 400 });
  }

  const body = await req.json();
  const { clientId, action } = body as { clientId?: string; action?: string };
  if (!clientId || !action) {
    return NextResponse.json({ error: "clientId dan action wajib diisi." }, { status: 400 });
  }

  const sb = getSupabaseAdmin();
  const { data: client, error: cErr } = await sb
    .from("clients")
    .select("*")
    .eq("id", clientId)
    .single();
  if (cErr || !client) {
    return NextResponse.json({ error: "Workspace tidak ditemukan." }, { status: 404 });
  }

  const bk: BrandKitJson = (client.brand_kit || {}) as BrandKitJson;
  const bp = computeGrowthBlueprint(bk.growthGoal || {});

  // === ACTION 1: AUTO-GENERATE 11-COLUMN CONTENT PLAN SHEET FROM ALL POOLS ===
  if (action === "generate_sheet") {
    const requestedTopicIds: string[] = Array.isArray(body.topicIds) ? body.topicIds : [];
    const count = Math.max(1, Math.min(3, Number(body.count || 3)));
    const formatPref = String(body.formatPreference || "auto");
    const refSourceNote = String(body.referenceSource || "").trim();

    const pool: TopicPoolItem[] = Array.isArray(bk.topicPool) ? bk.topicPool : [];
    let chosenTopics: TopicPoolItem[] = [];
    if (requestedTopicIds.length > 0) {
      chosenTopics = pool.filter((t) => requestedTopicIds.includes(t.id)).slice(0, 3);
    } else {
      chosenTopics = pool
        .filter((t) => t.status === "pool")
        .sort((a, b) => (b.score?.total || 0) - (a.score?.total || 0))
        .slice(0, count);
      if (chosenTopics.length === 0) {
        chosenTopics = pool.slice(0, count);
      }
    }

    const allChars: PlanningCharacter[] = Array.isArray(bk.characterPool) ? bk.characterPool : [];
    const activeChars = allChars.filter((c) => c.active);
    const mainChar =
      allChars.find((c) => c.isMain) ||
      activeChars.find((c) => c.role === "host") ||
      activeChars[0] ||
      allChars[0];
    const supportingChars = activeChars.filter((c) => !mainChar || c.id !== mainChar.id);
    const allowRandomFiguran = Boolean(
      body.allowRandomFiguran ?? bk.allowRandomFiguran ?? false
    );
    const figuranNotes = String(
      body.figuranNotes ??
        bk.figuranNotes ??
        "Aktor figuran acak sesuai adegan (pelanggan, admin, kurir, rekan kerja)"
    );

    const videoMode = bk.videoFormatMode || "motion-graphic";
    const styleName = bk.stylePreset || "pixar-3d-story";
    const isHumanAi = videoMode === "human-ai";

    const topicsBlock =
      chosenTopics.length > 0
        ? chosenTopics
            .map(
              (t, i) =>
                `${i + 1}. [id=${t.id}] Title: "${t.title}" | Hook: "${t.hookIdea}" | Facts: ${t.factSummary || "-"} | Pillar: ${t.pillar}`
            )
            .join("\n")
        : `No saved topics yet — generate ${count} viral Indonesian content ideas strictly aligned with the Account Brief & Niche.`;

    const castBlock = mainChar
      ? `MAIN CHARACTER (STAR OF EVERY CONTENT): ${mainChar.name} (${mainChar.role}, voice=${mainChar.voice}) — Visual: ${mainChar.visualSignature} | Personality: ${mainChar.personality}`
      : "MAIN CHARACTER: Host utama Indonesia yang ramah dan ekspresif sesuai niche akun.";

    const supportBlock =
      supportingChars.length > 0
        ? `SUPPORTING CAST (INCLUDE WHEN RELEVANT): ${supportingChars
            .map((c) => `${c.name} (${c.role}) — ${c.visualSignature} / ${c.personality}`)
            .join("; ")}`
        : "SUPPORTING CAST: None.";

    const figuranBlock = allowRandomFiguran
      ? `RANDOM FIGURAN / EXTRA ACTORS: ENABLED! Include 1 relatable random supporting actor/extra when it boosts story realism or comedy (${figuranNotes}).`
      : "RANDOM FIGURAN: Disabled (focus strictly on Main Character & active cast).";

    const system = `You are a Head of Content Production building a ready-to-produce Indonesian Content Plan Sheet (matching Nano Banana / Imagen 4-Frame Storyboard + Google Flow / Veo / Remotion Video Prompt format).
Return ONLY valid compact JSON (no markdown fences, never use unescaped double quotes inside JSON string values; use single quotes or \\n for newlines).
Write natural, conversational Bahasa Indonesia. Money ALWAYS uses Rp + comma thousands (Rp500,000), dates DD/MM/YYYY.`;

    const userPrompt = `Workspace: ${client.name} (${client.handle})
Niche: ${client.niche}
Account Brief: ${bk.accountBrief?.brief || client.niche}
Video Mode: ${videoMode} | Visual Style: ${styleName}
Target Goal (Step 0): ${bp.goal.targetValue.toLocaleString("en-US")} ${bp.meta.label} (${bp.strategyMode})
Format Preference: ${formatPref === "auto" ? (videoMode === "cartoon-conversation" ? "REELS · Dialog 2 Karakter" : "REELS · Storytelling / POV Komedi") : formatPref}
${refSourceNote ? `WINNING REFERENCE / RE-ENGINE SOURCE:\n${refSourceNote}\n` : ""}
${castBlock}
${supportBlock}
${figuranBlock}

SOURCE TOPICS FROM IDE & BERITA POOL:
${topicsBlock}

TASK:
Generate EXACTLY ${chosenTopics.length > 0 ? chosenTopics.length : count} complete production rows.
For EACH row, produce ALL fields cleanly:
- format: e.g. "REELS · POV komedi" / "REELS · Dialog 2 Karakter" / "REELS · Storytelling Edukasi"
- judul: Punchy title (max 60 chars)
- hook: Scroll-stopping opening hook (first 3 seconds)
- problemPain: Core relatable problem / pain / tension
- solutionRtb: Solution + Reason To Believe (or comedic twist/payoff)
- cta: Clear Goal-aligned CTA (comment / save / share / follow)
- produkTopik: Specific product or core subject spoken in dialogue
- promptImage: Complete 4-frame storyboard prompt for Nano Banana / Imagen (9:16 vertical, ${isHumanAi ? "photorealistic 4K real camera photo, visible skin pores, NO AI gloss" : `stylized ${styleName} consistent art`}, PRESENTER locked to Main Character + supporting/figuran cast, LOCATION, MOOD, FRAME 1 (HOOK), FRAME 2 (PROBLEM), FRAME 3 (RTB), FRAME 4 (CTA + TAGLINE), no text baked in).
- promptVideo: Complete structured Google Flow / Veo / Remotion video prompt (~30-40s, 9:16) containing:
  * PRESENTER & CAST
  * CAMERA & VOICE (natural conversational Jakarta Bahasa Indonesia)
  * CAMERA TIMING: 0-10s / 10-20s / 20-30s / 30-40s
  * SCRIPT: Full continuous Indonesian dialogue (~85-105 words) with character tags (e.g. ${mainChar?.name || "Host"}: '...')
  * TEXT OVERLAY: 0-10s -> '...' | 10-20s -> '...' | 20-30s -> '...' | 30-40s -> '...'
- captionHashtags: Ready-to-post Indonesian IG caption + 3-5 hashtags.
- sourceTopicId: matching [id=...] if from pool, else "".

Return ONLY JSON:
{"items":[{"format":"...","judul":"...","hook":"...","problemPain":"...","solutionRtb":"...","cta":"...","produkTopik":"...","promptImage":"...","promptVideo":"...","captionHashtags":"...","sourceTopicId":""}]}`;

    try {
      const { text, model, usage } = await createClaudeText({
        system,
        userPrompt,
        maxTokens: 4000,
        timeoutMs: 65_000,
        preferFast: true,
      });
      await recordClientAiUsage(client.id, "content_plan_sheet", model, usage);

      const parsed = parseClaudeJson<{ items?: Array<Record<string, unknown>> }>(text);
      const prevSheet = Array.isArray(bk.contentPlanSheet) ? bk.contentPlanSheet : [];
      const startNo = prevSheet.length + 1;
      const nowIso = new Date().toISOString();

      const castNames = [
        ...(mainChar ? [mainChar.name] : []),
        ...supportingChars.map((c) => c.name),
        ...(allowRandomFiguran ? ["Random Figuran"] : []),
      ];

      const created: ContentPlanSheetItem[] = (parsed.items || []).map((raw, idx) => ({
        id: `cp-${Date.now()}-${idx}`,
        no: startNo + idx,
        format: String(raw.format || "REELS · Storytelling").trim(),
        judul: String(raw.judul || "Konten Baru").trim(),
        hook: String(raw.hook || "").trim(),
        problemPain: String(raw.problemPain || "").trim(),
        solutionRtb: String(raw.solutionRtb || "").trim(),
        cta: String(raw.cta || "").trim(),
        produkTopik: String(raw.produkTopik || client.niche).trim(),
        promptImage: String(raw.promptImage || "").trim(),
        promptVideo: String(raw.promptVideo || "").trim(),
        captionHashtags: String(raw.captionHashtags || "").trim(),
        mainCharacterName: mainChar?.name || "Host Utama",
        castNames,
        usesRandomFiguran: allowRandomFiguran,
        sourceTopicId: raw.sourceTopicId ? String(raw.sourceTopicId) : undefined,
        sourceRefNote: refSourceNote || undefined,
        status: "planned",
        createdAt: nowIso,
      }));

      const nextSheet = [...created, ...prevSheet].slice(0, 50).map((it, i) => ({
        ...it,
        no: i + 1,
      }));

      await sb
        .from("clients")
        .update({ brand_kit: { ...bk, contentPlanSheet: nextSheet } })
        .eq("id", client.id);

      return NextResponse.json({
        items: created,
        contentPlanSheet: nextSheet,
        model,
        usage,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Gagal membuat Content Plan";
      return NextResponse.json({ error: msg }, { status: 500 });
    }
  }

  // === ACTION 2: SEND A CONTENT PLAN ROW STRAIGHT TO PRODUCTION (STEP 5) ===
  if (action === "send_to_production") {
    const planItemId = String(body.planItemId || "");
    const sheet = Array.isArray(bk.contentPlanSheet) ? bk.contentPlanSheet : [];
    const row = sheet.find((x) => x.id === planItemId);
    if (!row) {
      return NextResponse.json({ error: "Item Content Plan tidak ditemukan." }, { status: 404 });
    }

    try {
      const epSlug = `cp-${Date.now().toString().slice(-6)}-${row.judul
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .slice(0, 22)}`;

      const topicCombined = `[CONTENT PLAN: ${row.format}] JUDUL: ${row.judul} | HOOK: ${row.hook} | PROBLEM: ${row.problemPain} | SOLUTION: ${row.solutionRtb} | CTA: ${row.cta} | TOPIK: ${row.produkTopik}`;
      const activeChars = (bk.characterPool || []).filter((c) => c.active || c.isMain);

      const generated = await generateEpisodeWithClaude({
        clientSlug: client.client_slug,
        clientName: client.name,
        handle: client.handle,
        niche: client.niche,
        pillar: client.pillars?.[0] || "CONTENT PLAN",
        topic: topicCombined,
        episodeId: epSlug,
        videoFormatMode: bk.videoFormatMode,
        stylePreset: bk.stylePreset,
        styleNotes: bk.styleNotes,
        accountBrief: bk.accountBrief?.brief,
        characterPool: activeChars,
        sourceContext: `Production Script Reference:\n${row.promptVideo.slice(0, 1200)}`,
        growthGoal: bk.growthGoal,
      });

      const { _aiMeta, ...episodePayload } = generated;
      if (_aiMeta) {
        await recordClientAiUsage(client.id, "episode_script", _aiMeta.model, _aiMeta.usage);
      }

      const { data: saved, error: insErr } = await sb
        .from("reels_queue")
        .insert({
          client_id: client.id,
          episode_id: epSlug,
          pillar: row.format,
          title: row.judul,
          hook_text: row.hook || row.judul,
          caption: row.captionHashtags || episodePayload.socialCaption || "",
          episode_json: {
            ...episodePayload,
            contentPlanRef: {
              planItemId: row.id,
              promptImage: row.promptImage,
              promptVideo: row.promptVideo,
              mainCharacterName: row.mainCharacterName,
              castNames: row.castNames,
            },
          },
          status: "draft",
        })
        .select("*")
        .single();

      if (insErr) {
        return NextResponse.json({ error: insErr.message }, { status: 500 });
      }

      const nextSheet: ContentPlanSheetItem[] = sheet.map((x) =>
        x.id === planItemId ? { ...x, status: "sent_to_production" } : x
      );
      await sb
        .from("clients")
        .update({ brand_kit: { ...bk, contentPlanSheet: nextSheet } })
        .eq("id", client.id);

      return NextResponse.json({ episode: saved, contentPlanSheet: nextSheet });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Gagal kirim ke produksi";
      return NextResponse.json({ error: msg }, { status: 500 });
    }
  }

  return NextResponse.json({ error: `Action "${action}" tidak dikenal.` }, { status: 400 });
}
