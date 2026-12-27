import { scripts } from "./scripts.ts";
export type Item = {
  prompt: string;
  keys: string[];
  ref: number;
  options: string[];
  kind: string;
  count: number;
};
export type Section = { title: string; text: string; items: Item[] };
function q(
  prompt: string,
  answer: string,
  ref: number,
  choices = "",
  kind = "Short answer",
  count = 1,
): Item {
  return {
    prompt,
    keys: answer.split("|"),
    ref,
    options: choices ? choices.split("|") : [],
    kind,
    count,
  };
}
const choice = (p: string, a: string, r: number, c: string) => q(p, a, r, c, "Multiple choice");
const fact = (p: string, a: string, r: number) =>
  q(p, a, r, "True|False|Not Given", "True / False / Not Given");
const opinion = (p: string, a: string, r: number) =>
  q(p, a, r, "Yes|No|Not Given", "Yes / No / Not Given");
const form = (p: string, a: string, r: number) => q(p, a, r, "", "Form completion");
const note = (p: string, a: string, r: number) => q(p, a, r, "", "Note completion");
const match = (p: string, a: string, r: number, c: string) => q(p, a, r, c, "Matching");
const map = (p: string, a: string, r: number) =>
  match(p, a, r, "Shop|Office|Orchard|Greenhouse|Classroom|Kitchen");
