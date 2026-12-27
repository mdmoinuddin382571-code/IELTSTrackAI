import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { paragraphs, questions, parts } from "../src/reading/paper.ts";
import { grade } from "../src/reading/grade.ts";
const keys = grade(Array(40).fill("")).map((x) => x.key);
assert.equal(keys.length, 40);
assert.equal(new Set(questions.map((q) => q.kind)).size, 15);
assert(grade(keys).every((x) => x.correct));
const b = await chromium.launch({ executablePath: "/usr/bin/chromium" });
try {
  const p = await b.newPage({ hasTouch: true });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const dialogs = [];
  p.on("dialog", (d) => {
    dialogs.push(d.message());
    return d.accept();
  });
  p.setDefaultTimeout(5000);
  let state = { ready: true };
  const root = "https://read.test";
  await p.route("**/*", (r) => {
    const u = new URL(r.request().url());
    if (u.origin === root)
      return r.fulfill({ path: "dist" + (u.pathname.includes(".") ? u.pathname : "/index.html") });
    if (!u.pathname.endsWith("/work")) return r.abort();
    const { op, value } = r.request().postDataJSON();
    if (op === "save") state = value;
    return r.fulfill({ headers: { "Access-Control-Allow-Origin": root }, json: { state } });
  });
  await p.goto(root + "/practice/reading");
  await p.getByText("Start reading", { exact: true }).click();
  const word = p.locator("#offset3"),
    button = (name) => p.getByRole("button", { name, exact: true }),
    tool = (name) => p.locator(".inkPopup").getByRole("button", { name, exact: true });
  await word.waitFor();
  for (const count of [1, 2]) {
    await word.evaluate((el, n) => {
      const r = document.createRange();
      r.setStart(el.firstChild, 1);
      r.setEnd(el.firstChild, 1 + n);
      getSelection().removeAllRanges();
      getSelection().addRange(r);
    }, count);
    await tool("Green").click();
    assert.equal(await word.innerText(), "four");
    assert(await word.evaluate((el) => !!el.style.background));
    await button("Undo highlight").click();
  }
  assert.equal(await p.locator(".numberStrip button").count(), 40);
  await p.locator(".partStrip button").nth(1).click();
  await p.locator("#readQ13").waitFor();
  assert(dialogs.some((x) => x.includes("Incomplete: 1, 2")));
  await p.locator(".partStrip button").first().click();
  await button("Flag question 2").click();
  assert.equal(await button("Flag question 2").getAttribute("aria-pressed"), "true");
  for (const color of ["Yellow", "Green", "Blue", "Pink", "Purple", "Orange"]) {
    await word.click({ position: { x: 8, y: 8 } });
    await tool(color).click();
    assert.equal(await word.innerText(), "four");
    assert.equal(
      await p.locator(".inkTools [aria-pressed=true]").getAttribute("aria-label"),
      color,
    );
  }
  await word.click();
  await tool("Remove highlight").click();
  assert.equal(await p.locator(".canonical [style*=background]").count(), 0);
  const a = await word.boundingBox(),
    z = await p.locator("#offset15").boundingBox();
  await p.mouse.move(a.x + 1, a.y + 6);
  await p.mouse.down();
  await p.mouse.move(z.x + z.width - 1, z.y + 6, { steps: 8 });
  await p.mouse.up();
  await tool("Add note").click();
  await p.getByLabel("Note 1").fill("Evidence");
  await button("Notes (1)").click();
  await p.locator(".canonical").evaluate((node) => {
    let r = document.createRange();
    r.setStart(node.firstChild.firstChild, 0);
    const e = [...node.children].find((x) => x.textContent.includes("."));
    r.setEnd(e.firstChild, 1);
    getSelection().removeAllRanges();
    getSelection().addRange(r);
  });
  await tool("Blue").click();
  assert.equal(await p.locator(".canonical").textContent(), paragraphs.join("\n"));
  await p.locator(".longSource").evaluate((el) => (el.scrollTop = 400));
  for (let k = 0; k < 3; k++) {
    if (k) await p.locator(".partStrip button").nth(k).click();
    assert.equal(await p.locator(".readItem").count(), parts[k + 1] - parts[k]);
    for (let i = parts[k]; i < parts[k + 1]; i++) {
      const item = p.locator("#readQ" + i);
      if (questions[i].prompt.includes("___")) {
        const gap = item.locator(".ieltsGap");
        assert.equal(await gap.count(), 1);
        assert.equal(await gap.getAttribute("id"), questions[i].id);
      }
      if (questions[i].limit) {
        if (i === 4) {
          await item.locator("input").fill("too long");
          await item.getByRole("alert").waitFor();
        }
        await item.locator("input").fill(keys[i]);
      } else if (
        questions[i].kind.startsWith("Matching") ||
        questions[i].kind === "Summary completion"
      )
        await item.locator("select").selectOption(keys[i]);
      else for (const key of keys[i].split("|")) await item.getByText(key, { exact: true }).click();
    }
  }
  assert.equal(await p.locator(".longSource").evaluate((el) => el.scrollTop), 400);
  await button("Review").click();
  await button("Submit test").click();
  await p.getByText(/40\/40 · 100%/).waitFor();
  console.log("40/40, annotations and scrolling passed");
  await p.getByLabel("Filter answers").selectOption("Incorrect");
  assert.equal(await p.locator(".reviewLine").count(), 0);
  await p.getByLabel("Filter answers").selectOption("All");
  await p.locator(".reviewLine").first().click();
  await p.locator(".readReason").first().getByText("Show paragraph A").click();
  await p.locator("[data-evidence]").first().waitFor();
  await button("Notes (2)").click();
  assert.equal(await p.getByLabel("Note 1").inputValue(), "Evidence");
  await button("Notes (2)").click();
  for (const width of [375, 768, 1280]) {
    await p.setViewportSize({ width, height: 820 });
    for (const mode of ["Dark", "Light"]) {
      await p.getByLabel("Theme").selectOption(mode);
      assert(
        await p.evaluate(
          () =>
            document.documentElement.scrollWidth <= innerWidth + 1 &&
            document.querySelector(".readFoot").getBoundingClientRect().bottom <= innerHeight + 1,
        ),
        mode + width,
      );
    }
  }
  await p.evaluate(() => sessionStorage.setItem("ielts-session", "fixture"));
  await p.reload();
  await p.setViewportSize({ width: 375, height: 820 });
  await button("Passage").tap();
  await word.tap();
  await tool("Add note").tap();
  await p.getByLabel("Note 1").fill("Saved");
  await p
    .waitForResponse(
      async (r) => r.url().endsWith("/work") && r.request().postData().includes("Saved"),
    )
    .catch(() => {});
  assert.equal(state.longRead1.marks[0].note, "Saved");
  await p.reload();
  await button("Passage").tap();
  await button("Notes (1)").tap();
  assert.equal(await p.getByLabel("Note 1").inputValue(), "Saved");
  await button("Clear highlights").tap();
  await button("Notes (0)").waitFor();
  await button("Undo highlight").tap();
  await button("Notes (1)").waitFor();
  await button("Questions").tap();
  await p.locator(".partStrip button").last().click();
  await p.locator("#readQ39 input").first().check();
  await p.getByText("1 of 2 selected").waitFor();
  await p.clock.install();
  await p.getByLabel("Start timer").selectOption("15");
  await p.clock.fastForward(901000);
  await p.getByText(/Time expired/).waitFor();
  await button("Start again").click();
  await button("Review").click();
  await p.getByLabel("Practice history").selectOption("0");
  await p.getByText(/0\/40 · 0%/).waitFor();
  assert.deepEqual(errors, []);
  console.log("Mobile touch and account fixture passed");
} finally {
  await b.close();
}
