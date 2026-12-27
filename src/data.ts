export const passages = [
  [
    "Cooling the city",
    "To measure the effect of trees, researchers placed sensors on two parallel streets. Both had similar traffic, but only one had mature trees. At noon, the shaded pavement was six degrees cooler. Air temperature differed by only one degree.",
    ["What devices measured the effect?", "sensors"],
    ["When was pavement compared?", "noon"],
    ["How many degrees cooler was the pavement?", "six"],
  ],
  [
    "A new use for wool",
    "Farmers once sold most of their wool to clothing factories. When prices fell, a local cooperative began turning coarse fibres into insulation. Trials in three schools found that classrooms stayed warmer through winter.",
    ["Who originally sold the wool?", "farmers"],
    ["What is now made from coarse fibres?", "insulation"],
    ["Where did the trials take place?", "schools"],
  ],
  [
    "Night migration",
    "Most garden birds migrate at night. A team in Spain recorded their calls using microphones mounted on towers. Activity peaked in October, two weeks later than previous surveys suggested.",
    ["Which country hosted the study?", "Spain"],
    ["Where were microphones mounted?", "towers"],
    ["When did activity peak?", "October"],
  ],
  [
    "Course booking",
    "Hello, I would like to book the pottery class. Certainly. The Tuesday class is full but we have space on Friday. Great. How much is it? Thirty pounds including clay.",
    ["Which class is requested?", "pottery"],
    ["Which day is available?", "Friday"],
    ["What material is included?", "clay"],
  ],
  [
    "Museum tour",
    "Welcome to the transport museum. We will begin in the courtyard, not the gallery. Please leave bags in the lockers. The tour ends at the café beside the gardens.",
    ["Where does the tour begin?", "courtyard"],
    ["Where should bags go?", "lockers"],
    ["What is beside the café?", "gardens"],
  ],
  [
    "Fieldwork",
    "Our survey will focus on butterflies rather than bees. Bring a camera to record each sighting. We will meet at the bridge at eight and walk to the meadow together.",
    ["What is being surveyed?", "butterflies"],
    ["What should students bring?", "camera"],
    ["Where will they meet?", "bridge"],
  ],
] as [string, string, ...[string, string][]][];
export const writing = [
  "Library visits (thousands)|2010: 32, 2015: 41, 2020: 29, 2025: 55",
  "Cycling to work (%)|City A: 14, City B: 22, City C: 7",
  "Household spending (%)|Rent: 38, food: 24, travel: 16, other: 22",
  "Graduation rates (%)|Arts: 2010 74, 2020 82; Science: 2010 80, 2020 89",
  "Water use (litres per day)|January: 140, June: 210, December: 135",
]
  .map((s) => s.replace("|", "\n") + "\nSummarise the data and make relevant comparisons.")
  .concat(
    [
      "Your flat needs repairs. Describe the damage to your landlord, explain its impact and request action.",
      "Invite a friend to visit. Describe your town, suggest activities and propose dates.",
      "Ask your manager for study leave. Explain the course, benefits and work arrangements.",
      "Complain to a shop about a faulty appliance. Give purchase details, explain the fault and request a solution.",
      "Thank a neighbour for helping you move. Explain what helped most and invite them for dinner.",
    ].map((s) => "Write a letter. " + s),
    [
      "Should city centres be car-free? Give your opinion.",
      "Some prefer online university courses; others favour classrooms. Discuss both views and give your opinion.",
      "What are the advantages and disadvantages of remote work?",
      "Why is food waste increasing and what can be done?",
      "Why do people move abroad? How does migration affect families?",
    ],
  );
export const topics =
  "home,family,studies,work,hometown,hobbies,technology,food,travel,weather,shopping,music,advertising,daily routines,sport,books,photography,public transport,parks,festivals".split(
    ",",
  );
