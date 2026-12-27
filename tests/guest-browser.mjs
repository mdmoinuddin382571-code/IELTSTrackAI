import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import {
  start,
  begin,
  update,
  finish,
  view,
  sections,
} from "../supabase/functions/server/exam/engine.ts";
const browser = await chromium.launch({
  args: ["--use-fake-device-for-media-stream"],
  executablePath: "/usr/bin/chromium",
});
try {
  const p = await browser.newPage({ permissions: ["microphone"] });
  p.setDefaultTimeout(6500);
  p.on("dialog", (d) => d.accept());
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  let exam,
    revision = 0,
    state = {},
    imports = [],
    writes = 0;
  await p.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.host === "fixture.invalid")
      return route.fulfill({
        path: "dist" + (url.pathname.includes(".") ? url.pathname : "/index.html"),
      });
    if (!/\/(account|work)$/.test(url.pathname)) return route.abort();
    const { op, value, handle, guest, token } = route.request().postDataJSON();
    const send = (json) =>
      route.fulfill({
        json,
        headers: { "Access-Control-Allow-Origin": "https://fixture.invalid" },
      });
    if (op === "catalog") return send({ mockTitles: [] });
    if (op === "register" || op === "login") return send({ handle: "fixture" });
    if (handle) {
      if (op === "load") return send({ state, profile: { full_name: "Student" } });
      if (op === "save") {
        state = value;
        writes++;
        return send({ ok: true });
      }
      if (op === "importExam") {
        imports.push(value);
        return send({ ok: true });
      }
      if (op === "logout") return send({ ok: true });
      if (op === "exam")
        return send({
          list: imports.map((id) => ({
            id,
            finished: true,
            academic: true,
            results: [{ module: "Reading", score: 0 }],
          })),
          issues: [],
        });
    }
    assert(guest);
    assert.equal(op, "exam");
    const { action } = value;
    if (action === "start") {
      exam = start(value.module, true, value.practice, Date.now());
      revision = 0;
    } else assert.equal(token, "fixture-" + exam.order.length);
    if (action === "play") exam.played.push(Date.now());
    if (action === "begin") begin(exam, Date.now());
    if (["save", "submit"].includes(action)) update(exam, value.draft, Date.now());
    if (action === "submit") finish(exam, Date.now());
    return send({
      ...view(exam, Date.now()),
      id: "test-" + exam.order.length,
      revision: revision++,
      token: "fixture-" + exam.order.length,
      created_at: new Date().toISOString(),
    });
  });
  const button = (name) => p.getByRole("button", { name, exact: true });
  await p.goto("https://fixture.invalid/");
  await p.locator(".guestHome").waitFor();
  await p.locator(".guestHome .skillDeck a").first().click();
  await p.getByText("Full Reading test", { exact: true }).click();
  await p.getByRole("checkbox", { name: /I am ready/ }).check();
  await button("Start exam").click();
  await p.locator(".navigator").waitFor();
  assert.equal(await p.locator(".jump button").count(), 40);
  await p.getByLabel("Match", { exact: true }).selectOption("A disappearing trade");
  await button("Flag").click();
  await p.locator(".examBar .logo").click();
  await p.getByText("Resume exam").click();
  assert.equal(await p.getByLabel("Match", { exact: true }).inputValue(), "A disappearing trade");
  await p.locator(".examBar button").click();
  await button("Submit Reading").click();
  await p.getByText("Exam report").waitFor();
  await p.getByText("Examination centre", { exact: false }).click();
  await p.getByLabel("Test sound").evaluate((a) => a.play());
  await button("Check microphone").click();
  await button("Microphone available").waitFor();
  await p.getByRole("checkbox", { name: /I am ready/ }).check();
  await button("Start exam").click();
  for (const [i, m] of ["Listening", "Reading", "Writing", "Speaking"].entries()) {
    if (i) await button("Start " + m).click();
    await p.locator(".navigator").waitFor();
    assert.equal(await p.locator(".jump button").count(), [40, 40, 2, 3][i]);
    if (i === 0) {
      await button("Play section 1").click();
      await p.waitForFunction(() => document.querySelector("audio")?.currentTime > 0);
      await p.getByLabel("Answer 1", { exact: true }).fill("kayaking");
    }
    if (i === 1) {
      for (const [j, q] of sections("Reading", true)
        .flatMap((s) => s.items)
        .entries()) {
        await p.locator(".navigator .jump button").nth(j).click();
        const sheet = p.locator(".sheet section").last();
        if (q.kind.startsWith("Matching")) await sheet.locator("select").selectOption(q.keys[0]);
        else if (q.options.length)
          for (const key of q.keys)
            await sheet.locator(".option input").nth(q.options.indexOf(key)).check();
        else await sheet.getByLabel("Answer", { exact: true }).fill(q.keys[0]);
      }
    }
    if (i === 3) {
      await button("Record & transcribe").click();
      await button("Stop").waitFor();
      await button("Stop").click();
      await p.getByText("Download recording").waitFor();
    }
    if (i >= 2)
      for (let n = 0; n < i; n++) {
        await p.locator(".jump button").nth(n).click();
        await p.getByLabel("Response", { exact: true }).fill("Exercise " + n);
      }
    await p.locator(".examBar button").click();
    await button("Submit " + m).click();
  }
  await p.getByText("Exam report").waitFor();
  assert.equal(await p.locator(".examReport article").count(), 4);
  assert.deepEqual(
    exam.results.map((r) => r.score),
    [1, 40, null, null],
  );
  assert.equal(await p.evaluate(() => [...Object.keys(localStorage), ...Object.keys(sessionStorage)].filter((k) => !["ielts-theme", "rail", "rail-closed"].includes(k)).length), 0);
  await p.getByText("Create account", { exact: true }).click();
  await p.locator("[name=name]").fill("Student");
  await p.locator("[name=username]").fill("student");
  await p.locator("[name=password]").fill("fixture-only");
  await p.locator("[name=confirm]").fill("fixture-only");
  await button("Create My Account").click();
  await button("Save my session").waitFor();
  assert.equal(writes, 0);
  assert.equal(imports.length, 0);
  await button("Save my session").click();
  await p.locator(".savePrompt").waitFor({ state: "hidden" });
  assert.equal(writes, 1);
  assert.equal(imports.length, 2);
  await p.goto("https://fixture.invalid/results");
  await p
    .getByText(/Reading 0\/40/)
    .first()
    .waitFor();
  await p.getByLabel("Theme").selectOption("Dark");
  await button("Sign out").click();
  await p.locator(".guestHome").waitFor();
  assert.equal(state.theme, "Dark");
  await p.getByLabel("Theme").selectOption("Light");
  assert.equal(await p.locator("html").getAttribute("data-theme"), "light");
  await p.getByText("Log in", { exact: true }).click();
  await p.locator("[name=username]").fill("student");
  await p.locator("[name=password]").fill("fixture-only");
  await button("Sign In").click();
  await button("Account menu").focus();
  await p.keyboard.press("ArrowDown");
  await p.locator('.accountControl a[href="/profile"]:focus').waitFor();
  await p.keyboard.press("Escape");
  await p.locator(".accountControl>div").waitFor({ state: "hidden" });
  await button("Account menu").click();
  await p.locator('.accountControl a[href="/results"]').click();
  await p
    .getByText(/Reading 0\/40/)
    .first()
    .waitFor();
  assert.equal(await p.locator("html").getAttribute("data-theme"), "dark");
  assert.deepEqual(errors, []);
  console.log("Guest journey fixture passed");
} finally {
  await browser.close();
}