const team = (p: string, a: string, r: number) => match(p, a, r, "Garden|Kitchen|Repairs");
const person = (p: string, a: string, r: number) => match(p, a, r, "Ben|His partner|Both");
export const originalListening: Section[] = [
  {
    title: "Riverside booking",
    text: scripts[0],
    items: [
      form("Activity requested: ___", "kayaking", 2),
      choice(
        "Why does the caller prefer Saturday?",
        "Beginner instruction",
        3,
        "Lower price|Beginner instruction|A later start",
      ),
      form("Date: ___ June", "fifteenth|15|15th", 5),
      form("Family name: ___", "Hartwell", 6),
      form("Age of younger participant: ___", "fourteen|14", 8),
      form("Arrival time: ___ am", "nine thirty|9:30|09:30|9.30", 9),
      form("Meeting point: outside the ___", "boathouse", 9),
      q("Where should the family park?", "station", 11),
      note("Bring a ___ for drying off.", "towel", 13),
      form("Deposit for both: £___", "twenty|20", 17),
    ],
  },
  {
    title: "Volunteering at Willow Farm",
    text: scripts[1],
    items: [
      choice(
        "What is the farm’s principal aim?",
        "Teaching families",
        1,
        "Selling plants|Teaching families|Housing residents",
      ),
      note("Sign in by scanning a ___", "badge", 2),
      choice("Why are routes closed?", "Wet ground", 3, "Construction|Animal movements|Wet ground"),
      map("A · Left of the entrance", "Shop", 4),
      map("B · Right of the entrance", "Office", 4),
      map("C · West of the fountain", "Orchard", 5),
      map("D · Northern end of the main path", "Classroom", 5),
      team("Flexible attendance", "Garden", 6),
      team("Compulsory training", "Kitchen", 7),
      team("Meets on Sundays", "Repairs", 8),
    ],
  },
  {
    title: "Geography project",
    text: scripts[2],
    items: [
      choice(
        "Why abandon the original project?",
        "The data already exist",
        2,
        "Traffic is seasonal|The data already exist|The streets are closed",
      ),
      note("New factor affecting route choice: ___", "noise", 2),
      q("Which characteristic is similar for both streets?", "length", 3),
      q("When is the park closed?", "winter", 4),
      note("Collect equipment on ___", "Monday", 6),
      choice(
        "Why reject numerical ratings?",
        "The scale was unclear",
        7,
        "They took too long|The scale was unclear|There were too few responses",
      ),
      q("Which venue should improve age diversity?", "library", 10),
      note("Planned interview count: ___", "sixty|60", 12),
      person("Organise comments by theme", "Ben", 13),
      person("Present the limitations", "Both", 16),
    ],
  },
  {
    title: "Reconstructing ancient forests",
    text: scripts[3],
    items: [
      note("The study material is airborne ___", "pollen", 1),
      q("Which instrument helps identify the grains?", "microscope", 2),
      note("Exposed soil contains too much ___", "oxygen", 3),
      note("A ___ prevents mud escaping from the tube.", "valve", 4),
      q("What is the recovered column called?", "core", 4),
      note("Chemicals remove unwanted ___", "minerals", 5),
      note("Results are presented as ___", "percentages", 5),
      choice(
        "What complicates interpretation of pine abundance?",
        "Transport by wind",
        6,
        "Insect damage|Rapid decay|Transport by wind",
      ),
      q("Which plant fragments are preferred for dating?", "leaves", 7),
      note("Cereal grains may indicate forest clearance for ___", "agriculture", 8),
    ],
  },
];
// Preserve original item semantics for existing attempts. Both editions use the same recordings.
export const listening = structuredClone(originalListening);
const revise = (number: number, kind: string, prompt?: string, options?: string[]) => {
  const item = listening[Math.floor((number - 1) / 10)].items[(number - 1) % 10];
  item.kind = kind;
  if (prompt) item.prompt = prompt;
  if (options) item.options = options;
};
revise(9, "Sentence completion");
revise(12, "Word bank", "Sign in by scanning a ___ at the gate.", [
  "badge",
  "ticket",
  "passport",
  "receipt",
]);
for (const n of [14, 15]) revise(n, "Plan labelling");
for (const n of [16, 17]) revise(n, "Map labelling");
for (const n of [18, 19, 20]) revise(n, "Classification");
revise(22, "Sentence completion", "The study investigates how ___ affects the route people take.");
revise(23, "Summary completion", "The students choose two streets of almost equal ___.");
revise(24, "Summary completion", "The park is excluded because it shuts in ___.");
listening[2].items[5] = q(
  "Which TWO features of the proposed interview will replace numerical ratings?",
  "Comparing photographs|Explaining the choice",
  8,
  "Counting vehicles|Comparing photographs|Drawing a street plan|Explaining the choice|Timing a walk",
  "Choose two",
  2,
);
revise(27, "Table completion", "Interview venue: ___");
revise(28, "Table completion", "Number of interviews: ___");
revise(34, "Diagram labelling", "Closure at base of tube: ___");
revise(35, "Diagram labelling", "Column of lake mud: ___");
revise(36, "Flow-chart completion", "Treat slices to remove ___.");
revise(37, "Flow-chart completion", "Count the grains and express results as ___.");
const headings =
  "A disappearing trade|An unexpected discovery|A fairer experiment|Decisions beyond the laboratory|Counting the cost|A method imported from abroad";
const heading = (n: number, a: string) =>
  q(`Choose the best heading for paragraph ${n}.`, a, n, headings, "Matching headings");