const cueGroups = [
  {
    topics: [
      "a neighbour who helped you settle in",
      "a relative with an unusual hobby",
      "a classmate who made you laugh",
      "a person who taught you to cook",
      "a colleague who stays calm under pressure",
      "an older person you like listening to",
      "someone you met while travelling",
      "a child who surprised you",
      "a friend who changed careers",
      "someone who made you feel welcome",
    ],
    guide:
      "Say who the person is, how you met, what you did together and what you remember most about them.",
  },
  {
    topics: [
      "a market you like browsing",
      "a building that stands out in your town",
      "a quiet corner of a busy city",
      "a beach you visited",
      "a library you enjoyed using",
      "a street that has changed a lot",
      "a place where people exercise outdoors",
      "a caf\u00e9 with an interesting interior",
      "a village you visited",
      "a museum you would revisit",
    ],
    guide:
      "Say where it is, how you got there, what you noticed first and what makes it different from similar places.",
  },
  {
    topics: [
      "a photograph you keep returning to",
      "a toy you shared as a child",
      "an item you repaired yourself",
      "a souvenir you brought home",
      "a piece of furniture you often use",
      "something you made by hand",
      "an item of clothing you rarely wear",
      "a family possession with a long history",
      "something you saved up to buy",
      "an object you almost threw away",
    ],
    guide:
      "Say what it looks like, where it came from, how it has been used and why you remember it.",
  },
  {
    topics: [
      "a time you had to change a plan",
      "a time you got lost",
      "a time you returned a lost item",
      "a time you helped a stranger",
      "a time you missed an appointment",
      "a time you had to wait patiently",
      "a time you spoke to a crowd",
      "a time you solved a problem without a phone",
      "a time you apologised",
      "a time you tried a new sport",
    ],
    guide:
      "Say when and where it happened, who else was there, what you did and how you felt afterwards.",
  },
  {
    topics: [
      "a film with an unexpected ending",
      "a podcast episode you recommended",
      "a documentary that changed your opinion",
      "a song that reminds you of home",
      "an advertisement you still remember",
      "a news story you followed closely",
      "a poem you heard at school",
      "a television programme you watched with family",
      "a video that taught you a practical skill",
      "a story you enjoyed as a child",
    ],
    guide:
      "Say what it was about, when you first encountered it, what detail stood out and why it stayed with you.",
  },
  {
    topics: [
      "a school project you enjoyed",
      "a lesson outside the classroom",
      "a course you completed online",
      "a workshop that challenged you",
      "a group assignment with a tight deadline",
      "a science experiment you remember",
      "a language class you attended",
      "a presentation you prepared",
      "a training session at work",
      "an art activity you tried",
    ],
    guide:
      "Say what the activity involved, who took part, what you found difficult and what you learned.",
  },
  {
    topics: [
      "a sporting competition you watched",
      "a wedding you attended",
      "a community clean-up you joined",
      "a school reunion",
      "a festival in your area",
      "a charity event you supported",
      "a live performance outdoors",
      "a family gathering you organised",
      "a ceremony you attended",
      "a public talk that inspired you",
    ],
    guide:
      "Say where it took place, who attended, what happened during the event and why it mattered to you.",
  },
  {
    topics: [
      "a habit that helps you relax",
      "a way you practise English",
      "an activity you do before breakfast",
      "a weekly tradition in your family",
      "a way you keep your workspace tidy",
      "something you do to reduce waste",
      "a way you keep in touch with friends",
      "an activity you do on rainy days",
      "a way you plan your spending",
      "a routine that helps you sleep",
    ],
    guide:
      "Say when you started, how often you do it, what it involves and what difference it makes to your life.",
  },
  {
    topics: [
      "a time you received useful advice",
      "a time you made a difficult phone call",
      "a time you persuaded someone",
      "a time you had to explain a rule",
      "a time you gave directions",
      "a time you disagreed with a friend",
      "a time you asked for feedback",
      "a time you discussed your future",
      "a time you used another language",
      "a time you gave someone encouragement",
    ],
    guide:
      "Say who you spoke to, what led to the conversation, what was said and how the conversation ended.",
  },
  {
    topics: [
      "a country you would like to visit",
      "a professional skill you hope to master",
      "a business you might start",
      "a musical instrument you want to learn",
      "a home improvement you would like to make",
      "a volunteer role you would try",
      "a local issue you would like to address",
      "a sport you want to learn",
      "a meal you would like to prepare",
      "a long-term goal you want to achieve",
    ],
    guide:
      "Say what you have in mind, what sparked your interest, how you would prepare and what challenges you might face.",
  },
];
export const cue =
  "a journey,a memorable meal,a useful device,a favourite park,a good teacher,a celebration,a difficult decision,a skill you learned,a book,a gift,a place to study,a concert,a sporting event,a local business,a helpful friend"
    .split(",")
    .concat(cueGroups.flatMap((group) => group.topics));
export function cuePrompt(topic: string) {
  const guide =
    cueGroups.find((group) => group.topics.includes(topic))?.guide ||
    "Explain when, where and why it was important to you.";
  return `Describe ${topic}. ${guide}`;
}
export const words =
  "tuition:শিক্ষা ফি,scholarship:বৃত্তি,curriculum:পাঠ্যক্রম,literacy:সাক্ষরতা,assignment:নির্ধারিত কাজ,device:যন্ত্র,innovation:উদ্ভাবন,network:সংযোগ ব্যবস্থা,privacy:গোপনীয়তা,automation:স্বয়ংক্রিয়তা,habitat:আবাসস্থল,conservation:সংরক্ষণ,pollution:দূষণ,emission:নিঃসরণ,drought:খরা,nutrition:পুষ্টি,prevention:প্রতিরোধ,therapy:চিকিৎসা,immunity:রোগ প্রতিরোধ ক্ষমতা,diagnosis:রোগ নির্ণয়,revenue:রাজস্ব,expense:ব্যয়,trade:বাণিজ্য,inflation:মুদ্রাস্ফীতি,investment:বিনিয়োগ,heritage:ঐতিহ্য,diversity:বৈচিত্র্য,custom:প্রথা,festival:উৎসব,identity:পরিচয়,commute:নিয়মিত যাতায়াত,destination:গন্তব্য,accommodation:বাসস্থান,itinerary:ভ্রমণসূচি,tourism:পর্যটন,hypothesis:অনুমান,evidence:প্রমাণ,research:গবেষণা,analysis:বিশ্লেষণ,experiment:পরীক্ষা,employment:কর্মসংস্থান,salary:বেতন,training:প্রশিক্ষণ,productivity:উৎপাদনশীলতা,occupation:পেশা,infrastructure:অবকাঠামো,transport:পরিবহন,migration:অভিবাসন,population:জনসংখ্যা,urbanisation:নগরায়ণ".split(
    ",",
  );
export const grammar = [
  "She ___ here since May.|has lived|Use the present perfect for a state continuing to now.",
  "It took ___ hour.|an|Hour begins with a vowel sound.",
  "We arrived ___ noon.|at|Use at for precise times.",
  "Each of the students ___ a book.|has|Each takes a singular verb.",
  "If I were you, I ___ revise.|would|Use would for the hypothetical result.",
  "The road was ___ (build) last year.|built|Passive voice uses a past participle.",
  "The student ___ bag was lost called.|whose|Whose indicates possession.",
  "___ it rained, we went out. (despite the fact that)|although|Although introduces a contrasting clause.",
  "He can ___ (swim).|swim|Modals take the base form.",
  "Rewrite cannot as a contraction.|can’t|Use an apostrophe for missing letters.",
].map((x) => x.split("|"));
