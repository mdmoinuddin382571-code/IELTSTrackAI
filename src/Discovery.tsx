import { topics as fullTopics } from "./topics/model";
import { useState, useEffect } from "react";
import { Link, useSearchParams } from "react-router";
import {
  ArrowLeft,
  ArrowRight,
  Clock3,
  Layers,
  Search,
  ClipboardList,
  Bookmark,
  ChevronRight,
} from "lucide-react";
import { bank } from "./writingBank";
import { Visual } from "./WritingStudio";
import { passages, cue } from "./data";
import { icons, skills, slugs } from "./Public";
import { category, difficulty } from "./Drills";
import { api, useStudent } from "./store";
import "./discovery.css";

type Group = [number, string, string, number[], string];
const writing: Group[] = [
  [
    6,
    "Library visits",
    "Explore library usage, book reservations and opening hours.",
    [0, 17, 25],
    "Education",
  ],
  [
    7,
    "Cycling to work",
    "Compare cycling rates and consider car-free cities.",
    [1, 10],
    "Transport",
  ],
  [
    8,
    "Household spending",
    "Break down a household budget and discuss saving.",
    [2, 32],
    "Daily life",
  ],
  [
    9,
    "Education",
    "Compare graduation rates and explore university life.",
    [3, 11, 21, 27, 29],
    "Education",
  ],
  [
    10,
    "Daily water use",
    "Compare consumption and trace rainwater collection.",
    [4, 15],
    "Environment",
  ],
  [11, "Housing", "Write about moving home and arranging repairs.", [5, 9], "Daily life"],
  [
    12,
    "Public transport",
    "Analyse rail journeys and student travel patterns.",
    [18, 20],
    "Transport",
  ],
  [13, "Employment", "Explore study leave, new jobs and remote work.", [7, 12, 26], "Society"],
  [14, "Environment", "Consider food waste and the life cycle of a moth.", [13, 23], "Environment"],
  [15, "Solar power", "Track the adoption of solar power across regions.", [19], "Environment"],
  [
    16,
    "Urban development",
    "Compare settlements, harbour renewal and city growth.",
    [16, 22, 40],
    "Society",
  ],
  [
    17,
    "Paper production",
    "Follow the transformation of waste paper into rolls.",
    [24],
    "Environment",
  ],
  [18, "Science", "Consider who should fund scientific research.", [37], "Education"],
  [19, "Government", "Explore public budgets and access to local services.", [36, 43], "Society"],
  [20, "Healthcare", "Weigh the benefits and costs of video consultations.", [33], "Society"],
  [21, "Technology", "Discuss data privacy or report a faulty appliance.", [31, 8], "Daily life"],
  [22, "Crime", "Compare fines with community service.", [42], "Society"],
  [23, "Media", "Examine the balance of problems and solutions in news.", [38], "Society"],
  [4, "Museums", "Apply to guide visitors or debate online collections.", [28, 35], "Education"],
  [
    33,
    "Travel",
    "Explore migration, visiting friends and rural tourism.",
    [6, 14, 39],
    "Daily life",
  ],
  [34, "Community", "Connect neighbours and recommend local facilities.", [30, 34], "Society"],
  [35, "Agriculture", "Consider the public value of supporting small farms.", [41], "Environment"],
];
const speech: Record<string, [number, string, string]> = {
  People: [24, "Describe people who made a difference to you.", "Relationships"],
  Places: [25, "Talk about locations and how they have changed.", "World"],
  Culture: [26, "Share the stories, films and music you remember.", "Interests"],
  Objects: [27, "Explain why everyday possessions matter to you.", "Daily life"],
  Experiences: [28, "Recall a challenge, surprise or memorable moment.", "Daily life"],
  Events: [29, "Describe gatherings, festivals and special occasions.", "Interests"],
  Habits: [30, "Talk about routines and the things you do regularly.", "Daily life"],
  Communication: [31, "Reflect on advice, conversations and persuasion.", "Relationships"],
  Goals: [32, "Describe a skill or ambition you want to pursue.", "Interests"],
  Travel: [33, "Discuss journeys and destinations near and far.", "World"],
  Society: [34, "Explore volunteering and local issues.", "World"],
  Technology: [21, "Discuss devices and digital experiences.", "Daily life"],
  Environment: [14, "Describe ways to care for the environment.", "World"],
  Work: [13, "Talk about careers and workplace experiences.", "Daily life"],
  Health: [20, "Explore exercise, rest and staying healthy.", "Daily life"],
  Education: [9, "Share experiences of learning and teaching.", "Interests"],
};
const speaking: Group[] = Object.entries(speech)
  .map(([name, [image, desc, cat]]): Group => [
    image,
    name,
    desc,
    cue.flatMap((_, i) => (category(i) === name ? [i] : [])),
    cat,
  ])
  .filter((g) => g[3].length);
