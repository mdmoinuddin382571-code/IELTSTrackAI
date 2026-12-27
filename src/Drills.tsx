import { useState } from "react";
import { Bookmark, LayoutGrid, List } from "lucide-react";
import { Link } from "react-router";
import { cue, passages, writing } from "./data";
import { skills, slugs, icons } from "./Public";
import { useStudent } from "./store";

const groups = [
  "People",
  "Places",
  "Objects",
  "Experiences",
  "Culture",
  "Education",
  "Events",
  "Habits",
  "Communication",
  "Goals",
];
function category(id: number) {
  const title = cue[id];
  if (/phone|device|online|video/.test(title)) return "Technology";
  if (/waste|clean-up|protect/.test(title)) return "Environment";
  if (/travelling|country|journey|souvenir/.test(title)) return "Travel";
  if (/work|career|business|professional|colleague/.test(title)) return "Work";
  if (/sleep|relax|sport|exercise/.test(title)) return "Health";
  if (/local issue|volunteer|community|charity/.test(title)) return "Society";
  return id < 15
    ? [
        "Travel",
        "Experiences",
        "Technology",
        "Places",
        "Education",
        "Events",
        "Experiences",
        "Education",
        "Culture",
        "Objects",
        "Places",
        "Culture",
        "Events",
        "Work",
        "People",
      ][id]
    : groups[Math.floor((id - 15) / 10)];
}
const difficulty = (id: number) =>
  ["Communication", "Goals", "Society"].includes(category(id))
    ? "Advanced"
    : ["Places", "Objects", "People", "Habits"].includes(category(id))
      ? "Beginner"
      : "Intermediate";
export default function Drills({
  skill,
  choose,
}: {
  skill: number;
  choose?: (topic: string) => void;
}) {
  const { s, save } = useStudent();
  const [topic, setTopic] = useState(""),
    [level, setLevel] = useState("");
  const [filter, setFilter] = useState("All drills");
  const [query, search] = useState("");
  const [list, toggle] = useState(false);
  const [limit, show] = useState(24);
  const items = [
    ...passages.map(([title], j) => ({
      title,
      skill: j < 3 ? 0 : 2,
      id: j % 3,
      format: "3 questions · 5 min",
    })),
    ...writing
      .map((title, id) => ({
        title,
        skill: 1,
        id,
        format: id < 10 ? "Task 1 · 20 min" : "Task 2 · 40 min",
      }))
      .filter((x) => x.id >= 10 || (s.type === "Academic" ? x.id < 5 : x.id >= 5)),
    ...cue.map((topic, id) => ({
      title: `Describe ${topic}`,
      skill: 3,
      id,
      format: `Part 2 · ${category(id)} · ${difficulty(id)}`,
    })),
  ]
    .filter((x) => skill < 0 || x.skill === skill)
    .filter(
      (x) =>
        !choose || ((!topic || topic === category(x.id)) && (!level || level === difficulty(x.id))),
    )
    .map((x) => {
      const path = `practice/${slugs[x.skill]}/${x.id}`;
      const saved = `saved:${path}`;
      const started =
        x.skill === 3
          ? s.speaking?.[0]?.startsWith(x.title + ".")
          : s["draft:" + path]?.some((a: string) => a?.trim());
      const done = s.results?.some(
        (r: any) =>
          r.mode === "Practice" &&
          r.skill === skills[x.skill] &&
          (x.skill === 3
            ? r.text?.startsWith(x.title + ".")
            : x.skill === 1
              ? r.text === x.title
              : r.title === x.title),
      );
      return {
        ...x,
        path,
        saved,
        status: started ? "In progress" : done ? "Completed" : "Not started",
      };
    })
    .filter(
      (x) =>
        (filter === "All drills" || (filter === "Saved" ? s[x.saved] : x.status === filter)) &&
        `${x.title} ${x.format}`.toLowerCase().includes(query.trim().toLowerCase()),
    );
  return (
    <section className="drills">
      <h3>{skill === 3 ? "Speaking cue cards" : "Short drills · not full tests"}</h3>
      <div className="drillTools">
        <input
          type="search"
          aria-label="Search drills"
          placeholder="Search topics or task type"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
        <select
          aria-label="Drill status"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          {["All drills", "Saved", "In progress", "Completed", "Not started"].map((f) => (
            <option key={f}>{f}</option>
          ))}
        </select>
        <button aria-label={list ? "Grid view" : "List view"} onClick={() => toggle(!list)}>
          {list ? <LayoutGrid /> : <List />}
        </button>
      </div>
      {choose && (
        <div className="cueFilters">
          <select
            aria-label="Cue category"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
          >
            <option value="">All categories</option>
            {[...new Set(cue.map((_, i) => category(i)))].sort().map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
          <select
            aria-label="Cue difficulty"
            value={level}
            onChange={(e) => setLevel(e.target.value)}
          >
            <option value="">All difficulty levels</option>
            <option>Beginner</option>
            <option>Intermediate</option>
            <option>Advanced</option>
          </select>
          <button
            disabled={!items.length}
            className="btn light"
            onClick={() => choose(cue[items[Math.floor(Math.random() * items.length)].id])}
          >
            Random cue card
          </button>
          <Link to="/ai-tutor?tool=cue">Generate with AI →</Link>
        </div>
      )}
      <p role="status">
        {items.length
          ? `${items.length} ${items.length === 1 ? "drill" : "drills"} · ${s.type}`
          : "No matching drills. Try another filter."}
      </p>
      <div className={list ? "grid gap-3" : "cards"}>
        {items.slice(0, limit).map((x) => {
          const Icon = icons[x.skill];
          return (
            <div key={x.path} className={`panel drill tone${x.skill}`}>
              <div className="row">
                <Icon size={21} />
                <small>{x.format}</small>
                <button
                  aria-label={`Save ${x.title}`}
                  aria-pressed={!!s[x.saved]}
                  onClick={() => save({ [x.saved]: !s[x.saved] })}
                >
                  <Bookmark size={19} fill={s[x.saved] ? "currentColor" : "none"} />
                </button>
              </div>
              <h3>{x.title.split("\n")[0]}</h3>
              <div className="row flex-wrap">
                <small>{x.status}</small>
                {choose ? (
                  <button onClick={() => choose(cue[x.id])}>Use prompt →</button>
                ) : (
                  <Link to={x.skill === 3 ? `/speaking?cue=${x.id}` : "/" + x.path}>
                    {x.status === "In progress" ? "Resume" : "Practise"} →
                  </Link>
                )}
              </div>
            </div>
          );
        })}
      </div>
      {limit < items.length && (
        <button className="btn light mt-4" onClick={() => show(limit + 24)}>
          Show more drills ({items.length - limit} remaining)
        </button>
      )}
    </section>
  );
}
