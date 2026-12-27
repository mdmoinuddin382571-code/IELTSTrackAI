import { createClient } from "@supabase/supabase-js";
import { projectId, publicAnonKey } from "../utils/supabase/info";
import { account } from "./store";
// Browser-side PKCE only. The anon key is public; no secret or service key is used here.
// The OAuth session is exchanged for the app's own handle on the server, then removed from the browser.
const storageKey = "ielts-oauth";
const client = () =>
  createClient(`https://${projectId}.supabase.co`, publicAnonKey, {
    auth: {
      flowType: "pkce",
      detectSessionInUrl: false,
      autoRefreshToken: false,
      persistSession: true,
      storageKey,
      storage: window.localStorage,
    },
  });
export const callbackUrl = () => location.origin + "/auth/callback";
export class GoogleError extends Error {}
const failed = "Google sign-in was unsuccessful. Please try again.";
function clear() {
  // Do not call signOut: that would revoke the server session the app handle depends on.
  for (const key of Object.keys(localStorage))
    if (key.startsWith(storageKey)) localStorage.removeItem(key);
}
export async function startGoogle(next: string) {
  sessionStorage.setItem("destination", next);
  const { error } = await client().auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: callbackUrl(), queryParams: { prompt: "select_account" } },
  });
  if (error) {
    console.warn("Google sign-in could not start", error.status);
    throw new GoogleError("Google sign-in could not be started. Please try again.");
  }
}
let running: Promise<{ handle: string; created: boolean }> | undefined;
export function finishGoogle() {
  const query = new URLSearchParams(location.search),
    hash = new URLSearchParams(location.hash.slice(1));
  const denied = query.get("error") || hash.get("error");
  if (denied) {
    clear();
    console.warn("Google sign-in returned an error", query.get("error_code") || denied);
    return Promise.reject(
      new GoogleError(denied === "access_denied" ? "Google sign-in was cancelled." : failed),
    );
  }
  const code = query.get("code");
  if (!code) return Promise.reject(new GoogleError(failed));
  // React may run the effect twice. A code can only be exchanged once.
  return (running ??= (async () => {
    try {
      const { data, error } = await client().auth.exchangeCodeForSession(code);
      if (error || !data.session) {
        console.warn("Google code exchange failed", error?.status);
        throw new GoogleError(failed);
      }
      return await account("oauth", { accessToken: data.session.access_token });
    } finally {
      clear();
    }
  })());
}
