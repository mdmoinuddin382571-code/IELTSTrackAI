import { projectId, publicAnonKey } from "../utils/supabase/info";
import { createContext, useContext } from "react";
const key = "ielts-session";
export const session = () => sessionStorage.getItem(key) || localStorage.getItem(key);
export function remember(handle?: string, persist = false) {
  sessionStorage.removeItem(key);
  localStorage.removeItem(key);
  sessionStorage.removeItem("demo");
  if (handle) (persist ? localStorage : sessionStorage).setItem(key, handle);
}
export class ExpiredSession extends Error {}
export class ServiceError extends Error {
  constructor(
    message: string,
    readonly retryable = false,
  ) {
    super(message);
  }
}
const failures: Record<string, string> = {
  AI_CONFIG: "AI is not configured on this server. Contact the administrator.",
  AI_CREDENTIAL: "The AI provider rejected the server credential. Contact the administrator.",
  AI_CREDIT: "AI credits are exhausted. Contact the administrator.",
  AI_DENIED: "This AI request is not permitted by the provider.",
  AI_MODEL: "The selected AI model is unavailable. Contact the administrator.",
  AI_INPUT: "The AI request was rejected. Check the format or shorten your response.",
  AI_SIZE: "The AI request is too large. Shorten your response.",
  AI_TIMEOUT: "The AI provider timed out. Your answers are preserved.",
  AI_RATE: "The AI provider is busy. Please wait before trying again.",
  AI_NETWORK: "The learning server could not reach the AI provider.",
  AI_GATEWAY: "The AI gateway returned an invalid response.",
  AI_BUSY: "The AI provider is temporarily busy.",
  AI_EMPTY: "The AI returned no usable response.",
  AI_FORMAT: "The AI response was incomplete or malformed. No assessment was saved.",
  DB_SETUP:
    "This service has not finished its database setup yet. Please contact the site administrator.",
  SERVER_CONFIG: "This service is not fully configured yet. Please contact the site administrator.",
  BOOT_ERROR:
    "The server failed to start. Please try again later or contact the site administrator.",
  REG_FAILED: "Registration is temporarily unavailable. Please try again shortly.",
};
async function request(
  route: string,
  op: string,
  value?: unknown,
  id?: unknown,
  handle = session(),
  token?: string,
) {
  const ai =
    op === "ai" ||
    op === "checkAI" ||
    (op === "exam" && (value as { action?: string })?.action === "assess");
  const r = await fetch(
    `https://${projectId}.supabase.co/functions/v1/make-server-15330f1a/${route}`,
    {
      method: "POST",
      headers: {
        apikey: publicAnonKey,
        Authorization: `Bearer ${publicAnonKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ op, value, id, handle, guest: !handle && route === "work", token }),
      signal: AbortSignal.timeout(ai || op === "exam" ? 52000 : 20000),
    },
  ).catch((e) => {
    if (e?.name === "TimeoutError")
      throw new ServiceError("The request timed out. Check your saved work before retrying.", true);
    throw new ServiceError(
      ai
        ? "Unable to connect to the AI service. Please retry."
        : "Unable to reach the learning service. Check your connection and retry.",
      true,
    );
  });
  const raw = await r.text().catch(() => "");
  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    body = null;
  }
  if (r.status === 520 && raw.trim() === "Origin is disallowed")
    throw new ServiceError(
      "A network gateway blocked this request (520). Try another network or contact the administrator.",
    );
  if (!r.ok && typeof body?.code === "string" && Object.hasOwn(failures, body.code)) {
    const wait =
      Number.isSafeInteger(body.retryAfter) && body.retryAfter > 0
        ? ` Wait ${body.retryAfter} seconds.`
        : "";
    throw new ServiceError(
      failures[body.code] + wait,
      [
        "AI_RATE",
        "AI_TIMEOUT",
        "AI_GATEWAY",
        "AI_NETWORK",
        "AI_BUSY",
        "AI_EMPTY",
        "AI_FORMAT",
        "REG_FAILED",
      ].includes(body.code),
    );
  }
  if (r.status === 401) {
    const expired =
      body?.code === "ACCOUNT_EXPIRED" || body?.error === "Session expired. Please sign in again.";
    if (handle && expired && handle === session()) {
      window.dispatchEvent(new Event("account-expired"));
      throw new ExpiredSession(
        "Your account session has expired. Reconnect to sync saved progress.",
      );
    }
    throw Error(
      handle
        ? "The learning service could not authorize this request. Please retry."
        : "Guest access is unavailable on this server. Please retry later.",
    );
  }
  if (r.status === 429)
    throw Error(
      ai
        ? "AI usage limit reached. Please try again later."
        : "Too many requests. Please try again later.",
    );
  const statusMessages: Record<number, string> = {
    400: "The server could not process this request.",
    403: "Access denied. Check your permissions.",
    404: "Learning endpoint not found. Check the Edge Function deployment.",
    408: "The learning request timed out.",
    413: "Your request is too large. Reduce the text or recording length.",
    500: "The learning server encountered an internal error.",
    502: "The learning gateway could not reach the service.",
    503: "The service is temporarily unavailable. Please try again in a moment.",
    504: "The learning gateway timed out.",
    520: "The gateway rejected the learning request. Check the published domain and service configuration.",
  };
  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body) ||
    r.status >= 500 ||
    r.status === 413
  )
    throw new ServiceError(
      (statusMessages[r.status] || "The learning service returned an invalid response.") +
        ` (${r.status})`,
      [408, 500, 502, 503, 504].includes(r.status),
    );
  if (!r.ok)
    throw Error(typeof body.error === "string" ? body.error : "Unable to complete this request.");
  if (op === "exam") {
    const action = (value as { action: string }).action;
    if (
      action === "list"
        ? !Array.isArray(body.list) || !Array.isArray(body.issues)
        : !body.id ||
          !Array.isArray(body.parts) ||
          !Array.isArray(body.results) ||
          !Number.isInteger(body.revision) ||
          (!handle && !body.token)
    )
      throw new ServiceError(
        "The exam service sent an incomplete session. Reconnect before continuing.",
        true,
      );
  }
  if (op === "ai" && (typeof body.text !== "string" || !body.text.trim()))
    throw Error("No AI response received. Please retry.");
  return body;
}
export const account = (op: string, value?: unknown) => request("account", op, value);
const attempts = new Map<string, any>();
let mini: string | undefined;
const drafts = new Map<string, string>();
export const memoryCache = {
  getItem: (k: string) => drafts.get(k),
  setItem: (k: string, v: string) => drafts.set(k, v),
  removeItem: (k: string) => drafts.delete(k),
};
const defaults = {
  ready: true,
  type: "Academic",
  language: "English",
  minutes: 30,
};
export const guestState: Record<string, any> = { ...defaults };
export const temporaryClips = new Map<string, Blob>();
const changes: Record<string, any> = {};
export function saveGuest(p: Record<string, any>) {
  Object.assign(guestState, p);
  Object.assign(changes, p);
}
export function hasGuestWork() {
  return !!(attempts.size || Object.keys(changes).length);
}
export function discardGuest(transferred = false) {
  if (!transferred) temporaryClips.clear();
  for (const key of Object.keys(guestState)) delete guestState[key];
  Object.assign(guestState, defaults);
  attempts.clear();
  drafts.clear();
  mini = undefined;
  for (const k of Object.keys(changes)) delete changes[k];
}
let pending = Promise.resolve();
export async function transferGuest(state: any, handle: string) {
  await pending;
  for (const row of attempts.values()) {
    const cached = drafts.get("draft:" + row.id);
    if (cached && !row.finished) {
      const { start, d } = JSON.parse(cached);
      if (start === row.start)
        await api(
          "exam",
          { action: "save", id: row.id, revision: row.revision, draft: d },
          undefined,
          null,
        );
    }
    await request("work", "importExam", attempts.get(row.id).token, undefined, handle);
  }
  const merged = { ...defaults, ...state };
  for (const [key, v] of Object.entries(changes))
    if (
      !state.ready ||
      !state[key] ||
      key.startsWith("done:") ||
      key.startsWith("mark:") ||
      key.startsWith("saved:")
    )
      merged[key] = v;
  merged.results = [...(changes.results || []), ...(state.results || [])];
  merged.completionDays = { ...state.completionDays, ...changes.completionDays };
  await request("work", "save", merged, undefined, handle);
  discardGuest(true);
  return merged;
}
export function api(op: string, value?: any, id?: unknown, handle = session()): Promise<any> {
  if (handle) return request("work", op, value, id, handle);
  if (op === "exam" && value.action === "list")
    return Promise.resolve({ list: [...attempts.values()].reverse(), issues: [] });
  if (
    op === "ai" &&
    (mini ||
      [...attempts.values()].some(
        (r) => !r.finished && !(r.module === "Speaking" && id === "examiner"),
      ))
  )
    return Promise.reject(Error("Finish your exam before using AI."));
  if (!["exam", "start", "answer", "finish"].includes(op))
    return request("work", op, value, id, null);
  const job = pending.then(async () => {
    if (op !== "exam") {
      const data = await request("work", op, value, id, null, mini);
      mini = data.token;
      return data;
    }
    const row = attempts.get(value.id);
    if (value.action === "start" && [...attempts.values()].some((r) => !r.finished))
      throw Error("Resume your current examination.");
    if (!row && value.action !== "start")
      throw Error("This guest session ended. Start a new test.");
    const data = await request("work", op, value, id, null, row?.token);
    attempts.set(data.id, {
      ...data,
      finished: !data.module,
      parts: undefined,
      draft: undefined,
      results: data.results.map(({ module, score, band }: any) => ({ module, score, band })),
    });
    return data;
  });
  pending = job.then(
    () => {},
    () => {},
  );
  return job;
}
export const ctx = createContext<any>(null);
export function useStudent() {
  return useContext(ctx);
}
export const day = (d = new Date()) =>
  new Date(+d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
