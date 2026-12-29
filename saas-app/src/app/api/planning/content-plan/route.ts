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

interface StructuredPlanDraft {
  format?: string;
  judul?: string;
  hook?: string;
  problemPain?: string;
  solutionRtb?: string;
  cta?: string;
  produkTopik?: string;
  frames?: string[];
  cameraTiming?: string[];
  dialogueLines?: Array<{ speaker?: string; action?: string; text?: string }>;
  textOverlays?: string[];
  captionHashtags?: string;
  sourceTopicId?: string;
}

/**
 * Deterministically assembles the exact Nano Banana / Imagen 4-Frame Storyboard Prompt
 * so every row matches production standards without wasting Claude tokens or breaking JSON!
 */
function buildImageStoryboardPrompt(opts: {
  isHumanAi: boolean;
  styleName: string;
  mainChar?: PlanningCharacter;
  supportingChars: PlanningCharacter[];
  allowRandomFiguran: boolean;
  figuranNotes: string;
  frames: string[];
}): string {
  const { isHumanAi, styleName, mainChar, supportingChars, allowRandomFiguran, figuranNotes, frames } = opts;
  const f1 = frames[0] || "Host membuka dengan ekspresi kaget dan penasaran ke kamera.";
  const f2 = frames[1] || "Host memperlihatkan masalah utama yang relate dengan penonton.";
  const f3 = frames[2] || "Host menjelaskan solusi praktis atau plot twist penting.";
  const f4 = frames[3] || "Host tersenyum hangat sambil menunjuk kolom komentar untuk CTA.";

  const castDesc = [
    mainChar
      ? `Main Character (${mainChar.name} — ${mainChar.role}): ${mainChar.visualSignature}.`
      : "Keep the main presenter face, hair, skin tone, outfit and accessories identical in every shot.",
    supportingChars.length > 0
      ? `Supporting Cast: ${supportingChars.map((c) => `${c.name} (${c.visualSignature})`).join("; ")}.`
      : "",
    allowRandomFiguran
      ? `Supporting Figuran (Random Extra): Include natural Indonesian background/supporting extra when needed (${figuranNotes}).`
      : "",
  ]
    .filter(Boolean)
    .join(" ");

  const visualModeLine = isHumanAi
    ? "STORYBOARD — 4 frames in 1 reference image, 9:16 vertical, photorealistic, 4K.\n\nLENS & LIGHT: 35mm, eye-level, soft natural light, shallow depth of field. Natural skin texture with visible pores, do not over-smooth, do not plastic-skin. REALISM: must read as a real photograph of an actual person, NOT a 3D render, NOT an illustration, NOT a glossy AI look."
    : `STORYBOARD — 4 frames in 1 reference image, 9:16 vertical, consistent "${styleName}" studio visual style, crisp 4K.\n\nVISUAL CONSISTENCY: Keep character proportions, palette, lighting, and world aesthetic 100% consistent across all 4 frames.`;

  return `${visualModeLine}

PRESENTER & CAST — ${castDesc}

LOCATION — Keep one cohesive setting matching the character reference.

MOOD — Natural, warm, engaging, and believable. No exaggerated fake claims. No text, captions, or watermark baked into the image.

FRAME 1 (HOOK): ${f1}
FRAME 2 (PROBLEM): ${f2}
FRAME 3 (RTB / SOLUTION): ${f3}
FRAME 4 (CTA + TAGLINE): ${f4}

Arrange as a clean 4-panel storyboard (2x2 grid or vertical strip). Leave clean top/bottom empty space for text overlays added in editing.`;
}

/**
 * Deterministically assembles the exact Google Flow / Veo / Remotion Video Prompt
 * with Camera Timing (0-10s..30-40s), Full Indonesian Dialogue Script, and Text Overlays!
 */
