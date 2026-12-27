import { test } from "node:test";
import assert from "node:assert/strict";
import { completion, assessment, providerFailure } from "../supabase/functions/server/provider.ts";
test("provider errors preserve safe categories without leaking upstream content", () => {
  for (const [status, code] of Object.entries({
    400: "AI_INPUT",
    401: "AI_CREDENTIAL",
    402: "AI_CREDIT",
    403: "AI_DENIED",
    404: "AI_MODEL",
    408: "AI_TIMEOUT",
    413: "AI_SIZE",
    429: "AI_RATE",
    500: "AI_BUSY",
    502: "AI_GATEWAY",
    503: "AI_BUSY",
    504: "AI_TIMEOUT",
  }))
    assert.equal(providerFailure(+status).code, code);
  assert.throws(() => assessment("null"), { code: "AI_FORMAT" });
  assert.throws(() => assessment("not json"), { code: "AI_FORMAT" });
  assert.equal(assessment('```json\n{"feedback":"good"}\n```').feedback, "good");
});
test("only explicit transient rejections retry; Retry-After and invalid output are respected", async (t) => {
  let n = 0;
  let reply;
  t.mock.method(globalThis, "fetch", async (url, options) => {
    n++;
    assert.equal(JSON.parse(options.body).stream, false);
    return reply();
  });
  const ask = (key = "fixture") => completion(key, "openai/gpt-4o-mini", "system", "user", 400);
  await assert.rejects(ask(""), { code: "AI_CONFIG" });
  assert.equal(n, 0);
  for (const status of [400, 401, 402, 403, 404, 413, 429]) {
    n = 0;
    reply = () => Response.json({ error: "private" }, { status, headers: { "Retry-After": "90" } });
    await assert.rejects(ask(), { code: providerFailure(status).code });
    assert.equal(n, 1);
  }
  n = 0;
  reply = () =>
    n === 1
      ? new Response(null, { status: 503 })
      : Response.json({ choices: [{ message: { content: "next question" } }] });
  assert.equal(await ask(), "next question");
  assert.equal(n, 2);
  reply = () => new Response("not json");
  await assert.rejects(ask(), { code: "AI_GATEWAY" });
  reply = () => Response.json({ choices: [] });
  await assert.rejects(ask(), { code: "AI_EMPTY" });
  reply = () =>
    Response.json({ choices: [{ finish_reason: "length", message: { content: "partial" } }] });
  await assert.rejects(ask(), { code: "AI_FORMAT" });
});
