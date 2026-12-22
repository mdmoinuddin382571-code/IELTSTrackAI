// Use the shared service client, never the session-bearing Auth client.
import { db } from "./accounts.ts";
const table = () => db.from("kv_store_15330f1a");
export async function get(key: string) {
  const { data, error } = await table().select("value").eq("key", key).maybeSingle();
  if (error) throw error;
  return data?.value;
}
export async function set(key: string, value: unknown) {
  const { error } = await table().upsert({ key, value });
  if (error) throw error;
}
export async function del(key: string) {
  const { error } = await table().delete().eq("key", key);
  if (error) throw error;
}
export async function getByPrefix(prefix: "student:" | "audit:") {
  const records = [];
  for (let offset = 0; ;) {
    const { data, error } = await table()
      .select("value")
      .like("key", prefix + "%")
      .order("key")
      .range(offset, offset + 99);
    if (error) throw error;
    if (!data.length) return records;
    records.push(...data.map((r) => r.value));
    offset += data.length;
  }
}
