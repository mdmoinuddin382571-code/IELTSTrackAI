import { exam } from "./exam/service.ts";
import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import * as kv from "./storage.ts";
const app = new Hono();

// Enable logger
app.use("*", logger(console.log));

// Enable CORS for all routes and methods
app.use(
  "/*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization", "apikey", "x-client-info"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
  }),
);

// Health check endpoint
app.get("/make-server-15330f1a/health", (c) => {
  return c.json({ status: "ok" });
});

import { account, authenticate, db, limit, Problem, profile } from "./accounts.ts";
app.onError((e, c) => {
  if (e instanceof Problem) return c.json({ error: e.message }, e.status as 400);
  console.error("Service failure", e.name);
  return c.json({ error: "Service unavailable. Please retry." }, 503);
});
const tests = [
  [
    "Library changes",
    "Following a trial in June, the library extended its opening hours in September. Only the ground floor remains open after six. The upper floors close early to reduce heating costs.",
    ["When did the permanent change begin?", "September"],
    ["Which floor stays open late?", "ground"],
    ["Which costs will fall?", "heating"],
  ],
  [
    "Rooftop gardens",
    "Of the twelve roofs inspected, only five could support deep soil. Engineers proposed lightweight trays for the others. The first planting took place in March, using herbs rather than flowers.",
    ["How many could support deep soil?", "five"],
    ["What containers were proposed?", "trays"],
    ["What was planted?", "herbs"],
  ],
  [
    "Travel habits",
    "A survey of commuters in York found that rain was not the main obstacle to cycling. Respondents cited traffic instead. The council has since funded a protected lane near the station.",
    ["Where was the survey conducted?", "York"],
    ["What discouraged cycling most?", "traffic"],
    ["Which building is near the new lane?", "station"],
  ],
];
app.post("/make-server-15330f1a/account", async (c) => {
  const { op, value, handle } = await c.req.json<{
    op: string;
    value: Record<string, unknown>;
    handle?: string;
  }>();
  const ip = c.req.header("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  c.header("Cache-Control", "no-store");
  return c.json(await account(op, value || {}, handle || "", ip));
});
app.post("/make-server-15330f1a/work", async (c) => {
  const { op, value, id, handle } = await c.req.json<{
    op: string;
    value: unknown;
    id: string | number;
    handle?: string;
  }>();
  const { user } = await authenticate(handle || "");
  const key = "student:" + user.id,
    role = user.app_metadata.role || "student",
    superuser = role === "super_admin",
    admin = superuser || role === "admin";
  if (op === "exam") return c.json(await exam(user.id, value, admin));
  const session = "mock:" + user.id;
  const now = Date.now();
  if (admin && op === "users") {
    const page = typeof id === "number" && Number.isSafeInteger(id) && id > 0 ? id : 1;
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 50 });
    if (error) throw error;
    const rows = await db
      .from("ielts_profiles")
      .select("id,username,full_name,deletion_requested_at")
      .in(
        "id",
        data.users.map((u) => u.id),
      );
    if (rows.error) throw rows.error;
    return c.json({
      users: data.users.map((u) => ({
        ...rows.data.find((r) => r.id === u.id),
        id: u.id,
        role: u.app_metadata.role || "student",
        created: u.created_at,
        suspended: Date.parse(String(Reflect.get(u, "banned_until"))) > now,
        self: u.id === user.id,
      })),
    });
  }
  if (
    admin &&
    typeof id === "string" &&
    id !== user.id &&
    (op === "suspend" || op === "reactivate" || op === "role")
  ) {
    const target = (await db.auth.admin.getUserById(id)).data.user;
    const previous = target?.app_metadata.role || "student";
    if (
      !target ||
      previous === "super_admin" ||
      (!superuser && (previous !== "student" || op === "role"))
    )
      throw new Problem("Not permitted.", 403);
    if (op === "role" && value !== "student" && value !== "admin")
      throw new Problem("Invalid role.");
    const { error } = await db.auth.admin.updateUserById(
      id,
      op === "role"
        ? { app_metadata: { role: value } }
        : { ban_duration: op === "suspend" ? "876000h" : "none" },
    );
    if (error) throw error;
    await kv.set("audit:" + crypto.randomUUID(), {
      op,
      now,
      user: user.id,
      target: id,
      previous,
      role: op === "role" ? value : null,
    });
    return c.json({ ok: true });
  }
  if (
    admin &&
    op === "mock" &&
    typeof id === "number" &&
    [0, 1, 2].includes(id) &&
    Array.isArray(value) &&
    value.length === 8 &&
    value.every((x) => typeof x === "string" && x.trim() && x.length < 3000)
  ) {
    await kv.set("mockContent:" + id, [
      value[0],
      value[1],
      value.slice(2, 4),
      value.slice(4, 6),
      value.slice(6),
    ]);
    await kv.set("audit:" + crypto.randomUUID(), { op, id, now, user: user.id });
    return c.json({ ok: true });
  }
  const content = () =>
    Promise.all(tests.map(async (fallback, i) => (await kv.get("mockContent:" + i)) || fallback));
  if (op === "load")
    return c.json({
      profile: await profile(user),
      announcement: await kv.get("announcement"),
      mockTitles: (await content()).map((t) => t[0]),
      state: (await kv.get(key)) || {},
      role,
      lesson: await kv.get("lesson"),
    });
  if (
    op === "save" &&
    (!value ||
      typeof value !== "object" ||
      Array.isArray(value) ||
      JSON.stringify(value).length >= 500000)
  )
    return c.json(
      { error: "Study data too large. Export your history before clearing old conversations." },
      413,
    );
  if (op === "save") {
    await kv.set(key, value);
    return c.json({ ok: true });
  }
  if (admin && op === "admin") {
    const students = await kv.getByPrefix("student:");
    return c.json({
      students: students.length,
      announcement: await kv.get("announcement"),
      tests: await content(),
      audit: superuser
        ? (await kv.getByPrefix("audit:")).sort((a, b) => b.now - a.now).slice(0, 50)
        : [],
      attempts: students.reduce((n, d) => n + (Array.isArray(d.results) ? d.results.length : 0), 0),
      model: await kv.get("model"),
      lesson: await kv.get("lesson"),
    });
  }
  if (
    typeof value === "string" &&
    value.length < 5000 &&
    ((admin && ["lesson", "announcement"].includes(op)) ||
      (superuser && op === "model" && /^[\w.-]+\/[\w.-]+$/.test(value)))
  ) {
    await kv.set(op, value);
    await kv.set("audit:" + crypto.randomUUID(), { op, now, user: user.id });
    return c.json({ ok: true });
  }
  let m = await kv.get(session);
  if (op === "start" && !m && typeof id === "number" && [0, 1, 2].includes(id)) {
    m = {
      id,
      content: (await kv.get("mockContent:" + id)) || tests[id],
      end: now + 300000,
      answers: ["", "", ""],
    };
    await kv.set(session, m);
  }
  if (m && ["start", "answer", "finish"].includes(op)) {
    const [title, text, ...pairs]: [string, string, ...string[][]] = m.content || tests[m.id];
    const questions = pairs.map((p) => p[0]);
    const keys = pairs.map((p) => p[1]);
    if (
      op === "answer" &&
      now < m.end &&
      Array.isArray(value) &&
      value.length === 3 &&
      value.every((a) => typeof a === "string" && a.length <= 100)
    ) {
      m.answers = value;
      await kv.set(session, m);
    }
    if (now >= m.end || op === "finish") {
      const result = {
        id: m.id,
        end: m.end,
        answers: m.answers,
        title,
        text,
        questions,
        keys,
        mode: "Mini mock",
        skill: "Reading",
        date: now,
        score: keys.filter((k, i) => k.toLowerCase() === m.answers[i].trim().toLowerCase()).length,
      };
      await kv.set("report:" + user.id + ":" + m.end, result);
      await kv.del(session);
      return c.json({ result });
    }
    return c.json({ id: m.id, end: m.end, answers: m.answers, now, title, text, questions });
  }
  if (
    op === "ai" &&
    typeof id === "string" &&
    ["examiner", "tutor", "writing", "speaking", "plan"].includes(id) &&
    typeof value === "string" &&
    value.length <= 16000
  ) {
    if (m && now < m.end) return c.json({ error: "Finish your mock before using AI." }, 403);
    const active = await db
      .from("ielts_exams")
      .select("id")
      .eq("owner_id", user.id)
      .eq("finished", false)
      .maybeSingle();
    if (active.error) return c.json({ error: "Unable to verify exam status." }, 503);
    if (active.data)
      return c.json({ error: "Finish your active examination before using AI." }, 403);
    const api = Deno.env.get("OPENROUTER_API_KEY");
    if (!api) return c.json({ error: "OpenRouter configuration required." }, 503);
    await limit("ai:" + user.id, 40, 3600);
    const prompts = {
      examiner:
        "Ask only ONE brief natural follow-up IELTS speaking question in English based on the conversation. No feedback.",
      tutor: "Teach IELTS. Use the requested language for explanations, English for exam content.",
      writing:
        "Give unofficial estimated IELTS practice bands for Task Response/Achievement, Coherence, Lexical Resource and Grammar and an average. Quote specific evidence, corrections and next steps. Do not score insufficient samples.",
      speaking:
        "Assess this transcript for vocabulary, grammar and coherence with corrections. Pronunciation not assessed. No overall band.",
      plan: "Recommend a concise study schedule based on the supplied progress and available minutes.",
    };
    try {
      const model = (await kv.get("model")) || "openai/gpt-4o-mini";
      const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${api}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model,
          max_tokens: 1300,
          messages: [
            {
              role: "system",
              content:
                prompts[id as keyof typeof prompts] +
                " Never claim official status or invent evidence.",
            },
            { role: "user", content: value },
          ],
        }),
        signal: AbortSignal.timeout(45000),
      });
      if (response.status === 429)
        return c.json({ error: "AI provider is busy. Try again shortly." }, 429);
      const data = await response.json();
      const text = data.choices?.[0]?.message?.content;
      if (response.ok && typeof text === "string" && text.trim()) return c.json({ text, model });
    } catch (e) {
      if (e instanceof Error && e.name === "TimeoutError")
        return c.json({ error: "AI request timed out. Please retry." }, 504);
      console.warn("AI provider request failed");
    }
    return c.json({ error: "AI unavailable. Check provider credits or model and retry." }, 503);
  }
  return c.json({ error: "Action unavailable or not permitted." }, 403);
});
Deno.serve(app.fetch);
