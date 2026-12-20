let cachedModelId: string | null = null;

/**
 * Pure native fetch caller for Anthropic Messages API.
 * Avoids legacy @anthropic-ai/sdk v0.39 node-fetch/url.parse hangs on Node 24/26
 * and enforces strict per-attempt AbortSignal timeouts with zero hidden retries.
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

async function listActiveClaudeModels(apiKey: string): Promise<string[]> {
  try {
    const res = await fetch("https://api.anthropic.com/v1/models?limit=50", {
      method: "GET",
      headers: {
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      signal: AbortSignal.timeout(8_000),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { data?: Array<{ id: string }> };
    return (data.data || []).map((m) => m.id);
  } catch {
    return [];
  }
}

export async function createClaudeText(opts: {
  system?: string;
  userPrompt: string;
  maxTokens?: number;
  timeoutMs?: number;
  preferFast?: boolean;
}): Promise<{ text: string; model: string; durationMs: number }> {
  const apiKey = (process.env.ANTHROPIC_API_KEY || "").trim();
  if (!apiKey) {
    throw new Error("ANTHROPIC_API_KEY is not configured in Vercel Environment Variables.");
  }

  const initialCandidates = Array.from(
    new Set(
      (opts.preferFast
        ? [process.env.ANTHROPIC_MODEL, "claude-haiku-4-5", "claude-sonnet-4-6"]
        : [process.env.ANTHROPIC_MODEL, cachedModelId, "claude-sonnet-4-6", "claude-haiku-4-5"]
      ).filter(Boolean) as string[]
    )
  );

  const tried = new Set<string>();
  const queue = [...initialCandidates];
  let discovered = false;
  let lastErr: Error | null = null;

  while (queue.length > 0 && tried.size < 4) {
    const model = queue.shift()!;
    if (tried.has(model)) continue;
    tried.add(model);

    const t0 = Date.now();
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model,
          max_tokens: opts.maxTokens || 2600,
          ...(opts.system ? { system: opts.system } : {}),
          messages: [{ role: "user", content: opts.userPrompt }],
        }),
        signal: AbortSignal.timeout(opts.timeoutMs || 55_000),
      });

      const durationMs = Date.now() - t0;
      const bodyText = await res.text();

      if (!res.ok) {
        console.error(`[claude] HTTP ${res.status} model=${model} ms=${durationMs}: ${bodyText.slice(0, 240)}`);
        lastErr = new Error(`Claude API ${res.status} (${model}): ${bodyText.slice(0, 220)}`);
        if (res.status === 404 || bodyText.includes("not_found_error")) {
          cachedModelId = null;
          if (!discovered) {
            discovered = true;
            const ids = await listActiveClaudeModels(apiKey);
            for (const id of ids) {
              if (/haiku|sonnet/i.test(id) && !tried.has(id)) queue.push(id);
            }
          }
          continue;
        }
        throw lastErr;
      }

      const data = JSON.parse(bodyText) as {
        stop_reason?: string;
        content?: Array<{ type: string; text?: string }>;
      };
      const textParts = (data.content || [])
        .filter((c) => c.type === "text" && c.text)
        .map((c) => c.text!)
        .join("\n")
        .trim();

      if (!textParts) {
        const types = (data.content || []).map((c) => c.type).join(",") || "none";
        lastErr = new Error(`Model ${model} returned empty text (stop=${data.stop_reason}, blocks=${types})`);
        cachedModelId = null;
        continue;
      }

      cachedModelId = model;
      console.log(`[claude] OK model=${model} ms=${durationMs} chars=${textParts.length}`);
      return { text: textParts, model, durationMs };
    } catch (err) {
      const durationMs = Date.now() - t0;
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`[claude] ERR model=${model} ms=${durationMs}: ${msg}`);
      lastErr = err instanceof Error ? err : new Error(msg);
      // If a heavier model timed out, try next faster model in queue (e.g. haiku)
      if (/timeout|abort/i.test(msg)) {
        cachedModelId = null;
        continue;
      }
      throw lastErr;
    }
  }

  throw lastErr || new Error("All Claude models failed.");
}
