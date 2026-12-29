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

const SYSTEM_PROMPT = `You are an Indonesian short-form Reels scriptwriter for "Automation Cartoon Reels".
Return ONLY compact, valid JSON (single-line or minimal whitespace, no markdown fences, no commentary).

4-STEP DOPAMINE LOOP (5 beats total, ~130-165 Indonesian words):
- Beat 1 (id:"b1", dopaminePhase:"stakes"): 3 Stakes in 3s (character to root for + risk + ticking-clock urgency). Scene 1 MUST be {"type":"question","tone":"gold","headline":"...","sub":"..."}. NEVER show host in Beat 1.
- Beat 2 (id:"b2", dopaminePhase:"big_question"): Open sharp uncertainty question.
- Beat 3 & 4 (id:"b3","b4", dopaminePhase:"head_fake"): Art of Contrast A->B — lead viewer to expect A, then snap to unexpected B.
- Beat 5 (id:"b5", dopaminePhase:"rehook"): Payoff + cascading Re-Hook CTA aligned with Step 0 Goal. Last scene MUST be {"type":"prof_outro","startFrac":0.58,"ctaText":"..."}.

COMPACTNESS & RULES:
- Exactly 2 sentences per beat (max 14 words/sentence). Exactly 2 scenes per beat.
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
{"episodeId":"${input.episodeId}","clientId":"${input.clientSlug}","conversationMode":${isConversation ? "true" : "false"},"pillar":"${input.pillar}","title":"...","hookText":"...","socialCaption":"... #UMKM","fps":30,"beats":[{"id":"b1","label":"STAKES","dopaminePhase":"stakes","sfx":"whoosh","highlights":["word1"],"sentences":[{"speaker":"${isConversation ? "human" : "narrator"}","tts":"...","display":"...","pause":0.1},{"speaker":"${isConversation ? "icon" : "narrator"}","tts":"...","display":"...","pause":0.1}],"scenes":[{"type":"question","tone":"gold","headline":"...","sub":"..."},{"type":"kinetic_reveal","tone":"primary","headline":"...","sub":"..."}]}]}
Generate all 5 beats (b1..b5). Keep total JSON under 2,200 tokens.`;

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
