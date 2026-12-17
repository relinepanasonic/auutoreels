import Anthropic from "@anthropic-ai/sdk";

export interface GenerateScriptInput {
  clientSlug: string;
  clientName: string;
  handle: string;
  niche: string;
  pillar: string;
  topic: string;
  episodeId: string;
  stylePreset?: string;
  styleNotes?: string;
  analyticsContext?: string;
}

const SYSTEM_PROMPT = `You are an elite Indonesian short-form vertical documentary scriptwriter & motion-graphics director for "Automation Cartoon Reels".
Return ONLY valid JSON matching the EpisodeSpec schema — no markdown fences, no commentary.

STRICT RETENTION RULES:
1. Hook (Beat 1, Scene 1) MUST be type "question" — a scroll-stopping curiosity-gap question in Bahasa Indonesia. NEVER show the host in Beat 1.
2. Visual pattern-interrupt every 3-4 seconds: every beat MUST have 2 to 5 distinct scenes from:
   "question" | "strike_list" | "checklist" | "icon_cards" | "map_route" | "kinetic_reveal" | "bar_chart" | "slang_pair" | "flow_circuit" | "metric_gauge" | "alert_stamp" | "prof_outro".
3. Final beat's last scene MUST be type "prof_outro" with startFrac ~0.58 and ctaText.
4. Target total duration: 60-85 seconds (~150-200 Indonesian words across 5 beats).
5. Pronunciation rules in "tts" field ONLY:
   - Write "Ce O De" instead of "COD" (keep "COD" in "display").
   - Write 4-digit years as spoken Indonesian words in "tts" (e.g. "dua ribu sembilan") and digits in "display" ("2009").
   - Avoid question marks at the end of "tts" (use periods) so neural TTS stays grounded; keep "?" in "display".`;

export async function generateEpisodeWithClaude(input: GenerateScriptInput) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error("ANTHROPIC_API_KEY is not configured.");
  }

  const anthropic = new Anthropic({ apiKey });

  const userPrompt = `Create an EpisodeSpec JSON for:
- Client: ${input.clientName} (${input.handle})
- Client Slug: ${input.clientSlug}
- Niche: ${input.niche}
- Content Pillar: ${input.pillar}
- Visual Concept Preset: ${input.stylePreset || "dark-studio"}
${input.styleNotes ? `- Custom Style & Character Notes: ${input.styleNotes}` : ""}
- Episode ID: ${input.episodeId}
- Topic: ${input.topic}
(For character-driven presets like stickman-lore, sketchbook-fable, or pixar-3d-story, also include an "imagePrompt" field on each scene describing the exact character pose, expression, and background for AI frame generation.)
${input.analyticsContext ? `\nANALYTICS FEEDBACK FROM PAST REELS (apply these winning patterns!):\n${input.analyticsContext}` : ""}

Return JSON with this exact top-level structure:
{
  "episodeId": "${input.episodeId}",
  "clientId": "${input.clientSlug}",
  "pillar": "${input.pillar}",
  "title": "...",
  "hookText": "short 1-line curiosity hook summary",
  "socialCaption": "engaging IG/TikTok caption with 5 relevant hashtags",
  "fps": 30,
  "beats": [ ... 5 beats, each with id, label, sfx, highlights[], sentences[{tts, display, pause}], scenes[{type, tone, ...}] ... ]
}`;

  const msg = await anthropic.messages.create({
    model: "claude-3-5-sonnet-latest",
    max_tokens: 4096,
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content: userPrompt }],
  });

  const textBlock = msg.content.find((c) => c.type === "text");
  if (!textBlock || textBlock.type !== "text") {
    throw new Error("Claude returned empty response.");
  }

  const cleaned = textBlock.text
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/, "");

  return JSON.parse(cleaned);
}
