import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import * as kv from "./kv_store.tsx";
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

import { createClient } from "jsr:@supabase/supabase-js@2.49.8";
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
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
app.post("/make-server-15330f1a/work", async (c) => {
  const token = c.req.header("Authorization")?.replace(/^Bearer /, "");
  if (!token) return c.json({ error: "Sign in first" }, 401);
  const {
    data: { user },
  } = await db.auth.getUser(token);
  if (!user) return c.json({ error: "Session expired. Please sign in again." }, 401);
  const { op, value, id } = await c.req.json();
  const key = "student:" + user.id,
    role = user.app_metadata.role || "student",
    superuser = role === "super_admin",
    admin = superuser || role === "admin";
  const session = "mock:" + user.id;
  const now = Date.now();
  let m = await kv.get(session);
  if (op === "load")
    return c.json({ state: (await kv.get(key)) || {}, role, lesson: await kv.get("lesson") });
  if (op === "save" && JSON.stringify(value).length < 500000) {
    await kv.set(key, value);
    return c.json({ ok: true });
  }
  if (admin && op === "admin") {
    const students = await kv.getByPrefix("student:");
    return c.json({
      students: students.length,
      attempts: students.reduce((n, d) => n + (Array.isArray(d.results) ? d.results.length : 0), 0),
      model: await kv.get("model"),
      lesson: await kv.get("lesson"),
    });
  }
  if (
    typeof value === "string" &&
    value.length < 5000 &&
    ((admin && op === "lesson") ||
      (superuser && op === "model" && /^[\w.-]+\/[\w.-]+$/.test(value)))
  ) {
    await kv.set(op, value);
    await kv.set("audit:" + crypto.randomUUID(), { op, now, user: user.id });
    return c.json({ ok: true });
  }
  if (op === "start" && !m && [0, 1, 2].includes(id)) {
    m = { id, end: now + 300000, answers: ["", "", ""] };
    await kv.set(session, m);
  }
  if (m && ["start", "answer", "finish"].includes(op)) {
    const [title, text, ...pairs] = tests[m.id];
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
        ...m,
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
    return c.json({ ...m, now, title, text, questions });
  }
  if (
    op === "ai" &&
    ["examiner", "tutor", "writing", "speaking", "plan"].includes(id) &&
    typeof value === "string" &&
    value.length <= 16000
  ) {
    if (m && now < m.end) return c.json({ error: "Finish your mock before using AI." }, 403);
    const api = Deno.env.get("OPENROUTER_API_KEY");
    if (!api) return c.json({ error: "OpenRouter configuration required." }, 503);
    const quota = "usage:" + user.id + ":" + Math.floor(now / 3600000),
      count = Number((await kv.get(quota)) || 0);
    if (count >= 40) return c.json({ error: "Hourly limit reached." }, 429);
    await kv.set(quota, count + 1);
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
      const data = await response.json();
      const text = data.choices?.[0]?.message?.content;
      if (response.ok && typeof text === "string" && text) return c.json({ text, model });
    } catch {}
    return c.json({ error: "AI unavailable. Check provider credits or model and retry." }, 503);
  }
  return c.json({ error: "Action unavailable or not permitted." }, 403);
});
Deno.serve(app.fetch);
