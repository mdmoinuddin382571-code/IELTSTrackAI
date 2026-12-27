import { test } from "node:test";
import assert from "node:assert/strict";
import { audit, grade } from "../src/reading/grade.ts";
import { complete, validText, questions } from "../src/reading/paper.ts";
test("Reading publication checks and answer formats", () => {
  assert.deepEqual(audit(), []);
  assert.equal(new Set(questions.map((q) => q.id)).size, 40);
  assert(validText("12 months", 1, true));
  assert(!validText("12 more months", 1, true));
  assert(!validText("12 23", 1, true));
  assert(!validText("more than two", 2));
  const a = grade(Array(40).fill("")).map((r) => r.key);
  a[8] = "  2 METERS ";
  a[39] = a[39].split("|").reverse().join("|");
  assert(grade(a).every((x) => x.correct));
  assert(!complete(39, a[39].split("|")[0]));
  assert(complete(39, "A|B|C", { ...questions[39], options: ["A", "B", "C", "D"], count: 3 }));
});
