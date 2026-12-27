import {catalog} from "../src/topics/catalog";
import { topics, parseTopic } from "../src/topics/model";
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
  for(const values of [catalog.map(t=>t[0]),catalog.map(t=>t[1]),catalog.map(t=>`${t[2]}:${t[3]}`)])if(new Set(values).size!==values.length)errors.push('Duplicate topic ID, title or route');
  for(const row of catalog) if(!readFileSync(`public/topics/${row[4]}.webp`).length)errors.push('Missing topic artwork');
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
  const recordings = new Set<string>();
  const added = topics.map(([id], index) => {
    const paper = parseTopic(index, readFileSync(`src/topics/${id}.txt`, "utf8"));
    if (paper.audio) {
      const manifest = JSON.parse(readFileSync(`src/topics/${id}.manifest.json`, "utf8"));
      const times = JSON.parse(readFileSync(`src/topics/${id}.json`, "utf8"));
      if (
        times.length !== 40 ||
        times.some(
          (t: number, i: number) =>
            !Number.isInteger(t) || (i % 10 === 0 ? t !== 0 : t <= times[i - 1]),
        )
      )
        errors.push(id + " timing");
      for (let j = 0; j < 4; j++) {
        const data = readFileSync(`public/practice/${id}-${j}.mp3`);
        const hash = createHash("sha256").update(data).digest("hex");
        const script = paper.paragraphs
          .slice(j * 10, j * 10 + 10)
          .map((line) => line.replace("\n", "/"))
          .join("\n");
        if (
          manifest[j]?.audio !== hash ||
          manifest[j]?.script !== createHash("sha256").update(script).digest("hex")
        )
          errors.push(id + " stale recording " + j);
        if (recordings.has(hash) || data.length < 300000) errors.push(id + " audio");
        recordings.add(hash);
      }
    }
    return paper;
  });
  if (errors.length) throw Error(`Under Review: ${errors.join("; ")}`);
  return {
    sheets: added.map(({ id, title, questions, audio, paragraphs, parts, levels }) => ({
      id,
      title,
      questions,
      audio,
      paragraphs: audio ? [] : paragraphs,
      parts,
      levels,
    })),
    reading: library.length + added.filter((x) => !x.audio).length,
    listening: listening.length + added.filter((x) => x.audio).length,
  };
}
