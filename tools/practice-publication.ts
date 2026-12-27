// Build-only: never send answer keys or transcripts to the discovery page.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { audit, grade } from "../src/reading/grade.ts";
import { library } from "../src/reading/paper.ts";
import { hashes } from "../src/audioTracks.ts";
import { issues, sections, correct } from "../supabase/functions/server/exam/engine.ts";
import { reason } from "../supabase/functions/server/exam/reasons.ts";

export function publication() {
  const errors = [...audit(), ...issues()];
  const solutions = grade(Array(40).fill(""));
  const marks = grade(solutions.map((s) => s.key));
  for (const set of library) {
    if (
      set.parts.join() !== "0,13,26,40" ||
      set.questions.length !== 40 ||
      set.questions.some((q, i) => q.id !== marks[i]?.id || !marks[i]?.correct)
    )
      errors.push(`Incomplete — Not Ready for Practice: ${set.id}`);
  }
  const listening = [sections("Listening", true)];
  for (const module of ["Listening", "Reading"] as const) {
    for (const academic of [true, false]) {
      sections(module, academic)
        .flatMap((part) => part.items)
        .forEach((q, i) => {
          if (
            !reason(module, academic, i + 1)?.trim() ||
            !correct(q, q.count === 1 ? q.keys[0] : q.keys.join("|"))
          )
            errors.push(`${module}: check question ${i + 1}`);
        });
    }
  }
  if (hashes.length !== 4 || new Set(hashes).size !== 4) errors.push("Missing or duplicate audio");
  hashes.forEach((hash, i) => {
    const bytes = readFileSync(`public/river-${i}.mp3`);
    if (createHash("sha256").update(bytes).digest("hex") !== hash)
      errors.push(`Recording ${i + 1} does not match the approved file`);
  });
  if (errors.length) throw Error(`Under Review: ${errors.join("; ")}`);
  return { reading: library.length, listening: listening.length };
}
