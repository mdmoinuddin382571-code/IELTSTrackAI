import { validSlots } from "../../supabase/functions/server/exam/gaps.ts";
import { complete, questions, paragraphs, words, legacy } from "./paper.ts";
// Self-study solutions. Official mock keys remain in the edge function.
const rows: [string, string, string][] = [
  ["True", "A", "The workers already used this lane as a place to rest."],
  ["False", "B", "Seven kilometres inland contradicts a harbour location."],
  ["Not Given", "B", "The request is described but no payment is mentioned."],
  ["True", "C", "Planting accompanied the housing programme in that decade."],
  ["grass", "B", "Short grass was the standard surface under the instruments."],
  ["shields", "C", "The white covers blocked direct sunlight but admitted air."],
  ["cameras", "C", "The volunteers used infrared cameras, not the fixed sensors."],
  ["lamp posts", "C", "The posts supported the sensors."],
  [
    "two metres;2 metres;two meters;2 meters",
    "C",
    "The height was two metres, not the width of the road.",
  ],
  ["ten minutes;10 minutes", "C", "Ten minutes was the sampling interval."],
  [
    "seven kilometres;7 kilometres;seven kilometers;7 kilometers",
    "B",
    "The distance is measured inland.",
  ],
  [
    "municipal health office;health office;the health office",
    "A",
    "The office named here requested the study in paragraph B.",
  ],
  ["one degree;1 degree", "D", "Sixteen degrees refers to pavement, not air."],
  ["Felix Lam", "G", "Lam measured the strongest effect shortly before midnight."],
  ["Mara Dey", "H", "Dey found replacement planting recorded as additions."],
  ["Ines Costa", "F", "Passengers with a train to catch seldom took the longer path."],
  ["E", "E", "Leaves intercept outgoing radiation and can reduce airflow."],
  ["G", "G", "Lam compared days with similar wind and cloud."],
  ["H", "H", "Dey recommended counting surviving trees after five summers."],
  ["diaries", "F", "Walkers recorded the reasons immediately in diaries."],
  ["accounts", "H", "The council records concerned maintenance costs."],
  ["asphalt", "I", "The surface layer was removed first."],
  ["pipe", "I", "Perforations allowed distribution along the trench."],
  ["gravel", "I", "Gravel provided temporary water storage."],
  ["kerb", "I", "The opening admitted road runoff."],
  ["tanker", "I", "Stored runoff did not remove the need for supplementary watering."],
  [
    "When two measures of heat tell different stories",
    "D",
    "The contrast between air and pavement explains the misleading impression.",
  ],
  [
    "A promising statistic with a competing explanation",
    "J",
    "More frequent buses could explain the apparent improvement.",
  ],
  [
    "An improvement that transfers the problem",
    "L",
    "A cooler surface redirected energy towards people.",
  ],
  [
    "can coexist with a lower temperature throughout the night.",
    "E",
    "The initial temperature and rate of loss are distinct.",
  ],
  [
    "was revealed by looking beyond passenger totals.",
    "K",
    "Plans showed a change that ticket counts could not reveal.",
  ],
  [
    "depends partly on where the reflected energy goes.",
    "L",
    "The roof and the occupied square have different surroundings.",
  ],
  ["glare", "L", "The complaint concerns light, not a warmer surface."],
  ["radiation", "L", "The instrument detected more radiation reaching a seated person."],
  [
    "roof",
    "L",
    "The roof overlooks no occupied space. The square and bench are occupied, while neither a window nor a yard is proposed for this treatment.",
  ],
  ["No", "M", "The writer explicitly rejects ranking by heat alone."],
  ["Yes", "N", "Observation helps determine where instruments should go."],
  [
    "Not Given",
    "N",
    "Budget constraints are discussed without comparing the costs of those methods.",
  ],
  [
    "To distinguish exposure from peak temperature",
    "M",
    "Duration and occupancy change the significance of the readings.",
  ],
  [
    "Judge interventions by effects on the people exposed|Use comparisons to check alternative explanations",
    "J",
    "Unaltered stops tested the timetable explanation. Paragraphs K and M show why actual exposure matters.",
  ],
];
const previous = structuredClone(rows);
rows[31] = [
  "Designing measurements around people and decisions",
  "S",
  "Different decisions require different data. More households did not guarantee representation (P), locations were withheld (R), and covering displays did not remove prior learning (Q).",
];
rows[36] = [
  "Yes",
  "Q",
  "Changing curtain habits distorted the ordinary baseline but helped the nurse reduce exposure. These contrasting objectives support the claim.",
];
rows[37] = [
  "Not Given",
  "Q",
  "The writer discusses the limits of covering the displays but gives no cost or judgement about the expense.",
];
rows[38][2] =
  "Occupancy and duration distinguish exposure from peak heat. The writer neither generalises about all industrial sites nor suggests a new delivery time or compares instruments.";
rows[39][2] =
  "Control stops test the alternative timetable explanation (J), and exposure matters to actual users (K, S). N rejects delaying action or replacing instruments, and H favours survival over planting totals.";
const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ").split("|").sort().join("|");
export function grade(answers: string[], old = false) {
  const paper = old ? legacy : questions;
  return (old ? previous : rows).map(([key, letter, why], i) => ({
    id: paper[i].id,
    alternatives: key.split(";").slice(1),
    key: key.split(";")[0],
    letter,
    why,
    correct:
      complete(i, answers[i], paper[i]) && key.split(";").some((k) => norm(k) === norm(answers[i])),
    evidence: letter.charCodeAt(0) - 65,
  }));
}
export type Grade = ReturnType<typeof grade>;

export function audit() {
  const issues: string[] = [];
  if (
    rows.length !== 40 ||
    new Set(questions.map((q) => q.id)).size !== 40 ||
    questions.length !== 40 ||
    words(paragraphs.join(" ")) < 2000 ||
    new Set(questions.map((q) => q.prompt)).size !== 40
  )
    issues.push("Paper structure");
  questions.forEach((q, i) => {
    const [k, l, why] = rows[i] || [];
    const p = paragraphs[l?.charCodeAt(0) - 65];
    if (
      !p ||
      !why ||
      !validSlots(q.kind, q.prompt) ||
      !q.instruction.trim() ||
      !k ||
      k.split(";").some((v) => !complete(i, v)) ||
      (q.limit && !norm(p).includes(norm(k.split(";")[0]))) ||
      q.number !== i + 1 ||
      ([13, 26].includes(i) && !q.first)
    )
      issues.push(q.id);
  });
  return issues;
}
