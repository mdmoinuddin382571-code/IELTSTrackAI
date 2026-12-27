import { compile, complete, type Group } from "../reading/paper.ts";
export const topics = [
  ["city", "Calling the City"],
  ["wool", "A New Use for Old"],
  ["night", "Night Migration"],
  ["course", "Course Booking"],
  ["museum", "Museum Tour"],
  ["field", "Field Work"],
];
export function parseTopic(index: number, raw: string) {
  const [id, title] = topics[index],
    audio = index >= 3;
  const [body, items] = raw.trim().split("\n\n");
  const rows = (audio ? body : items).split("\n").map((l) => l.split("~"));
  const paragraphs = audio ? rows.map((l) => l[0].replace("/", "\n")) : body.split("\n");
  const parts = audio ? [0, 10, 20, 30, 40] : [0, 13, 26, 40],
    levels = audio
      ? ["Conversation", "Information", "Discussion", "Lecture"]
      : ["Easy", "Medium", "Hard"];
  const groups: Group[] = [];
  const keys = rows.map(([ref, p, k, why], i) => {
    const [prompt, ...choices] = p.split(";");
    const evidence = audio ? i : ref.charCodeAt(0) - 65;
    let kind = prompt.includes("___")
        ? audio
          ? i < 10
            ? "Form completion"
            : "Note completion"
          : i < 13
            ? "Sentence completion"
            : "Summary completion"
        : "Short answer",
      options: string[] = [],
      instruction = audio
        ? "Write NO MORE THAN TWO WORDS OR A NUMBER for each answer."
        : "Choose NO MORE THAN TWO WORDS OR A NUMBER from the passage for each answer.";
    if (choices.length) {
      kind = "Multiple choice";
      // Rotate distractors deterministically; responses use option text, not display position.
      const offset = (i + index) % choices.length;
      options = choices.slice(offset).concat(choices.slice(0, offset));
      instruction = "Choose the correct answer.";
    } else if (!audio && (i < 5 || (i >= 26 && i < 31))) {
      const fact = i < 5;
      options = fact ? ["True", "False", "Not Given"] : ["Yes", "No", "Not Given"];
      kind = options.join(" / ");
      instruction = `Do the statements agree with the ${fact ? "information in the passage" : "views of the writer"}? Select ${options[0]} for agreement, ${options[1]} for contradiction, or Not Given if there is insufficient evidence.`;
    } else if (!audio && i >= 13 && i < 18) {
      kind = "Matching information";
      options = paragraphs.map((_, n) => String.fromCharCode(65 + n));
      instruction = "Which paragraph contains each detail? Select a letter for each question.";
    }
    const previous = groups.at(-1);
    if (previous?.kind === kind && !parts.includes(i) && !choices.length)
      previous.prompts.push(prompt);
    else
      groups.push({
        kind,
        instruction,
        prompts: [prompt],
        options,
        count: 1,
        limit: options.length ? 0 : 2,
      });
    const [key, ...alternatives] = k.split(";");
    return { key, alternatives, why, evidence, letter: audio ? String(i + 1) : ref };
  });
  const questions = compile(id + "-v1", groups);
  const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");
  if (
    rows.length !== 40 ||
    new Set(questions.map((q) => q.prompt)).size !== 40 ||
    (!audio && body.split(/\s+/).length < 2000)
  )
    throw Error("Incomplete " + id);
  keys.forEach(({ key, why, evidence, alternatives }, i) => {
    const q = questions[i];
    if (
      !paragraphs[evidence] ||
      !why?.trim() ||
      ![key, ...alternatives].every((k) => complete(i, k, q)) ||
      (q.limit && !norm(paragraphs[evidence]).includes(norm(key))) ||
      q.prompt.split("___").length !== (q.limit && q.kind !== "Short answer" ? 2 : 1)
    )
      throw Error(`${id} Q${i + 1}: ${key}`);
  });
  return {
    title,
    id,
    audio,
    questions,
    paragraphs,
    parts,
    levels,
    score: (answers: string[]) =>
      keys.map((row, i) => ({
        ...row,
        id: questions[i].id,
        correct:
          complete(i, answers[i], questions[i]) &&
          [row.key, ...row.alternatives].some((a) => norm(a) === norm(answers[i])),
      })),
  };
}
