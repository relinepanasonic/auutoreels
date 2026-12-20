import Anthropic from "@anthropic-ai/sdk";

let cachedModelId: string | null = null;

/**
 * Fast, reliable Claude caller:
 * - Calls claude-sonnet-4-6 directly first (thinking OFF by default = ~6-12s!)
 * - Only queries models.list() if a 404 retirement happens, then caches the active model.
 */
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
}): Promise<{ text: string; model: string; durationMs: number }> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error("ANTHROPIC_API_KEY is not configured in Vercel Environment Variables.");
  }

  const anthropic = new Anthropic({ apiKey, timeout: 45_000 });

  const initialCandidates = Array.from(
    new Set(
      [
        process.env.ANTHROPIC_MODEL,
        cachedModelId,
        "claude-sonnet-4-6",
        "claude-haiku-4-5",
      ].filter(Boolean) as string[]
    )
  );

  const tried = new Set<string>();
  const queue = [...initialCandidates];
  let discovered = false;
  let lastErr: unknown = null;

  while (queue.length > 0 && tried.size < 5) {
    const model = queue.shift()!;
    if (tried.has(model)) continue;
    tried.add(model);

    const t0 = Date.now();
    try {
      const msg = await anthropic.messages.create({
        model,
        max_tokens: opts.maxTokens || 3500,
        ...(opts.system ? { system: opts.system } : {}),
        messages: [{ role: "user", content: opts.userPrompt }],
      });

      const textParts = (msg.content || [])
        .filter((c) => c.type === "text")
        .map((c) => (c.type === "text" ? c.text : ""))
        .join("\n")
        .trim();

      const durationMs = Date.now() - t0;
      if (!textParts) {
        const types = (msg.content || []).map((c) => c.type).join(",") || "none";
        lastErr = new Error(
          `Model ${model} returned empty text (stop=${msg.stop_reason}, blocks=${types})`
        );
        cachedModelId = null;
        continue;
      }

      cachedModelId = model;
      console.log(`[claude] OK model=${model} ms=${durationMs} chars=${textParts.length}`);
      return { text: textParts, model, durationMs };
    } catch (err) {
      lastErr = err;
      const errMsg = err instanceof Error ? err.message : String(err);
      console.error(`[claude] FAIL model=${model} ms=${Date.now() - t0}: ${errMsg}`);
      if (!errMsg.includes("not_found_error") && !errMsg.includes("404")) {
        throw err;
      }
      cachedModelId = null;
      if (!discovered) {
        discovered = true;
        try {
          const list = await anthropic.models.list({ limit: 50 });
          const ids = (list.data || []).map((m) => m.id);
          for (const id of ids) {
            if (/sonnet|haiku/i.test(id) && !tried.has(id)) queue.push(id);
          }
        } catch {
          // ignore list error
        }
      }
    }
  }

  throw lastErr instanceof Error ? lastErr : new Error(String(lastErr));
}
