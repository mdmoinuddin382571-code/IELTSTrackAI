import { get } from "./storage.ts";
import { ProviderError } from "./provider.ts";

export async function configuredModel() {
  const model =
    (await get("model")) || Deno.env.get("OPENROUTER_MODEL")?.trim() || "openai/gpt-4o-mini";
  if (typeof model !== "string" || !/^[-\w.]+\/[-\w.:]+$/.test(model))
    throw new ProviderError("AI_MODEL");
  return model;
}
