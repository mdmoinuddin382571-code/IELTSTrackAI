import { db, limit, Problem } from "../accounts.ts";
function validClip(audio: string) {
  if (audio.length > 5_600_000) return false;
  const match = /^data:audio\/(webm|mp4|ogg);base64,([a-zA-Z0-9+/]+=*)$/.exec(audio);
  if (!match) return false;
  try {
    const bytes = atob(match[2]);
    if (bytes.length < 12 || bytes.length > 4_000_000) return false;
    return match[1] === "webm"
      ? bytes.startsWith("\x1a\x45\xdf\xa3")
      : match[1] === "ogg"
        ? bytes.startsWith("OggS")
        : bytes.slice(4, 8) === "ftyp";
  } catch {
    return false;
  }
}
export async function recording(user: string, input: unknown) {
  const { id, part, action, audio, consent } = input as Record<string, unknown>;
  if (typeof id !== "string" || typeof part !== "number" || ![0, 1, 2].includes(part))
    throw new Problem("Unknown recording.");
  const exam = await db
    .from("ielts_exams")
    .select("id,state->order")
    .eq("owner_id", user)
    .eq("id", id)
    .maybeSingle();
  if (exam.error) throw exam.error;
  if (!exam.data || !Array.isArray(exam.data.order) || !exam.data.order.includes("Speaking"))
    throw new Problem("Exam not found.", 404);
  const table = db.from("ielts_speaking_clips");
  const match = { exam_id: id, part };
  if (action === "read") {
    const { data, error } = await table.select("audio").match(match).maybeSingle();
    if (error) throw error;
    return { audio: data?.audio || null };
  }
  if (action === "remove") {
    const { error } = await table.delete().match(match);
    if (error) throw error;
    return { ok: true };
  }
  if (action !== "save" || consent !== true || typeof audio !== "string" || !validClip(audio))
    throw new Problem("Select a supported recording up to 4 MB and confirm saving.");
  await limit("clip:" + user, 18, 3600);
  const { error } = await table.upsert({ ...match, audio, consent_at: new Date().toISOString() });
  if (error) throw error;
  return { ok: true };
}
