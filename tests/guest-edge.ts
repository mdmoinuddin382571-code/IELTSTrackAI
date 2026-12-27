// Run in a separate Deno process. All upstream requests are intercepted.
import assert from "node:assert/strict";
Deno.env.set("SUPABASE_URL", "https://fixture.invalid");
for (const k of ["SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY", "OPENROUTER_API_KEY"])
  Deno.env.set(k, crypto.randomUUID());
let handle!: (request: Request) => Promise<Response>;
Object.defineProperty(Deno, "serve", {
  value: (fn: typeof handle) => {
    handle = fn;
  },
});
const unexpected: string[] = [];
let role = "student";
let providerStatus = 200;
let limited = false;
let missingSchema = false;
let usernameTaken = false;
let createStatus = 200;
let lastEmail = "";
let oauthUser: Record<string, unknown> | null = null;
let active = "Reading";
let stored: string | undefined;
globalThis.fetch = async (input, init) => {
  const url = new URL(input instanceof Request ? input.url : input.toString());
  if (url.pathname.endsWith("/ielts_exams") && url.searchParams.get("id") === "eq.clip")
    return Response.json(
      url.searchParams.get("owner_id") === "eq.owner" ? [{ id: "clip", order: ["Speaking"] }] : [],
    );
  if (url.pathname.endsWith("/ielts_exams") && url.searchParams.has("finished"))
    return Response.json([
      { id: "test", order: [active], results: [], start: 1, end: Date.now() + 60000 },
    ]);
  if (url.pathname.endsWith("/auth/v1/admin/users") && init?.method === "POST") {
    if (createStatus !== 200)
      return Response.json({ msg: "private detail" }, { status: createStatus });
    lastEmail = JSON.parse(String(init.body)).email;
    return Response.json({ id: "new-user", email: lastEmail });
  }
  if (url.pathname.endsWith("/auth/v1/user") && init?.method === "GET")
    return oauthUser
      ? Response.json(oauthUser)
      : Response.json({ msg: "private detail" }, { status: 401 });
  if (url.pathname.endsWith("/auth/v1/token")) {
    const payload = btoa(JSON.stringify({ session_id: crypto.randomUUID() })).replaceAll("=", "");
    return Response.json({
      access_token: `h.${payload}.s`,
      token_type: "bearer",
      expires_in: 3600,
      refresh_token: "r",
      user: { id: "new-user", email: lastEmail },
    });
  }
  if (url.pathname.endsWith("/ielts_profiles") && init?.method === "GET")
    return missingSchema
      ? Response.json({ code: "PGRST205", message: "private detail" }, { status: 404 })
      : Response.json(usernameTaken ? [{ id: "someone" }] : []);
  if (url.pathname.endsWith("/ielts_sessions") && init?.method === "POST")
    return new Response(null, { status: 201 });
  if (url.pathname.endsWith("/ielts_sessions"))
    return Response.json([{ user_id: "owner", session_id: "session" }]);
  if (url.pathname.endsWith("/admin/users/owner"))
    return Response.json({ id: "owner", app_metadata: { role } });
  if (url.pathname.endsWith("/ielts_speaking_clips")) {
    if (init?.method === "GET") return Response.json(stored ? [{ audio: stored }] : []);
    stored = init?.method === "POST" ? JSON.parse(String(init.body)).audio : undefined;
    return new Response(null, { status: 204 });
  }
  if (url.pathname.endsWith("/rpc/ielts_allow"))
    return missingSchema
      ? Response.json({ code: "PGRST202", message: "private detail" }, { status: 404 })
      : Response.json(!limited);
  if (url.pathname.endsWith("/kv_store_15330f1a") && init?.method === "GET")
    return Response.json([]);
  if (url.hostname === "openrouter.ai") {
    assert.equal(
      new Headers(init?.headers).get("Authorization"),
      "Bearer " + Deno.env.get("OPENROUTER_API_KEY"),
    );
    if (providerStatus !== 200)
      return Response.json({ error: "private provider detail" }, { status: providerStatus });
    if (JSON.parse(String(init?.body)).max_tokens === 64)
      return Response.json({
        choices: [{ message: { content: JSON.stringify({ feedback: "ready" }) } }],
      });
    const content = JSON.stringify({
      feedback: "fixture",
      edits: ["Example submission", "Not written"].map((original) => ({
        task: 1,
        original,
        issue: "example",
        correction: "sentence",
        alternative: "rewrite",
      })),
      scores: [
        [6, 6, 6, 6],
        [6, 6, 6, 6],
      ],
    });
    return Response.json({ choices: [{ message: { content } }] });
  }
  if (
    init?.method === "GET" &&
    /\/(ielts_exams|ielts_speaking_clips|ielts_limits|ielts_sessions)$/.test(url.pathname)
  )
    return missingSchema
      ? Response.json({ code: "PGRST205", message: "private detail" }, { status: 404 })
      : Response.json([]);
  unexpected.push(url.pathname);
  throw Error("Unexpected request");
};
await import("../supabase/functions/server/index.tsx");
async function call(
  op: string,
  value: unknown = null,
  token?: string,
  id?: string | number,
  status = 200,
) {
  const response = await handle(
    new Request("https://fixture.invalid/make-server-15330f1a/work", {
      method: "POST",
      body: JSON.stringify({ op, value, token, id, guest: true }),
    }),
  );
  const data = await response.json();
  assert.equal(response.status, status, op + " " + data.error);
  return data;
}
for (const op of ["load", "admin", "users", "save", "importExam", "role", "recording"])
  await call(op, null, undefined, undefined, 403);