const sentence = (p: string, a: string, r: number) => q(p, a, r, "", "Sentence completion");
const cooling: Section = {
  title: "The second life of a clay jar",
  text: `For centuries, households on the Maran plain kept drinking water in jars of unglazed clay. A little water moved through the walls of each vessel and evaporated at its surface, carrying heat away. Potters knew which local deposits yielded a vessel that would cool its contents without leaving a puddle on the floor. When electricity reached the smaller towns, however, customers began to favour refrigerators. Within a generation there were just two workshops left in a district that had once supported more than fifty. Neither was taking apprentices.
The craft might have vanished entirely had a delivery of young trees not been delayed. While waiting for the municipal gardener to arrive, a nursery worker put the roots into a cracked jar packed with damp sand. The other trees remained in their usual plastic sleeves. Three days later, the leaves of the tree in the jar were still firm, while those in the sleeves had begun to curl. The gardener, Leila Sen, wondered whether evaporation might protect young plants from the intense heat of transport. She took the jar to the agricultural college rather than throwing it away.
It was tempting to attribute the survival of that particular tree to the properties of clay. Yet nobody had recorded how much water each tree had received, or even whether the trees belonged to the same variety. At the college, technicians selected cuttings from a single parent plant and randomly assigned them to containers. Half were placed in porous clay and half in otherwise identical jars covered with a waterproof glaze. Both groups received equal quantities of water and sand. To compensate for uneven sunlight, staff exchanged the positions of the two groups every morning.
Small electronic probes registered the temperature around the roots every ten minutes. On dry afternoons, the unglazed vessels were on average four degrees cooler. At night the difference almost disappeared. When the experiment was repeated during the rainy season, even the daytime advantage was slight. Water could not readily evaporate into air that was already close to saturation. Heating the clay to a higher temperature during manufacture also reduced its effectiveness by closing some of the pores through which moisture travelled.
A second trial followed the cuttings after they had been planted beside a new road. The researchers had expected the cooler roots to translate into faster growth. Instead, both groups gained height at similar rates. The difference became apparent when irrigation was interrupted for a week. More of the plants that had travelled in porous jars survived. Inspection of a small sample suggested that their fine roots had suffered less damage in transit, but the team cautioned that this explanation needed testing on other species.
For the council, survival was only one consideration. The jars were heavy, so each lorry carried fewer plants. A calculation that included fuel and the wages of drivers showed that single-use jars would be more expensive than sleeves, even after allowing for fewer replacement trees. If each vessel made six trips, however, the figures were reversed. The council introduced a deposit to encourage the return of empty jars. It also restricted the scheme to the dry months, when the saving in replacement plants was greatest.`,
  items: [
    heading(1, "A disappearing trade"),
    heading(2, "An unexpected discovery"),
    heading(3, "A fairer experiment"),
    fact("The original observation involved a damaged vessel.", "True", 2),
    fact("The college compared cuttings from several parent plants.", "False", 3),
    fact("Sen personally paid for the monitoring equipment.", "Not Given", 4),
    fact("Cooling was strongest in the rainy season.", "False", 4),
    sentence("A waterproof ___ sealed the control jars.", "glaze", 3),
    sentence("Temperatures were recorded using electronic ___.", "probes", 4),
    q("How many degrees separated the groups on dry afternoons?", "four|4", 4),
    choice(
      "What distinguished the roadside groups?",
      "Resistance to a water shortage",
      5,
      "Rate of growth|Resistance to a water shortage|Leaf colour",
    ),
    q("How many trips made a jar economical in the calculation?", "six|6", 6),
    sentence("Returns were encouraged by charging a ___.", "deposit", 6),
  ],
};
const features = "Iris Vale|Tomas Reid|Nora Bell";
const info = (p: string, n: number) => q(p, String(n), n, "1|2|3|4|5|6", "Matching information");
const tide: Section = {
  title: "Reconstructing the working tide",
  text: `The harbour at Leston has a modern instrument that records the height of the sea every minute. For engineers designing a new flood wall, the record has a serious limitation: it begins barely thirty years ago. A rare storm can distort the apparent trend in so short a series. In search of a longer perspective, historian Iris Vale turned to the ledgers of a ferry company which had operated across the estuary from the middle of the nineteenth century. She was interested not in passenger numbers but in a small column headed “delay”.
Before the channel was deepened, the ferry could cross a shallow ridge only when there was enough water beneath its hull. Departures were advertised in advance on the basis of printed tide tables. On days when the actual tide failed to reach the predicted level, the captain waited, sometimes for more than an hour. A delay might also reflect fog or mechanical trouble. Fortunately, the clerks usually indicated the cause by a letter. Vale found a key to the abbreviations inside the cover of a training manual, together with a warning to new staff not to leave the column blank.
Oceanographer Tomas Reid was initially sceptical. Waiting times could reveal very little unless he knew how deep the vessel sat in the water. A ferry laden with carts would need more clearance than one carrying only people. The company had replaced its vessels twice, and the newest design carried its engine nearer the stern. Reid obtained construction drawings and used records of ticket sales to estimate the load on individual voyages. Rather than reporting a single water level for each departure, he calculated an interval within which it probably lay.
Another complication emerged when Nora Bell, a surveyor, compared successive maps of the crossing. The ridge itself had shifted downstream. A series of wooden barriers erected to protect a boatyard had changed the direction of the current, allowing sand to accumulate along one bank. The depth measurements on different maps could therefore refer to quite different obstacles. Bell restricted the analysis to periods for which the route was clearly marked and the river bed had been surveyed within the preceding five years.
To find out how much confidence to place in their reconstruction, the team withheld the last decade of ferry records. For those years, an experimental gauge had operated at a nearby naval station. The team made predictions from the ledgers without seeing the gauge readings, and only then compared the two series. Agreement was close in summer. In winter, strong winds frequently pushed water up the estuary, causing the level at the ferry to depart from that at the station. Excluding windy days improved the fit but removed precisely the conditions that concerned the engineers most.
The resulting series is consequently of limited use for estimating the height of an extreme flood. Its value lies elsewhere. The engineers had assumed that the relationship between average water level and the time available for drainage through the town gates was constant. The historical series suggested that this relationship had altered as the shape of the channel changed. Instead of simply raising the proposed wall, the council commissioned a study of the gates. The ledgers had not delivered the number originally requested, but they had changed the question.`,
  items: [
    info("A reason a modern record might give a misleading picture", 1),
    info("A comparison with independent observations", 5),
    info("A change in the focus of a public project", 6),
    match("Who interpreted clerical codes?", features.split("|")[0], 2, features),
    match("Who allowed for cargo weight?", "Tomas Reid", 3, features),
    match("Who identified a moving obstruction?", "Nora Bell", 4, features),
    note("The ferry had to clear a submerged ___.", "ridge", 2),
    note("A training ___ explained the letters.", "manual", 2),
    note("The latest engine was closer to the ___.", "stern", 3),
    note("Changes in flow followed installation of wooden ___.", "barriers", 4),
    choice(
      "Why withhold ten years of records?",
      "To test predictions independently",
      5,
      "To test predictions independently|To exclude all storms|To study fares",
    ),
    choice(
      "What was lost when windy days were excluded?",
      "Evidence about risky conditions",
      5,
      "Reliable summer data|The original route|Evidence about risky conditions",
    ),
    q("Which structures will now be investigated?", "gates", 6),
  ],
};
const endings =
  "was kept out of sight|was used as a reward|was measured a week later|could be revised after discussion|was always correct";
