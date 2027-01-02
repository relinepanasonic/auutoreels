import { createClaudeText, parseClaudeJson } from "@/lib/claude";
import {
  GrowthGoalConfig,
  PlanningCharacter,
  computeGrowthBlueprint,
} from "@/lib/studio-types";

export interface GenerateScriptInput {
  clientSlug: string;
  clientName: string;
  handle: string;
  niche: string;
  pillar: string;
  topic: string;
  episodeId: string;
  videoFormatMode?: "motion-graphic" | "cartoon-conversation" | "human-ai" | string;
  stylePreset?: string;
  styleNotes?: string;
  accountBrief?: string;
  characterPool?: PlanningCharacter[];
  sourceContext?: string;
  growthGoal?: Partial<GrowthGoalConfig>;
  analyticsContext?: string;
}

const SYSTEM_PROMPT = `You are an elite Indonesian short-form Reels scriptwriter for "Pabrik Sosmed".
Return ONLY compact, valid JSON (single-line or minimal whitespace, no markdown fences, no commentary).

HIGH-COMPLETION 18-25 SECOND DOPAMINE LOOP (4 beats total, STRICTLY 65-85 Indonesian words total so video stays 18-25s and hits >55% completion rate!):
- Beat 1 (id:"b1", dopaminePhase:"stakes"): Instant 3-second shock hook (real Rupiah number, contradiction, or burning pain). Scene 1 MUST be {"type":"question","tone":"gold","headline":"...","sub":"..."}. NEVER start with greetings or "Tahukah kamu". NEVER show host in Beat 1.
- Beat 2 (id:"b2", dopaminePhase:"head_fake"): Fast Plot Twist A->B — break viewer expectation immediately with a sharp contrast or hidden fact.
- Beat 3 (id:"b3", dopaminePhase:"proof"): Concrete Indonesian Rupiah number, checklist, or comparison bar chart worth SAVING.
- Beat 4 (id:"b4", dopaminePhase:"rehook"): Mandatory VIRAL TRIGGER CTA (explicitly ask viewer to SAVE the checklist/table OR COMMENT A vs B debate OR SHARE to a friend — NEVER generic "Follow saja"!). Last scene MUST be {"type":"prof_outro","startFrac":0.55,"ctaText":"..."}.

STRICT RULES:
- Exactly 2 ultra-punchy sentences per beat (max 10 words/sentence, total 65-85 words across all 4 beats!). Exactly 2 scenes per beat.
- 100% natural Jakarta spoken Bahasa Indonesia! NEVER echo English instructions, prompt tags, or outline labels (like "Animated timeline", "Documentary-style", "HOOK:", "BODY:") into hookText, title, or sentences!
- Allowed scene types: "question","strike_list","checklist","icon_cards","kinetic_reveal","bar_chart","metric_gauge","alert_stamp","prof_outro".
- Allowed sfx values ONLY: "whoosh","pop","alert_ping","cash_chime","stamp_slam","paper_slide","keyboard".
- Money in "display": ALWAYS "Rp" + comma thousands (e.g. "Rp500,000"). Dates: DD/MM/YYYY.
- In "tts": write "Ce O De" for COD, "U M K M" spaced, 4-digit years in Indonesian words, end with "." (never "?"). Keep digits/"COD"/"?" in "display".`;

export async function generateEpisodeWithClaude(input: GenerateScriptInput) {
  const bp = computeGrowthBlueprint(input.growthGoal || {});
  const isConversation = input.videoFormatMode === "cartoon-conversation";

  const modeInstruction = isConversation
    ? `FORMAT MODE: 2-PERSON CARTOON CONVERSATION (1 Human Character + 1 Cute Icon/Buddy like @canwebuildthis)!
- Write a punchy, witty, ultra-relatable 2-way dialogue between "speaker":"human" (Manusia / Tokoh Utama) and "speaker":"icon" (Ikon / Maskot / Suara Hati).
- Alternate "speaker":"human" and "speaker":"icon" across the sentences in every beat!
- Keep lines conversational, short, and punchy so 2 distinct Indonesian voices sound natural talking back and forth.
- Include "conversationMode": true at root of JSON and "speaker":"human" or "speaker":"icon" on EVERY sentence object.`
    : `FORMAT MODE: 1-WAY MOTION GRAPHIC EDUCATIONAL STORY (like @GarisPustaka / Prof 3D / Infografis)!
- 1 single clear narrator voice telling a gripping educational / business / life story with rich visual motion graphics (cards, charts, checklists, numbers).
- Include "conversationMode": false at root of JSON.`;

  const activeChars = (input.characterPool || []).filter((c) => c.active !== false);
  const charPoolBlock =
    activeChars.length > 0
      ? `CONSISTENT CHARACTER POOL (MUST reuse these exact recurring characters & personalities for channel consistency):\n${activeChars
          .map(
            (c) =>
              `- ${c.name} [role=${c.role}, voice=${c.voice}]: Visual=${c.visualSignature} | Personality=${c.personality}`
          )
          .join("\n")}\n`
      : "";

  const userPrompt = `Generate compact EpisodeSpec JSON:
Client: ${input.clientName} (${input.handle}) | Niche: ${input.niche} | Pillar: ${input.pillar}
${input.accountBrief ? `Account Editorial Brief: ${input.accountBrief}\n` : ""}Style: ${input.stylePreset || "dark-studio"}${input.styleNotes ? ` | Notes: ${input.styleNotes}` : ""}
${charPoolBlock}${modeInstruction}
Step 0 Goal: ${bp.goal.targetValue.toLocaleString("en-US")} ${bp.meta.label} (${bp.strategyMode})
Topic: ${input.topic}
${input.sourceContext ? `Verified News/History Facts: ${input.sourceContext}\n` : ""}${input.analyticsContext ? `Past Winners:\n${input.analyticsContext}\n` : ""}
Output ONLY valid JSON matching this exact compact shape:
{"episodeId":"${input.episodeId}","clientId":"${input.clientSlug}","conversationMode":${isConversation ? "true" : "false"},"pillar":"${input.pillar}","title":"...","hookText":"100% Indonesian spoken 3s hook","socialCaption":"Engaging Indonesian caption with Save/Comment question + 4 hashtags","fps":30,"beats":[{"id":"b1","label":"HOOK","dopaminePhase":"stakes","sfx":"whoosh","highlights":["word1"],"sentences":[{"speaker":"${isConversation ? "human" : "narrator"}","tts":"...","display":"...","pause":0.08},{"speaker":"${isConversation ? "icon" : "narrator"}","tts":"...","display":"...","pause":0.08}],"scenes":[{"type":"question","tone":"gold","headline":"...","sub":"..."},{"type":"kinetic_reveal","tone":"primary","headline":"...","sub":"..."}]}]}
Generate all 4 tight beats (b1..b4), STRICTLY 65-85 total Indonesian words (~20 seconds spoken). Keep total JSON under 1,900 tokens.`;

  const { text, model, usage } = await createClaudeText({
    system: SYSTEM_PROMPT,
    userPrompt,
    maxTokens: 2600,
    timeoutMs: 55_000,
  });

  const parsed = parseClaudeJson<{
    episodeId?: string;
    clientId?: string;
    pillar?: string;
    title?: string;
    hookText?: string;
    socialCaption?: string;
    fps?: number;
    beats?: unknown[];
  }>(text);

  return { ...parsed, _aiMeta: { model, usage } };
}