await call("exam", { action: "read", id: "unknown" }, undefined, undefined, 404);
const mini = await call("start", null, undefined, 0);
assert(!mini.keys);
const answered = await call("answer", ["September", "", ""], mini.token);
assert.equal((await call("finish", null, answered.token)).result.score, 1);
let exam = await call("exam", { action: "start", module: "Full", academic: true, practice: false });
await call("exam", { action: "read", id: exam.id }, "invalid", undefined, 404);
exam = await call(
  "exam",
  { action: "play", track: 0, revision: 0, id: exam.id, draft: exam.draft },
  exam.token,
);
await call(
  "exam",
  { action: "play", track: 1, revision: 1, id: exam.id, draft: exam.draft },
  exam.token,
  undefined,
  400,
);
async function act(action: string, module?: string) {
  exam = await call(
    "exam",
    { action, module, id: exam.id, revision: exam.revision, draft: exam.draft },
    exam.token,
  );
}
for (const [i, count] of [40, 40, 2, 3].entries()) {
  if (i) await act("begin");
  assert.equal(exam.draft.answers.length, count);
  assert(!JSON.stringify(exam.parts).includes('"keys"'));
  exam.draft.at = count - 1;
  exam.draft.flags = [0];
  if (i === 1)
    exam.draft.annotations = [{ part: 0, start: 0, end: 5, note: "check paragraph", color: "sky" }];
  if (i >= 2) exam.draft.answers.fill("Example submission");
  await act("save");
  await act("read");
  assert.equal(exam.draft.at, count - 1);
  assert.deepEqual(exam.draft.flags, [0]);
  await act("submit");
}
assert.deepEqual(
  exam.results.map((r: any) => r.score),
  [0, 0, null, null],
);
assert.equal(exam.results[1].draft.annotations[0].note, "check paragraph");
providerStatus = 402;
const failure = await call(
  "exam",
  { action: "assess", module: "Writing", id: exam.id, revision: exam.revision },
  exam.token,
  undefined,
  503,
);
assert.equal(failure.code, "AI_CREDIT");
await act("read");
assert.deepEqual(
  exam.results.map((r: any) => r.score),
  [0, 0, null, null],
);
assert.equal(exam.results[2].draft.answers[0], "Example submission");
providerStatus = 200;
await act("assess", "Writing");
assert.equal(exam.results[2].edits.length, 1);
assert.equal(exam.results[2].criteria[1][2], 6);
assert.equal(exam.results[2].band, 6);
await act("assess", "Speaking");
assert.equal(exam.results[3].feedback, "fixture");
for (const id of [
  "tutor",
  "plan",
  "writing",
  "examiner",
  "speaking",
  "cue",
  "grammar",
  "vocabulary",
  "questions",
  "schedule",
])
  assert((await call("ai", "exercise", undefined, id)).text);
const { recording } = await import("../supabase/functions/server/exam/recording.ts");
const clip = { id: "clip", part: 0, action: "save", audio: "data:audio/webm;base64,YWJj" };
await assert.rejects(() => recording("owner", clip), /confirm saving/);
await assert.rejects(() => recording("other", { ...clip, consent: true }), /not found/);
await assert.rejects(() => recording("owner", { ...clip, consent: true }), /supported recording/);
clip.audio = "data:audio/webm;base64," + btoa("\x1a\x45\xdf\xa3" + "fixture header");
await recording("owner", { ...clip, consent: true });
assert.equal(
  ((await recording("owner", { ...clip, action: "read" })) as { audio: string }).audio,
  clip.audio,
);
await recording("owner", { ...clip, action: "remove" });
assert.equal(stored, undefined);
async function memberAI(id: string) {
  const r = await handle(
    new Request("https://fixture.invalid/make-server-15330f1a/work", {
      method: "POST",
      body: JSON.stringify({ op: "ai", id, value: "practice response", handle: "x".repeat(72) }),
    }),
  );
  return r.status;
}
assert.equal(await memberAI("examiner"), 403);
active = "Speaking";
assert.equal(await memberAI("tutor"), 403);
assert.equal(await memberAI("examiner"), 200);
const probe = () =>
  handle(
    new Request("https://fixture.invalid/make-server-15330f1a/work", {
      method: "POST",
      body: JSON.stringify({ op: "checkAI", handle: "x".repeat(72) }),
    }),
  );
