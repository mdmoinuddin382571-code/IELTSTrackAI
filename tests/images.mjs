// npm run build && npm run test:images. IMAGE_ORIGIN checks a deployed public site.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { chromium } from "playwright-core";

const local = !process.env.IMAGE_ORIGIN;
const origin = local ? "https://ielts.test" : new URL(process.env.IMAGE_ORIGIN).origin;
const files = readdirSync("public").filter((f) => /\.(svg|webp|png|jpe?g|avif|gif)$/i.test(f));
for (const file of files) {
  const bytes = readFileSync(`public/${file}`);
  assert(!bytes.subarray(0, 50).toString().includes("git-lfs.github.com"), `LFS pointer: ${file}`);
  if (local) {
    assert(bytes.equals(readFileSync(`dist/${file}`)), `Build mismatch: ${file}`);
    if (existsSync(".git"))
      assert(
        bytes.equals(execFileSync("git", ["show", `:public/${file}`], { maxBuffer: 10_000_000 })),
        `Git index differs from public/${file}; check LFS or stage the asset.`,
      );
  }
}
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
});
const failures = [];
let checks = 0;
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(6000);
  page.on("pageerror", (e) => failures.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error" || m.text().startsWith("[image]"))
      failures.push(m.text().slice(0, 140));
  });
  page.on("requestfailed", (r) => {
    if (r.resourceType() === "image") failures.push(`Image request failed at ${page.url()}`);
  });
  page.on("response", (r) => {
    if (!r.ok()) failures.push(`${r.status()} ${new URL(r.url()).pathname}`);
    if (
      r.request().resourceType() === "image" &&
      (!r.ok() || !r.headers()["content-type"]?.startsWith("image/"))
    )
      failures.push(`Invalid image response: ${r.status()} at ${page.url()}`);
  });
  if (local) {
    let state = { ready: true };
    // Isolated build fixture. No production session, account or database is used.
    await page.route("**/*", (route) => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) {
        if (url.pathname.endsWith("/work")) {
          const { op, value } = route.request().postDataJSON();
          if (op === "save") state = value;
          const json =
            op === "load"
              ? {
                  role: "super_admin",
                  state,
                  profile: { full_name: "QA", sessions: [] },
                }
              : op === "users"
                ? { users: [] }
                : { students: 0, attempts: 0, tests: [], audit: [] };
          return route.fulfill({ json, headers: { "Access-Control-Allow-Origin": origin } });
        }
        return route.abort();
      }
      const path = "dist" + (url.pathname.includes(".") ? url.pathname : "/index.html");
      return existsSync(path) ? route.fulfill({ path }) : route.fulfill({ status: 404 });
    });
  }
  async function audit(path, selector, refresh = false) {
    if (refresh) await page.reload();
    else await page.goto(`${origin}/${path}`);
    await page.locator(selector).first().waitFor();
    // The workspace mounts before its lazy page. Do not count the temporary loading logo.
    await page.locator(".workspace main .loading").waitFor({ state: "hidden" });
    assert.equal(new URL(page.url()).pathname, "/" + path);
    if (path === "welcome") {
      assert.equal(await page.locator(".portrait .learner").count(), 1);
      assert.equal(await page.locator(".skillGrid img").count(), 4);
    }
    if (path === "features") assert.equal(await page.locator(".panel img").count(), 4);
    if (["login", "register", "forgot-password"].includes(path))
      assert.equal(await page.locator(".photos img").count(), 4);
    if (path === "dashboard") await page.locator(".welcome .campus").waitFor();
    for (const img of await page.locator("img").all()) {
      const visible = await img.isVisible();
      if (visible) await img.scrollIntoViewIfNeeded();
      const ok = await img.evaluate(async (i) => {
        try {
          await i.decode();
        } catch {
          return false;
        }
        return (
          i.hasAttribute("alt") &&
          i.naturalWidth > 0 &&
          i.naturalHeight > 0 &&
          i.dataset.imageState !== "fallback"
        );
      });
      assert(ok, `Undecodable image, fallback or missing alt on /${path}`);
      if (await img.evaluate((i) => !!i.closest(".photos,.panel,.portrait,.skillGrid")))
        assert(visible, `Hidden photo on /${path}`);
      checks++;
    }
  }
  for (const width of [375, 1440]) {
    await page.setViewportSize({ width, height: 850 });
    await audit("", ".guestHome");
    await audit("", ".guestHome", true);
    await page.evaluate(async (files) => {
      for (const file of files) {
        const img = new Image();
        img.src = "/" + file;
        await img.decode();
        if (!img.naturalWidth) throw Error(file);
      }
    }, files);
    for (const path of [
      "welcome",
      "features",
      "resources",
      "how-it-works",
      "ai-speaking",
      "about",
      "contact",
      "privacy",
      "terms",
      "ai-disclaimer",
      "login",
      "register",
      "forgot-password",
    ])
      await audit(path, "header,main");
    if (!local) continue;
    for (const path of "dashboard dashboard/progress dashboard/study-plan practice practice/reading practice/reading/0 practice/writing practice/writing/0 practice/listening practice/listening/0 practice/speaking mock-tests ai-tutor learning-library learn/0 vocabulary grammar achievements notifications results bookmarks notes settings profile".split(
      " ",
    ))
      await audit(
        path,
        ["practice/reading/0", "practice/listening/0"].includes(path)
          ? ".longRead"
          : ".workspace main",
      );
    await page.evaluate(() => sessionStorage.setItem("ielts-session", "local-fixture"));
    await audit("profile", "input[type=file]");
    await page.locator("input[type=file]").setInputFiles("public/student1.webp");
    await page.locator('img[alt="Profile photo"]').waitFor();
    await audit("profile", 'img[alt="Profile photo"]', true);
    await page.evaluate(() => {
      sessionStorage.removeItem("demo");
      sessionStorage.setItem("ielts-session", "local-fixture");
    });
    for (const path of ["admin", "super-admin"])
      await audit(path, ".workspace details, .workspace form");
    await page.evaluate(() => sessionStorage.clear());
  }
  assert.deepEqual(failures, []);
  console.log(
    `${files.length} assets and ${checks} rendered image instances decoded at 375px and 1440px (${local ? "production build fixture" : "deployed public pages"}).`,
  );
} finally {
  await browser.close();
}
