import { test } from "node:test";
import assert from "node:assert/strict";
import { lessons } from "../src/lessons.ts";
import { passages } from "../src/data.ts";
test("lesson paths", () => {
  assert.equal(new Set(lessons.map((l) => l.title)).size, lessons.length);
  for (const l of lessons) assert(l.guide && l.example && l.activity && l.answer && l.objective);
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 3; j++) assert(lessons.some((l) => l.module === i && l.level === j));
});
for (const [title, text, ...pairs] of passages)
  test(title, () => {
    assert.equal(pairs.length, 3);
    for (const [q, a] of pairs)
      assert(
        text
          .toLowerCase()
          .split(/[^a-z]+/)
          .includes(a.toLowerCase()),
        q,
      );
  });
import { cue, cuePrompt } from "../src/data.ts";
test("Part 2 prompts have distinct topics and guidance", () => {
  assert.equal(cue.length, 115);
  assert.equal(new Set(cue).size, 115);
  for (const topic of cue) assert(cuePrompt(topic).startsWith("Describe " + topic + ". "));
});
