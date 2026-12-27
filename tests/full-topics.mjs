import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseTopic, topics } from "../src/topics/model.ts";
const browser = await chromium.launch({ executablePath: "/usr/bin/chromium" });
try {
  const p = await browser.newPage();
  p.setDefaultTimeout(6000);
  p.on("dialog", (d) => d.accept());
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  await p.route("**/*", (r) => {
    const url = new URL(r.request().url());
    return url.host === "topics.test"
      ? r.fulfill({ path: "dist" + (url.pathname.includes(".") ? url.pathname : "/index.html") })
      : r.abort();
  });
  for (const [index, [id, title]] of topics.entries()) {
    const paper = parseTopic(index, readFileSync(`src/topics/${id}.txt`, "utf8"));
    const keys = paper.score(Array(40).fill("")).map((r) => r.key);
    assert.deepEqual(paper.parts, paper.audio ? [0, 10, 20, 30, 40] : [0, 13, 26, 40]);
    await p.goto("https://topics.test/practice/" + (paper.audio ? "listening" : "reading"));
    await p.getByRole("link", { name: title, exact: true }).click();
    await p.locator(".numberStrip").waitFor();
    assert.equal(await p.locator(".numberStrip button").count(), 40);
    assert.equal(await p.locator(".readReason").count(), 0);
    for (let part = 0; part < paper.levels.length; part++) {
      await p.locator(".partStrip button").nth(part).click();
      const first = paper.parts[part],
        end = paper.parts[part + 1];
      await p.locator("#readQ" + first).waitFor();
      assert.equal(await p.locator(".readItem").count(), end - first);
      if (paper.audio) {
        const duration = await p.locator("audio").evaluate(async (a) => {
          await a.play();
          const t = a.duration;
          a.pause();
          return t;
        });
        const times = JSON.parse(readFileSync(`src/topics/${id}.json`));
        assert(duration > times[end - 1]);
      }
      for (const width of [375, 768, 1280]) {
        await p.setViewportSize({ width, height: 850 });
        assert(
          await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
          id + width,
        );
      }
      for (let i = first; i < end; i++) {
        const row = p.locator("#readQ" + i),
          q = paper.questions[i];
        if (q.limit) await row.locator("input").fill(keys[i]);
        else if (q.kind.startsWith("Matching")) await row.locator("select").selectOption(keys[i]);
        else await row.locator("input").nth(q.options.indexOf(keys[i])).check();
      }
    }
    await p.getByRole("button", { name: "Review", exact: true }).click();
    await p.getByRole("button", { name: "Submit test" }).click();
    await p.getByText(/40\/40 · 100%/).waitFor();
    await p.locator(".reviewLine").first().click();
    await p.locator(".readReason blockquote").first().waitFor();
    console.log(id, "40/40");
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
