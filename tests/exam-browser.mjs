import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { start, begin, update, view, finish } from "../supabase/functions/server/exam/engine.ts";
const browser = await chromium.launch({ executablePath: "/usr/bin/chromium" });
try {
  const p = await browser.newPage();
  p.setDefaultTimeout(5500);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  let exam = start("Reading", true, false, Date.now()),
    fail = false;
  await p.addInitScript(() => sessionStorage.setItem("ielts-session", "fixture"));
  await p.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.host === "test.local")
      return route.fulfill({
        path: "dist" + (url.pathname.includes(".") ? url.pathname : "/index.html"),
      });
    if (!url.pathname.endsWith("/work")) return route.abort();
    const { op, value } = route.request().postDataJSON();
    const headers = { "Access-Control-Allow-Origin": "https://test.local" };
    if (op === "load")
      return route.fulfill({
        headers,
        json: { state: { ready: true }, profile: { full_name: "Test" } },
      });
    if (value.action === "assess") {
      if (fail) return route.fulfill({ headers, status: 503, json: { code: "AI_CREDIT" } });
      exam.results.find((r) => r.module === value.module).feedback = "Assessment recovered";
    }
    if (value.action === "begin") begin(exam, Date.now());
    if (value.action === "submit") {
      update(exam, value.draft, Date.now());
      finish(exam, Date.now());
    }
    if (value.action === "play") exam.played.push(Date.now());
    if (value.action === "save") {
      if (fail) return route.fulfill({ headers, status: 503, json: { error: "Offline" } });
      await new Promise((r) => setTimeout(r, 220));
      update(exam, value.draft, Date.now());
    }
    if (exam.start && Date.now() >= exam.end) finish(exam, Date.now());
    return route.fulfill({
      headers,
      json: { ...view(exam, Date.now()), revision: 1, id: "fixture" },
    });
  });
  await p.goto("https://test.local/mock-tests/session/exam?id=fixture");
  await p.locator(".navigator .jump button").first().waitFor();
  assert.equal(await p.locator(".navigator .jump button").count(), 40);
  await p.locator(".passageBody").evaluate((node) => {
    const t = node.querySelector("span").lastChild;
    const range = document.createRange();
    range.setStart(t, 4);
    range.setEnd(t, 13);
    getSelection().removeAllRanges();
    getSelection().addRange(range);
  });
  await p.getByRole("button", { name: "mint" }).click();
  await p.getByRole("button", { name: "Add note" }).click();
  await p.getByLabel("Note 1", { exact: true }).fill("Check the date");
  assert.equal(await p.locator("mark[data-mark=mint]").innerText(), "centuries");
  await p.getByLabel("Match", { exact: true }).selectOption("A disappearing trade");
  await p.getByRole("button", { name: "Flag", exact: true }).click();
  await p.locator(".navigator .jump button").last().click();
  await p.getByText("The organisation of recall matters").click();
  await p.locator(".navigator .jump button").first().click();
  assert.equal(await p.getByLabel("Match", { exact: true }).inputValue(), "A disappearing trade");
  await p.getByText("Saved", { exact: true }).waitFor();
  assert(exam.draft.answers[39]);
  await p.reload();
  await p.getByText("Notes (1)").click();
  assert.equal(await p.getByLabel("Note 1", { exact: true }).inputValue(), "Check the date");
  await p.getByLabel("Note 1", { exact: true }).fill("Updated");
  await p.getByText("Delete note", { exact: true }).click();
  assert.equal(await p.getByLabel("Note 1", { exact: true }).inputValue(), "");
  await p.getByLabel("Delete highlight 1").click();
  assert.equal(await p.locator(".passageBody mark").count(), 0);
  await p.getByText("Review", { exact: true }).first().click();
  await p.getByText("Flagged (1)").waitFor();
  await p.getByText("Return", { exact: true }).click();
  await p.setViewportSize({ width: 375, height: 810 });
  await p.locator(".swap").click();
  assert(await p.locator(".sheet section").first().isVisible());
  await p.locator(".swap").click();
  assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  fail = true;
  await p.getByLabel("Match", { exact: true }).selectOption("Counting the cost");
  await p.locator(".examError").waitFor();
  fail = false;
  await p.getByRole("button", { name: "Save", exact: true }).click();
  await p.getByText("Saved", { exact: true }).waitFor();
  assert.equal(exam.draft.answers[0], "Counting the cost");
  exam.end = Date.now() + 1500;
  await p.reload();
  await p.getByText("Exam report").waitFor();
  assert(exam.results[0].expired);
  exam = start("Full", true, false, Date.now());
  await p.setViewportSize({ width: 1280, height: 840 });
  await p.reload();
  p.on("dialog", (d) => d.accept());
  const button = (name) => p.getByRole("button", { name, exact: true });
  await button("Play section 1").click();
  await p.waitForFunction(() => document.querySelector("audio")?.currentTime > 0);
  assert.equal(await p.locator("audio").evaluate((a) => a.controls), false);
  for (const m of ["Listening", "Reading", "Writing", "Speaking"]) {
    if (m !== "Listening") await button("Start " + m).click();
    await p.locator(".navigator").waitFor();
    if (m === "Writing" || m === "Speaking") {
      for (let i = 0; i < (m === "Writing" ? 2 : 3); i++) {
        await p.locator(".navigator .jump button").nth(i).click();
        await p.getByLabel("Response", { exact: true }).fill("Original answer " + i);
      }
      await p.locator(".navigator .jump button").first().click();
      assert.equal(
        await p.getByLabel("Response", { exact: true }).inputValue(),
        "Original answer 0",
      );
    }
    await p.locator(".examBar button").click();
    await button("Submit " + m).click();
  }
  await p.getByText("Exam report").waitFor();
  assert.equal(await p.locator(".examReport article").count(), 4);
  fail = true;
  await button("Request AI feedback on both tasks").click();
  await p.getByText(/credits are exhausted/).waitFor();
  assert.equal(await p.locator(".examReport article").count(), 4);
  assert.equal(exam.results[2].draft.answers[0], "Original answer 0");
  fail = false;
  await button("Request AI feedback on both tasks").click();
  await p.getByText("Assessment recovered").waitFor();
  assert.deepEqual(errors, []);
  console.log("Exam browser fixture passed");
} finally {
  await browser.close();
}
