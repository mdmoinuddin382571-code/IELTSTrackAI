import { validSlots } from "./gaps.ts";
import { reason } from "./reasons.ts";
import {
  academic,
  general,
  listening,
  originalListening,
  writing,
  speaking,
  table,
  type Section,
  type Item,
} from "./bank.ts";
export const minutes = { Listening: 30, Reading: 60, Writing: 60, Speaking: 13 };
export type Module = keyof typeof minutes;
const modules = Object.keys(minutes) as Module[];
export function sections(m: Module, academicTest: boolean, edition = 2) {
  return m === "Reading"
    ? academicTest
      ? academic
      : general
    : m === "Listening"
      ? edition === 1
        ? originalListening
        : listening
      : m === "Writing"
        ? writing(academicTest)
        : speaking;
}
const norm = (v: string) => v.trim().toLowerCase().replace(/\s+/g, " ");
export function validate(m: Module, parts: Section[]) {
  const errors: string[] = [],
    seen = new Set<string>();
  if (parts.length !== { Listening: 4, Reading: 3, Writing: 2, Speaking: 3 }[m])
    errors.push(`${m}: wrong section count`);
  const target = ["Reading", "Listening"].includes(m) ? 40 : m === "Writing" ? 2 : 3;
  if (parts.flatMap((p) => p.items).length !== target)
    errors.push(`${m}: expected ${target} questions`);
  for (const p of parts) {
    if (
      !p.text.trim() ||
      !p.title ||
      !p.items.length ||
      (m === "Listening" && p.items.length !== 10) ||
      (target < 4 && p.items.length !== 1)
    )
      errors.push("Invalid group: " + p.title);
    for (const q of p.items) {
      const text = p.text.split("\n")[q.ref - 1];
      const label = p.title + ": " + q.prompt;
      if (!text || !q.prompt.trim() || !q.kind || seen.has(norm(q.prompt))) errors.push(label);
      seen.add(norm(q.prompt));
      if (target < 4) continue;
      if (
        !validSlots(q.kind, q.prompt) ||
        !Number.isInteger(q.count) ||
        q.options.some((o) => !o.trim() || o.includes("|")) ||
        (q.options.length > 0 && q.options.length <= q.count) ||
        (!q.options.length && q.keys.some((k) => norm(k).split(" ").length > 2)) ||
        (q.count > q.options.length && q.count > 1) ||
        new Set(q.keys).size !== q.keys.length ||
        !q.keys.length ||
        q.keys.some((k) => !k.trim()) ||
        q.count < 1 ||
        (q.count > 1 && q.keys.length !== q.count) ||
        new Set(q.options).size !== q.options.length
      )
        errors.push(label);
      if (
        q.options.length
          ? q.keys.some((k) => !q.options.includes(k))
          : !text || !norm(text).includes(norm(q.keys[0]))
      )
        errors.push("Check evidence: " + label);
    }
  }
  return errors;
}
export function issues() {
  return [
    ...new Set(modules.flatMap((m) => [true, false].flatMap((a) => validate(m, sections(m, a))))),
  ];
}
export function band(m: Module, a: boolean, n: number) {
  // Approximate practice thresholds. Actual raw conversions vary between forms.
  const cut =
    m === "Listening"
      ? [4, 6, 8, 10, 13, 16, 18, 23, 26, 30, 32, 35, 37, 39]
      : a
        ? [4, 6, 8, 10, 13, 15, 19, 23, 27, 30, 33, 35, 37, 39]
        : [6, 9, 12, 15, 19, 23, 27, 30, 32, 34, 36, 37, 38, 40];
  return n < cut[0] ? null : 2 + cut.filter((t) => n >= t).length / 2;
}
export function correct(q: Item, v: string) {
  return q.count === 1
    ? q.keys.some((k) => norm(k) === norm(v))
    : q.keys.slice().sort().join("|") === v.split("|").sort().join("|");
}
export type Annotation = {
  part: number;
  start: number;
  end: number;
  color: "gold" | "mint" | "sky";
  note: string;
};
export type Draft = {
  annotations?: Annotation[];
  answers: string[];
  flags: number[];
  visited: number[];
  highlights: string[];
  at: number;
};
type Result = {
  module: Module;
  draft: Draft;
  seconds: number;
  expired: boolean;
  score: number | null;
  band: number | null;
  feedback?: string;
  criteria?: number[][];
  edits?: {
    task: number;
    original: string;
    issue: string;
    correction: string;
    alternative: string;
  }[];
};
export type Exam = {
  template: "river-1";
  edition?: 2;
  academic: boolean;
  practice: boolean;
  order: Module[];
  results: Result[];
  start: number;
  end: number;
  draft: Draft;
  played: number[];
};
export function start(module: string, academic: boolean, practice: boolean, now: number): Exam {
  const order = module === "Full" ? modules : modules.filter((m) => m === module);
  if (!order.length || issues().length) throw Error("Invalid template");
  const e: Exam = {
    template: "river-1",
    edition: 2,
    order,
    academic,
    practice,
    results: [],
    start: 0,
    end: 0,
    played: [],
    draft: { answers: [], flags: [], visited: [], highlights: [], at: 0 },
  };
  begin(e, now);
  return e;
}
export function begin(e: Exam, now: number) {
  const m = current(e);
  if (!m || e.start) throw Error("Not ready");
  e.start = now;
  e.end = now + minutes[m] * 60000;
  e.played = [];
  e.draft = {
    answers: sections(m, e.academic, e.edition ?? 1).flatMap((s) => s.items.map(() => "")),
    flags: [],
    visited: [0],
    at: 0,
    highlights: [],
  };
}
export const current = (e: Exam) => e.order[e.results.length];
export function update(e: Exam, d: Draft, now: number) {
  if (!e.start || (now >= e.end && !e.practice)) throw Error("Closed");
  const questions = sections(current(e), e.academic, e.edition ?? 1).flatMap((p) => p.items);
  const valid = (n: number) => Number.isInteger(n) && n >= 0 && n < questions.length;
  if (
    !valid(d.at) ||
    !Array.isArray(d.answers) ||
    d.answers.length !== questions.length ||
    ![d.flags, d.visited].every(
      (a) => Array.isArray(a) && a.length <= questions.length && a.every(valid),
    ) ||
    !Array.isArray(d.highlights) ||
    d.highlights.length > 60 ||
    !d.highlights.every((s) => typeof s === "string" && s.length <= 400)
  )
    throw Error("Invalid answers");
  const annotations = d.annotations;
  if (annotations !== undefined) {
    if (current(e) !== "Reading" || !Array.isArray(annotations) || annotations.length > 60)
      throw Error("Invalid annotations");
    const passages = sections("Reading", e.academic, e.edition ?? 1);
    for (const a of annotations) {
      if (
        !a ||
        !Number.isInteger(a.part) ||
        !passages[a.part] ||
        !Number.isInteger(a.start) ||
        !Number.isInteger(a.end) ||
        a.start < 0 ||
        a.end <= a.start ||
        a.end - a.start > 400 ||
        a.end > passages[a.part].text.length ||
        !["gold", "mint", "sky"].includes(a.color) ||
        typeof a.note !== "string" ||
        a.note.length > 500
      )
        throw Error("Invalid annotation");
    }
  }
  d.answers.forEach((v, i) => {
    const q = questions[i];
    if (typeof v !== "string" || v.length > (q.kind === "Response" ? 14000 : 120))
      throw Error("Invalid answer");
    if (q.options.length && v) {
      const selected = v.split("|");
      if (
        selected.length > q.count ||
        new Set(selected).size !== selected.length ||
        !selected.every((k) => q.options.includes(k))
      )
        throw Error("Invalid choice");
    }
  });
  e.draft = {
    at: d.at,
    answers: d.answers,
    flags: d.flags,
    visited: d.visited,
    highlights: d.highlights,
    ...(annotations
      ? {
          annotations: annotations.map(({ part, start, end, color, note }) => ({
            part,
            start,
            end,
            color,
            note,
          })),
        }
      : {}),
  };
}
export function finish(e: Exam, now: number) {
  const m = current(e);
  if (!m || !e.start) throw Error("Already submitted");
  const items = sections(m, e.academic, e.edition ?? 1).flatMap((p) => p.items);
  const score =
    items.length === 40 ? items.filter((q, i) => correct(q, e.draft.answers[i])).length : null;
  const expired = !e.practice && now >= e.end;
  e.results.push({
    module: m,
    draft: e.draft,
    seconds: Math.floor(((expired ? e.end : now) - e.start) / 1000),
    expired,
    score,
    band: score === null ? null : band(m, e.academic, score),
  });
  e.start = 0;
  e.end = 0;
}
function paper(m: Module, a: boolean, reveal: boolean, edition: number) {
  let n = 0;
  return sections(m, a, edition).map((p, i) => ({
    title: p.title,
    text: m === "Listening" && !reveal ? "" : p.text,
    table: m === "Writing" && a && !i ? table : null,
    items: p.items.map(({ keys, ref, ...q }) => ({
      ...q,
      number: ++n,
      ...(reveal
        ? {
            keys,
            evidence: p.text.split("\n")[ref - 1],
            explanation: m === "Listening" && edition === 1 ? undefined : reason(m, a, n),
          }
        : {}),
    })),
  }));
}
export function view(e: Exam, now: number) {
  const m = current(e);
  return {
    edition: e.edition ?? 1,
    incomplete: incomplete(e),
    academic: e.academic,
    practice: e.practice,
    order: e.order,
    module: m,
    start: e.start,
    end: e.end,
    now,
    played: e.played,
    draft: e.start ? e.draft : null,
    parts: e.start ? paper(m, e.academic, false, e.edition ?? 1) : [],
    results: e.results.map((r) =>
      m
        ? { module: r.module }
        : {
            ...r,
            parts: paper(r.module, e.academic, true, e.edition ?? 1),
            correct: sections(r.module, e.academic, e.edition ?? 1)
              .flatMap((p) => p.items)
              .map((q, i) => correct(q, r.draft.answers[i])),
          },
    ),
  };
}

// Average each task's four criteria, then weight Task 2 twice before rounding.
export function writingBand(scores: unknown): number | null {
  if (
    !Array.isArray(scores) ||
    scores.length !== 2 ||
    !scores.every(
      (a) =>
        Array.isArray(a) &&
        a.length === 4 &&
        a.every((v) => typeof v === "number" && v >= 0 && v <= 9),
    )
  )
    return null;
  const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
  return Math.round((sum(scores[0]) + 2 * sum(scores[1])) / 6) / 2;
}
export function incomplete(e: Exam) {
  return e.results.some((r) => r.module === "Speaking" && r.draft.answers.some((a) => !a.trim()));
}
