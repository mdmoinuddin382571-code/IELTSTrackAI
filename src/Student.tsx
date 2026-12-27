import GuestDashboard, { SavePrompt } from "./Guest";
import AppImage from "./AppImage";
import Library from "./Library";
import Management from "./Management";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import {
  Trophy,
  Flame,
  CalendarDays,
  Sparkles,
  Zap,
  Target,
  ArrowRight,
  LockKeyhole,
} from "lucide-react";
import { api, day, useStudent } from "./store";
import { skills, slugs, icons, lessons, Logo } from "./Public";
import Settings from "./Settings";
import { grammar, words } from "./data";
function Admin({ superuser }: { superuser: boolean }) {
  const { role } = useStudent(),
    [data, D] = useState<any>(),
    [msg, M] = useState("");
  useEffect(() => {
    api("admin")
      .then(D)
      .catch((e) => M(e.message));
  }, []);
  if (role !== "super_admin" && (role !== "admin" || superuser)) return <h2>Access denied</h2>;
  const field = superuser ? "model" : "lesson";
  return (
    <>
      <h2>{superuser ? "Super Admin" : "Admin"} workspace</h2>
      {!data && !msg && (
        <div className="loading" role="status" aria-label="Loading workspace">
          <div />
          <div />
        </div>
      )}
      {data && (
        <form
          className="panel"
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await api(field, new FormData(e.currentTarget).get(field));
              M("Saved");
            } catch (e: any) {
              M(e.message);
            }
          }}
        >
          <h3>
            {data.students} saved profiles · {data.attempts} reported attempts
          </h3>
          <label>
            {superuser
              ? "OpenRouter model ID (provider/model)"
              : "Featured learning note · visible to students in Learning Library"}
            <textarea
              required
              name={field}
              defaultValue={data[field] || (superuser ? "openai/gpt-4o-mini" : "")}
            />
          </label>
          <button className="btn">{superuser ? "Save model" : "Publish"}</button>
        </form>
      )}
      <p>{msg}</p>
      {data && <Management data={data} superuser={superuser} />}
    </>
  );
}
export default function Student({ path }: { path: string }) {
  const { s, save, bn, name, profile, announcement, lesson, guest } = useStudent();
  const [page, id] = path.split("/"),
    [date, A] = useState(day()),
    [value, V] = useState(""),
    [msg, M] = useState(""),
    [idx, I] = useState(0);
  const [exams, setExams] = useState<any[]>();
  const [examError, setExamError] = useState("");
  useEffect(() => {
    if (!s.ready || id || !["dashboard", "progress", "results"].includes(page)) return;
    let live = true;
    api("exam", { action: "list" })
      .then(({ list }) => {
        if (live) setExams(list);
      })
      .catch(() => {
        if (live) setExamError("Exam history unavailable. Try again later.");
      });
    return () => {
      live = false;
    };
  }, [guest, s.ready, page, id]);
  const results: any[] = s.results || [],
    completed = Object.keys(s).filter((k) => k.startsWith("done:") && s[k]),
    xp = completed.length * 10 + new Set(results.map((r) => r.title)).size * 25,
    level = Math.floor(xp / 100) + 1;
  const remaining = Math.ceil((Date.parse(s.exam) - Date.parse(day())) / 86400000);
  if (page === "admin" || page === "super-admin")
    return <Admin superuser={page === "super-admin"} />;
  if (guest && page === "dashboard") return <GuestDashboard exams={exams} />;
  if (guest && ["settings", "profile"].includes(page))
    return (
      <section className="panel">
        <h2>Guest preferences</h2>
        <Link to="/onboarding">Set study goals and preferences →</Link>
        <SavePrompt message="Log in to manage your personal profile." />
      </section>
    );
  if (["settings", "profile"].includes(page)) return <Settings />;
  if (page === "dashboard" && !s.ready)
    return (
      <>
        <section className="welcome">
          <h2>Welcome, {s.name || name}!</h2>
          <p>
            Set a target band and plan your first assessment. Your progress will appear here after
            you practise.
          </p>
          <Link className="btn" to="/onboarding">
            Set up my study plan →
          </Link>
        </section>
        {!guest && (
          <Link className="panel mt-5" to="/settings">
            Protect your account · Check recovery methods →
          </Link>
        )}
      </>
    );
  if (page === "notifications")
    return (
      <>
        <h2>Notifications</h2>
        {announcement && <p className="panel">{announcement}</p>}
        <Link className="panel" to="/study-plan">
          {remaining >= 0
            ? `${remaining} days until your exam. Review today’s tasks →`
            : "Update your exam date in settings."}
        </Link>
        {results[0] && <Link to="/results">Latest report ready →</Link>}
      </>
    );
  if (page === "notes")
    return (
      <label>
        Study notes
        <textarea value={s.notes || ""} onChange={(e) => save({ notes: e.target.value })} />
      </label>
    );
  if (page === "bookmarks") {
    const marks = Object.keys(s).filter((x) => x.startsWith("mark:") && s[x]);
    return (
      <>
        <h2>Bookmarks</h2>
        {marks.length
          ? marks.map((k) => (
              <Link key={k} className="panel" to={"/" + k.slice(5)}>
                {lessons[+k.split("/").at(-1)!]?.title && k.includes("learn")
                  ? lessons[+k.split("/").at(-1)!].title
                  : k.slice(5)}{" "}
                →
              </Link>
            ))
          : "Bookmark a lesson or exercise to see it here."}
      </>
    );
  }
  if (page === "learn") return <Library id={id} />;
  if (page === "grammar")
    return (
      <>
        <h2>Grammar workshop</h2>
        {grammar.map(([q, a, h], j) => (
          <form
            className="panel"
            key={q}
            onSubmit={(e) => {
              e.preventDefault();
              const correct =
                String(new FormData(e.currentTarget).get("a"))
                  .toLowerCase()
                  .trim()
                  .replace("'", "’") === a;
              save({
                ["try" + j]: correct ? "Correct" : "Try again",
                ...(correct ? { ["done:grammar" + j]: true } : {}),
              });
            }}
          >
            <label>
              {q}
              <input required name="a" />
            </label>
            <button>Check answer →</button> {s["try" + j] && s["try" + j] + ". " + h}
          </form>
        ))}
      </>
    );
  if (page === "vocabulary") {
    const [word, meaning] = words[idx].split(":");
    return (
      <article className="text-center">
        <p>
          Flashcard {idx + 1} of {words.length}
        </p>
        <h2>{word}</h2>
        {window.speechSynthesis && (
          <button onClick={() => speechSynthesis.speak(new SpeechSynthesisUtterance(word))}>
            Listen
          </button>
        )}
        <p>{msg || <button onClick={() => M(meaning)}>Reveal meaning</button>}</p>
        <button
          className="btn light"
          onClick={() => {
            M("");
            I((idx + 1) % words.length);
          }}
        >
          Next
        </button>{" "}
        <button className="btn" onClick={() => save({ ["done:" + word]: true })}>
          {s["done:" + word] ? "Mastered" : "Mark mastered"}
        </button>
      </article>
    );
  }
  const awards = [
    { title: "First lesson", earned: completed.some((k) => k.includes("learn")) },
    { title: "First exercise", earned: results.length > 0 },
    { title: "Speaking starter", earned: results.some((r) => r.skill === "Speaking") },
    { title: "Mini mock complete", earned: results.some((r) => r.mode === "Mini mock") },
  ];
  if (page === "achievements")
    return (
      <>
        <h2>
          Level {level} · {xp} XP
        </h2>
        <progress max={100} value={xp % 100} />
        {awards.map(({ title, earned }) => (
          <div className="panel row" key={title}>
            {earned ? <Trophy className="earned" /> : <LockKeyhole />} {title}
            <span>{earned ? "Unlocked" : "Locked"}</span>
          </div>
        ))}
      </>
    );
  const report = page === "results" && results.find((r) => r.date === Number(id));
  if (page === "results" && id && !report)
    return (
      <article>
        <h2>Report not found</h2>
        <Link to="/results">Test history</Link>
      </article>
    );
  if (report)
    return (
      <article>
        <div className="printBrand">
          <Logo />
        </div>
        <label>
          {report.mode} · {new Date(report.date).toLocaleString()}
        </label>
        <h2>{report.title}</h2>
        {guest && <SavePrompt result />}
        <h3>
          {report.score != null
            ? `${report.score} / ${report.keys.length} correct`
            : "Practice submission"}
        </h3>
        {s.target && <p>Target {s.target} · No complete overall assessment</p>}
        <p className="whitespace-pre-wrap">{report.text}</p>
        {report.questions?.map((q: string, j: number) => (
          <div key={j}>
            <strong>{q}</strong>
            <p className="whitespace-pre-wrap">{report.answers[j] || "Unanswered"}</p>
            {report.keys[j] && (
              <div className="answerNote">
                <b>Answer: {report.keys[j]}</b>
                {report.text.split(/(?<=[.!?])\s+/).map(
                  (sentence: string, index: number) =>
                    sentence
                      .toLowerCase()
                      .split(/[^a-z]+/)
                      .includes(report.keys[j].toLowerCase()) && (
                      <p key={index}>
                        Evidence · Sentence {index + 1}: “{sentence}”
                      </p>
                    ),
                )}
              </div>
            )}
          </div>
        ))}
        {report.feedback && (
          <>
            <h3>AI feedback · unofficial estimate</h3>
            <p className="whitespace-pre-wrap">{report.feedback}</p>
          </>
        )}
        <div className="row flex-wrap mt-6 reportActions">
          <button onClick={() => window.print()}>Print / Save PDF</button>
          <Link to="/study-plan">Study plan →</Link>
          <Link to="/practice">Practice →</Link>
        </div>
      </article>
    );
  const history = (
    <div className="panel">
      <h3>Recent examinations</h3>
      {guest && (
        <SavePrompt message="Log in to access previous test results. This session’s results appear below." />
      )}
      {!exams ? (
        <p role="status">{examError || "Loading examinations…"}</p>
      ) : !exams.length ? (
        <Link to="/mock-tests">Set up your first mock test →</Link>
      ) : (
        exams.map((row) => (
          <Link
            key={row.id}
            className="row flex-wrap py-4 border-b border-slate-200"
            to={"/mock-tests/session/exam?id=" + encodeURIComponent(row.id)}
          >
            <div>
              {row.academic ? "Academic" : "General Training"} ·{" "}
              {row.practice ? "Practice" : "Timed"} ·{" "}
              {new Date(row.created_at).toLocaleDateString()}
              <small className="block">
                {row.incomplete ? "Incomplete · " : ""}
                {row.results
                  .map(
                    (r: any) =>
                      `${r.module}${r.score != null ? ` ${r.score}/40` : ""}${r.band != null ? ` · Est. band ${r.band}` : ""}`,
                  )
                  .join(" / ")}
              </small>
            </div>
            {row.finished ? "Review" : "Resume"} →
          </Link>
        ))
      )}
      <h3 className="mt-6">Recent results</h3>
      {!results.length && <p>Complete a practice set to see your results.</p>}
      {results.map((r) => (
        <Link className="row py-4 border-b border-gray-200" key={r.date} to={"/results/" + r.date}>
          <span>
            {r.title}
            <small className="block">
              {r.mode} · {new Date(r.date).toLocaleDateString()}
            </small>
          </span>
          {r.score != null ? `${r.score}/${r.keys.length}` : "Review"} →
        </Link>
      ))}
    </div>
  );
  if (page === "results") return history;
  if (page === "progress")
    return (
      <>
        <h2>Performance · {xp} XP</h2>
        <p>{completed.length} completed activities · No complete overall band assessment</p>
        <div className="cards mb-5">
          {["Practice", "Mini mock"].map((m) => (
            <div className="panel" key={m}>
              <h3>{m} accuracy</h3>
              {skills.map((t) => {
                const set = results.filter((r) => r.skill === t && r.score != null && r.mode === m),
                  correct = set.reduce((n, r) => n + r.score, 0),
                  total = set.reduce((n, r) => n + r.keys.length, 0);
                return (
                  <label key={t}>
                    {t} · {total ? Math.round((100 * correct) / total) + "%" : "Not assessed"}
                    <progress max={total || 1} value={correct} />
                  </label>
                );
              })}
            </div>
          ))}
        </div>
        {history}
      </>
    );
  if (!["dashboard", "study-plan"].includes(page)) return <h2>404 · Page not found</h2>;
  const order = [...new Set<string>([...(s.weak || []), ...skills])],
    minutes = +s.minutes,
    count = Math.min(4, Math.max(1, Math.floor(minutes / 15))),
    offset = Math.floor(Date.parse(date) / 86400000);
  const tasks = Array.from({ length: count }, (_, j) =>
    j === 0 && s.weak?.length ? s.weak[offset % s.weak.length] : order[(offset + j) % 4],
  );
  const keys = tasks.map((t, j) => `done:${date}:${j}:${t}`);
  const plan = (
    <div className="panel daily">
      <div className="row flex-wrap">
        <h3>
          {bn ? "পড়ার পরিকল্পনা" : page === "dashboard" ? "Today’s study plan" : "Daily study plan"}
        </h3>
        {page === "dashboard" ? (
          <Link to="/study-plan">
            <CalendarDays size={18} /> {minutes} min
          </Link>
        ) : (
          <input
            aria-label="Study date"
            style={{ width: "auto" }}
            type="date"
            value={date}
            onChange={(e) => e.target.value && A(e.target.value)}
          />
        )}
      </div>
      <progress max={count} value={keys.filter((k) => s[k]).length} />
      {tasks.map((t, j) => (
        <div className="row py-4" key={j}>
          <label>
            <input
              type="checkbox"
              checked={!!s[keys[j]]}
              onChange={() => save({ [keys[j]]: !s[keys[j]] })}
            />
            {t} · {Math.floor(minutes / count) + (j === 0 ? minutes % count : 0)} min
          </label>
          <Link to={"/practice/" + t.toLowerCase()}>{bn ? "শুরু" : "Start"} →</Link>
        </div>
      ))}
      <Link to="/onboarding">Edit goals →</Link>
    </div>
  );
  const guidance = (
    <div id="guidance" className="panel guidance">
      <h3>
        <Sparkles /> AI recommendations
      </h3>
      <button
        className="btn"
        disabled={msg === "Generating…"}
        onClick={async () => {
          M("Generating…");
          try {
            const advice = (
              await api(
                "ai",
                JSON.stringify({
                  date,
                  minutes,
                  tasks,
                  target: s.target,
                  language: s.language,
                  scores: results.slice(0, 5).map((r) => [r.skill, r.score, r.keys?.length]),
                }),
                "plan",
              )
            ).text;
            M(advice);
            save({ guidance: advice });
          } catch (e: any) {
            M(e.message);
          }
        }}
      >
        Get study guidance
      </button>
      <p role="status" className="whitespace-pre-wrap">
        {msg || s.guidance || "Get a personalized plan based on your goals and recent practice."}
      </p>
    </div>
  );
  if (page === "study-plan")
    return (
      <div className="grid gap-5">
        {location.hash === "#guidance" && guidance}
        {plan}
        {location.hash !== "#guidance" && guidance}
      </div>
    );

  const activity = new Map<string, number>();
  function record(date: string) {
    activity.set(date, (activity.get(date) || 0) + 1);
  }
  for (const r of results) if (Number.isFinite(r.date)) record(day(new Date(r.date)));
  for (const key of completed) {
    // Older lessons without a completion date still count for XP, not for streaks.
    const date = s.completionDays?.[key] || /^done:(\d{4}-\d{2}-\d{2}):/.exec(key)?.[1];
    if (date) record(date);
  }
  function ago(n: number) {
    const d = new Date();
    d.setDate(d.getDate() - n);
    return d;
  }
  const week = Array.from({ length: 7 }, (_, j) => ago(6 - j));
  const peak = Math.max(1, ...week.map((d) => activity.get(day(d)) || 0));
  let streak = 0;
  const start = activity.has(day()) ? 0 : 1;
  while (activity.has(day(ago(start + streak)))) streak++;
  const estimate = Number(s.current) > 0 && Number(s.current) <= 9 ? s.current : null;
  const next = tasks.find((_, i) => !s[keys[i]]);
  return (
    <div className="bento">
      <section className="welcome">
        <AppImage className="campus" src="/campus.webp" alt="" width={1920} height={640} />
        <span>
          <CalendarDays size={16} /> {s.type} ·{" "}
          {!s.exam
            ? "Exam date not set"
            : remaining === 0
              ? "Exam today"
              : remaining > 0
                ? `${remaining} days to your exam`
                : "Exam date passed"}
        </span>
        <h2>
          {bn ? "স্বাগতম" : "Welcome"}, {s.name || name}!
        </h2>
        <Link
          className="btn"
          to={s.resume ? "/" + s.resume : next ? "/practice/" + next.toLowerCase() : "/learn"}
        >
          {s.resume ? "Resume practice" : "Continue learning"}
          <ArrowRight size={18} />
        </Link>
      </section>
      {!guest && !profile?.email && !profile?.phone && (
        <Link className="panel col-span-full" to="/settings">
          Add a verified recovery method so you can reset your password →
        </Link>
      )}
      <div className="skillDeck">
        {skills.map((t, i) => {
          const Icon = icons[i];
          const attempts = results.filter((r) => r.skill === t).length;
          const latest = exams
            ?.filter((row) => row.finished && row.academic === (s.type !== "General Training"))
            .flatMap((row) => row.results)
            .find((r) => r.module === t && r.band != null);
          return (
            <Link className={`panel tone${i}`} key={t} to={"/practice/" + slugs[i]}>
              <div className="row">
                <Icon />
                <AppImage
                  className="skillArt"
                  src={`/skill${i}.webp`}
                  alt=""
                  width={340}
                  height={340}
                />
              </div>
              <h3>{t}</h3>
              <small>
                {s.target && `Target ${s.targets?.[i] || s.target} · `}
                {attempts} {attempts === 1 ? "drill" : "drills"}
                {latest && <strong className="block">Est. band {latest.band}</strong>}
              </small>
            </Link>
          );
        })}
      </div>
      {plan}
      <section className="panel activity">
        <h3>Weekly activity</h3>
        <small>Tasks and submissions · Last 7 days</small>
        <div className="week">
          {week.map((d) => {
            const count = activity.get(day(d)) || 0;
            return (
              <div key={day(d)}>
                <b>{count}</b>
                <i style={{ height: 4 + (80 * count) / peak }} />
                {d.toLocaleDateString(bn ? "bn" : "en", { weekday: "short" })}
              </div>
            );
          })}
        </div>
        <h3>
          <Flame color="#F97316" /> {streak}-day streak
        </h3>
      </section>
      <Link to="/progress" className="panel band">
        <div className="ring">
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <circle cx="50" cy="50" r="44" />
            <circle
              cx="50"
              cy="50"
              r="44"
              pathLength="100"
              strokeDasharray={`${(Number(estimate) / 9) * 100} 100`}
            />
          </svg>
          {estimate || "—"}
        </div>
        <div>
          <small>Overall band</small>
          <h3>{estimate ? "Self-estimate" : "Not assessed"}</h3>
          <span>
            <Target size={17} /> {s.target ? `Target ${s.target}` : "Target not set"}
          </span>
        </div>
      </Link>
      <Link className="panel milestones" to="/achievements">
        <div className="row">
          <h3>
            <Zap fill="#FBBF24" stroke="#d97706" />
            Level {level}
          </h3>
          {xp} XP
        </div>
        <progress value={xp % 100} max={100} />
        <small>{100 - (xp % 100)} XP to next level</small>
        <h3>
          Achievements · {awards.filter((a) => a.earned).length}/{awards.length}
        </h3>
        <div className="awards">
          {awards.map((a) => (
            <span key={a.title}>
              {a.earned ? <Trophy className="earned" /> : <LockKeyhole />}
              {a.title}
            </span>
          ))}
        </div>
      </Link>
      {guidance}
      {history}
    </div>
  );
}
