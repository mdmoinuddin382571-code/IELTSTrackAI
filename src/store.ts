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
      body: JSON.stringify({ op, value, id, handle }),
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
    location.replace("/login?next=" + encodeURIComponent(location.pathname));
  }
  if (!r.ok) throw Error(body.error || body.message || "Learning service unavailable.");
  return body;
}
export const account = (op: string, value?: unknown) => request("account", op, value);
export const api = (op: string, value?: unknown, id?: unknown, handle = session()) =>
  request("work", op, value, id, handle);
export const ctx = createContext<any>(null);
export function useStudent() {
  return useContext(ctx);
}
export const day = (d = new Date()) =>
  new Date(+d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
export const goDemo = () => {
  sessionStorage.demo = "yes";
  location.assign("/onboarding");
};
