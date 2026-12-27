// Google sign-in journey against intercepted endpoints shaped like Supabase Auth and the Edge Function.
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
const projectId = readFileSync("utils/supabase/info.tsx", "utf8").match(/projectId = "([^"]+)"/)[1];
const supabase = `https://${projectId}.supabase.co`;
const b = await chromium.launch({ executablePath: "/usr/bin/chromium" });
try {
  const p = await b.newPage();
  p.setDefaultTimeout(8000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const root = "https://app.test";
  const cors = { "Access-Control-Allow-Origin": root, "Access-Control-Allow-Headers": "*" };
  const calls = { authorize: [], token: [], oauth: [], load: 0 };
  let exchange = "ok";
  const jwt =
    "h." +
    Buffer.from(JSON.stringify({ session_id: "11111111-1111-4111-8111-111111111111" })).toString(
      "base64url",
    ) +
    ".sig";
  await p.route("**/*", (r) => {
    const u = new URL(r.request().url());
    if (u.origin === root) {
      const path = "dist" + (u.pathname.includes(".") ? u.pathname : "/index.html");
      return existsSync(path) ? r.fulfill({ path }) : r.fulfill({ status: 404 });
    }
    if (r.request().method() === "OPTIONS") return r.fulfill({ status: 204, headers: cors });
    if (u.href.startsWith(supabase + "/auth/v1/authorize")) {
      calls.authorize.push(u.searchParams);
      // A fulfilled 302 is not re-routed by Playwright, so redirect from the stubbed Google page.
      return r.fulfill({
        contentType: "text/html",
        body: `<script>location.replace(${JSON.stringify(root + "/auth/callback?code=fixture-code")})</script>`,
      });
    }
    if (u.pathname === "/auth/v1/token") {
      calls.token.push(JSON.parse(r.request().postData()));
      return exchange === "ok"
        ? r.fulfill({
            headers: cors,
            json: {
              access_token: jwt,
              token_type: "bearer",
              expires_in: 3600,
              refresh_token: "r",
              user: {
                id: "g-user",
                app_metadata: {},
                user_metadata: {},
                aud: "authenticated",
                created_at: "2026-01-01T00:00:00Z",
              },
            },
          })
        : r.fulfill({
            headers: cors,
            status: 400,
            json: { error: "invalid_grant", error_description: "private detail" },
          });
    }
    if (!/\/(account|work)$/.test(u.pathname)) return r.abort();
    const { op, value, handle } = r.request().postDataJSON();
    if (op === "oauth") {
      calls.oauth.push(value);
      return r.fulfill({
        headers: cors,
        json: { handle: "g".repeat(72), ownerId: "g-user", created: true },
      });
    }
    if (op === "load") {
      calls.load++;
      assert.equal(handle, "g".repeat(72));
      return r.fulfill({
        headers: cors,
        json: {
          ownerId: "g-user",
          state: { ready: true, type: "Academic", minutes: 30 },
          profile: { full_name: "Gina Learner", google: true },
        },
      });
    }
    if (op === "catalog" || op === "save") return r.fulfill({ headers: cors, json: {} });
    return r.fulfill({ headers: cors, status: 404, json: { error: "unexpected " + op } });
  });
  const storage = () =>
    p.evaluate(() => ({
      app: localStorage.getItem("ielts-session"),
      oauth: Object.keys(localStorage).filter((k) => k.startsWith("ielts-oauth")),
    }));

  // Placement: Google above the form on sign-in and sign-up, absent on recovery.
  await p.goto(root + "/login");
  const loginButton = p.getByRole("button", { name: "Continue with Google" });
  await loginButton.waitFor();
  const above = await p.evaluate(() => {
    const g = document.querySelector(".googleBtn"),
      f = document.querySelector("form");
    return !!(g.compareDocumentPosition(f) & Node.DOCUMENT_POSITION_FOLLOWING);
  });
  assert(above, "Google button precedes the form");
  await p.getByRole("separator", { name: "or" }).waitFor();
  await p.goto(root + "/register");
  await p.getByRole("button", { name: "Sign up with Google" }).waitFor();
  await p.goto(root + "/forgot-password");
  assert.equal(await p.locator(".googleBtn").count(), 0);

  // Layout: white button, no horizontal overflow, in both themes and on mobile.
  for (const width of [375, 768, 1280]) {
    await p.setViewportSize({ width, height: 800 });
    for (const mode of ["Light", "Dark"]) {
      await p.goto(root + "/login");
      await p
        .getByLabel("Theme")
        .selectOption(mode)
        .catch(() => {});
      assert(
        await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        `overflow ${width} ${mode}`,
      );
      assert.equal(
        await p.locator(".googleBtn").evaluate((el) => getComputedStyle(el).backgroundColor),
        "rgb(255, 255, 255)",
      );
      assert((await p.locator(".googleBtn").boundingBox()).height >= 44);
    }
  }
  await p.setViewportSize({ width: 1280, height: 800 });

  // Successful journey.
  await p.goto(root + "/login?next=%2Fpractice");
  await p.getByRole("button", { name: "Continue with Google" }).click();
  await p.waitForURL("**/practice");
  assert.equal(calls.authorize.length, 1);
  const q = calls.authorize[0];
  assert.equal(q.get("provider"), "google");
  assert.equal(q.get("redirect_to"), root + "/auth/callback");
  assert.equal(q.get("code_challenge_method"), "s256");
  assert(q.get("code_challenge").length > 20);
  assert.equal(calls.token[0].auth_code, "fixture-code");
  assert(calls.token[0].code_verifier.length >= 43);
  assert.deepEqual(calls.oauth, [{ accessToken: jwt }]);
  let s = await storage();
  assert.equal(s.app, "g".repeat(72));
  assert.deepEqual(s.oauth, []);
  await p.reload();
  await p.locator(".workspace main").waitFor();
  assert((await storage()).app, "session persists after refresh");
  assert(calls.load >= 1);

  // Failure paths show friendly text, keep nothing, and never leak provider detail.
  await p.evaluate(() => localStorage.clear());
  await p.goto(root + "/auth/callback?error=access_denied&error_description=User+denied");
  await p.getByText("Google sign-in was cancelled.").waitFor();
  await p.goto(
    root +
      "/auth/callback?error=server_error&error_code=unexpected_failure&error_description=Database+error+saving+new+user",
  );
  await p.getByText("Google sign-in was unsuccessful. Please try again.").waitFor();
  assert.equal(await p.getByText(/Database error/).count(), 0);
  exchange = "bad";
  await p.goto(root + "/auth/callback?code=stale");
  await p.getByText("Google sign-in was unsuccessful. Please try again.").waitFor();
  assert.equal(await p.getByText(/private detail/).count(), 0);
  await p.getByRole("link", { name: "Back to sign in" }).click();
  await p.waitForURL("**/login");
  s = await storage();
  assert.equal(s.app, null);
  assert.deepEqual(s.oauth, []);
  assert.deepEqual(errors, []);
  console.log(
    "Google sign-in journey, redirect parameters, errors, cleanup and layout fixture passed",
  );
} finally {
  await b.close();
}
