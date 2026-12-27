// IDs 0–14 also identify existing drafts and bookmarks.
export type FigureData = {
  kind: "line" | "bar" | "pie" | "table" | "map" | "flow" | "mixed";
  unit: string;
  labels: string[];
  rows: [string, ...number[]][];
  panels?: [string, string[]][];
  stages?: string[];
};
export type Exercise = {
  id: number;
  task: 1 | 2;
  track: "Academic" | "General Training" | "Both";
  category: string;
  title: string;
  prompt: string;
  reference: string;
  level: string;
  figure?: FigureData;
  overview: string;
  detail: string;
  words: string;
  model?: string;
};
export const bank: Exercise[] = [];
function visual(
  id: number,
  category: string,
  title: string,
  description: string,
  figure: FigureData,
  overview: string,
  detail: string,
  words: string,
  model?: string,
) {
  const { unit, labels, rows, panels, stages } = figure;
  const reference = panels
    ? panels
        .map(
          ([name, sites]) =>
            name +
            " (north up, rows west to east): " +
            [0, 3, 6].map((i) => sites.slice(i, i + 3).join(", ")).join(" / "),
        )
        .join("\n")
    : stages
      ? stages.join(" → ")
      : [
          unit + ": " + labels.join(" | "),
          ...rows.map(([name, ...values]) => name + ": " + values.join(" | ")),
        ].join("\n");
  bank[id] = {
    id,
    category,
    title,
    figure,
    task: 1,
    track: "Academic",
    level: id < 3 ? "Foundation" : id > 16 && id < 23 ? "Advanced" : "Intermediate",
    prompt: `${description}\n\nSummarise the information by selecting and reporting the main features, and make comparisons where relevant.`,
    reference,
    overview,
    detail,
    words,
    model,
  };
}
visual(
  0,
  "Line graph",
  "Library visits",
  "The graph shows the number of visits to the public libraries of Norford in four years between 2010 and 2025.",
  {
    kind: "line",
    unit: "Visits (thousands)",
    labels: ["2010", "2015", "2020", "2025"],
    rows: [["Visits", 32, 41, 29, 55]],
  },
  "Visits rose overall despite a trough in 2020.",
  "Compare the two rises: 9,000 initially versus 26,000 after 2020. These are visits, not individual visitors.",
  "fell to · rebounded · a net gain of",
  `The line graph compares the volume of visits made to public libraries in Norford at five-year intervals from 2010 to 2025. The figures are expressed in thousands of visits.\n\nOverall, the libraries recorded considerably more visits at the end of the period than at the beginning. However, the increase was not continuous. The lowest figure came in 2020, immediately before the sharpest rise shown on the graph.\n\nIn 2010 there were 32,000 visits. Over the following five years this figure rose by 9,000 to reach 41,000. The subsequent decline was larger than that initial gain: by 2020 the total had fallen by 12,000 to just 29,000, or 3,000 below its starting point.\n\nThe final five years saw a much more substantial change. Visits almost doubled, climbing by 26,000 to a peak of 55,000 in 2025. This was 14,000 above the previous high in 2015 and represented a net increase of 23,000 over the period as a whole.`,
);
visual(
  1,
  "Bar chart",
  "Cycling to work",
  "The chart compares the percentages of workers who cycled to work in three cities in 2024.",
  {
    kind: "bar",
    unit: "Workers (%)",
    labels: ["City A", "City B", "City C"],
    rows: [["Cyclists", 14, 22, 7]],
  },
  "City B had the highest share, more than triple that of City C.",
  "A was exactly double C. The gap between B and C was 15 percentage points.",
  "twice the share · accounted for · exceeded",
);
visual(
  2,
  "Pie chart",
  "Household spending",
  "The chart gives the breakdown of expenditure for an average rented household in Marlow in 2023.",
  {
    kind: "pie",
    unit: "Expenditure (%)",
    labels: ["Rent", "Food", "Travel", "Other"],
    rows: [["2023", 38, 24, 16, 22]],
  },
  "Rent accounted for the largest share and travel the smallest.",
  "Combine rent and food (62%). Food was only two points above other expenses.",
  "constituted · combined · just under a quarter",
);
visual(
  3,
  "Table",
  "Graduation rates",
  "The table compares the percentages of students graduating on time in two faculties at a university.",
  {
    kind: "table",
    unit: "On-time graduation (%)",
    labels: ["2010", "2020"],
    rows: [
      ["Arts", 74, 82],
      ["Science", 80, 89],
    ],
  },
  "Both faculties improved, with science ahead throughout.",
  "The gap widened from six to seven percentage points, not seven percent.",
  "widened · rose by · respectively",
);
visual(
  4,
  "Multiple bar charts",
  "Daily water use",
  "The charts show daily household water consumption in two districts in selected months of 2024.",
  {
    kind: "bar",
    unit: "Litres per household per day",
    labels: ["Jan", "Jun", "Dec"],
    rows: [
      ["North", 140, 210, 135],
      ["South", 120, 155, 125],
    ],
  },
  "Both districts peaked in June, with higher consumption in the north throughout.",
  "Compare the June difference of 55 litres with the December gap of 10.",
  "peaked at · seasonal variation · narrowed",
);
function flow(
  id: number,
  category: string,
  title: string,
  description: string,
  stages: string[],
  overview: string,
  detail: string,
  words: string,
) {
  visual(
    id,
    category,
    title,
    description,
    { kind: "flow", unit: "Stages", labels: [], rows: [], stages },
    overview,
    detail,
    words,
  );
}
flow(
  15,
  "Process diagram",
  "Rainwater collection",
  "The diagram illustrates how a school collects rainwater for use in its garden.",
  [
    "Rain falls on roof",
    "Gutters collect runoff",
    "Mesh removes leaves",
    "Tank stores water",
    "Pump feeds hose",
    "Beds are irrigated",
  ],
  "Water is collected, filtered and stored before distribution.",
  "Distinguish gravity-fed collection from pumping. The filter removes leaves, not all impurities.",
  "runoff · passes through · is channelled into",
);
function map(
  id: number,
  category: string,
  title: string,
  description: string,
  panels: [string, string[]][],
  overview: string,
  detail: string,
) {
  visual(
    id,
    category,
    title,
    description,
    { kind: "map", unit: "North up", labels: [], rows: [], panels },
    overview,
    detail,
    "adjacent to · occupied by · lies to the east of",
  );
}
map(
  16,
  "Map comparison",
  "Two village centres",
  "The plans compare the layouts of two neighbouring villages in 2025.",
  [
    ["Elm", ["Farm", "Pond", "Wood", "Shop", "Square", "School", "Houses", "Bus stop", "Clinic"]],
    [
      "Birch",
      ["Houses", "Park", "Wood", "School", "Square", "Shops", "Clinic", "Bus stop", "Houses"],
    ],
  ],
  "Both squares are central, but Elm has more rural land to the north.",
  "Compare schools on opposite sides of the square. These are different villages, not different years.",
);
flow(
  17,
  "Flow diagram",
  "Book reservations",
  "The flow diagram shows how a library fulfils a successful online reservation.",
  [
    "Reader requests title",
    "System locates copy",
    "Staff retrieve book",
    "Barcode is scanned",
    "Reader receives alert",
    "Reader collects book",
  ],
  "An online request triggers a staff search and collection by the reader.",
  "Group the digital stages around the physical transfer. The alert follows scanning.",
  "is retrieved · notification · upon collection",
);
visual(
  18,
  "Mixed charts",
  "Rail travel",
  "The bars show annual passenger journeys and the line shows the proportion of trains arriving on time in Westport.",
  {
    kind: "mixed",
    unit: "Journeys (millions) / Punctuality (%)",
    labels: ["2018", "2020", "2022", "2024"],
    rows: [
      ["Journeys (millions)", 42, 24, 48, 66],
      ["On time (%)", 82, 96, 88, 90],
    ],
  },
  "Journeys reached a low in the year when punctuality was highest.",
  "Use different units. In 2024 journeys peaked but punctuality was six points below its maximum.",
  "coincided with · by contrast · recovered",
);
visual(
  19,
  "Multiple line graphs",
  "Solar power",
  "The graphs compare the proportion of electricity generated by solar installations in two regions.",
  {
    kind: "line",
    unit: "Electricity from solar (%)",
    labels: ["2010", "2015", "2020", "2025"],
    rows: [
      ["Coast", 5, 12, 28, 48],
      ["Inland", 14, 20, 24, 31],
    ],
  },
  "The coast overtook the inland region between 2015 and 2020.",
  "Contrast a 43-point gain with 17 points. Do not infer an exact crossover year.",
  "overtook · grew steadily · pulled ahead",
);
visual(
  20,
  "Multiple pie charts",
  "Campus travel",
  "The charts show how students travelled to a university in two different years.",
  {
    kind: "pie",
    unit: "Students (%)",
    labels: ["Car", "Bus", "Cycle", "Walk"],
    rows: [
      ["2005", 48, 27, 10, 15],
      ["2025", 22, 35, 25, 18],
    ],
  },
  "The bus replaced the car as the most popular mode.",
  "Walking and cycling together rose from 25% to 43%. Avoid inferring student numbers.",
  "shift towards · share fell · collectively",
);
map(
  21,
  "Static maps",
  "Riverside campus",
  "The plan shows how facilities are distributed around the central lawn of Riverside College.",
  [
    [
      "Campus",
      ["Library", "Labs", "Studio", "Café", "Lawn", "Sports hall", "Dorms", "Gate", "Parking"],
    ],
  ],
  "Academic facilities occupy the north, with access from the south.",
  "Start at the gate, then use the lawn as a reference point for the café and hall.",
);
map(
  22,
  "Dynamic maps",
  "Harbour renewal",
  "The maps show changes to the waterfront of Oldport between 2000 and 2025.",
  [
    [
      "2000",
      ["Depot", "Warehouse", "Homes", "Yard", "Main road", "Shop", "Pier", "Docks", "Docks"],
    ],
    ["2025", ["Park", "Museum", "Homes", "Hotel", "Main road", "Café", "Pier", "Marina", "Marina"]],
  ],
  "Industrial and freight facilities gave way to leisure uses.",
  "Anchor the comparison on the unchanged road, homes and pier. The museum occupies the former warehouse site.",
);
flow(
  23,
  "Natural processes",
  "The life cycle of a moth",
  "The diagram shows the stages in the life cycle of a woodland moth.",
  [
    "Eggs on leaf",
    "Larvae hatch",
    "Caterpillars feed",
    "Cocoons form",
    "Adult moths emerge",
    "Adults mate and lay eggs",
  ],
  "The cycle returns to egg laying after a period of growth and transformation.",
  "Use active verbs for living organisms. Explain the link from mature adults back to eggs.",
  "hatch · undergo transformation · emerge from",
);
flow(
  24,
  "Manufacturing processes",
  "Paper production",
  "The diagram illustrates how a mill produces rolls of paper from waste office paper.",
  [
    "Waste paper sorted",
    "Paper shredded",
    "Water added in pulper",
    "Ink removed by flotation",
    "Pulp pressed into sheets",
    "Sheets dried and rolled",
  ],
  "Waste is converted to wet pulp and then formed into dry rolls.",
  "Separate preparation from sheet formation and identify when ink is removed.",
  "is shredded · pulp · is passed through",
);
function letter(
  id: number,
  category: string,
  tone: string,
  title: string,
  situation: string,
  recipient: string,
  points: string,
  words: string,
  detail: string,
) {
  const bullets = points.split("|");
  bank[id] = {
    id,
    task: 1,
    track: "General Training",
    category,
    title,
    level: tone,
    prompt: `${situation}\n\nWrite a letter to ${recipient}. In your letter:\n${bullets.map((x) => "• " + x).join("\n")}\n\nYou do not need to write any addresses. Begin your letter with “${tone === "Formal" ? "Dear Sir or Madam," : tone === "Informal" ? "Dear Alex," : "Dear Ms Green,"}”`,
    reference: "",
    overview: `Use a ${tone.toLowerCase()} tone. Address all three points with specific details.`,
    words,
    detail,
  };
}
letter(
  5,
  "Request",
  "Semi-formal",
  "Repairs to your flat",
  "A leak in your rented flat has damaged part of your home.",
  "your landlord",
  "describe the damage|explain how it affects your routine|request a repair and suggest a time",
  "I am writing about · Would it be possible",
  "Avoid vague demands. Give a time when the plumber can enter.",
);
letter(
  6,
  "Invitation",
  "Informal",
  "A weekend visit",
  "A friend from another country has a short holiday next month.",
  "your friend",
  "invite your friend to stay|describe your town and suggest activities|propose suitable dates",
  "How about · I’d love to",
  "Use an inviting tone rather than an itinerary alone.",
);
letter(
  7,
  "Semi-formal",
  "Semi-formal",
  "Study leave",
  "You want to take time off work for a short course.",
  "your manager",
  "describe the course|explain how the team will benefit|suggest cover for your duties",
  "I would appreciate · cover my shifts",
  "Request permission rather than announcing your absence.",
);
letter(
  8,
  "Complaint",
  "Formal",
  "A faulty appliance",
  "A new washing machine stopped working after its first use.",
  "the store manager",
  "give purchase details|explain the fault|state what remedy you want",
  "I purchased · arrange a replacement",
  "Specify a reasonable remedy without threats.",
);
letter(
  9,
  "Thank-you",
  "Informal",
  "Moving house",
  "A neighbour helped you move into a new home.",
  "your neighbour",
  "thank them for helping|explain what helped most|invite them to dinner",
  "Thanks so much · drop by",
  "Mention one concrete way the help made a difference.",
);
letter(
  25,
  "Formal",
  "Formal",
  "Library hours",
  "Your public library plans to close earlier on weekdays.",
  "the library director",
  "explain how you use the library|describe the effect of the proposal|suggest an alternative timetable",
  "I am concerned · might consider",
  "Address the decision rather than criticising staff.",
);
letter(
  26,
  "Informal",
  "Informal",
  "A new job",
  "You recently started working in another city.",
  "a close friend",
  "describe the job|share a surprise about the city|ask for advice about settling in",
  "Guess what · any tips",
  "Include a genuine question, not just news.",
);
letter(
  27,
  "Apology",
  "Semi-formal",
  "Missed meeting",
  "You missed an appointment with your course tutor.",
  "your tutor",
  "apologise|explain what happened|propose a new appointment",
  "Please accept my apologies · reschedule",
  "Take responsibility and give two possible times.",
);
letter(
  28,
  "Application",
  "Formal",
  "Volunteer guide",
  "A museum needs weekend volunteers to guide visitors.",
  "the volunteer coordinator",
  "explain why you are interested|describe relevant experience|give your availability",
  "I wish to apply · available on",
  "Connect experience to visitors’ needs.",
);
letter(
  29,
  "Enquiry",
  "Formal",
  "Evening classes",
  "You saw an advertisement for evening photography classes.",
  "the course organiser",
  "describe your experience|ask about equipment and fees|enquire about registration",
  "Could you confirm · enrolment",
  "Ask about both costs and equipment.",
);
letter(
  30,
  "Recommendation",
  "Semi-formal",
  "A local venue",
  "A colleague is organising a training day and needs a venue.",
  "your colleague",
  "recommend a place|explain its suitability|describe how to book it",
  "I recommend · well suited to",
  "Tie facilities to the training needs.",
);
function essay(
  id: number,
  category: string,
  title: string,
  topic: string,
  question: string,
  overview: string,
) {
  bank[id] = {
    id,
    task: 2,
    track: "Both",
    category,
    title,
    level: question.includes("Discuss") ? "Advanced" : "Intermediate",
    prompt: `${topic}\n\n${question}\n\nGive reasons for your answer and include any relevant examples from your own knowledge or experience.`,
    reference: "",
    overview,
    detail:
      "Give each main idea a paragraph. Explain the mechanism, illustrate it with a concrete example, then connect it to your answer. Check that the conclusion answers every part.",
    words: "One consequence is · For instance · This depends on",
  };
}
essay(
  10,
  "Opinion",
  "Transport",
  "Some cities propose banning private cars from their centres while allowing buses and emergency vehicles.",
  "Do you think this is a good way to improve urban life?",
  "Define what better urban life means and address access as well as pollution.",
);
essay(
  11,
  "Discuss both views",
  "Education",
  "Some people believe online university courses offer the best education. Others think students learn more in a classroom.",
  "Discuss both views and give your own opinion.",
  "Compare flexibility with the value of face-to-face feedback.",
);
essay(
  12,
  "Advantages and disadvantages",
  "Employment",
  "Many employers now allow their staff to work from home for most of the week.",
  "What are the advantages and disadvantages of this arrangement?",
  "Consider both commuting time and collaboration.",
);
essay(
  13,
  "Causes and solutions",
  "Environment",
  "Large quantities of edible food are thrown away by households in many countries.",
  "Why does this happen and what can be done to reduce household food waste?",
  "Pair a purchasing habit with a practical intervention.",
);
essay(
  14,
  "Cause and effect",
  "Globalization",
  "Increasing numbers of adults move abroad for several years, leaving relatives behind.",
  "Why do people move abroad and how does this affect family relationships?",
  "Separate economic motives from consequences for care.",
);
essay(
  31,
  "Agree or disagree",
  "Technology",
  "Some people believe that companies should be prohibited from collecting personal information in exchange for free digital services.",
  "To what extent do you agree or disagree?",
  "Explain where consent matters and defend the extent of your position.",
);
essay(
  32,
  "Discussion",
  "Economy",
  "Some economists see rising household spending as a sign of prosperity, while others consider high savings more important.",
  "Discuss the reasons for these contrasting views.",
  "Compare immediate demand with long-term resilience.",
);
essay(
  33,
  "Advantages outweigh disadvantages",
  "Health",
  "In some regions, routine medical appointments are increasingly held by video rather than in person.",
  "Do the advantages of this change outweigh the disadvantages?",
  "Weigh access against situations requiring physical examination.",
);
essay(
  34,
  "Problem and solution",
  "Society",
  "People of different generations in large neighbourhoods have fewer opportunities to meet than in the past.",
  "What problems can this cause and how could communities address them?",
  "Link isolation to a specific shared activity.",
);
essay(
  35,
  "Positive or negative development",
  "Culture",
  "Museums are making large parts of their collections available online for free.",
  "Is this a positive or negative development?",
  "Weigh greater reach against the cost of maintaining collections.",
);
essay(
  36,
  "Two-part questions",
  "Government",
  "Local governments increasingly invite residents to vote on how part of the public budget is spent.",
  "Why might authorities do this? Which decisions should remain with elected representatives?",
  "Address trust and define limits on public votes.",
);
essay(
  37,
  "Mixed question types",
  "Science",
  "Private companies now fund a large proportion of scientific research in many countries.",
  "What risks does this create? Do you think governments should restrict private funding?",
  "Connect conflicts of interest to a clear regulatory position.",
);
essay(
  38,
  "Agree or disagree",
  "Media",
  "Some people argue that news organisations should devote as much space to successful solutions as they do to serious problems.",
  "To what extent do you agree or disagree?",
  "Distinguish balanced reporting from equal coverage.",
);
essay(
  39,
  "Advantages and disadvantages",
  "Tourism",
  "Small rural communities increasingly promote overnight stays in family homes instead of building hotels.",
  "What are the advantages and disadvantages for local residents?",
  "Consider who receives income and who bears disruption.",
);
essay(
  40,
  "Problem and solution",
  "Urbanization",
  "Rapid housing development on the edges of cities often takes place before public facilities are built.",
  "What problems does this create and how could city planners prevent them?",
  "Link a service gap to the timing of construction.",
);
essay(
  41,
  "Opinion",
  "Agriculture",
  "Some countries subsidise small farms even when larger farms could produce the same food more cheaply.",
  "Do you think this is a worthwhile use of public money?",
  "Explain how to weigh costs against food security.",
);
essay(
  42,
  "Discuss both views",
  "Crime",
  "Some believe people convicted of minor offences should perform community service. Others think a fine is more effective.",
  "Discuss both views and give your own opinion.",
  "Compare deterrence and fairness for different incomes.",
);
essay(
  43,
  "Two-part questions",
  "Public services",
  "Many public services now require people to book appointments online.",
  "Which groups might find this difficult? How could public agencies make access fairer?",
  "Identify specific barriers before proposing alternatives.",
);
export const writing = bank.map((x) =>
  [x.prompt, x.reference, `Write at least ${x.task === 1 ? 150 : 250} words.`]
    .filter(Boolean)
    .join("\n"),
);
