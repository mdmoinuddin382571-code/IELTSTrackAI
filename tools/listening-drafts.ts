// Operator-only. Keep drafts outside public/ and the client bundle. Never auto-publish.
import { validate } from "../supabase/functions/server/exam/engine.ts";
import type { Section } from "../supabase/functions/server/exam/bank.ts";
const stages = [
  "social conversation between two people",
  "social monologue",
  "academic discussion between two students",
  "academic lecture",
];
const kinds = [
  "Form completion",
  "Note completion",
  "Sentence completion",
  "Short answer",
  "Summary completion",
  "Multiple choice",
  "Choose two",
  "Matching",
  "Word bank",
  "Classification",
];
const text = (v: unknown): v is string => typeof v === "string" && !!v.trim();
export function checkPart(section: Section, part: number) {
  if (
    !text(section?.title) ||
    !text(section.text) ||
    !Array.isArray(section.items) ||
    section.items.length !== 10
  ) {
    const numbers = new Set(section?.items?.map((q) => (q as { number?: number })?.number));
    const missing = Array.from({ length: 10 }, (_, i) => part * 10 + i + 1).filter(
      (n) => !numbers.has(n),
    );
    throw Error(
      `Incomplete — Not Ready for Practice. Expected title, script and ten questions. Missing: ${missing.join(", ")}`,
    );
  }
  const lines = section.text.split("\n");
  if (section.text.trim().split(/\s+/).length < 400) throw Error("Script too short");
  if (part % 2 === 0 && !["A:", "B:"].every((prefix) => lines.some((l) => l.startsWith(prefix))))
    throw Error("Missing speaker labels");
  let previous = 0;
  for (const [i, item] of section.items.entries()) {
    const n = part * 10 + i + 1;
    if (
      !item ||
      !("number" in item) ||
      item.number !== n ||
      !("explanation" in item) ||
      !text(item.explanation) ||
      !text(item.prompt) ||
      !kinds.includes(item.kind) ||
      !Number.isInteger(item.ref) ||
      !lines[item.ref - 1] ||
      item.ref < previous ||
      ![item.options, item.keys].every((a) => Array.isArray(a) && a.every(text)) ||
      item.count !== (item.kind === "Choose two" ? 2 : 1)
    )
      throw Error(`Invalid fields at question ${n}`);
    if (
      item.kind === "Choose two"
        ? item.options.length !== 5
        : ["Multiple choice", "Matching", "Word bank", "Classification"].includes(item.kind)
          ? item.options.length < 3
          : item.options.length !== 0
    )
      throw Error(`Invalid choices at question ${n}`);
    previous = item.ref;
  }
  const errors = validate("Listening", [section]).filter((e) => !e.startsWith("Listening:"));
  if (errors.length) throw Error(errors.join("; "));
}
async function generate(topic: string, part: number, model: string, band: number) {
  const key = Deno.env.get("OPENROUTER_API_KEY");
  if (!key) throw Error("OPENROUTER_API_KEY is required for new drafts");
  const prompt = `Write original IELTS-style Listening practice for band ${band}. Theme: ${topic}. Part ${part + 1}: ${stages[part]}. Return JSON {title,text,items}. text: natural 500–650 word recording script with newline-separated turns or paragraphs. Dialogue lines begin A: or B:. items: exactly ten distinct questions, numbers ${part * 10 + 1}–${part * 10 + 10}, in script order, grouped by question type. Each item has number, kind (one of ${kinds.join(", ")}), prompt, options (string array), keys (array of accepted answers), count (1 except Choose two is 2), ref (one-based script line containing evidence), explanation (detailed justification). Use three or more options for Matching, Multiple choice, Classification and Word bank, exactly five for Choose two; keys are exact option strings. Other kinds have empty options and primary key verbatim from referenced line; include valid alternatives where appropriate. Maximum two words per written answer. Use exactly one ___ at the missing word position for completion and Word bank prompts, no markers for other types. Do not copy published material.`;
  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      max_tokens: 5000,
      response_format: { type: "json_object" },
      messages: [{ role: "user", content: prompt }],
    }),
    signal: AbortSignal.timeout(100000),
  });
  if (!response.ok)
    throw Error(`OpenRouter status ${response.status}. Resume with the same command.`);
  const data = await response.json();
  return { content: data.choices?.[0]?.message?.content, usage: data.usage };
}
if (import.meta.main) {
  const [id, topic, bandText = "7", model = "openai/gpt-4o-mini"] = Deno.args;
  const band = Number(bandText);
  if (!/^[a-z0-9-]{1,48}$/.test(id) || !topic || !(band >= 3 && band <= 9))
    throw Error("Supply slug, topic, target band and optional model");
  const dir = `.cache/listening/${id}`;
  await Deno.mkdir(dir, { recursive: true });
  const metadata = JSON.stringify({ id, topic, band, model, status: "draft" });
  try {
    await Deno.writeTextFile(`${dir}/manifest.json`, metadata, { createNew: true });
  } catch (e) {
    if (
      !(e instanceof Deno.errors.AlreadyExists) ||
      (await Deno.readTextFile(`${dir}/manifest.json`)) !== metadata
    )
      throw Error("Use a unique id or resume with the original settings.");
  }
  const parts: Section[] = [];
  for (const part of stages.keys()) {
    const path = `${dir}/part-${part + 1}.json`;
    let raw;
    try {
      raw = await Deno.readTextFile(path);
    } catch (e) {
      if (!(e instanceof Deno.errors.NotFound)) throw e;
      const result = await generate(topic, part, model, band);
      raw = result.content;
      await Deno.writeTextFile(
        `${dir}/usage.jsonl`,
        JSON.stringify({ part: part + 1, usage: result.usage }) + "\n",
        { append: true, create: true },
      );
      if (!text(raw)) throw Error("No model response");
      await Deno.writeTextFile(path, raw, { createNew: true });
    }
    try {
      const section = JSON.parse(raw);
      checkPart(section, part);
      parts.push(section);
    } catch (e) {
      throw Error(
        `${path}: ${e}. Correct this file or move it aside to regenerate. All other parts are retained.`,
      );
    }
  }
  const errors = validate("Listening", parts);
  if (errors.length) throw Error(errors.join("; "));
  console.log(
    `Draft ${id}: structure checked. Requires editorial review, audio production and alignment QA. Not published.`,
  );
}
