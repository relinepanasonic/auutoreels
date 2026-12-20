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

MANDATORY DOPAMINE & ENGAGEMENT ENGINE (2 CORE THEORIES):
[THEORY 1 — THE 4-STEP DOPAMINE LOOP (UNCERTAINTY / BLACKJACK PRINCIPLE)]
Neuroscience proves dopamine spikes MOST when the outcome is UNCERTAIN. Every 5-beat script MUST follow this exact cascading loop:
- Beat 1 (dopaminePhase: "stakes"): STAKES FIRST — never start with a boring statement ("Saya mulai bisnis"). Include all 3 Stake ingredients in the first 3 seconds:
  (1) Someone to root for (relatable Indonesian UMKM / founder / worker)
  (2) Something personally relevant at risk (modal habis, toko terancam tutup, margin tergerus)
  (3) Ticking-clock urgency (e.g. "sisa 17 hari", "sebelum aturan baru minggu depan").
- Beat 2 (dopaminePhase: "big_question"): THE BIG QUESTION — open a sharp binary/curiosity uncertainty loop ("Berhasil tembus atau malah bangkrut?").
- Beat 3 & Beat 4 (dopaminePhase: "head_fake"): THE HEAD FAKE (ART OF CONTRAST A -> B) — lead the viewer to expect Outcome A, then SNAP sharply into unexpected Reality B! One surprising detail changes everything.
- Beat 5 (dopaminePhase: "rehook"): CASCADING RE-HOOK — resolve Loop 1 with a crisp payoff, then IMMEDIATELY deal the next card (Part 2 / Episode berikutnya cliffhanger) so viewers follow & binge.

[THEORY 2 — VISUAL DOPAMINE & MICRO-PROGRESS STORYTELLING]
- Tag EVERY beat with "dopaminePhase": "stakes" | "big_question" | "head_fake" | "rehook".
- Include at least ONE "Before -> After" contrast or "A vs B" twist reveal (using "strike_list", "metric_gauge", or "kinetic_reveal").
- Visual pattern-interrupt every 3-4 seconds: every beat MUST have 2 to 5 distinct scenes from:
  "question" | "strike_list" | "checklist" | "icon_cards" | "map_route" | "kinetic_reveal" | "bar_chart" | "slang_pair" | "flow_circuit" | "metric_gauge" | "alert_stamp" | "prof_outro".

STRICT PRODUCTION RULES:
1. Beat 1 Scene 1 MUST be type "question" (Stakes + Big Question hook). NEVER show the host in Beat 1.
2. Final beat's last scene MUST be type "prof_outro" with startFrac ~0.58 and ctaText (acting as the Re-Hook).
3. Target total duration: 55-80 seconds (~140-190 Indonesian words across 5 beats).
4. Formatting & pronunciation rules:
   - For any money/price in "display" or captions, ALWAYS use Indonesian Rupiah "Rp" with comma thousand separators (e.g. "Rp500,000", "Rp1,500,000" — NEVER "$" or "USD").
   - For any dates in "display", ALWAYS use Indonesian format DD/MM/YYYY (e.g. "20/12/2026").
   - In "tts" ONLY: write "Ce O De" instead of "COD" (keep "COD" in "display"), spell "U M K M" with spaces if needed, write 4-digit years as spoken Indonesian words (e.g. "dua ribu sembilan") while keeping digits in "display" ("2009"), and use periods instead of "?" at the end of "tts" so neural TTS stays grounded (keep "?" in "display").`;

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
    model: process.env.ANTHROPIC_MODEL || "claude-sonnet-4-5",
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