const memory: Section = {
  title: "When a group remembers",
  text: `Ask a group of people to recall a shared event and they will usually supply more details than any one member could produce alone. It is easy to take this as proof that conversation improves memory. But a fair comparison requires a different starting point. Imagine collecting separate accounts from the same number of people and counting every distinct detail mentioned by at least one of them. This collection, known as a nominal group, frequently outperforms a group whose members talk to one another. The difference has encouraged some commentators to recommend that witnesses never discuss what they have seen. That conclusion strikes me as premature.
Consider a typical laboratory exercise. Volunteers study a list containing tools, animals and musical instruments. One person may silently organise the items into categories, while another links them in the order in which they appeared. During a group test, hearing a neighbour name a violin may interrupt an attempt to work through the animals. The missing items have not necessarily been erased. When participants are subsequently tested alone, many of those items return. The temporary disruption of a search strategy is quite different from a permanent loss of information.
There is a further difficulty with the usual comparison. A nominal group is often credited with every accurate detail in the separate accounts, while little attention is paid to the mistakes that accompany them. A real group can challenge an unlikely suggestion. In one experiment, volunteers watched a film of a busy kitchen. Each first wrote a description which was kept out of sight of the other participants. The group then prepared a joint account. Although several individuals remembered a red kettle, one participant pointed out that the only red object had been a saucepan. The group replayed the scene mentally and rejected the kettle. Its final account was shorter but contained fewer errors.
Correction can of course travel in the opposite direction. A confident speaker may persuade others to adopt a false detail, particularly when the speaker is believed to have had a better view. In a variation on the kitchen experiment, the researchers invited each observer to give a private judgement of confidence. This judgement could be revised after discussion. The most striking increases occurred among people whose original answer had been repeated by another speaker. Yet the repetition sometimes reflected nothing more than a desire to be agreeable. Agreement was being treated as independent evidence when it was not independent at all.
What matters also depends on when the test takes place. In a study of pairs learning a route through an unfamiliar district, immediate recall was better when each walker worked alone. Retention of the route was measured a week later, this time with everyone working individually. Those who had discussed the walk now remembered more landmarks. A partner had supplied cues that were not useful during the first test but became useful later. The researchers did not establish how long this advantage lasted beyond the second test.
Professional teams have developed ways of managing these competing effects. In one hospital, staff ending a shift spend two minutes writing down outstanding concerns before anyone speaks. The coordinator then asks each person for one item in turn, postponing discussion until everyone has contributed. An item can be challenged, but the person raising the challenge must identify its basis: an observation, a document or a deduction. The procedure takes longer than a free conversation, yet it makes it harder for an early suggestion to determine the entire agenda.
It would be unwise to prescribe the hospital routine for every occasion. A family reconstructing a holiday may value a vivid story more than an inventory of verifiable facts. An investigation into an accident cannot afford that luxury. For tasks where accuracy matters, however, I would retain two features of the hospital procedure: a period of independent retrieval and an explicit distinction between what was observed and what was inferred. The useful question is not whether groups remember better, but which arrangements preserve the advantages of independent thought while allowing errors to be corrected.`,
  items: [
    opinion("Individual performance alone provides a fair benchmark for a group.", "No", 1),
    opinion("A universal ban on discussion by witnesses is justified.", "No", 1),
    opinion("Interrupting recall need not destroy the underlying memory.", "Yes", 2),
    opinion("Musicians are particularly resistant to interruptions.", "Not Given", 2),
    match("Each initial kitchen description …", "was kept out of sight", 3, endings),
    match("A private confidence judgement …", "could be revised after discussion", 4, endings),
    match("Retention of the route …", "was measured a week later", 5, endings),
    sentence("The red object in the film was a ___.", "saucepan", 3),
    sentence("Walkers who discussed the route later recalled more ___.", "landmarks", 5),
    q("How many minutes are reserved for writing at the hospital?", "two|2", 6),
    q("Who invites contributions in turn?", "coordinator", 6),
    choice(
      "Why might repetition mislead?",
      "It can reflect politeness",
      4,
      "It can reflect politeness|It always signals doubt|It proves independence",
    ),
    q(
      "Which TWO practices does the writer recommend for accuracy?",
      "Independent recall|Distinguishing inference from observation",
      7,
      "Unrestricted discussion|Independent recall|Voting on disputed facts|Distinguishing inference from observation",
      "Choose two",
      2,
    ),
    choice(
      "What is the main point of the article?",
      "The organisation of recall matters",
      7,
      "Groups always outperform individuals|The organisation of recall matters|All memories are unreliable",
    ),
  ],
};
export const academic = [cooling, tide, memory];
// Keep prompts, answer order and options stable for saved River attempts.
cooling.items[7].kind = "Diagram labelling";
cooling.items[8].kind = "Flow-chart completion";
for (const item of tide.items.slice(3, 6)) item.kind = "Matching features";
for (const item of tide.items.slice(7, 10)) item.kind = "Table completion";
for (const item of memory.items.slice(4, 7)) item.kind = "Matching sentence endings";
for (const item of memory.items.slice(7, 9)) item.kind = "Summary completion";

