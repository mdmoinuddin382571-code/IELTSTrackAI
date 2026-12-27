import { useState } from "react";
import { Link } from "react-router";
import {
  ArrowRight,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Settings2,
  Sparkles,
  Target,
  RotateCcw,
} from "lucide-react";
import { api, day, useStudent } from "./store";
import { icons } from "./Public";
import { lessons } from "./lessons";
import {
  limits,
  modules,
  weekdays,
  shift,
  weekday,
  monday,
  schedule,
  validateChoices,
} from "./planning";
const format = (date: string) =>
  new Date(date + "T12:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" });
function Setup({ close }: { close: () => void }) {
  const { s, save } = useStudent();
  const [form, set] = useState(limits(s));
  const [step, next] = useState(1);
  function toggle<T>(a: T[], b: T) {
    return a.includes(b) ? a.filter((x) => x !== b) : [...a, b];
  }
  return (
    <form
      className="panel planSetup"
      onSubmit={(e) => {
        e.preventDefault();
        if (step === 1) return next(2);
        save({
          ...form,
          planSince: day(),
          planChoices: {},
          planTips: {},
          targets:
            Number(form.target) === Number(s.target) ? s.targets : modules.map(() => form.target),
        });
        close();
      }}
    >
      <div className="row">
        <h3>{step === 1 ? "Set your goal" : "Build your routine"}</h3>Step {step} of 2
      </div>
      {step === 1 ? (
        <>
          <label>
            Test type
            <select value={form.type} onChange={(e) => set({ ...form, type: e.target.value })}>
              <option>Academic</option>
              <option>General Training</option>
            </select>
          </label>
          <div className="pair">
            {(["current", "target"] as const).map((k) => (
              <label key={k}>
                {k === "target" ? "Target band" : "Current band"}
                <select
                  required={k === "target"}
                  value={Number(form[k]) || ""}
                  onChange={(e) => set({ ...form, [k]: e.target.value })}
                >
                  <option value="">{k === "target" ? "Select target" : "Not sure"}</option>
                  {Array.from({ length: 17 }, (_, i) => (
                    <option key={i} value={String(1 + i / 2)}>
                      {1 + i / 2}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          <label>
            Exam date (optional)
            <input
              type="date"
              min={day()}
              value={form.exam}
              onChange={(e) => set({ ...form, exam: e.target.value })}
            />
          </label>
        </>
      ) : (
        <>
          <div className="pair">
            <label>
              Daily minutes
              <input
                required
                type="number"
                min="10"
                max="480"
                value={form.minutes || ""}
                onChange={(e) => set({ ...form, minutes: +e.target.value })}
              />
            </label>
            <label>
              Intensity
              <select
                value={form.intensity}
                onChange={(e) => set({ ...form, intensity: e.target.value })}
              >
                <option>Gentle</option>
                <option>Balanced</option>
                <option>Focused</option>
              </select>
            </label>
          </div>
          <fieldset>
            <legend>Study days</legend>
            {weekdays.map((d, i) => (
              <button
                type="button"
                key={d}
                aria-pressed={form.days.includes(i)}
                onClick={() => set({ ...form, days: toggle(form.days, i) })}
              >
                {d}
              </button>
            ))}
          </fieldset>
          <fieldset>
            <legend>Focus on weaker skills</legend>
            {modules.map((d) => (
              <button
                type="button"
                key={d}
                aria-pressed={form.weak.includes(d)}
                onClick={() => set({ ...form, weak: toggle(form.weak, d) })}
              >
                {d}
              </button>
            ))}
          </fieldset>
          <small>
            Changing your routine replaces future lesson suggestions. Your learning history stays
            saved.
          </small>
        </>
      )}
      <div className="row mt-5">
        <button type="button" onClick={() => (step === 1 ? close() : next(1))}>
          {step === 1 ? "Cancel" : "Back"}
        </button>
        <button className="btn" disabled={step === 2 && !form.days.length}>
          {step === 1 ? "Continue" : "Save plan"}
        </button>
      </div>
    </form>
  );
}
export default function Planner({ compact = false }: { compact?: boolean }) {
  const { s, save, guest } = useStudent();
  const today = day();
  const requested = new URLSearchParams(location.search).get("date") || "";
  const [date, select] = useState(
      !compact && /^20\d{2}-\d{2}-\d{2}$/.test(requested) && Number.isFinite(Date.parse(requested))
        ? requested
        : today,
    ),
    [edit, setEdit] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [move, setMove] = useState("");
  const prefs = limits(s),
    tasks = schedule(s, date),
    left = tasks.filter((t) => !s[t.key]),
    minutes = tasks.reduce((n, t) => n + t.minutes, 0),
    start = monday(date);
  const completed = tasks.length - left.length,
    tip = s.planTips?.[date];
  async function generate() {
    setBusy(true);
    setError("");
    try {
      const result = await api(
        "ai",
        JSON.stringify({
          date,
          ...prefs,
          slots: tasks.map((t) => ({ skill: t.skill, minutes: t.minutes })),
          library: lessons.map((l) => [l.id, modules[l.module], l.title, l.level]),
          recent: s.recentLessons || [],
        }),
        "schedule",
      );
      const validated = validateChoices(result.text, tasks);
      save({
        planChoices: { ...s.planChoices, [date]: validated.ids },
        planTips: { ...s.planTips, [date]: validated.tip },
        planSince: s.planSince || today,
      });
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  const change = (next: string) => {
    if (next && !busy) {
      select(next);
      setMove("");
      setError("");
    }
  };
  const list = (
    <section className="panel planList">
      <div className="row flex-wrap">
        <h3>{date === today ? "Today’s plan" : format(date)}</h3>
        {compact ? (
          <Link to="/study-plan">Open planner →</Link>
        ) : (
          <span>
            <Clock3 size={16} />
            {minutes} min
          </span>
        )}
      </div>
      <small>
        {completed} completed · {left.length} remaining
      </small>
      <progress value={completed} max={tasks.length || 1} />
      {!tasks.length && (
        <p>
          {prefs.exam && date >= prefs.exam
            ? "Your plan ends on exam day. Edit your exam date to extend it."
            : "No tasks scheduled. Pick another day or edit your routine."}
        </p>
      )}
      {tasks.map((t) => {
        const Icon = icons[t.module];
        return (
          <div key={t.key} className={`planTask tone${t.module}`}>
            <button
              disabled={busy}
              aria-label={`Complete ${t.lesson.title}`}
              aria-pressed={!!s[t.key]}
              onClick={() => save({ [t.key]: !s[t.key], planSince: s.planSince || today })}
            >
              {s[t.key] && <Check size={15} />}
            </button>
            <Icon size={21} />
            <div>
              <b>{t.lesson.title}</b>
              <small>
                {t.skill} · {t.minutes} min · {t.level}
                {date < today && !s[t.key] && date >= s.planSince ? " · Missed" : ""}
              </small>
              {!compact && <p>{t.lesson.objective}</p>}
            </div>
            <Link to={"/learn/" + t.lesson.id + "?plan=" + date}>
              {s[t.key] ? "Review" : "Start"} →
            </Link>
          </div>
        );
      })}
      {left[0] && (
        <Link className="btn" to={"/learn/" + left[0].lesson.id + "?plan=" + date}>
          Start next task <ArrowRight size={16} />
        </Link>
      )}
      {!compact && left.length > 0 && (
        <div className="moveTasks">
          <label>
            Move unfinished tasks
            <input
              type="date"
              min={today}
              max={prefs.exam ? shift(prefs.exam, -1) : undefined}
              value={move}
              onChange={(e) => setMove(e.target.value)}
            />
          </label>
          <button
            disabled={
              busy || !move || move === date || move < today || (!!prefs.exam && move >= prefs.exam)
            }
            onClick={() => {
              const moves = { ...s.moves };
              for (const task of left) moves[task.key] = { ...task, date: move };
              save({ moves });
              change(move);
            }}
          >
            Reschedule
          </button>
        </div>
      )}
    </section>
  );
  if (compact) return list;
  if (edit) return <Setup close={() => setEdit(false)} />;
  return (
    <div className="planner">
      <div className="row flex-wrap">
        <div>
          <h2>Study planner</h2>
          <small>
            {prefs.type} · {prefs.minutes} min per study day{guest ? " · This session only" : ""}
          </small>
        </div>
        <button className="btn light" disabled={busy} onClick={() => setEdit(true)}>
          <Settings2 size={17} /> Edit plan
        </button>
      </div>
      <section className="panel planWeek">
        <div className="row flex-wrap">
          <h3>
            {format(start)} – {format(shift(start, 6))}
          </h3>
          <div className="flex gap-2">
            <button aria-label="Previous week" onClick={() => change(shift(date, -7))}>
              <ChevronLeft size={18} />
            </button>
            <button onClick={() => change(today)}>Today</button>
            <button aria-label="Next week" onClick={() => change(shift(date, 7))}>
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
        <div className="weekDays">
          {Array.from({ length: 7 }, (_, i) => {
            const d = shift(start, i),
              all = schedule(s, d),
              done = all.filter((t) => s[t.key]).length;
            return (
              <button
                key={d}
                aria-label={`${d}: ${done} of ${all.length} completed`}
                aria-pressed={date === d}
                onClick={() => change(d)}
              >
                <span>{weekdays[weekday(d)]}</span>
                <b>{Number(d.slice(-2))}</b>
                <small>{all.length ? `${done}/${all.length}` : "Rest"}</small>
              </button>
            );
          })}
        </div>
      </section>
      <div className="planColumns">
        {list}
        <div className="grid gap-4 content-start">
          <section className="panel">
            <h3>
              <Target /> Your goal
            </h3>
            <p>
              {prefs.target
                ? `Band ${prefs.current || "—"} → ${prefs.target}`
                : "Set a target band to guide your plan."}
            </p>
            <small>
              {prefs.exam
                ? `${Math.max(0, (Date.parse(prefs.exam) - Date.parse(today)) / 86400000)} days until ${format(prefs.exam)}`
                : "Exam date not set"}
            </small>
          </section>
          <section className="panel planAI">
            <h3>
              <Sparkles /> AI study plan
            </h3>
            <p>
              {tip ||
                "Choose lessons for this day based on your goals, study time and recent learning."}
            </p>
            {error && <p role="alert">{error}</p>}
            {tasks.length && !completed && !tasks.some((t) => s.moves?.[t.key]) ? (
              <button className="btn" disabled={busy} onClick={generate}>
                {busy ? "Generating…" : error ? "Retry" : tip ? "Regenerate plan" : "Generate plan"}
              </button>
            ) : (
              <small>
                Choose a study day without completed or moved tasks to generate lessons.
              </small>
            )}
          </section>
          <section className="panel">
            <h3>
              <CalendarDays /> Four-week roadmap
            </h3>
            {[
              "Build foundations",
              "Focus on " + (prefs.weak[0] || "weak skills"),
              "Timed practice",
              "Mock and revision",
            ].map((label, i) => {
              const d = shift(monday(today), 7 * i);
              if (prefs.exam && d >= prefs.exam) return null;
              return (
                <button className="roadmap" key={d} onClick={() => change(d)}>
                  {format(d)} · {label}
                </button>
              );
            })}
            <Link to="/mock-tests">Open full mock →</Link>
          </section>
          <button
            disabled={busy}
            onClick={() => {
              if (
                confirm(
                  "Reset your routine and AI schedules? Completed activities and exam results will be kept.",
                )
              ) {
                save({
                  minutes: 30,
                  days: [1, 2, 3, 4, 5, 6, 0],
                  weak: [],
                  intensity: "Balanced",
                  planChoices: {},
                  planTips: {},
                  moves: {},
                  planSince: today,
                });
                change(today);
              }
            }}
          >
            <RotateCcw size={15} /> Reset plan
          </button>
        </div>
      </div>
    </div>
  );
}