function buildVideoPrompt(opts: {
  isHumanAi: boolean;
  styleName: string;
  mainChar?: PlanningCharacter;
  supportingChars: PlanningCharacter[];
  allowRandomFiguran: boolean;
  produkTopik: string;
  cameraTiming: string[];
  dialogueLines: Array<{ speaker?: string; action?: string; text?: string }>;
  textOverlays: string[];
}): string {
  const {
    isHumanAi,
    styleName,
    mainChar,
    supportingChars,
    allowRandomFiguran,
    produkTopik,
    cameraTiming,
    dialogueLines,
    textOverlays,
  } = opts;

  const t1 = cameraTiming[0] || "Host membuka adegan dengan hook ekspresif ke kamera.";
  const t2 = cameraTiming[1] || "Close-up momen masalah / ketegangan utama.";
  const t3 = cameraTiming[2] || "Host menunjukkan solusi / fakta tak terduga dengan gestur jelas.";
  const t4 = cameraTiming[3] || "Host tersenyum ke kamera dan mengajak penonton berkomentar / follow.";

  const o1 = textOverlays[0] || produkTopik;
  const o2 = textOverlays[1] || "Masalah yang sering kejadian...";
  const o3 = textOverlays[2] || "Ini solusinya!";
  const o4 = textOverlays[3] || "Kamu pernah ngalamin juga?";

  const scriptBlock =
    dialogueLines.length > 0
      ? dialogueLines
          .map((d) => {
            const spk = d.speaker || mainChar?.name || "Host";
            const act = d.action ? ` (${d.action})` : "";
            return `${spk}${act}: "${(d.text || "").trim()}"`;
          })
          .join("\n")
      : `${mainChar?.name || "Host"}: "Pernah ngalamin masalah soal ${produkTopik}? Ini rahasia simpel yang wajib kamu tahu sekarang juga."`;

  const wordCount = scriptBlock.split(/\s+/).filter(Boolean).length;
  const castLine = [
    mainChar ? `Main: ${mainChar.name} (${mainChar.visualSignature})` : "Main: Host Utama",
    supportingChars.length > 0
      ? `Cast: ${supportingChars.map((c) => c.name).join(", ")}`
      : "",
    allowRandomFiguran ? "+ Random Figuran Actor" : "",
  ]
    .filter(Boolean)
    .join(" | ");

  const styleHeader = isHumanAi
    ? "VIDEO PROMPT — Google Flow / Veo | ~40 seconds total | 9:16 | Realistic"
    : `VIDEO PROMPT — Google Flow / Veo / Remotion | ~40 seconds total | 9:16 | Style: ${styleName}`;

  const cameraDesc = isHumanAi
    ? "CAMERA: 35mm, eye-level, gentle handheld or slow slider movement. 9:16 vertical, 4K. Keep natural human micro-movements: slight head sway, natural blinking."
    : `CAMERA: Dynamic 9:16 vertical framing with smooth push-in & punchy beat cuts matching "${styleName}".`;

  return `${styleHeader}

PRESENTER & CAST — ${castLine}

${cameraDesc}

VOICE: Natural, warm, conversational Jakarta Indonesian voice matching the presenter's personality, unhurried pace with natural breathing pauses, never robotic and never English-accented.

CAMERA TIMING (one continuous flow, smooth transitions):
0-10s   ${t1}
10-20s  ${t2}
20-30s  ${t3}
30-40s  ${t4}

MANDATORY: Clearly mention "${produkTopik}" in the dialogue.

SCRIPT (~${wordCount} words, continuous natural flow, no awkward silent gaps):
${scriptBlock}

TEXT OVERLAY (added in editing, NOT burned by video AI):
0-10s   -> "${o1}"
10-20s  -> "${o2}"
20-30s  -> "${o3}"
30-40s  -> "${o4}"

No burned-in subtitles. No watermark. Keep energy consistent until final frame.`;
}

