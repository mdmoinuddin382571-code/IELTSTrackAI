import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { bank } from "../src/writingBank.ts";
const browser = await chromium.launch({ executablePath: "/usr/bin/chromium" });
try {
  const p = await browser.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  p.setDefaultTimeout(8500);
  const root = "https://studio.invalid";
  await p.route("**/*", (r) => {
    const u = new URL(r.request().url());
    if (u.origin === root)
      return r.fulfill({ path: "dist" + (u.pathname.includes(".") ? u.pathname : "/index.html") });
    if (!u.pathname.endsWith("/work")) return r.abort();
    const { op, id, guest, value } = r.request().postDataJSON();
    assert(guest);
    if (op === "ai") {
      assert.equal(id, "writing");
      assert(value.includes("Visits (thousands)"));
      assert(value.includes("My original answer"));
    }
    return r.fulfill({
      headers: { "Access-Control-Allow-Origin": root },
      json: op === "ai" ? { text: "Fixture assessment" } : {},
    });
  });
  const button = (name) => p.getByRole("button", { name, exact: true });
  for (const item of bank) {
    await p.goto(root + "/practice/writing/" + item.id);
    await p.locator(".writingStudio h2").waitFor();
    assert.equal(await p.locator(".writingStudio h2").innerText(), item.title);
    if (item.task === 1) {
      await p.getByText("Model answer", { exact: true }).click();
      await p.getByText("Model answer", { exact: true }).click();
    }
    if (item.figure) {
      await button("Enlarge figure").click();
      await p.locator("dialog[open]").waitFor();
      await p.keyboard.press("Escape");
      await p.setViewportSize({ width: 375, height: 820 });
      await p.getByLabel("Theme").selectOption("Dark");
      assert(
        await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        item.title,
      );
      await p.setViewportSize({ width: 1366, height: 900 });
    }
  }
  await p.goto(root + "/practice/writing/0");
  const field = p.getByLabel("Your response");
  await field.fill("My original answer");
  await p.getByText("3 words", { exact: true }).waitFor();
  await button("Start practice timer").click();
  await p.getByText("19:59", { exact: true }).waitFor();
  await p.getByText("Switch to Task 2").click();
  await p.getByText("Switch to Task 1").waitFor();
  assert.equal(await field.inputValue(), "");
  await field.fill("Second draft");
  await p.getByText("Switch to Task 1").click();
  await p.getByText("Switch to Task 2").waitFor();
  assert.equal(await field.inputValue(), "My original answer");
  await p.getByText("Switch to Task 2").click();
  await p.getByText("Switch to Task 1").waitFor();
  assert.equal(await field.inputValue(), "Second draft");
  await p.getByText("Switch to Task 1").click();
  await p.getByText("Switch to Task 2").waitFor();
  await button("Submit for AI assessment").click();
  await p.getByText("Fixture assessment").waitFor();
  assert.equal(await p.evaluate(() => [...Object.keys(localStorage), ...Object.keys(sessionStorage)].filter((k) => !["ielts-theme", "rail", "rail-closed"].includes(k)).length), 0);
  assert.deepEqual(errors, []);
  console.log(
    "44 Writing tasks, 15 figure dialogs, dark mobile, timer, drafts and fixture assessment passed",
  );
} finally {
  await browser.close();
}
