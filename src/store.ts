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
async function request(
  route: string,
  op: string,
  value?: unknown,
  id?: unknown,
  handle = session(),
  token?: string,
) {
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
      signal: AbortSignal.timeout(op === "ai" || op === "exam" ? 52000 : 20000),
    },
  );
  const body = await r.json();
  if (
    r.status === 401 &&
    handle &&
    handle === session() &&
    body.error?.startsWith("Session expired")
  ) {
    remember();
    location.replace("/");
  }
  if (!r.ok) throw Error(body.error || body.message || "Learning service unavailable.");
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
