import { models } from "../src/writingModels.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { bank, writing } from "../src/writingBank.ts";
import { start, view, finish, update } from "../supabase/functions/server/exam/engine.ts";
test("Writing library: stable identifiers, complete instructions, source data and units", () => {
  assert.equal(new Set(writing).size, 44);
  assert.equal(new Set(bank.map((x) => x.id)).size, 44);
  for (const [track, count] of [
    ["Academic", 15],
    ["General Training", 11],
    ["Both", 18],
  ])
    assert.equal(bank.filter((x) => x.track === track).length, count);
  for (const [id, t] of bank.entries()) {
    assert.equal(t.id, id);
    assert(writing[id].includes(t.task === 1 ? "150 words" : "250 words"));
    assert(t.detail && t.overview && t.words);
    if (t.task === 1) assert((t.model || models[id]).trim().split(/\s+/).length >= 150, t.title);
    if (t.track === "General Training") assert.equal(t.prompt.split("•").length, 4);
    if (t.track === "Both") assert(t.prompt.includes("Give reasons"));
    if (t.track !== "Academic") continue;
    const f = t.figure;
    assert(f.unit && t.reference);
    if (f.panels) for (const [, sites] of f.panels) assert.equal(sites.length, 9);
    if (f.stages) assert(f.stages.length >= 5);
    for (const [, ...vals] of f.rows) {
      assert.equal(vals.length, f.labels.length);
      assert(vals.every(Number.isFinite));
      if (f.kind === "pie")
        assert.equal(
          vals.reduce((a, b) => a + b),
          100,
        );
    }
  }
});
test("Reading notes are bounded to passage and preserved in results, not accepted on other modules", () => {
  const e = start("Reading", true, false, 1000);
  const item = { part: 1, start: 10, end: 35, color: "mint", note: "Revisit" };
  const d = { ...e.draft, annotations: [item] };
  update(e, d, 1200);
  for (const bad of [
    { part: 5 },
    { start: -1 },
    { end: 500 },
    { color: "grey" },
    { note: "a".repeat(501) },
  ])
    assert.throws(() => update(e, { ...d, annotations: [{ ...item, ...bad }] }, 1300));
  finish(e, 2000);
  assert.deepEqual(view(e, 2001).results[0].draft.annotations, [item]);
  const l = start("Listening", true, false, 1000);
  assert.throws(() => update(l, { ...l.draft, annotations: [item] }, 1200));
});
test("every objective question reveals its explanation and evidence only after timed submission", () => {
  for (const [m, a] of [
    ["Reading", true],
    ["Reading", false],
    ["Listening", true],
  ]) {
    const e = start(m, a, false, 1000);
    const items = view(e, 1200).parts.flatMap((p) => p.items);
    assert(items.every((q) => !q.keys && !q.explanation && !q.evidence));
    if (m === "Reading" && a) assert.equal(new Set(items.map((i) => i.kind)).size, 15);
    finish(e, 2000);
    const report = view(e, 2200).results[0].parts.flatMap((p) => p.items);
    assert.equal(report.length, 40);
    assert(report.every((q) => q.evidence && q.explanation?.length > 20));
  }
});
