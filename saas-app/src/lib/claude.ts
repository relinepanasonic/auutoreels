import Anthropic from "@anthropic-ai/sdk";

let cachedModelId: string | null = null;

/**
 * Resolves an active Claude Sonnet model automatically so the app never breaks
 * when Anthropic retires older model aliases.
 */
async function resolveClaudeModel(anthropic: Anthropic): Promise<string> {
  if (process.env.ANTHROPIC_MODEL) return process.env.ANTHROPIC_MODEL;
  if (cachedModelId) return cachedModelId;

  try {
    const list = await anthropic.models.list({ limit: 50 });
    const ids = (list.data || []).map((m) => m.id);
    const preferred =
      ids.find((id) => /^claude-sonnet-5/i.test(id)) ||
      ids.find((id) => /^claude-sonnet-4-6/i.test(id)) ||
      ids.find((id) => /sonnet/i.test(id)) ||
      ids.find((id) => /claude/i.test(id));
    if (preferred) {
      cachedModelId = preferred;
      return preferred;
    }
  } catch {
    // Fallback to known active alias if models.list fails
  }

  return "claude-sonnet-4-6";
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
  const primaryModel = await resolveClaudeModel(anthropic);
  const fallbacks = Array.from(
    new Set([primaryModel, "claude-sonnet-4-6", "claude-sonnet-5-5", "claude-sonnet-5"])
  );

  let lastErr: unknown = null;
  for (const model of fallbacks) {
    try {
      const msg = await anthropic.messages.create({
        model,
        max_tokens: opts.maxTokens || 4096,
        ...(opts.system ? { system: opts.system } : {}),
        messages: [{ role: "user", content: opts.userPrompt }],
      });
      cachedModelId = model;
      const tb = msg.content.find((c) => c.type === "text");
      if (!tb || tb.type !== "text") {
        throw new Error("Claude returned an empty response.");
      }
      return { text: tb.text, model };
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      if (!msg.includes("not_found_error") && !msg.includes("404")) {
        throw err;
      }
      // Retry next active model alias on 404 retirement
      cachedModelId = null;
    }
  }

  throw lastErr instanceof Error ? lastErr : new Error(String(lastErr));
}
