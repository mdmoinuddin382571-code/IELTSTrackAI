import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const b = await chromium.launch({ executablePath: "/usr/bin/chromium" });
try {
  const p = await b.newPage({ reducedMotion: "reduce" });
  p.setDefaultTimeout(5000);
  const root = "https://topic.test/";
  await p.route("**/*", (r) => {
    const u = new URL(r.request().url());
    return u.host === "topic.test"
      ? r.fulfill({ path: "dist" + (u.pathname.includes(".") ? u.pathname : "/index.html") })
      : r.abort();
  });
  for (const path of ["practice/reading", "practice/writing", "speaking", "practice/listening"]) {
    await p.goto(root + path);
    await p.locator(".topicCard").first().waitFor();
    console.log(path, await p.locator(".topicCard").count());
    for (const width of [375, 768, 1024, 1440]) {
      await p.setViewportSize({ width, height: 900 });
      for (const mode of ["Light", "Dark"]) {
        await p.getByLabel("Theme").selectOption(mode);
        assert(
          await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
          path + width,
        );
        if (width === 1440 && process.env.AXE) {
          await p.evaluate(async () => {
            await Promise.allSettled(
              document
                .getAnimations()
                .filter((a) => a.effect.getTiming().iterations === 1)
                .map((a) => a.finished),
            );
          });
          if (!(await p.evaluate(() => !!window.axe)))
            await p.addScriptTag({ path: process.env.AXE });
          console.log(
            mode,
            await p.evaluate(() =>
              axe
                .run(".discovery")
                .then((r) => r.violations.map((v) => v.id + ":" + v.nodes[0].target)),
            ),
          );
        }
      }
    }
    await p.locator(".topicFilters input").pressSequentially("zzzz");
    assert.equal(await p.locator(".topicFilters input").inputValue(), "zzzz");
    await p.getByText("Clear filters").click();
    await p.locator(".topicCard").first().waitFor();
    await p.locator(".topicFilters select").last().selectOption("Title");
    assert.equal(await p.locator(".topicFilters select").last().inputValue(), "Title");
    await p.locator(".topicCard h2 a").first().click();
    if (path.endsWith("reading") || path.endsWith("listening")) {
      await p.locator(".numberStrip").waitFor();
      assert.equal(await p.locator(".numberStrip button").count(), 40);
      continue;
    }
    await p.locator(".topicSet .btn").first().waitFor();
    await p.reload();
    await p.locator(".topicSet .btn").first().click();
  }
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  await click("Play audio");
  await p.waitForFunction(() => document.querySelector("audio")?.currentTime > 0.4);
  await click("Pause audio");
  await click("Resume audio");
  await click("Replay audio");
  await click("Mute audio");
  await click("Unmute audio");
  await p.getByLabel("Adjust volume").press("ArrowLeft");
  await p.getByLabel("Seek audio").press("End");
  console.log("audio passed");
} finally {
  await b.close();
}
