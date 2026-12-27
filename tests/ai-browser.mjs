import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const b = await chromium.launch({ executablePath: "/usr/bin/chromium" });
try {
  const p = await b.newPage();
  p.setDefaultTimeout(15000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const root = "https://qa.invalid/";
  let problem = 401;
  let saved = { ready: true, type: "Academic", minutes: 30 };
  await p.route("**/*", (r) => {
    const u = new URL(r.request().url());
    if (u.origin + "/" === root)
      return r.fulfill({ path: "dist" + (u.pathname.includes(".") ? u.pathname : "/index.html") });
    if (!/\/(account|work)$/.test(u.pathname)) return r.abort();
    const { op, handle, guest, value, id } = r.request().postDataJSON();
    const send = (json, status = 200) =>
      r.fulfill({ status, json, headers: { "Access-Control-Allow-Origin": root.slice(0, -1) } });
    if (op === "catalog") return send({});
    if (op === "login") return send({ handle: "renewed", ownerId: "owner" });
    if (op === "load")
      return handle === "stale"
        ? send({ code: "ACCOUNT_EXPIRED" }, 401)
        : send({ ownerId: "owner", state: saved });
    if (op === "save") {
      saved = value;
      return send({ ok: true });
    }
    if (op === "exam") return send({ list: [], issues: [] });
    assert.equal(op, "ai");
    assert.equal(guest, !handle);
    if (problem === 520)
      return r.fulfill({
        status: 520,
        body: "Origin is disallowed",
        headers: { "Access-Control-Allow-Origin": root.slice(0, -1) },
      });
    if (problem === 402) return send({ code: "AI_CREDIT", error: "private upstream content" }, 503);
    if (problem) return send({ error: "Session expired. Please sign in again." }, problem);
    if (id === "schedule") {
      const { slots, library } = JSON.parse(value);
      return send({
        text: JSON.stringify({
          ids: slots.map((t) => library.find((l) => l[1] === t.skill)[0]),
          tip: "Review your weakest skill first.",
        }),
      });
    }
    return send({ text: "**Example** response for " + id });
  });
  const button = (name) => p.getByRole("button", { name, exact: true });
  await p.goto(root + "ai-tutor");
  const input = p.getByLabel("Message");
  await input.fill("Explain my answer");
  await button("Send").click();
  await p.getByText(/Guest access is unavailable/).waitFor();
  assert.equal(await input.inputValue(), "Explain my answer");
  problem = 429;
  await button("Retry").click();
  await p.getByText(/usage limit/).waitFor();
  problem = 0;
  await button("Retry").click();
  await p.getByText(/response for tutor/).waitFor();
  for (const id of ["cue", "questions", "vocabulary", "grammar"]) {
    await p.locator(`.modeTabs a[href="/ai-tutor?tool=${id}"]`).click();
    await p.locator(`.modeTabs a[href="/ai-tutor?tool=${id}"][aria-current]`).waitFor();
    await input.fill("Travel");
    await button("Send").click();
    await p.getByText("response for " + id, { exact: false }).waitFor();
  }
  await p.goto(root + "study-plan");
  await button("Edit plan").click();
  await p.getByLabel("Target band").selectOption("7");
  await button("Continue").click();
  await p.getByLabel("Daily minutes").fill("45");
  await button("Speaking").click();
  await button("Save plan").click();
  await button("Generate plan").click();
  await p.getByText("Review your weakest skill first.").waitFor();
  assert.equal(await p.locator(".planTask").count(), 3);
  await p.locator(".planTask button").first().click();
  await p.getByText("1 completed · 2 remaining").waitFor();
  await button("Next week").click();
  await button("Today").click();
  await p.getByText("1 completed · 2 remaining").waitFor();
  for (const width of [320, 375, 768, 1024, 1440]) {
    await p.setViewportSize({ width, height: 850 });
    for (const theme of ["Light", "Dark"]) {
      await p.getByLabel("Theme").selectOption(theme);
      assert(
        await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        "planner " + width,
      );
    }
  }
  assert.equal(await p.evaluate(() => [...Object.keys(localStorage), ...Object.keys(sessionStorage)].filter((k) => !["ielts-theme", "rail", "rail-closed"].includes(k)).length), 0);
  await p.locator(".planTask a").nth(1).click();
  await button("Mark complete").click();
  await p.locator('a[href^="/study-plan?date="]').click();
  await p.getByText("2 completed · 1 remaining").waitFor();
  await p.goto(root + "speaking?cue=0");
  await p.getByLabel("Cue category").selectOption("Travel");
  await button("Random cue card").click();
  await button("Start practice").click();
  await p.getByText(/Preparation · \d+s/).waitFor();
  await input.fill("I remember walking beside the river as a child.");
  problem = 520;
  await button("Send").click();
  await p.getByText(/network gateway blocked this request/).waitFor();
  assert.match(await input.inputValue(), /river/);
  problem = 0;
  await button("Send").click();
  await p.getByText(/response for examiner/).waitFor();
  problem = 402;
  await button("End & assess").click();
  await p.getByText(/credits are exhausted/).waitFor();
  assert.equal(await p.getByText(/private upstream/).count(), 0);
  problem = 0;
  await button("End & assess").click();
  await p
    .getByText(/response for speaking/)
    .first()
    .waitFor();
  await p.evaluate(() => sessionStorage.setItem("ielts-session", "stale"));
  await p.goto(root + "ai-tutor");
  await p.getByText(/Your account session ended/).waitFor();
  assert.equal(await p.evaluate(() => sessionStorage.getItem("ielts-session")), null);
  await p.evaluate(() => sessionStorage.setItem("ielts-session", "initial"));
  await p.goto(root + "ai-tutor");
  problem = 401;
  await input.fill("Keep my draft");
  await button("Send").click();
  await p.getByLabel("Username or email").fill("student");
  await p.getByLabel("Password", { exact: true }).fill("fixture");
  await button("Reconnect account").click();
  await button("Reconnect account").waitFor({ state: "hidden" });
  assert.equal(await input.inputValue(), "Keep my draft");
  problem = 0;
  await button("Retry").click();
  await p.getByText(/response for tutor/).waitFor();
  assert.deepEqual(errors, []);
  console.log("AI and planner browser checks passed");
} finally {
  await b.close();
}
