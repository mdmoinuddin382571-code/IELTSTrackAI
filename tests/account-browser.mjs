// Registration journey against intercepted responses shaped like the real Edge Function.
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const b = await chromium.launch({ executablePath: "/usr/bin/chromium" });
try {
  const p = await b.newPage();
  p.setDefaultTimeout(8000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const root = "https://signup.test";
  const cors = { "Access-Control-Allow-Origin": root };
  let reply = { status: 200, json: { handle: "h".repeat(72), ownerId: "owner" } };
  const seen = [];
  await p.route("**/*", (r) => {
    const u = new URL(r.request().url());
    if (u.origin === root)
      return r.fulfill({ path: "dist" + (u.pathname.includes(".") ? u.pathname : "/index.html") });
    if (!/\/(account|work)$/.test(u.pathname)) return r.abort();
    const { op, value } = r.request().postDataJSON();
    if (op === "load")
      return r.fulfill({
        headers: cors,
        json: {
          ownerId: "owner",
          state: { ready: true, type: "Academic", minutes: 30 },
          profile: { full_name: "Test Learner" },
        },
      });
    if (op === "catalog") return r.fulfill({ headers: cors, json: {} });
    if (op === "save") return r.fulfill({ headers: cors, json: { ok: true } });
    if (op === "register") {
      seen.push(value);
      if (reply.abort) return r.abort("failed");
      return r.fulfill({ headers: cors, ...reply });
    }
    return r.fulfill({ headers: cors, status: 404, json: { error: "unexpected " + op } });
  });
  const button = (name) => p.getByRole("button", { name, exact: true });
  async function submit() {
    await p.goto(root + "/register");
    await p.locator("[name=name]").fill("Test Learner");
    await p.locator("[name=username]").fill("test_learner");
    await p.locator("[name=password]").fill("correct-horse-1");
    await p.locator("[name=confirm]").fill("correct-horse-1");
    await button("Create My Account").click();
  }
  const cases = [
    [
      { status: 503, json: { code: "DB_SETUP", error: "private" } },
      /not finished its database setup/,
    ],
    [{ status: 503, json: { code: "SERVER_CONFIG", error: "private" } }, /not fully configured/],
    [
      { status: 503, json: { code: "BOOT_ERROR", message: "Function failed to start" } },
      /failed to start/,
    ],
    [
      { status: 503, json: { code: "REG_FAILED", error: "x" } },
      /Registration is temporarily unavailable/,
    ],
    [
      { status: 409, json: { error: "That username is already taken. Choose another." } },
      /already taken/,
    ],
    [
      { status: 400, json: { error: "Use 3–24 letters, numbers or underscores." } },
      /Use 3–24 letters/,
    ],
    [
      { status: 503, json: { error: "Service unavailable. Please retry." } },
      /temporarily unavailable. Please try again in a moment. \(503\)/,
    ],
    [{ abort: true }, /Unable to reach the learning service/],
  ];
  for (const [r, text] of cases) {
    reply = r;
    await submit();
    await p.getByText(text).first().waitFor();
    assert.equal(await p.getByText(/private|Function failed|undefined/).count(), 0);
    assert.equal(await p.evaluate(() => sessionStorage.getItem("ielts-session")), null);
  }
  // Mismatched confirmation never reaches the server.
  const before = seen.length;
  await p.goto(root + "/register");
  await p.locator("[name=name]").fill("Test Learner");
  await p.locator("[name=username]").fill("test_learner");
  await p.locator("[name=password]").fill("correct-horse-1");
  await p.locator("[name=confirm]").fill("different-horse-2");
  await button("Create My Account").click();
  await p.getByText("Passwords do not match.").waitFor();
  assert.equal(seen.length, before);
  reply = { status: 200, json: { handle: "h".repeat(72), ownerId: "owner" } };
  await submit();
  await p.waitForURL("**/dashboard");
  assert.equal(await p.evaluate(() => localStorage.getItem("ielts-session")), "h".repeat(72));
  assert.deepEqual(seen.at(-1).username, "test_learner");
  assert.deepEqual(errors, []);
  console.log("Registration error handling and successful signup fixture passed");
} finally {
  await b.close();
}
