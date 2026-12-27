import { createClient, type SupabaseClient, type User } from "jsr:@supabase/supabase-js@2.49.8";
// Missing secrets must not stop the function from booting: a boot failure reaches the browser as an
// opaque gateway 503. Resolve them on first use so the API can report SERVER_CONFIG instead.
export class ConfigError extends Error {
  constructor(public variable: string) {
    super("Missing server configuration");
  }
}
export function required(name: string) {
  const value = Deno.env.get(name)?.trim();
  if (!value) throw new ConfigError(name);
  return value;
}
const options = {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
};
// deno-lint-ignore no-explicit-any
type Client = SupabaseClient<any, "public", any>;
let service: Client | undefined;
export const db = new Proxy({} as Client, {
  get(_, key) {
    service ??= createClient(
      required("SUPABASE_URL"),
      required("SUPABASE_SERVICE_ROLE_KEY"),
      options,
    );
    return Reflect.get(service, key);
  },
});
const auth = () =>
  createClient(required("SUPABASE_URL"), required("SUPABASE_ANON_KEY"), options).auth;
const alias = () => `${crypto.randomUUID()}@login.invalid`;
const usernamePattern = /^[a-z0-9_]{3,24}$/;
const field = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const contacts = (u: User) => ({
  email: u.email_confirmed_at && u.email && !u.email.endsWith("@login.invalid") ? u.email : null,
  phone: u.phone_confirmed_at && u.phone ? "+" + u.phone.replace(/^\+/, "") : null,
});
export class Problem extends Error {
  constructor(
    message: string,
    public status = 400,
    public code?: string,
  ) {
    super(message);
  }
}
function requireValue(ok: unknown, message: string, status = 400): asserts ok {
  if (!ok) throw new Problem(message, status);
}
async function hash(value: string) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes), (x) => x.toString(16).padStart(2, "0")).join("");
}
export async function limit(key: string, ceiling: number, duration = 900) {
  const { data, error } = await db.rpc("ielts_allow", { k: await hash(key), ceiling, duration });
  if (error) throw error;
  requireValue(data, "Too many attempts. Please try again later.", 429);
}
function password(v: unknown): asserts v is string {
  requireValue(
    typeof v === "string" && v.length >= 8 && new TextEncoder().encode(v).length <= 72,
    "Use at least 8 characters and at most 72 bytes.",
  );
}
async function resolve(username: string) {
  const { data, error } = await db
    .from("ielts_profiles")
    .select("id")
    .eq("username", username)
    .maybeSingle();
  if (error) throw error;
  return data ? (await db.auth.admin.getUserById(data.id)).data.user?.email : null;
}
const sessionError = "Session expired. Please sign in again.";
export async function authenticate(token: string) {
  requireValue(token.length === 72, sessionError, 401);
  const digest = await hash(token);
  const { data, error } = await db
    .from("ielts_sessions")
    .select("user_id,session_id")
    .eq("digest", digest)
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();
  if (error) throw error;
  requireValue(data, sessionError, 401);
  const {
    data: { user },
    error: lookup,
  } = await db.auth.admin.getUserById(data.user_id);
  if (lookup && lookup.status !== 404) throw lookup;
  requireValue(
    user &&
      !(Date.parse((user as User & { banned_until?: string }).banned_until || "") > Date.now()),
    sessionError,
    401,
  );
  return { user, digest, sessionId: data.session_id };
}
async function profile(user: User) {
  const { data, error } = await db
    .from("ielts_profiles")
    .select("username,full_name,deletion_requested_at")
    .eq("id", user.id)
    .single();
  if (error) throw error;
  const sessions = await db
    .from("ielts_sessions")
    .select("created_at,expires_at")
    .eq("user_id", user.id)
    .gt("expires_at", new Date().toISOString());
  if (sessions.error) throw sessions.error;
  const picture = user.user_metadata?.avatar_url ?? user.user_metadata?.picture;
  const avatar =
    typeof picture === "string" && /^https:\/\/[^\s"'<>]{1,500}$/.test(picture) ? picture : null;
  const google = !!user.identities?.some((i) => i.provider === "google");
  return { ...data, ...contacts(user), avatar, google, sessions: sessions.data };
}
export { profile };
function contact(method: unknown, raw: unknown) {
  const value = field(raw).toLowerCase();
  if (method === "phone") {
    requireValue(
      /^\+[1-9]\d{7,14}$/.test(value),
      "Enter a phone number with country code, e.g. +8801712345678.",
    );
    return { phone: value };
  }
  requireValue(
    method === "email" &&
      value.length <= 254 &&
      /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value) &&
      !value.endsWith(".invalid"),
    "Enter a valid recovery email.",
  );
  return { email: value };
}
function sessionIdOf(jwt: string) {
  try {
    return JSON.parse(atob(jwt.split(".")[1].replaceAll("-", "+").replaceAll("_", "/"))).session_id;
  } catch {
    return undefined;
  }
}
// The browser only ever holds this opaque handle; the Auth session stays on the server side of the link.
async function issueHandle(accessToken: string, userId: string, days: number) {
  const session_id = sessionIdOf(accessToken);
  requireValue(typeof session_id === "string", "Sign-in could not be completed. Please try again.");
  const handle = crypto.randomUUID() + crypto.randomUUID();
  const { error } = await db.from("ielts_sessions").insert({
    digest: await hash(handle),
    session_id,
    user_id: userId,
    expires_at: new Date(Date.now() + days * 86400000).toISOString(),
  });
  if (error) throw error;
  return handle;
}
export async function account(op: string, v: Record<string, unknown>, token: string, ip: string) {
  const client = auth();
  const username = field(v.username).toLowerCase(),
    name = field(v.name);
  if (["register", "login", "recover", "reset"].includes(op)) await limit("ip:" + ip, 60);
  if (op === "register" || op === "login") {
    const legacy =
      op === "login" &&
      username.includes("@") &&
      !username.endsWith(".invalid") &&
      username.length <= 254;
    requireValue(
      legacy || usernamePattern.test(username),
      "Use 3–24 letters, numbers or underscores.",
    );
    await limit("login:" + username, 10);
    let email: string | null | undefined;
    if (op === "register") {
      password(v.password);
      requireValue(v.confirm === undefined || v.confirm === v.password, "Passwords do not match.");
      requireValue(name && name.length <= 100, "Enter your full name.");
      email = alias();
      const taken = await db
        .from("ielts_profiles")
        .select("id")
        .eq("username", username)
        .maybeSingle();
      if (taken.error) throw taken.error;
      requireValue(!taken.data, "That username is already taken. Choose another.", 409);
      const { error } = await db.auth.admin.createUser({
        email,
        password: v.password,
        email_confirm: true,
        user_metadata: { name },
        app_metadata: { ielts_username: username },
      });
      if (error) {
        // Status and code only: never log the submitted username, password or name.
        console.warn(
          "Registration rejected by Auth",
          error.status,
          (error as { code?: string }).code,
        );
        // A concurrent request can claim the username between the check and the insert.
        const raced = await db
          .from("ielts_profiles")
          .select("id")
          .eq("username", username)
          .maybeSingle();
        requireValue(!raced.data, "That username is already taken. Choose another.", 409);
        if ((error.status ?? 500) >= 500)
          throw new Problem(
            "Registration is temporarily unavailable. Please try again shortly.",
            503,
            "REG_FAILED",
          );
        requireValue(false, "Account could not be created. Check your password and try again.");
      }
    } else email = legacy ? username : await resolve(username);
    requireValue(
      typeof v.password === "string" && v.password.length > 0 && v.password.length <= 1024,
      "Enter your password.",
    );
    const signIn = await client.signInWithPassword({
      email: email || alias(),
      password: v.password,
    });
    const session = signIn.data.session;
    if (!session && op === "register")
      console.warn("Sign-in after registration failed", signIn.error?.status);
    requireValue(
      session && session.user.email === email,
      op === "register" ? "Account created. Please sign in." : "Incorrect username or password.",
    );
    const handle = await issueHandle(
      session.access_token,
      session.user.id,
      v.remember === true ? 30 : 1,
    );
    return { handle, ownerId: session.user.id };
  }
  if (op === "oauth") {
    await limit("oauth:" + ip, 30);
    const failed = "Google sign-in was unsuccessful. Please try again.";
    const jwt = typeof v.accessToken === "string" ? v.accessToken : "";
    requireValue(jwt.length > 20 && jwt.length < 4096 && jwt.split(".").length === 3, failed);
    // Auth verifies the signature, expiry and that the session still exists.
    const { data, error } = await db.auth.getUser(jwt);
    const user = data.user as (User & { banned_until?: string }) | null;
    if (error || !user) console.warn("OAuth token rejected", error?.status);
    requireValue(user && !(Date.parse(user.banned_until || "") > Date.now()), failed);
    requireValue(
      user.identities?.some((i) => i.provider === "google"),
      failed,
    );
    requireValue(
      user.email_confirmed_at && user.email,
      "Your Google account has no verified email address.",
    );
    const handle = await issueHandle(jwt, user.id, 30);
    // An account created seconds ago by this sign-in is new; anything older is a returning user.
    return { handle, ownerId: user.id, created: Date.now() - Date.parse(user.created_at) < 120000 };
  }
  if (op === "recover" || op === "reset") {
    const target = contact(v.method, v.contact);
    await limit(op + ":" + JSON.stringify(target), op === "recover" ? 3 : 6);
    if (op === "recover") {
      // Do not distinguish missing accounts or provider errors in public responses.
      const result = target.phone
        ? await client.signInWithOtp({ phone: target.phone, options: { shouldCreateUser: false } })
        : await client.resetPasswordForEmail(target.email!);
      if (result.error) console.warn("Recovery delivery unavailable", result.error.status);
      return { ok: true };
    }
    password(v.password);
    const code = field(v.code);
    const res = target.phone
      ? await client.verifyOtp({ phone: target.phone, token: code, type: "sms" })
      : await client.verifyOtp({ email: target.email!, token: code, type: "recovery" });
    const u = res.data.user;
    requireValue(
      u &&
        res.data.session &&
        (target.phone ? contacts(u).phone === target.phone : contacts(u).email === target.email),
      "Invalid or expired code.",
    );
    const changed = await client.updateUser({ password: v.password });
    requireValue(
      !changed.error,
      "Could not update password. Request a new code and choose a different password.",
    );
    const { error } = await client.signOut({ scope: "global" });
    if (error) throw error;
    return { ok: true };
  }
  const { user, digest } = await authenticate(token);
  if (op === "logout" || op === "logoutAll") {
    const q = db.from("ielts_sessions").delete().eq("user_id", user.id);
    const { error } = await (op === "logout" ? q.eq("digest", digest) : q);
    if (error) throw error;
    return { ok: true };
  }
  await limit("settings:" + user.id, 20);
  if (op === "profile") {
    requireValue(
      usernamePattern.test(username) && name && name.length <= 100,
      "Check your name and username.",
    );
    const { error } = await db
      .from("ielts_profiles")
      .update({ username, full_name: name })
      .eq("id", user.id);
    requireValue(!error, "Profile not saved. Try another username.");
    return profile(user);
  }
  requireValue(user.email && typeof v.current === "string", "Enter your current password.");
  await limit("reauth:" + user.id, 8);
  const verified = await client.signInWithPassword({ email: user.email, password: v.current });
  requireValue(verified.data.user?.id === user.id, "Check your current password.");
  try {
    if (op === "password") {
      password(v.password);
      const { error } = await client.updateUser({ password: v.password });
      requireValue(!error, "Choose a different, stronger password.");
      const out = await client.signOut({ scope: "global" });
      if (out.error) throw out.error;
      return { ok: true };
    }
    if (op === "deleteRequest") {
      const { error } = await db
        .from("ielts_profiles")
        .update({ deletion_requested_at: new Date().toISOString() })
        .eq("id", user.id);
      if (error) throw error;
      return profile(user);
    }
    if (op === "remove") {
      await limit("remove:" + user.id, 1, 60);
      const existing = contacts(user);
      requireValue(
        existing.email && existing.phone && ["email", "phone"].includes(String(v.method)),
        "Keep at least one verified method.",
      );
      const result = await db.auth.admin.updateUserById(
        user.id,
        v.method === "phone" ? { phone: "" } : { email: alias(), email_confirm: true },
      );
      requireValue(result.data.user, "Could not remove this recovery method.");
      return profile(result.data.user);
    }
    const target = contact(v.method, v.contact);
    if (op === "enroll") {
      await limit("send:" + JSON.stringify(target), 3);
      const { error } = await client.updateUser(target);
      requireValue(
        (error as { code?: string } | null)?.code !== "email_exists" &&
          (error as { code?: string } | null)?.code !== "phone_exists",
        target.phone
          ? "This phone number is already registered."
          : "This email is already registered.",
        409,
      );
      requireValue(!error, "Could not send a code. Check your details or contact support.");
      return { ok: true };
    }
    requireValue(op === "verify", "Unknown operation.");
    const code = field(v.code);
    const result = target.phone
      ? await client.verifyOtp({ type: "phone_change", phone: target.phone, token: code })
      : await client.verifyOtp({ type: "email_change", email: target.email!, token: code });
    requireValue(!result.error, "Code invalid or expired.");
    const fresh = (await db.auth.admin.getUserById(user.id)).data.user;
    requireValue(
      fresh &&
        (target.phone
          ? contacts(fresh).phone === target.phone
          : contacts(fresh).email === target.email),
      "Verification incomplete. Confirm the change from your previous email if required.",
    );
    return profile(fresh);
  } finally {
    const { error } = await client.signOut({ scope: "local" });
    if (error) console.warn("Reauthentication cleanup failed", error.status);
  }
}
