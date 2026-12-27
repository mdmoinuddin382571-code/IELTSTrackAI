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
  await p.getByText(/Performance ·/).waitFor();
  await go("admin");
  await p.getByText("Welcome to IELTS Track AI").waitFor();
  assert.equal(await p.locator('a[href="/admin"]').count(), 0);
  await go("bad-path");
  await p.getByText(/404/).waitFor();
  for (let width of [320, 375, 390, 768, 1024, 1280, 1440]) {
    await p.setViewportSize({ width, height: 850 });
    for (let path of ["", "features", "login", "register", "forgot-password"]) {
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
  for (let path of "dashboard dashboard/progress dashboard/study-plan practice practice/reading practice/writing practice/listening practice/speaking mock-tests ai-tutor learning-library vocabulary grammar achievements settings profile practice/reading/0".split(
    " ",
  )) {
    await go(path);
    await p.reload();
    await p.locator(path === "practice/reading/0" ? ".longRead" : ".workspace main").waitFor();
    if (/404|Unable to load/.test(await p.locator("body").innerText())) errors.push(path);
  }
  for (let width of [320, 375, 390, 768, 1024, 1280, 1440]) {
    await p.setViewportSize({ width, height: 850 });
    for (let path of ["dashboard", "settings", "learn", "learn/21"]) {
      await go(path);
      if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1))
        errors.push(path + width);
    }
  }
  await go("learn");
  await p.getByLabel("Module", { exact: true }).selectOption("Speaking");
  await p.getByLabel("Level", { exact: true }).selectOption("Advanced");
  await p.getByLabel("Search lessons").fill("generations");
  await p.getByText("1 lesson", { exact: true }).waitFor();
  assert.equal(await p.locator(".resource").count(), 1);
  await p.getByRole("heading", { name: /comparing generations/ }).click();
  await p.getByRole("button", { name: "Compare with an example answer" }).click();
  await p.getByText(/Many learners now/).waitFor();
  await p.getByRole("button", { name: /Favorite Part 3/ }).click();
  await p.getByRole("button", { name: /Bookmark Part 3/ }).click();
  await p.getByRole("button", { name: "Mark complete" }).click();
  await p.getByRole("button", { name: "Completed" }).waitFor();
  await p.locator('aside a[href="/learn"]').click();
  for (const name of ["Favorites", "Recent", "Bookmarks", "Completed"]) {
    await p.getByRole("button", { name, exact: true }).click();
    await p.getByRole("heading", { name: /comparing generations/ }).waitFor();
  }
  await go("practice/reading");
  await p.getByLabel("Theme").selectOption("Dark");
  await p.getByLabel("Collapse sidebar").click();
  await p.getByLabel("Save Calling the City").click();
  await p.getByLabel("Expand sidebar").click();
  assert.equal(await p.locator("html").getAttribute("data-theme"), "dark");
  await p.getByText("Browse all drills").click();
  await p.getByLabel("Drill status").selectOption("Saved");
  assert.equal(await p.locator(".drill").count(), 1);
  assert.equal(await p.evaluate(() => [...Object.keys(localStorage), ...Object.keys(sessionStorage)].filter((k) => !["ielts-theme", "rail", "rail-closed"].includes(k)).length), 0);
  await p.reload();
  await p.getByLabel("Drill status").selectOption("Saved");
  assert.equal(await p.locator(".drill").count(), 0);
  await go("speaking");
  await p.getByText("Browse all drills").click();
  await p.getByLabel("Search drills").fill("journey");
  await p.getByText("Use prompt", { exact: false }).click();
  assert.equal(await p.getByLabel("Topic", { exact: true }).inputValue(), "a journey");
  const routes = await p
    .locator("aside .railGroup a")
    .evaluateAll((links) => links.map((a) => a.getAttribute("href")));
  assert.equal(routes.length, 23);
  for (const href of routes) {
    await p.locator(`aside .railGroup a[href="${href}"]`).click();
    await p.waitForURL("https://ielts.test" + href);
    if (href !== "/login") await p.locator('aside .railGroup a[aria-current="page"]').waitFor();
    assert(
      !/404 · Page not found|Unable to load this page/.test(await p.locator("body").innerText()),
      href,
    );
  }
  assert.deepEqual(errors, []);
  console.log("Chromium fixture passed");
} finally {
  await browser.close();
}
