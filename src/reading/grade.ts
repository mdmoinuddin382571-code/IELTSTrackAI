import { complete } from "./paper.ts";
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
  ["roof", "L", "A roof overlooking no occupied space contrasts with the square."],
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
const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ").split("|").sort().join("|");
export function grade(answers: string[]) {
  return rows.map(([key, letter, why], i) => ({
    key: key.split(";")[0],
    letter,
    why,
    correct: complete(i, answers[i]) && key.split(";").some((k) => norm(k) === norm(answers[i])),
    evidence: letter.charCodeAt(0) - 65,
  }));
}
export type Grade = ReturnType<typeof grade>;
