import { test } from "node:test";
import assert from "node:assert/strict";
import {
  writingBand,
  incomplete,
  issues,
  validate,
  start,
  begin,
  finish,
  update,
  sections,
  view,
  minutes,
  band,
} from "../supabase/functions/server/exam/engine.ts";
test("publication checks reject damaged templates", () => {
  assert.deepEqual(issues(), []);
  const parts = structuredClone(sections("Listening", true));
  parts[0].items[0].keys = ["impossible"];
  assert(validate("Listening", parts).length);
  parts[0].items.pop();
  assert(validate("Listening", parts).length);
});
for (const academic of [true, false])
  test(`full mock · ${academic ? "Academic" : "General Training"}`, () => {
    const e = start("Full", academic, false, 1000);
    let t = 1000;
    for (const [m, count, groups] of [
      ["Listening", 40, 4],
      ["Reading", 40, 3],
      ["Writing", 2, 2],
      ["Speaking", 3, 3],
    ]) {
      if (!e.start) begin(e, t);
      const v = view(e, t);
      assert.equal(v.module, m);
      assert.equal(v.parts.length, groups);
      assert.equal(e.end - t, minutes[m] * 60000);
      const qs = v.parts.flatMap((p) => p.items);
      assert.equal(qs.length, count);
      assert(qs.every((q, i) => q.number === i + 1 && !q.keys && !q.evidence));
      if (m === "Listening") assert(v.parts.every((p) => !p.text));
      const draft = structuredClone(e.draft);
      draft.answers = sections(m, academic)
        .flatMap((p) => p.items)
        .map((q) => (q.count > 1 ? q.keys.slice().reverse().join("|") : q.keys[0] || "Response"));
      draft.flags = [0];
      draft.at = count - 1;
      update(e, draft, t + 1);
      assert.throws(() => update(e, draft, e.end));
      assert.equal(e.draft.at, count - 1);
      t += 25000;
      finish(e, t);
      assert.equal(e.results.at(-1).score, count === 40 ? 40 : null);
      assert.equal(e.results.at(-1).band, count === 40 ? 9 : null);
    }
    assert.equal(view(e, t).results.length, 4);
    assert.equal(view(e, t).module, undefined);
    assert.throws(() => finish(e, t));
  });
test("expired answers lock, deferred practice feedback, distinct raw conversions", () => {
  const e = start("Reading", false, false, 40);
  finish(e, e.end + 1);
  assert(e.results[0].expired);
  assert.equal(e.results[0].seconds, 3600);
  assert.equal(e.results[0].score, 0);
  assert.equal(band("Reading", true, 30), 7);
  assert.equal(band("Reading", false, 30), 6);
  const p = start("Listening", false, true, 40);
  assert(
    view(p, 45).parts.every(
      (part) => !part.text && part.items.every((q) => !q.keys && !q.explanation && !q.evidence),
    ),
  );
  finish(p, 48);
  assert(view(p, 49).results[0].parts[0].items[0].keys);
});

test("criterion weighting and incomplete speaking status", () => {
  assert.equal(
    writingBand([
      [5, 5, 5, 5],
      [8, 8, 8, 8],
    ]),
    7,
  );
  assert.equal(
    writingBand([
      [9, 9, 9, 9],
      [7, 8],
    ]),
    null,
  );
  const e = start("Speaking", true, false, 1);
  finish(e, e.end);
  assert(incomplete(e));
  assert.equal(e.results[0].band, null);
});
test("previous Listening attempts retain the original question and scoring", () => {
  const e = start("Listening", true, false, 1);
  delete e.edition;
  const item = view(e, 2).parts[2].items[5];
  assert.equal(item.count, 1);
  const draft = structuredClone(e.draft);
  draft.answers[25] = "The scale was unclear";
  update(e, draft, 3);
  finish(e, 4);
  assert.equal(e.results[0].score, 1);
  assert.equal(view(e, 5).results[0].correct[25], true);
});
test("Listening covers fifteen patterns and rejects incomplete choices or word limits", () => {
  const p = structuredClone(sections("Listening", true));
  assert.equal(new Set(p.flatMap((s) => s.items.map((q) => q.kind))).size, 15);
  p[2].items[5].options = ["one"];
  assert(validate("Listening", p).length);
  const broken = structuredClone(sections("Listening", true));
  broken[0].items[0].keys.push("more than two words");
  assert(validate("Listening", broken).length);
});
import { checkPart } from "../tools/listening-drafts.ts";
test("draft gate rejects skipped numbers, missing explanation and unsupported keys", () => {
  const sample = structuredClone(sections("Listening", true)[0]);
  sample.text = sample.text
    .split("\n")
    .map((line, i) => (i % 2 ? "B: " : "A: ") + line)
    .join("\n");
  sample.items.forEach((q, i) => {
    q.number = i + 1;
    q.explanation = sample.text.split("\n")[q.ref - 1];
  });
  checkPart(sample, 0);
  for (const patch of [{ number: 7 }, { explanation: "" }, { keys: ["unrelated"] }]) {
    const damaged = structuredClone(sample);
    Object.assign(damaged.items[0], patch);
    assert.throws(() => checkPart(damaged, 0));
  }
});
