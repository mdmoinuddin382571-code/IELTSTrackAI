import { db, limit, Problem } from "../accounts.ts";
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
  if (
    action !== "save" ||
    consent !== true ||
    typeof audio !== "string" ||
    audio.length > 5600000 ||
    !/^data:audio\/(webm|mp4|ogg);base64,[a-zA-Z0-9+/]+=*$/.test(audio)
  )
    throw new Problem("Select a supported recording up to 4 MB and confirm saving.");
  await limit("clip:" + user, 18, 3600);
  const { error } = await table.upsert({ ...match, audio, consent_at: new Date().toISOString() });
  if (error) throw error;
  return { ok: true };
}
