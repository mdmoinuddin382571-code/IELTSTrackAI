import { chromium } from "playwright-core";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const browser = await chromium.launch({ executablePath: "/usr/bin/chromium", headless: true });
try {
  const p = await browser.newPage();
  p.setDefaultTimeout(3500);
  let errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.host !== "ielts.test") return route.abort();
    return route.fulfill({
      path: "dist" + (url.pathname.includes(".") ? url.pathname : "/index.html"),
    });
  });
  async function go(path) {
    await p.goto("https://ielts.test/" + path);
    await p
      .locator("main,article h2")
      .first()
      .waitFor()
      .catch(async (e) => {
        console.log(path, errors, await p.locator("body").innerText());
        throw e;
      });
    assert(!/Unable to load/.test(await p.locator("body").innerText()), path);
  }
  await go("dashboard/progress");
  await p.waitForURL("**/login?next=*");
  await go("bad-path");
  await p.getByText(/404/).waitFor();
  for (let width of [320, 375, 390, 768, 1024, 1280, 1440]) {
    await p.setViewportSize({ width, height: 850 });
    for (let path of ["login", "register", "forgot-password"]) {
      await go(path);
      if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1))
        errors.push(path + width);
    }
  }
  await p.getByText("Back to sign in").click();
  await p.goBack();
  await p.waitForURL("**/forgot-password");
  await p.goForward();
  await p.waitForURL("**/login*");
  await p.evaluate(() => {
    sessionStorage.demo = "yes";
    localStorage.ielts = JSON.stringify({
      ready: true,
      type: "Academic",
      target: 7,
      minutes: 30,
      exam: "2027-02-01",
    });
  });
  for (let path of "dashboard dashboard/progress dashboard/study-plan practice practice/reading practice/writing practice/listening practice/speaking mock-tests ai-tutor learning-library vocabulary grammar achievements settings profile practice/reading/0".split(
    " ",
  )) {
    await go(path);
    await p.reload();
    await p.locator(".workspace main").waitFor();
    if (/404|Unable to load/.test(await p.locator("body").innerText())) errors.push(path);
  }
  for (let width of [320, 375, 390, 768, 1024, 1280, 1440]) {
    await p.setViewportSize({ width, height: 850 });
    for (let path of ["dashboard", "settings"]) {
      await go(path);
      if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1))
        errors.push(path + width);
    }
  }
  assert.deepEqual(errors, []);
  console.log("Chromium fixture passed");
} finally {
  await browser.close();
}