const topicGroups = (i: number): Group[] =>
  fullTopics
    .slice(i, i + 3)
    .map(([, title], j) => [
      i + j,
      title,
      [
        "See how shade changes temperatures on two city streets.",
        "Follow a wool cooperative from stage cushions to classroom insulation.",
        "Follow researchers tracking birds over Spain after dark.",
        "Book a pottery class, visit a studio and investigate ancient ceramics.",
        "Explore vintage trams, visitor research and the conservation lab.",
        "Join a butterfly count and test how easily observers miss a sighting.",
      ][i + j],
      [j],
      ["Cities", "Materials", "Nature", "Conversation", "Tour", "Research"][i + j],
    ]);
const collections = [topicGroups(0), writing, topicGroups(3), speaking];
const slug = (title: string) => title.toLowerCase().replaceAll(" ", "-");
const format = (id: number) =>
  bank[id].task === 2
    ? "Task 2"
    : bank[id].track === "Academic"
      ? "Academic Task 1"
      : "General Task 1";
const levels = (m: number, ids: number[]) => [
  ...new Set(
    ids
      .map((i) =>
        m === 3
          ? difficulty(i)
          : m === 1
            ? bank[i].level
            : ["Foundation", "Intermediate", "Advanced"][i],
      )
      .filter((x) => ["Beginner", "Intermediate", "Advanced", "Foundation"].includes(x)),
  ),
];
function Art({ image, m }: { image: number; m: number }) {
  const [failed, fail] = useState(false);
  const Icon = icons[m];
  return (
    <div className="topicArt" aria-hidden="true">
      {failed ? (
        <Icon size={54} />
      ) : (
        <img
          alt=""
          width={720}
          height={360}
          loading="lazy"
          src={`/topics/${image}.webp`}
          onError={() => fail(true)}
        />
      )}
    </div>
  );
}
function stats(m: number, ids: number[]) {
  if (m === 1) return [...new Set(ids.map(format))].join(" · ");
  if (m === 3) return `${ids.length} cue cards · Parts 1–3`;
  return m === 2 ? "4 recordings · 40 questions" : "1 passage · 40 questions";
}
declare const __PRACTICE_TOTALS__: { reading: number; listening: number };
function PracticeBank({ reading }: { reading: boolean }) {
  const total = reading ? __PRACTICE_TOTALS__.reading : __PRACTICE_TOTALS__.listening;
  const { s } = useStudent();
  const [rows, setRows] = useState<
    { order: string[]; practice: boolean; finished: boolean; id: string }[] | null
  >();
  useEffect(() => {
    if (reading) return;
    let live = true;
    api("exam", { action: "list" })
      .then(({ list }) => {
        if (live) setRows(list);
      })
      .catch(() => {
        if (live) setRows(null);
      });
    return () => {
      live = false;
    };
  }, [reading]);
  const recent = rows?.filter(
    (r) => r.order?.length === 1 && r.order[0] === "Listening" && r.practice,
  );
  const extra = fullTopics
    .slice(reading ? 0 : 3, reading ? 3 : 6)
    .filter(([id]) => s[id + ":attempt"]?.result || s[id + ":history"]?.length).length;
  const done = reading
    ? !!(s.longRead1?.result || s.readingHistory?.length)
    : recent?.some((r) => r.finished);
  const active = reading ? s.longRead1 && !s.longRead1.result : recent?.find((r) => !r.finished);
  return (
    <Link
      className="panel row flex-wrap"
      to={
        reading
          ? "/practice/reading/session/streets"
          : active
            ? "/mock-tests/session/exam?id=" + encodeURIComponent(active.id)
            : "/mock-tests?module=Listening&mode=practice"
      }
    >
      <div>
        <small>
          {reading ? "Single-passage practice" : "Listening practice"} · {total} complete{" "}
          {total === 1 ? "set" : "sets"}{" "}
          {done !== undefined
            ? `· ${extra + Number(done)} completed · ${total - extra - Number(done)} remaining`
            : rows === null
              ? "· History unavailable"
              : "· Checking history"}
        </small>
        <h3>
          {reading
            ? "Extended reading · The streets that store the sun"
            : "River · Riverside to ancient forests"}
        </h3>
        <p>
          {reading
            ? "One passage · 40 questions · 3 progressive parts · Easy to hard"
            : "40 questions · 4 parts of 10 · 4 recordings checked before start"}
        </p>
        <strong>{active ? "In progress" : done ? "Completed" : "Available"}</strong>
        {!reading && " · Based on recent attempts"}
      </div>
      <span className="btn">
        {active
          ? "Resume practice"
          : reading
            ? s.longRead1?.result
              ? "View results"
              : "Start reading"
            : "Open listening"}{" "}
        <ArrowRight size={16} />
      </span>
    </Link>
  );
}
export default function Discovery({ module: m }: { module: number }) {
  const { s, save } = useStudent();
  const [route] = useSearchParams(),
    [params, set] = useState(route),
    base = m === 3 ? "/speaking" : "/practice/" + slugs[m],
    Icon = icons[m];
  const groups = collections[m],
    name = skills[m];
  const topic = route.get("topic"),
    group = groups.find(
      (g) => slug(g[1]) === topic || ((m === 0 || m === 2) && slug(passages[g[0]][0]) === topic),
    );
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [topic]);
  const query = params.get("q") || "",
    level = params.get("level") || "",
    cat = params.get("category") || "",
    sort = params.get("sort") || "";
  function url(t?: string) {
    const p = new URLSearchParams(params);
    if (t) p.set("topic", slug(t));
    else p.delete("topic");
    return base + (p.size ? "?" + p : "");
  }
  function filter(key: string, v: string) {
    const p = new URLSearchParams(params);
    if (v) p.set(key, v);
    else p.delete(key);
    set(p);
  }
  const sets = (g: Group) => g[3].length + (m === 3 ? 2 : 0);
  const usage = (g: Group) =>
    (s.results || []).filter(
      (r: any) =>
        r.skill === name &&
        g[3].some((i) =>
          m === 1
            ? r.writingId === i
            : m === 3
              ? r.text?.startsWith("Describe " + cue[i] + ".")
              : r.title === passages[i + (m === 2 ? 3 : 0)][0],
        ),
    ).length;
  const full = m === 0 || m === 2;
  const state = (image: number) => s[fullTopics[image]?.[0] + ":attempt"];
  const status = (image: number) =>
    state(image)?.result ? "Completed" : state(image) ? "In progress" : "Available";
  const progress = params.get("progress");
  const results = groups
    .filter(
      (g) =>
        (!full || !progress || status(g[0]) === progress) &&
        (!cat || g[4] === cat) &&
        (!level || levels(m, g[3]).includes(level)) &&
        [
          g[1],
          g[2],
          g[4],
          ...g[3].map((id) =>
            m === 1 ? bank[id].title + " " + bank[id].category : m === 3 ? cue[id] : "",
          ),
        ]
          .join(" ")
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    )
    .sort((a, b) =>
      sort === "Title"
        ? a[1].localeCompare(b[1])
        : sort === "Most sets"
          ? sets(b) - sets(a)
          : sort === "Most practised"
            ? usage(b) - usage(a)
            : 0,
    );
  const exam = (
    <Link className="topicExam" to={"/mock-tests?module=" + name}>
      <ClipboardList size={18} />
      Full {name} test <ArrowRight size={16} />
    </Link>
  );
  if (topic && !group)
    return (
      <section>
        <h2>Topic not found</h2>
        <Link to={base}>Browse {name} topics</Link>
      </section>
    );
  if (group) {
    const [image, title, desc, ids] = group;
    const subject = title.toLowerCase();
    const examiner = (part: number) => `/speaking?examiner=1&part=${part}&subject=${subject}`;
    return (
      <section className={"discovery module" + m}>
        <Link className="topicBack" to={url()}>
          <ArrowLeft size={17} />
          All {name} topics
        </Link>
        <div className="topicIntro">
          <Art image={image} m={m} />
          <div>
            <strong>
              {name} · {group[4]}
            </strong>
            <h1>{title}</h1>
            <p>{desc}</p>
          </div>
        </div>
        {m === 3 && (
          <>
            <h2>Part 1 · Interview</h2>
            <Link className="topicSet" to={examiner(1)}>
              Can you tell me about your {subject}? <ArrowRight />
            </Link>
            <h2>Part 2 · Cue cards</h2>
          </>
        )}
        {Array.from(new Set(ids.map((i) => (m === 1 ? format(i) : "")))).map((label) => (
          <div key={label}>
            {label && <h2>{label}</h2>}
            <div className="topicSets">
              {ids
                .filter((i) => !label || format(i) === label)
                .map((i) => {
                  const x = bank[i],
                    href = m === 3 ? "/speaking?cue=" + i : base + "/" + i;
                  return (
                    <article className="topicSet" key={i}>
                      <div>
                        <small>
                          {m === 1
                            ? `${x.category} · ${x.level} · ${20 * x.task} min`
                            : m === 3
                              ? `${difficulty(i)} · 3 min`
                              : stats(m, ids) + (m === 2 ? " · 30 min" : " · 60 min")}
                        </small>
                        <h3>{m === 1 ? x.title : m === 3 ? "Describe " + cue[i] : title}</h3>
                        {m === 1 && (
                          <>
                            <p>{x.prompt.split("\n")[0]}</p>
                            {x.figure && <Visual id={i} />}
                          </>
                        )}
                        <Link className="btn" to={href}>
                          {m === 3 ? "AI examiner" : "Start practice"} <ArrowRight size={16} />
                        </Link>
                      </div>
                    </article>
                  );
                })}
            </div>
          </div>
        ))}
        {m === 3 && (
          <>
            <h2>Part 3 · Discussion</h2>
            <Link className="topicSet" to={examiner(3)}>
              How has the role of {subject} in society changed over time? <ArrowRight />
            </Link>
          </>
        )}
        <div className="topicEnd">{exam}</div>
      </section>
    );
  }
  const options = (key: string, label: string, current: string, values: string[], all: string) => (
    <label>
      {label}
      <select value={current} onChange={(e) => filter(key, e.target.value)}>
        <option value="">{all}</option>
        {values.map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
    </label>
  );
  const allLevels = [...new Set(groups.flatMap((g) => levels(m, g[3])))];
  return (
    <section className={"discovery module" + m}>
      <div className="topicHead">
        <div>
          <h1>{name} topics</h1>
          <p>
            {
              [
                "Read one extended case study across three progressive parts.",
                "Choose a topic to practise visual reports, letters and essays.",
                "Follow four original recordings from everyday conversation to academic lecture.",
                "Practise interviews, cue cards and discussions with the AI examiner.",
              ][m]
            }
          </p>
        </div>
        {exam}
      </div>
      {(m === 0 || m === 2) && (
        <>
          <PracticeBank reading={m === 0} />
          <h2 className="mt-6">Topic practice</h2>
          <p>Original IELTS-style practice · 40 questions per topic.</p>
        </>
      )}
      <div className="topicFilters">
        <label>
          Search topics
          <div>
            <Search size={18} />
            <input
              type="search"
              placeholder={`Search ${name.toLowerCase()} topics`}
              value={query}
              onChange={(e) => filter("q", e.target.value)}
            />
          </div>
        </label>
        {options(
          "category",
          "Category",
          cat,
          [...new Set(groups.map((g) => g[4]))],
          "All categories",
        )}
        {!!allLevels.length && options("level", "Difficulty", level, allLevels, "All levels")}
        {full &&
          options(
            "progress",
            "Status",
            progress || "",
            ["Available", "In progress", "Completed"],
            "All statuses",
          )}
        {options(
          "sort",
          "Sort by",
          sort,
          ["Title", "Most sets", ...(groups.some(usage) ? ["Most practised"] : [])],
          "Default order",
        )}
      </div>
      <div className="topicCount">
        <span role="status">
          {results.length} {results.length === 1 ? "topic" : "topics"}
        </span>
        <Link to={base + "?drills=1"}>
          Browse all drills <ChevronRight size={16} />
        </Link>
      </div>
      {!results.length && (
        <div className="panel">
          <h2>No matching topics</h2>
          <button className="btn" onClick={() => set(new URLSearchParams())}>
            Clear filters
          </button>
        </div>
      )}
      <div className="topicGrid">
        {results.map(([image, title, desc, ids, c], i) => {
          const saved = "saved:practice/" + slugs[m] + "/" + ids[0];
          return (
            <article className="topicCard" key={title}>
              <Art image={image} m={m} />
              {(m === 0 || m === 2) && (
                <button
                  className="topicMark"
                  aria-pressed={!!s[saved]}
                  aria-label={"Save " + title}
                  title="Save drill"
                  onClick={() => save({ [saved]: !s[saved] })}
                >
                  <Bookmark size={19} fill={s[saved] ? "currentColor" : "none"} />
                </button>
              )}
              <div className="topicCopy">
                <div className="topicMeta">
                  <strong>
                    <Icon size={16} />
                    {name}
                  </strong>
                  <span>{levels(m, ids).join(" / ") || c}</span>
                </div>
                <h2>
                  <Link to={full ? base + "/" + ids[0] : url(title)}>{title}</Link>
                </h2>
                <p>{desc}</p>
                <small>{stats(m, ids)}</small>
                {full && (
                  <>
                    <progress
                      aria-label={title + " progress"}
                      className="w-full mt-3"
                      max={40}
                      value={state(image)?.answers?.filter((a: string) => a.trim()).length || 0}
                    />
                    <small>
                      {status(image)} ·{" "}
                      {state(image)?.answers?.filter((a: string) => a.trim()).length || 0}/40
                      answered
                    </small>
                  </>
                )}
                <div className="topicFoot">
                  <span>
                    {m === 0 || m === 2 ? (
                      <>
                        <Clock3 size={16} />
                        {m === 2 ? "30 min" : "60 min"}
                      </>
                    ) : (
                      <>
                        <Layers size={16} />
                        {sets(results[i])} {sets(results[i]) === 1 ? "set" : "sets"}
                      </>
                    )}
                  </span>
                  <strong>
                    {full
                      ? state(image)?.result
                        ? "Review answers"
                        : state(image)
                          ? "Continue practice"
                          : "Start practice"
                      : "Start exploring"}{" "}
                    <ArrowRight size={16} />
                  </strong>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
