// Only stable codes and fixed descriptions cross the service boundary. Never forward provider bodies.
const failures = {
  AI_CONFIG: "AI is not configured on this server.",
  AI_CREDENTIAL: "The AI provider rejected the server credential. Contact support.",
  AI_CREDIT: "AI credits are exhausted. The account administrator needs to add credits.",
  AI_DENIED: "The provider does not permit this AI request.",
  AI_MODEL:
    "The selected AI model is unavailable. Ask the administrator to check its configuration.",
  AI_INPUT: "The AI provider rejected this request. Check the format or shorten your response.",
  AI_SIZE: "The AI request is too large. Shorten it before submitting.",
  AI_TIMEOUT: "The AI provider timed out. Your work has not been cleared.",
  AI_RATE: "The AI provider is busy. Wait before trying again.",
  AI_NETWORK: "The learning server could not reach the AI provider.",
  AI_GATEWAY: "The AI gateway returned an invalid response.",
  AI_BUSY: "The AI provider is temporarily unavailable.",
  AI_EMPTY: "The AI returned no usable response.",
  AI_FORMAT: "The AI response was incomplete or in the wrong format. No assessment was saved.",
} as const;
export class ProviderError extends Error {
  code: keyof typeof failures;
  status: number;
  retryAfter?: number;
  constructor(code: keyof typeof failures, status = 503, retryAfter?: number) {
    super(failures[code]);
    this.code = code;
    this.status = status;
    this.retryAfter = retryAfter;
  }
}
export function providerFailure(status: number, delay?: number) {
  switch (status) {
    case 401:
      return new ProviderError("AI_CREDENTIAL");
    case 402:
      return new ProviderError("AI_CREDIT");
    case 403:
    case 451:
      return new ProviderError("AI_DENIED", 403);
    case 404:
      return new ProviderError("AI_MODEL");
    case 408:
    case 504:
      return new ProviderError("AI_TIMEOUT", 504);
    case 413:
      return new ProviderError("AI_SIZE", 413);
    case 429:
      return new ProviderError("AI_RATE", 429, delay);
    case 502:
      return new ProviderError("AI_GATEWAY", 502);
    default:
      return status >= 500
        ? new ProviderError("AI_BUSY", 503, delay)
        : new ProviderError("AI_INPUT", 400);
  }
}
function retryDelay(value: string | null) {
  if (!value) return;
  const seconds = /^\d+$/.test(value)
    ? Number(value)
    : Math.ceil((Date.parse(value) - Date.now()) / 1000);
  if (Number.isFinite(seconds)) return Math.max(0, seconds);
}
export async function completion(
  key: string | undefined,
  model: unknown,
  system: string,
  user: string,
  maxTokens: number,
  structured = false,
) {
  if (!key?.trim()) throw new ProviderError("AI_CONFIG");
  if (typeof model !== "string" || !model.trim()) throw new ProviderError("AI_MODEL");
  const body = JSON.stringify({
    model,
    stream: false,
    max_tokens: maxTokens,
    ...(structured && model === "openai/gpt-4o-mini"
      ? { response_format: { type: "json_object" } }
      : {}),
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
  });
  const deadline = Date.now() + 43000;
  for (let attempt = 0; ; attempt++) {
    const signal = AbortSignal.timeout(Math.max(1, deadline - Date.now()));
    try {
      const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${key.trim()}`, "Content-Type": "application/json" },
        body,
        signal,
      });
      const data = await response.json().catch(() => null);
      if (signal.aborted) throw new ProviderError("AI_TIMEOUT", 504);
      if (!response.ok || data?.error) {
        const status = response.ok ? Number(data.error.code) || 502 : response.status;
        const retry = retryDelay(response.headers.get("retry-after"));
        const delay = Math.max(400 * 2 ** attempt, (retry ?? 0) * 1000);
        // Only replay explicit transient rejections, not ambiguous timeouts or completed generations.
        if (
          !response.ok &&
          [429, 500, 502, 503].includes(status) &&
          attempt < 2 &&
          delay <= 3000 &&
          Date.now() + delay + 4000 < deadline
        ) {
          await new Promise((resolve) => setTimeout(resolve, delay));
          continue;
        }
        throw providerFailure(status, retry);
      }
      if (!data) throw new ProviderError("AI_GATEWAY", 502);
      const choice = data.choices?.[0];
      const text = choice?.message?.content;
      if (choice?.finish_reason === "content_filter") throw new ProviderError("AI_DENIED", 403);
      if (choice?.finish_reason && choice.finish_reason !== "stop")
        throw new ProviderError("AI_FORMAT", 502);
      if (typeof text !== "string" || !text.trim()) throw new ProviderError("AI_EMPTY", 502);
      return text.trim();
    } catch (error) {
      if (error instanceof ProviderError) throw error;
      throw new ProviderError(
        signal.aborted ? "AI_TIMEOUT" : "AI_NETWORK",
        signal.aborted ? 504 : 502,
      );
    }
  }
}
export function assessment(text: string) {
  try {
    const result = JSON.parse(text.trim().replace(/^```(?:json)?\s*|\s*```$/gi, ""));
    if (typeof result?.feedback === "string" && result.feedback.trim()) return result;
  } catch {
    /* Do not log learner content. */
  }
  throw new ProviderError("AI_FORMAT", 502);
}
