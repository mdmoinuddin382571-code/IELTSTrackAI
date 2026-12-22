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
export const cue =
  "a journey,a memorable meal,a useful device,a favourite park,a good teacher,a celebration,a difficult decision,a skill you learned,a book,a gift,a place to study,a concert,a sporting event,a local business,a helpful friend".split(
    ",",
  );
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
