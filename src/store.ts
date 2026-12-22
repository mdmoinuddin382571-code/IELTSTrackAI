import { createClient } from "@supabase/supabase-js";
import { projectId, publicAnonKey } from "../utils/supabase/info";
import { createContext, useContext } from "react";
export const db = createClient(`https://${projectId}.supabase.co`, publicAnonKey);
export async function api(op: string, value?: unknown, id?: unknown) {
  const {
    data: { session },
  } = await db.auth.getSession();
  if (!session) throw Error("Sign in to access server features.");
  const r = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-15330f1a/work`, {
    method: "POST",
    headers: {
      apikey: publicAnonKey,
      Authorization: `Bearer ${session.access_token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ op, value, id }),
  });
  const body = await r.json();
  if (!r.ok) throw Error(body.error || body.message || "Could not reach learning service.");
  return body;
}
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