assert.equal((await probe()).status, 403);
role = "super_admin";
assert.equal((await probe()).status, 200);
role = "student";
providerStatus = 401;
const rejection = await call("ai", "exercise", undefined, "tutor", 503);
assert(!rejection.error.includes("Session expired"));
assert(!rejection.error.includes("private provider detail"));
providerStatus = 200;
const legacy = await handle(
  new Request("https://fixture.invalid/make-server-15330f1a/work", {
    method: "POST",
    body: JSON.stringify({ op: "ai", value: "Exercise", id: "tutor" }),
  }),
);
assert.equal(legacy.status, 200);
limited = true;
await call("ai", "exercise", undefined, "tutor", 429);
assert.deepEqual(unexpected, []);

async function account(
  op: string,
  value: Record<string, unknown>,
  status: number,
  ip = "203.0.113.7",
) {
  const response = await handle(
    new Request("https://fixture.invalid/make-server-15330f1a/account", {
      method: "POST",
      headers: { "x-forwarded-for": ip },
      body: JSON.stringify({ op, value }),
    }),
  );
  const data = await response.json();
  assert.equal(response.status, status, op + " " + JSON.stringify(data));
  assert(!JSON.stringify(data).includes("private detail"));
  return data;
}
limited = false;
const signup = { name: "Test Learner", username: "test_learner", password: "correct-horse-1" };
const created = await account("register", signup, 200);
assert.equal(created.handle.length, 72);
assert.equal(created.ownerId, "new-user");
assert(lastEmail.endsWith("@login.invalid"));
usernameTaken = true;
assert.match((await account("register", signup, 409)).error, /already taken/);
usernameTaken = false;
await account("register", { ...signup, username: "ab" }, 400);
await account("register", { ...signup, password: "short" }, 400);
createStatus = 500;
assert.equal((await account("register", signup, 503)).code, "REG_FAILED");
createStatus = 422;
await account("register", signup, 400);
createStatus = 200;
missingSchema = true;
assert.equal((await account("register", signup, 503)).code, "DB_SETUP");
assert.equal((await call("ai", "exercise", undefined, "tutor", 503)).code, "DB_SETUP");
missingSchema = false;
const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
Deno.env.delete("SUPABASE_ANON_KEY");
assert.equal((await account("register", signup, 503)).code, "SERVER_CONFIG");
const notReady = await (
  await handle(new Request("https://fixture.invalid/make-server-15330f1a/ready"))
).json();
assert.equal(notReady.accounts, false);
missingSchema = true;
const noSchema = await (
  await handle(new Request("https://fixture.invalid/make-server-15330f1a/ready"))
).json();
assert.equal(noSchema.migrations, "missing");
assert.equal(noSchema.accounts, false);
assert.equal(noSchema.tables.ielts_profiles, false);
assert.match(noSchema.next, /setup\.sql/);
missingSchema = false;
assert.equal(notReady.secrets.SUPABASE_ANON_KEY, false);
Deno.env.set("SUPABASE_ANON_KEY", anon);
const ready = await (
  await handle(new Request("https://fixture.invalid/make-server-15330f1a/ready"))
).json();
assert.equal(ready.accounts, true);
assert.equal(ready.migrations, "applied");
assert(!JSON.stringify(ready).includes(anon));
const google = (extra: Record<string, unknown> = {}) => ({
  id: "g-user",
  email: "learner@gmail.com",
  email_confirmed_at: "2026-01-01T00:00:00Z",
  created_at: new Date().toISOString(),
  app_metadata: { provider: "google" },
  user_metadata: { full_name: "Gina Learner", picture: "https://lh3.googleusercontent.com/a/x" },
  identities: [{ provider: "google" }],
  ...extra,
});
const jwt = () =>
  `h.${btoa(JSON.stringify({ session_id: crypto.randomUUID() })).replaceAll("=", "")}.s`;
oauthUser = google();
const viaGoogle = await account("oauth", { accessToken: jwt() }, 200);
assert.equal(viaGoogle.handle.length, 72);
assert.equal(viaGoogle.ownerId, "g-user");
assert.equal(viaGoogle.created, true);
oauthUser = google({ created_at: "2025-01-01T00:00:00Z" });
assert.equal((await account("oauth", { accessToken: jwt() }, 200)).created, false);
for (const bad of [
  google({ identities: [{ provider: "email" }] }),
  google({ email_confirmed_at: null }),
  google({ banned_until: "2999-01-01T00:00:00Z" }),
])
  ((oauthUser = bad), await account("oauth", { accessToken: jwt() }, 400));
oauthUser = null;
assert.match(
  (await account("oauth", { accessToken: jwt() }, 400)).error,
  /Google sign-in was unsuccessful/,
);
await account("oauth", { accessToken: "not-a-token" }, 400);
await account("oauth", {}, 400);
assert.match(
  (await account("register", { ...signup, confirm: "different-pass-9" }, 400)).error,
  /do not match/,
);
await account("register", { ...signup, confirm: signup.password }, 200);
await account("login", { username: "test_learner", password: "correct-horse-1" }, 400).catch(
  () => {},
);
console.log("Guest edge fixture passed");
