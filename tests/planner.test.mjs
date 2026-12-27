import { test } from "node:test";
import assert from "node:assert/strict";
import { schedule, monday, shift, validateChoices } from "../src/planning.ts";
const date = "2026-12-28";
test("planner respects week boundaries, study days, weak skills, minutes and exam cutoff", () => {
  const s = { minutes: 47, weak: ["Speaking"], days: [1, 2], exam: "2027-01-02" };
  assert.equal(monday("2027-01-03"), date);
  assert.equal(shift(date, 4), "2027-01-01");
  const tasks = schedule(s, date);
  assert.equal(tasks[0].skill, "Speaking");
  assert.equal(
    tasks.reduce((n, t) => n + t.minutes, 0),
    47,
  );
  assert.equal(schedule(s, shift(date, 2)).length, 0);
  assert.equal(schedule(s, shift(date, 7)).length, 0);
  const moved = { ...s, moves: { [tasks[0].key]: { ...tasks[0], date: shift(date, 1) } } };
  assert.equal(schedule(moved, date).length, tasks.length - 1);
  assert.equal(schedule(moved, shift(date, 1)).at(-1).key, tasks[0].key);
});
test("reject invented or mismatched AI lesson ids", () => {
  const tasks = schedule({}, date);
  const ids = tasks.map((t) => t.lesson.id);
  const plan = { ids, tip: "Read first." };
  assert.deepEqual(validateChoices(JSON.stringify(plan), tasks), plan);
  for (const bad of [[999, 999], ids.slice().reverse(), []])
    assert.throws(() => validateChoices(JSON.stringify({ ...plan, ids: bad }), tasks));
});
