import Anthropic from "@anthropic-ai/sdk";

let cachedModelId: string | null = null;

/**
 * Resolves an active Claude model automatically so the app never breaks
 * when Anthropic retires older model aliases.
 */
async function resolveClaudeModels(anthropic: Anthropic): Promise<string[]> {
  if (process.env.ANTHROPIC_MODEL) {
    return [process.env.ANTHROPIC_MODEL];
  }

  const ordered: string[] = [];
  if (cachedModelId) ordered.push(cachedModelId);

  try {
    const list = await anthropic.models.list({ limit: 50 });
    const ids = (list.data || []).map((m) => m.id);
    const sonnet46 = ids.find((id) => /^claude-sonnet-4-6/i.test(id));
    const otherSonnet = ids.filter((id) => /sonnet/i.test(id) && id !== sonnet46);
    const haiku = ids.filter((id) => /haiku/i.test(id));
    const rest = ids.filter((id) => /claude/i.test(id));
    if (sonnet46) ordered.push(sonnet46);
    ordered.push(...otherSonnet, ...haiku, ...rest);
  } catch {
    // Fallback list below
  }

  ordered.push("claude-sonnet-4-6", "claude-haiku-4-5", "claude-sonnet-5-5", "claude-sonnet-5");
  return Array.from(new Set(ordered));
}

export function parseClaudeJson<T = Record<string, unknown>>(raw: string): T {
  const cleaned = raw
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();

  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1)) as T;
    }
    throw new Error(`Claude output was not valid JSON: ${cleaned.slice(0, 140)}`);
  }
}

export async function createClaudeText(opts: {
  system?: string;
  userPrompt: string;
  maxTokens?: number;
}): Promise<{ text: string; model: string }> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error("ANTHROPIC_API_KEY is not configured in Vercel Environment Variables.");
  }

  const anthropic = new Anthropic({ apiKey });
  const candidates = await resolveClaudeModels(anthropic);

  let lastErr: unknown = null;
  for (const model of candidates.slice(0, 5)) {
    try {
      const msg = await anthropic.messages.create({
        model,
        max_tokens: opts.maxTokens || 8192,
        ...(opts.system ? { system: opts.system } : {}),
        messages: [{ role: "user", content: opts.userPrompt }],
      });

      const textParts = (msg.content || [])
        .filter((c) => c.type === "text")
        .map((c) => (c.type === "text" ? c.text : ""))
        .join("\n")
        .trim();

      if (!textParts) {
        const types = (msg.content || []).map((c) => c.type).join(",") || "none";
        lastErr = new Error(
          `Model ${model} returned empty text (stop=${msg.stop_reason}, blocks=${types})`
        );
        cachedModelId = null;
        continue;
      }

      cachedModelId = model;
      return { text: textParts, model };
    } catch (err) {
      lastErr = err;
      const errMsg = err instanceof Error ? err.message : String(err);
      if (!errMsg.includes("not_found_error") && !errMsg.includes("404")) {
        throw err;
      }
      cachedModelId = null;
    }
  }

  throw lastErr instanceof Error ? lastErr : new Error(String(lastErr));
}