/**
 * POST /api/planning/content-plan
 * Pulls Ide & Berita Pool + Main Character & Cast + Random Figuran ->
 * Auto-creates the complete 11-column Production Content Plan Sheet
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
        "pelanggan toko online, kurir ekspedisi, admin gudang, bos kantor"
    );

    const videoMode = bk.videoFormatMode || "motion-graphic";
    const styleName = bk.stylePreset || "pixar-3d-story";
    const isHumanAi = videoMode === "human-ai";
    const targetCount = chosenTopics.length > 0 ? chosenTopics.length : count;

    const topicsBlock =
      chosenTopics.length > 0
        ? chosenTopics
            .map(
              (t, i) =>
                `${i + 1}. [id=${t.id}] Title: ${t.title} | Hook: ${t.hookIdea} | Facts: ${t.factSummary || "-"}`
            )
            .join("\n")
        : `Generate ${targetCount} viral Indonesian content concepts strictly matching the Account Brief & Niche.`;

    const castSummary = [
      mainChar
        ? `MAIN CHARACTER: ${mainChar.name} (${mainChar.role}, ${mainChar.personality})`
        : "MAIN CHARACTER: Host Utama Indonesia",
      supportingChars.length > 0
        ? `SUPPORTING CAST: ${supportingChars.map((c) => `${c.name} (${c.role}, ${c.personality})`).join("; ")}`
        : "",
      allowRandomFiguran
        ? `RANDOM FIGURAN ENABLED: Include 1 relatable random extra (${figuranNotes}) in dialogue/action when natural.`
        : "",
    ]
      .filter(Boolean)
      .join("\n");

    const system = `You are a Head of Content Production creating 1 structured Indonesian content plan.
STRICT JSON RULES:
- Return ONLY valid JSON (no markdown fences, no commentary).
- NEVER put double quotes (") inside string values; use single quotes (') instead.
- Write natural conversational Bahasa Indonesia. Money ALWAYS uses Rp + comma thousands (e.g. Rp500,000), dates DD/MM/YYYY.`;

    const itemsToBuild: Array<{ id?: string; title: string; hookIdea: string; factSummary: string }> =
      chosenTopics.length > 0
        ? chosenTopics.map((t) => ({
            id: t.id,
            title: t.title,
            hookIdea: t.hookIdea || "",
            factSummary: t.factSummary || "",
          }))
        : Array.from({ length: targetCount }, (_, i) => ({
            id: undefined,
            title: `Ide Viral #${i + 1} untuk ${client.name}`,
            hookIdea: "",
            factSummary: bk.accountBrief?.brief || client.niche,
          }));

    try {
      const results = await Promise.all(
        itemsToBuild.map(async (topicItem, idx) => {
          const singlePrompt = `Workspace: ${client.name} (${client.handle}) | Niche: ${client.niche}
Account Brief: ${bk.accountBrief?.brief || client.niche}
Goal (Step 0): ${bp.goal.targetValue.toLocaleString("en-US")} ${bp.meta.label} (${bp.strategyMode})
Format Preference: ${formatPref === "auto" ? (videoMode === "cartoon-conversation" ? "REELS · Dialog 2 Karakter" : "REELS · Storytelling / POV Komedi") : formatPref}
${refSourceNote ? `RE-ENGINE REFERENCE:\n${refSourceNote}\n` : ""}${castSummary}

TARGET TOPIC (#${idx + 1}):
Title: ${topicItem.title}
${topicItem.hookIdea ? `Hook Idea: ${topicItem.hookIdea}\n` : ""}${topicItem.factSummary ? `Facts: ${topicItem.factSummary}\n` : ""}
Return ONLY valid JSON for THIS 1 content plan:
{"format":"REELS · Storytelling","judul":"max 55 chars","hook":"1-sentence 3s hook","problemPain":"1-2 sentence problem","solutionRtb":"1-2 sentence solution or payoff","cta":"1-sentence CTA","produkTopik":"core topic/product","frames":["FRAME 1 HOOK visual","FRAME 2 PROBLEM visual","FRAME 3 SOLUTION visual","FRAME 4 CTA visual"],"cameraTiming":["0-10s shot","10-20s shot","20-30s shot","30-40s shot"],"dialogueLines":[{"speaker":"${mainChar?.name || "Host"}","action":"gesture","text":"natural Indonesian line ~20 words"},{"speaker":"${supportingChars[0]?.name || mainChar?.name || "Host"}","action":"gesture","text":"natural Indonesian line ~20 words"},{"speaker":"${mainChar?.name || "Host"}","action":"gesture","text":"natural Indonesian line ~20 words"},{"speaker":"${mainChar?.name || "Host"}","action":"gesture","text":"natural Indonesian line ~20 words"}],"textOverlays":["max 6 words","max 6 words","max 6 words","max 6 words"],"captionHashtags":"caption\\n\\n#Hashtag1 #Hashtag2 #Hashtag3"}`;

          const { text, model, usage } = await createClaudeText({
            system,
            userPrompt: singlePrompt,
            maxTokens: 1600,
            timeoutMs: 35_000,
            preferFast: true,
          });
          const raw = parseClaudeJson<StructuredPlanDraft>(text);
          return { raw, model, usage, sourceTopicId: topicItem.id };
        })
      );

      let totalIn = 0;
      let totalOut = 0;
      let totalCostUsd = 0;
      let totalCostIdr = 0;
      let usedModel = results[0]?.model || "claude-haiku-4-5";
      for (const r of results) {
        totalIn += r.usage.inputTokens;
        totalOut += r.usage.outputTokens;
        totalCostUsd += r.usage.costUsd;
        totalCostIdr += r.usage.costIdr;
        usedModel = r.model;
      }
      const totalUsage = {
        inputTokens: totalIn,
        outputTokens: totalOut,
        totalTokens: totalIn + totalOut,
        costUsd: Number(totalCostUsd.toFixed(6)),
        costIdr: totalCostIdr,
      };
      await recordClientAiUsage(client.id, "content_plan_sheet", usedModel, totalUsage);

      const prevSheet = Array.isArray(bk.contentPlanSheet) ? bk.contentPlanSheet : [];
      const nowIso = new Date().toISOString();

      const castNames = [
        ...(mainChar ? [mainChar.name] : []),
        ...supportingChars.map((c) => c.name),
        ...(allowRandomFiguran ? ["Random Figuran"] : []),
      ];

      const created: ContentPlanSheetItem[] = results.map(({ raw, sourceTopicId }, idx) => {
        const produkTopik = String(raw.produkTopik || client.niche).trim();
        const frames = Array.isArray(raw.frames) ? raw.frames.map(String) : [];
        const cameraTiming = Array.isArray(raw.cameraTiming) ? raw.cameraTiming.map(String) : [];
        const dialogueLines = Array.isArray(raw.dialogueLines) ? raw.dialogueLines : [];
        const textOverlays = Array.isArray(raw.textOverlays) ? raw.textOverlays.map(String) : [];

        return {
          id: `cp-${Date.now()}-${idx}`,
          no: idx + 1,
          format: String(raw.format || "REELS · Storytelling").trim(),
          judul: String(raw.judul || "Konten Baru").trim(),
          hook: String(raw.hook || "").trim(),
          problemPain: String(raw.problemPain || "").trim(),
          solutionRtb: String(raw.solutionRtb || "").trim(),
          cta: String(raw.cta || "").trim(),
          produkTopik,
          promptImage: buildImageStoryboardPrompt({
            isHumanAi,
            styleName,
            mainChar,
            supportingChars,
            allowRandomFiguran,
            figuranNotes,
            frames,
          }),
          promptVideo: buildVideoPrompt({
            isHumanAi,
            styleName,
            mainChar,
            supportingChars,
            allowRandomFiguran,
            produkTopik,
            cameraTiming,
            dialogueLines,
            textOverlays,
          }),
          captionHashtags: String(raw.captionHashtags || "").trim(),
          mainCharacterName: mainChar?.name || "Host Utama",
          castNames,
          usesRandomFiguran: allowRandomFiguran,
          sourceTopicId: sourceTopicId || (raw.sourceTopicId ? String(raw.sourceTopicId) : undefined),
          sourceRefNote: refSourceNote || undefined,
          status: "planned",
          createdAt: nowIso,
        };
      });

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
        model: usedModel,
        usage: totalUsage,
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
