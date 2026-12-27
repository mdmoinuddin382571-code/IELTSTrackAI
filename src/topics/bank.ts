import { parseTopic } from "./model";
declare const __TOPIC_SHEETS__: Omit<ReturnType<typeof parseTopic>, "score">[];
export const papers = __TOPIC_SHEETS__;
const solutions = import.meta.glob<string>("./*.txt", { query: "?raw", import: "default" });
export async function submitTopic(index: number, answers: string[]) {
  const paper = parseTopic(index, await solutions[`./${papers[index].id}.txt`]());
  return paper
    .score(answers)
    .map((row, i) => ({ ...row, transcript: paper.audio ? paper.paragraphs[i] : undefined }));
}
const offsets = import.meta.glob("./*.json", { eager: true, import: "default" });
export function timestamp(id: string, i: number) {
  const t = (offsets[`./${id}.json`] as number[])[i];
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
}
