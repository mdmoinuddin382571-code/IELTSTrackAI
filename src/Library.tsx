import { schedule } from "./planning";
import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { Bookmark, CheckCircle2, Heart, ArrowLeft, ArrowRight, Clock3, Search } from "lucide-react";
import { levels, lessons } from "./lessons";
import { icons, skills, slugs } from "./Public";
import { useStudent } from "./store";

export default function Library({ id }: { id?: string }) {
  const { s, save, bn, lesson } = useStudent();
  const [params, set] = useSearchParams();
  const item = lessons[Number(id)];
  const recorded = useRef(false);
  const [revealed, show] = useState(false);
  const recent: number[] = s.recentLessons || [];
  useEffect(() => {
    if (item && !recorded.current) {
      recorded.current = true;
      save({ recentLessons: [item.id, ...recent.filter((n) => n !== item.id)].slice(0, 12) });
    }
  }, [item]);
  const query = params.get("q") || "",
    module = params.get("module") || "",
    level = params.get("level") || "",
    view = params.get("view") || "",
    sort = params.get("sort") || "";
  const change = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    set(next, { replace: true, preventScrollReset: true });
  };
  function controls(n: number) {
    return (
      <div className="resourceActions">
        {(
          [
            ["mark", "Bookmark", Bookmark],
            ["favorite", "Favorite", Heart],
          ] as const
        ).map(([key, label, Icon]) => {
          const prop = key + ":learn/" + n;
          return (
            <button
              key={key}
              title={label}
              aria-label={`${label} ${lessons[n].title}`}
              aria-pressed={!!s[prop]}
              onClick={() => save({ [prop]: !s[prop] })}
            >
              <Icon size={18} fill={s[prop] ? "currentColor" : "none"} />
            </button>
          );
        })}
      </div>
    );
  }
  const address = (n: number) => `/learn/${n}${location.search}`;
  if (item) {
    const done = "done:learn/" + item.id;
    const date = params.get("plan") || "";
    const task =
      /^20\d{2}-\d{2}-\d{2}$/.test(date) && Number.isFinite(Date.parse(date))
        ? schedule(s, date).find((t) => t.lesson.id === item.id)
        : null;
    const related = lessons
      .filter((l) => l.module === item.module && l !== item)
      .sort(
        (a, b) =>
          Number(!!s["done:learn/" + a.id]) - Number(!!s["done:learn/" + b.id]) ||
          Math.abs(a.level - item.level) - Math.abs(b.level - item.level),
      )
      .slice(0, 2);
    return (
      <div className="lessonView">
        <div className="row">
          <Link to={task ? "/study-plan?date=" + date : "/learn" + location.search}>
            <ArrowLeft size={17} /> {task ? "Study planner" : "Library"}
          </Link>
          {controls(item.id)}
        </div>
        <article>
          <small>
            {skills[item.module]} · {levels[item.level]} · {item.minutes} min
          </small>
          <h2>{item.title}</h2>
          <p>{item.objective}</p>
          <h3>Strategy</h3>
          <p>{item.guide}</p>
          {item.bengali && <p lang="bn">{item.bengali}</p>}
          <section className="example">
            <h3>Worked example</h3>
            <p>{item.example}</p>
          </section>
          <h3>Try it yourself</h3>
          <p>{item.activity}</p>
          <textarea
            aria-label="Your response"
            placeholder="Write your response or speaking notes…"
            value={s["lessonNote:" + id] || ""}
            onChange={(e) => save({ ["lessonNote:" + id]: e.target.value })}
          />
          <button className="btn light" aria-expanded={revealed} onClick={() => show(!revealed)}>
            {revealed ? "Hide explanation" : "Compare with an example answer"}
          </button>
          {revealed && (
            <p className="example" role="status">
              {item.answer}
            </p>
          )}
          <div className="row flex-wrap mt-6">
            <button
              className="btn"
              aria-pressed={!!s[task?.key || done]}
              onClick={() =>
                save(task ? { [task.key]: !s[task.key], [done]: true } : { [done]: !s[done] })
              }
            >
              <CheckCircle2 size={18} />
              {s[task?.key || done] ? "Completed" : "Mark complete"}
            </button>
            <Link to={"/practice/" + slugs[item.module]}>
              Practice {skills[item.module]} <ArrowRight size={17} />
            </Link>
          </div>
        </article>
        <h3>Related lessons</h3>
        <div className="cards">
          {related.map((l) => (
            <Link className="panel" key={l.id} to={address(l.id)}>
              {l.title} <ArrowRight size={17} />
            </Link>
          ))}
        </div>
      </div>
    );
  }
  const matches = lessons
    .filter(
      (l) =>
        (!module || module === skills[l.module]) &&
        (!level || level === levels[l.level]) &&
        (!view || (view === "Recent" ? recent.includes(l.id) : s[view + ":learn/" + l.id])) &&
        [l.title, l.guide, l.objective, l.example, l.bengali, skills[l.module]]
          .join(" ")
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    )
    .sort((a, b) =>
      sort === "short"
        ? a.minutes - b.minutes
        : sort === "alpha"
          ? a.title.localeCompare(b.title)
          : view === "Recent"
            ? recent.indexOf(a.id) - recent.indexOf(b.id)
            : a.level - b.level,
    );
  const count = lessons.filter((l) => s["done:learn/" + l.id]).length;
  return (
    <>
      <div className="libraryHead">
        <div>
          <h2>{bn ? "পাঠাগার" : "Learning library"}</h2>
          <p>Build one exam technique at a time.</p>
        </div>
        <div>
          <small>
            {count} of {lessons.length} complete
          </small>
          <progress aria-label="Lessons completed" value={count} max={lessons.length} />
        </div>
      </div>
      {lesson && <article>{lesson}</article>}
      <div className="libraryTools">
        <div>
          <Search size={18} />
          <input
            aria-label="Search lessons"
            type="search"
            placeholder="Search lessons…"
            value={query}
            onChange={(e) => change("q", e.target.value)}
          />
        </div>
        <select
          aria-label="Module"
          value={module}
          onChange={(e) => change("module", e.target.value)}
        >
          <option value="">All skills</option>
          {skills.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
        <select aria-label="Level" value={level} onChange={(e) => change("level", e.target.value)}>
          <option value="">All levels</option>
          {levels.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
        <select aria-label="Order" value={sort} onChange={(e) => change("sort", e.target.value)}>
          <option value="">{view === "Recent" ? "Last viewed" : "Learning path"}</option>
          <option value="short">Shortest first</option>
          <option value="alpha">Title A–Z</option>
        </select>
      </div>
      <div className="filters">
        {[
          ["", "All lessons"],
          ["Recent", "Recent"],
          ["mark", "Bookmarks"],
          ["favorite", "Favorites"],
          ["done", "Completed"],
        ].map(([k, v]) => (
          <button key={k} aria-pressed={view === k} onClick={() => change("view", k)}>
            {v}
          </button>
        ))}
      </div>
      <p role="status">
        {matches.length
          ? `${matches.length} lesson${matches.length === 1 ? "" : "s"}`
          : "No lessons match this view."}
      </p>
      {!matches.length && (
        <button className="btn" onClick={() => set({})}>
          Show all lessons
        </button>
      )}
      <div className="lessonGrid grid">
        {matches.map((l) => {
          const Icon = icons[l.module];
          return (
            <section key={l.id} className={"resource tone" + l.module}>
              <div className="row">
                <span className="tag">
                  <Icon size={16} />
                  {skills[l.module]}
                </span>
                {controls(l.id)}
              </div>
              <Link to={address(l.id)}>
                <h3>{l.title}</h3>
                <p>{l.objective}</p>
                <div className="row">
                  <small>
                    {levels[l.level]} · <Clock3 size={14} /> {l.minutes} min
                  </small>
                  {s["done:learn/" + l.id] ? (
                    <CheckCircle2 aria-label="Completed" color="#047754" size={20} />
                  ) : (
                    <ArrowRight size={19} />
                  )}
                </div>
              </Link>
            </section>
          );
        })}
      </div>
    </>
  );
}