const venues = "Exchange|Foundry|Pavilion|Depot";
const town: Section = {
  title: "Community venues and cycle hire",
  text: `The Exchange • Formerly a bank, this building now houses a community kitchen. Bring your own ingredients to the Thursday session and a volunteer will help you plan a meal around them. Use of the equipment is free but places must be reserved online. Children may accompany an adult, although only those aged ten or above may use the ovens. Cookery books can be consulted on site but cannot be borrowed.
The Foundry • Our shared workshop has benches for repairing furniture and a separate room for sewing. New members attend a safety demonstration before working independently. Hand tools can be taken home overnight against a refundable deposit. Electric tools must remain on the premises. If you need advice on a project, visit on Wednesday afternoons when a retired carpenter is available without an appointment.
The Pavilion • The riverside hall is available for private parties on Fridays and Saturdays. A smaller room upstairs is reserved for quiet study throughout the week. Anyone can use the study room without booking, even during a party. There is no lift, but a desk on the ground floor can be arranged for visitors with limited mobility. Contact the caretaker a day in advance.
The Depot • The old tram shed is home to our community orchestra. Rehearsals are open to listeners on the first Sunday of each month. A small admission charge goes towards maintaining the instruments. Musicians wishing to join should email the conductor to arrange an audition. Instruments are available on loan to members for a full term, subject to availability.
Town cycle hire • To register, take photographic identification and proof of your current address to the library. A recent utility bill is acceptable; a mobile phone bill is not. Staff will issue a numbered card that can be used at any cycle station from the following morning. Registration lasts for twelve months. Replacement cards cost five pounds, even if the original was stolen.
Using a bike • Hold your card against the reader until the light turns green. If it flashes amber, try a different bike and report the fault using the number on the frame. A lock is supplied in the basket. Helmets are not provided. The first half hour of each journey is free. After that a charge is made for each additional quarter hour or part of one.
Returns • Push the front wheel firmly into an empty dock and wait for a beep. If every dock is occupied, scan your card at the terminal to obtain an extra fifteen minutes at no cost. The screen will display the nearest station with space. Never leave a bicycle beside a full station: you remain responsible until the system records the return.`,
  items: [
    match("Where can you get help preparing food?", "Exchange", 1, venues),
    match("Where can you borrow an instrument?", "Depot", 4, venues),
    match("Where can you study without a reservation?", "Pavilion", 3, venues),
    match("Where is advice on woodwork available?", "Foundry", 2, venues),
    fact("An eight-year-old may use the kitchen ovens with an adult.", "False", 1),
    fact("The Foundry returns the deposit on borrowed hand tools.", "True", 2),
    fact("Parties at the Pavilion must finish before midnight.", "Not Given", 3),
    fact("Listeners contribute to the upkeep of instruments.", "True", 4),
    q("Where must applicants register for cycle hire?", "library", 5),
    sentence("A fault can be identified using the number on the ___.", "frame", 6),
    q("Where is the lock kept?", "basket", 6),
    q("What sound confirms docking?", "beep", 7),
    q("How many extra minutes are available at a full station?", "fifteen|15", 7),
  ],
};
const work: Section = {
  title: "Working at Coastline Books",
  text: `Starting work • New staff should report to the loading entrance on their first morning, not the shop entrance, which will still be locked. Your supervisor will check your identity and introduce you to a colleague who will act as your mentor for the first fortnight. You will spend your first shift observing colleagues. You may not handle customer payments until you have passed the short till assessment, even if you have worked in retail before.
Rotas • A provisional rota is posted in the staff room every Tuesday. Notify the supervisor of any errors by noon on Thursday. The final version appears on Friday and covers the two weeks beginning the following Monday. If you arrange to swap a shift after publication, both employees must sign the amendment form. The exchange is not effective until the manager has approved it. An informal agreement by text message is insufficient.
Absence • If illness prevents you from attending, telephone the duty manager at least one hour before your shift. Do not rely on a message sent to a colleague. Where a shift begins before the office opens, leave a voicemail on the dedicated absence line. State your name, department and expected return date. Medical details should be discussed privately with the manager, not left on the recording.
Breaks • Staff working more than six hours are entitled to a thirty-minute unpaid meal break. A shorter paid break is also provided on shifts lasting eight hours or more. The canteen offers discounted meals on presentation of a staff badge. Food brought from home must be labelled with your name and the date. Unlabelled items are removed from the fridge each evening.
Training fund • Permanent employees who have completed probation may apply for assistance with external courses. A course need not lead to a formal qualification, but the applicant must show how it will improve service to customers. An application should include a course outline and a quotation from the provider. Submit these to the training officer at least four weeks before the course begins. Retrospective claims are not considered.
Payment • Successful applicants receive a letter confirming the maximum contribution. The company pays the provider directly for tuition. Employees are responsible for travel and accommodation. Books required by the course may be reimbursed on production of receipts. Any books paid for in this way become company property and must be added to the staff library when the course ends.
Sharing learning • Within a month of completing a funded course you must deliver a short presentation at a branch meeting. If the next meeting is outside this period, send a written summary to the training officer instead. Include a practical suggestion for changing an existing procedure. The officer will contact you after three months to discuss whether the suggestion has been tried and what effect it has had.`,
  items: [
    note("First day: use the ___ entrance.", "loading", 1),
    q("Who supports the recruit for two weeks?", "mentor", 1),
    fact("Experienced cashiers can skip the till assessment.", "False", 1),
    q("On which day is the confirmed rota published?", "Friday", 2),
    q("Who must approve a shift exchange?", "manager", 2),
    fact("Medical details should be left on the absence line.", "False", 3),
    fact("The canteen serves vegetarian meals.", "Not Given", 4),
    q("What must staff show for cheaper meals?", "badge", 4),
    sentence("Before applying for funding, permanent staff must complete ___.", "probation", 5),
    note("Attach an outline and a provider’s ___.", "quotation", 5),
    choice(
      "Which expense is paid directly to the provider?",
      "Tuition",
      6,
      "Accommodation|Tuition|Travel",
    ),
    q("What evidence is needed to claim book expenses?", "receipts", 6),
    q("What written alternative is permitted if no meeting takes place in time?", "summary", 7),
  ],
};
export const general = [town, work, memory];
function task(title: string, text: string, prompt: string): Section {
  return { title, text, items: [q(prompt, "", 1, "", "Response")] };
}
export const writing = (academic: boolean) => [
  academic
    ? task(
        "Task 1 · 20 minutes",
        "The table shows the percentage of journeys to work made by four main modes of transport in the city of Eastford.",
        "Summarise the information by selecting and reporting the main features, and make comparisons where relevant. Write at least 150 words.",
      )
    : task(
        "Task 1 · 20 minutes",
        "You borrowed equipment from a community centre for a local event. One item was damaged during the event.",
        "Write a letter to the centre manager. Explain what you borrowed and why, describe how the damage occurred and offer a solution. Begin “Dear Sir or Madam,”. Write at least 150 words. You do not need to write any addresses.",
      ),
  task(
    "Task 2 · 40 minutes",
    "Some people think local governments should spend more on public libraries. Others believe that free internet access at home makes libraries unnecessary.",
    "Discuss both views and give your own opinion. Give reasons and relevant examples from your knowledge or experience. Write at least 250 words. This task counts twice as much as Task 1.",
  ),
];
export const table = [
  ["Travel mode", "2000", "2010", "2020"],
  ["Car", "55%", "48%", "39%"],
  ["Bus", "25%", "26%", "29%"],
  ["Bicycle", "5%", "12%", "21%"],
  ["Walking", "15%", "14%", "11%"],
];
export const speaking = [
  task(
    "Part 1 · Interview",
    "Introduce yourself and tell me about the area where you live.",
    "What do you like about your neighbourhood? How often do you visit public spaces there? Has your routine changed since childhood?",
  ),
  task(
    "Part 2 · Long turn",
    "Describe a public place where you learned something new.",
    "Say where it is, when you went there, what you learned and why the experience was memorable.",
  ),
  task(
    "Part 3 · Discussion",
    "Consider how communities support lifelong learning.",
    "Who should pay for public learning spaces? How do rural and urban needs differ? Could technology replace face-to-face teaching? Why?",
  ),
];
