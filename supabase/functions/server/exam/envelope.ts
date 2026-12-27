import { ConfigError } from "../accounts.ts";
// Stateless guest attempts must work across edge isolates. Derive a separate
// encryption key for this protocol; never send the root credential to clients.
const utf8 = new TextEncoder();
async function derive() {
  const secret = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!secret) throw new ConfigError("SUPABASE_SERVICE_ROLE_KEY");
  const root = await crypto.subtle.importKey("raw", utf8.encode(secret), "HKDF", false, [
    "deriveKey",
  ]);
  return crypto.subtle.deriveKey(
    {
      name: "HKDF",
      hash: "SHA-256",
      salt: utf8.encode("ielts-track"),
      info: utf8.encode("guest-attempt-v1"),
    },
    root,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}
let cached: ReturnType<typeof derive> | undefined;
const key = () => (cached ??= derive());
export async function seal(kind: string, data: unknown) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: utf8.encode(kind) },
    await key(),
    utf8.encode(JSON.stringify({ expires: Date.now() + 86400000, data })),
  );
  const bytes = new Uint8Array(12 + ciphertext.byteLength);
  bytes.set(iv);
  bytes.set(new Uint8Array(ciphertext), 12);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 8192)
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(binary);
}
export async function openAttempt(kind: string, token: unknown) {
  if (typeof token !== "string" || token.length > 1500000) return null;
  try {
    const bytes = Uint8Array.from(atob(token), (c) => c.charCodeAt(0));
    const plain = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: bytes.slice(0, 12), additionalData: utf8.encode(kind) },
      await key(),
      bytes.slice(12),
    );
    const { expires, data } = JSON.parse(new TextDecoder().decode(plain));
    return expires > Date.now() ? data : null;
  } catch {
    return null;
  }
}
