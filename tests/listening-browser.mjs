import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { start, update, finish, sections, view } from "../supabase/functions/server/exam/engine.ts";
const browser = await chromium.launch({ executablePath: "/usr/bin/chromium" });
try {
  const p = await browser.newPage();
  p.setDefaultTimeout(7500);
  p.on("dialog", (d) => d.accept());
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error" && !m.text().includes("404")) errors.push(m.text());
  });
  let fail = true,
    exam,
    rev = 0;
  await p.route("**/*", (r) => {
    const u = new URL(r.request().url());
    if (u.host === "fixture.invalid") {
      if (fail && u.pathname === "/river-2.mp3") return r.fulfill({ status: 404 });
      return r.fulfill({ path: "dist" + (u.pathname.includes(".") ? u.pathname : "/index.html") });
    }
    if (!u.pathname.endsWith("/work")) return r.abort();
    const send = (json) =>
      r.fulfill({ json, headers: { "Access-Control-Allow-Origin": "https://fixture.invalid" } });
    const { op, value } = r.request().postDataJSON();
    if (op === "catalog") return send({});
    if (value.action === "start")
      exam = start(value.module, value.academic, value.practice, Date.now());
    if (["submit", "save"].includes(value.action)) update(exam, value.draft, Date.now());
    if (value.action === "submit") finish(exam, Date.now());
    return send({ ...view(exam, Date.now()), id: "attempt", revision: rev++, token: "fixture" });
  });
  await p.goto("https://fixture.invalid/mock-tests?module=Listening");
  const button = (name) => p.getByRole("button", { name, exact: true });
  await p.getByLabel("Theme").selectOption("Dark");
  await p.locator(".examSelect select").last().selectOption("practice");
  await p.getByRole("checkbox").check();
  await button("Start practice").click();
  await p.getByText(/Recording 3 could not be verified/).waitFor();
  assert(!exam);
  fail = false;
  await button("Start practice").click();
  await p.locator(".listeningSheet").waitFor();
  assert.equal(await p.locator(".navigator .jump button").count(), 40);
  const kinds = new Set();
  for (const [part, s] of sections("Listening", true).entries()) {
    const index = part * 10;
    await p.locator(".sectionTabs button").nth(part).click();
    await p.locator("#listen-" + index).waitFor();
    assert.equal(await p.locator(".listenRow").count(), 10);
    const audio = p.locator(".audioDeck audio");
    await audio.evaluate((a) => a.play());
    await p.waitForFunction(() => document.querySelector("audio")?.currentTime > 0);
    assert((await audio.evaluate((a) => a.duration)) > 190);
    await p.setViewportSize({ width: 375, height: 800 });
    assert(
      await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      "mobile part " + part,
    );
    await button("Show all questions").click();
    assert.equal(await p.locator(".navigator .jump button:visible").count(), 40);
    await button("Hide all questions").click();
    await p.setViewportSize({ width: 1350, height: 940 });
    for (const [i, q] of s.items.entries()) {
      kinds.add(q.kind);
      const row = p.locator("#listen-" + (index + i));
      if (q.prompt.includes("___")) {
        const gap = row.locator(".ieltsGap");
        assert.equal(await gap.count(), 1);
        assert.deepEqual(
          await gap.evaluate((el) => [
            el.previousSibling?.textContent || "",
            el.nextSibling?.textContent || "",
          ]),
          q.prompt.split("___"),
        );
      }
      if (!q.options.length) await row.locator("input").fill(q.keys[0]);
      else if (await row.locator("select").count())
        await row.locator("select").selectOption(q.keys[0]);
      else for (const key of q.keys) await row.locator("input").nth(q.options.indexOf(key)).check();
    }
    assert.equal(await p.locator(".listeningSheet details,.listeningSheet .answerNote").count(), 0);
  }
  assert.equal(kinds.size, 15);
  await p.getByText(/Answered: 40\/40/).waitFor();
  await p.locator(".navigator .jump button").first().click();
  assert.equal(await p.getByLabel("Answer 1", { exact: true }).inputValue(), "kayaking");
  await button("Flag question 1").click();
  await p.locator(".navigator .jump button").last().click();
  assert.equal(await p.getByLabel("Answer 40", { exact: true }).inputValue(), "agriculture");
  await p.locator(".examBar button").click();
  await button("Submit Listening").click();
  await p.locator(".examReport h3").filter({ hasText: "Listening · 40/40" }).waitFor();
  assert.equal(exam.results[0].score, 40);
  const review = p.getByLabel("Review Listening answers");
  for (const [filter, count] of [
    ["Incorrect", 0],
    ["Unanswered", 0],
    ["Correct", 40],
    ["All", 40],
  ]) {
    await review.selectOption(filter);
    assert.equal(await p.locator(".examReport .answerNote blockquote").count(), count);
  }

  assert.deepEqual(errors, []);
  console.log(
    "All 40 answers, 15 Listening formats, 4 audio tracks, missing audio, dark mobile and desktop passed",
  );
} finally {
  await browser.close();
}
