import InlineAnswer from "./InlineAnswer";
import ReadingAid from "./ReadingAid";
import { useStudent } from "./store";
import ReadingDesk from "./ReadingDesk";
import { trackSource } from "./audioTracks";
import ListeningSheet from "./ListeningSheet";
import { session, memoryCache, ServiceError } from "./store";
import { SavePrompt } from "./Guest";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { AlarmClock, ArrowLeft, ArrowRight, Check, Flag, Save, ChevronDown } from "lucide-react";
import { Logo } from "./Public";
import { run, durations } from "./ExamLobby";
import { Clip, ListeningPlayer, Recorder } from "./ExamMedia";
import type { Draft, Module } from "../supabase/functions/server/exam/engine";
import type { Item } from "../supabase/functions/server/exam/bank";
export const clock = (sec: number) =>
  `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;
type Question = Item & { number: number; evidence?: string; explanation?: string };
type Part = { title: string; text: string; table: string[][] | null; items: Question[] };
type Result = {
  module: Module;
  score: number | null;
  seconds: number;
  expired: boolean;
  draft: Draft;
  parts: Part[];
  band: number | null;
  correct: boolean[];
  feedback?: string;
  criteria?: number[][];
  edits?: {
    task: number;
    original: string;
    issue: string;
    correction: string;
    alternative: string;
  }[];
};
type Session = {
  edition?: number;
  incomplete: boolean;
  id: string;
  revision: number;
  academic: boolean;
  practice: boolean;
  start: number;
  end: number;
  now: number;
  played: number[];
  order: Module[];
  module: Module;
  results: Result[];
  draft: Draft;
  parts: Part[];
};
const done = (q: Question, v: string) =>
  !!v.trim() && (!q.options.length || v.split("|").length === q.count);
const number = (n: number) => String(n + 1).padStart(2, "0");
const toggle = (arr: number[], n: number) =>
  arr.includes(n) ? arr.filter((i) => i !== n) : [...arr, n];
function Answer({
  q,
  value,
  onChange,
}: {
  q: Question;
  value: string;
  onChange: (v: string) => void;
}) {
  const selected = value ? value.split("|") : [];
  if (q.kind === "Response")
    return (
      <>
        <textarea
          rows={12}
          placeholder="Enter your response…"
          aria-label="Response"
          maxLength={14000}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        <small>{value.trim().split(/\s+/).filter(Boolean).length} words</small>
      </>
    );
  if (!q.options.length)
    return (
      <>
        <p>
          {q.kind === "Short answer"
            ? "Answer the question."
            : "Complete the " +
              q.kind.replace(/ completion| labelling/, "").toLowerCase() +
              "."}{" "}
          Choose NO MORE THAN TWO WORDS OR A NUMBER from the passage.
        </p>
        <ReadingAid kind={q.kind}>
          <InlineAnswer
            id={`river-reading-${q.number}`}
            label="Answer"
            prompt={q.prompt}
            value={value}
            write={onChange}
          />
        </ReadingAid>
        {value.trim().split(/\s+/).length > 2 && (
          <small role="alert">Use no more than two words.</small>
        )}
      </>
    );
  if (q.kind.startsWith("Matching"))
    return (
      <select aria-label="Match" value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">Select a match</option>
        {q.options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    );
  return (
    <fieldset>
      <legend>{q.count === 1 ? "Select one answer." : `Select exactly ${q.count} answers.`}</legend>
      {q.options.map((o) => (
        <label key={o} className="option">
          <input
            type={q.count === 1 ? "radio" : "checkbox"}
            name="choice"
            checked={selected.includes(o)}
            disabled={q.count > 1 && selected.length === q.count && !selected.includes(o)}
            onChange={() =>
              onChange(
                q.count === 1
                  ? o
                  : (selected.includes(o)
                      ? selected.filter((k) => k !== o)
                      : [...selected, o]
                    ).join("|"),
              )
            }
          />
          {o}
        </label>
      ))}
    </fieldset>
  );
}
function advice(q: Question, value: string) {
  if (!value.trim())
    return "Unanswered. Mark the clue in the source, then try this question again without looking at the key.";
  if (q.count > 1)
    return `You matched ${value.split("|").filter((x) => q.keys.includes(x)).length} of ${q.count} required choices. Check each option independently.`;
  if (q.kind.includes("Not Given"))
    return "Underline the whole claim. Distinguish direct contradiction from a missing detail.";
  if (q.kind === "Matching headings")
    return "Write a five-word summary of the paragraph before comparing headings. Reject options that only cover one example.";
  if (q.options.length)
    return "Compare your selection with the exact relationship in the source. A repeated word alone does not establish a match.";
  if (value.trim().split(/\s+/).length > 2)
    return "Over the word limit. Remove extra words and copy only the missing phrase.";
  const a = value.trim().toLowerCase();
  if (
    q.keys.some((key) => {
      const b = key.toLowerCase();
      if (Math.min(a.length, b.length) < 4) return false;
      let i = 0;
      while (i < a.length && a[i] === b[i]) i++;
      return (
        a.slice(i + 1) === b.slice(i + 1) ||
        a.slice(i) === b.slice(i + 1) ||
        a.slice(i + 1) === b.slice(i)
      );
    })
  )
    return "Possible spelling or word-ending error. Compare the letters and check singular versus plural.";
  return "Check the required word class, units and spelling. Copy the shortest phrase that answers the question.";
}
function Breakdown({ result }: { result: Result }) {
  const { s } = useStudent();
  const groups = new Map<string, { correct: number; total: number }>();
  for (const q of result.parts.flatMap((p) => p.items)) {
    const group = groups.get(q.kind) || { correct: 0, total: 0 };
    group.total++;
    if (result.correct[q.number - 1]) group.correct++;
    groups.set(q.kind, group);
  }
  const ranked = [...groups].sort(([, a], [, b]) => a.correct / a.total - b.correct / b.total);
  const [focus, weak] = ranked[0],
    best = ranked.at(-1)!;
  const lesson =
    result.module === "Listening"
      ? /completion/i.test(focus)
        ? 6
        : 5
      : focus.includes("Not Given")
        ? 2
        : focus.includes("headings")
          ? 0
          : 1;
  const missed = result.parts
    .flatMap((p) => p.items)
    .filter((q) => q.kind === focus && !result.correct[q.number - 1]);
  return (
    <section className="breakdown">
      <h3>Accuracy by question type</h3>
      <p>
        {Number(result.score) * 2.5}% correct {s.target ? ` · Target band ${s.target}` : ""}
        {best[1].correct > 0
          ? ` · Highest accuracy: ${best[0]} (${best[1].correct}/${best[1].total})`
          : ""}
      </p>
      {ranked.map(([kind, g]) => (
        <div key={kind}>
          <span>{kind}</span>
          <progress max={g.total} value={g.correct} />
          <b>
            {g.correct}/{g.total}
          </b>
        </div>
      ))}
      <p>
        {ranked[0][1].correct < ranked[0][1].total
          ? `Practise next: ${ranked[0][0]}. Review missed answers against the evidence below.`
          : "All questions correct."}
      </p>
      {missed.length > 0 && (
        <>
          <p>
            Today · Rework{" "}
            {missed
              .slice(0, 3)
              .map((q) => "Q" + q.number)
              .join(", ")}
            . For each, write the source clue in your own words. This week · Repeat the timed module
            and compare your {focus.toLowerCase()} accuracy with {weak.correct}/{weak.total}.
          </p>
          <nav className="reviewActions">
            <Link to={"/learn/" + lesson}>Review technique</Link>
            <Link to="/vocabulary">Vocabulary</Link>
            <Link to="/grammar">Grammar</Link>
            <Link to="/study-plan">Study plan</Link>
            <Link to={"/mock-tests?module=" + result.module}>Timed retake</Link>
          </nav>
        </>
      )}
    </section>
  );
}
function Report({
  data,
  assess,
  busy,
}: {
  data: Session;
  assess: (m: string) => void;
  busy: boolean;
}) {
  const [filters, setFilters] = useState<Record<string, string>>({});
  return (
    <div className="examReport">
      {!session() && <SavePrompt result />}
      <h2>{data.incomplete ? "Incomplete · Speaking responses missing" : "Exam report"}</h2>
      <p>
        {data.academic ? "Academic" : "General Training"} ·{" "}
        {data.practice ? "Learning practice" : "Timed exam"} · Original practice material. Band
        conversions are approximate, not official. No overall band without four assessed modules.
      </p>
      <div className="reportBands">
        {data.results.map((r) => (
          <div key={r.module}>
            <b>{r.module}</b>
            <span>
              {r.band != null
                ? `Est. ${r.band}`
                : r.score === null
                  ? "Not assessed"
                  : "Below conversion range"}
            </span>
            {r.score != null && <small>{r.score}/40</small>}
          </div>
        ))}
      </div>
      {data.results.map((r) => {
        const blank = r.draft.answers.filter((a) => !a.trim()).length;
        return (
          <article key={r.module}>
            <h3>
              {r.module} {r.score != null && `· ${r.score}/40`}
            </h3>
            <p>
              {clock(r.seconds)} spent {r.expired ? "· Time expired" : ""} · {blank} unanswered{" "}
              {r.score != null ? `· ${40 - r.score - blank} incorrect` : ""} ·{" "}
              {r.band != null ? `Estimated band ${r.band}` : "Band not assessed"}
            </p>
            {r.score !== null && <Breakdown result={r} />}
            {r.score === null && !blank && !r.feedback && (
              <button disabled={busy} className="btn" onClick={() => assess(r.module)}>
                Request AI feedback on {r.module === "Speaking" ? "transcript" : "both tasks"}
              </button>
            )}
            {r.module === "Writing" && (
              <>
                <div className="reviewScores">
                  {r.draft.answers.map((a, i) => {
                    const words = a.trim().split(/\s+/).filter(Boolean).length,
                      min = i ? 250 : 150;
                    return (
                      <section key={i}>
                        <strong>
                          Task {i + 1} · {words} words
                        </strong>
                        <p>
                          {words < min ? `${min - words} below the minimum` : "Minimum met"} ·{" "}
                          {i ? "Double weight" : "Single weight"}
                        </p>
                        {r.criteria?.[i]?.map((score, j) => (
                          <div className="row" key={j}>
                            <span>
                              {
                                [
                                  i ? "Task Response" : "Task Achievement",
                                  "Coherence and Cohesion",
                                  "Lexical Resource",
                                  "Grammatical Range and Accuracy",
                                ][j]
                              }
                            </span>
                            <b>{score}</b>
                          </div>
                        ))}
                        <Link
                          to={i ? "/learn/4" : data.academic ? "/learn/3" : "/practice/writing/5"}
                        >
                          {i
                            ? "Develop an argument"
                            : data.academic
                              ? "Write an overview"
                              : "Practise letter tone"}{" "}
                          →
                        </Link>
                      </section>
                    );
                  })}
                </div>
                <small>AI bands are estimates, not official IELTS results.</small>
              </>
            )}
            {r.module === "Speaking" && (
              <p>
                Transcript review only. Pronunciation and delivery are not scored.{" "}
                <Link to="/learn/7">Practise developing answers →</Link>
              </p>
            )}
            {r.feedback && <p className="whitespace-pre-wrap">AI estimate · {r.feedback}</p>}
            {r.edits?.map((edit, index) => (
              <details key={index}>
                <summary>
                  Task {edit.task} · “{edit.original}”
                </summary>
                <p>{edit.issue}</p>
                <p>
                  <strong>Correction:</strong> {edit.correction}
                </p>
                <p>
                  <strong>Alternative:</strong> {edit.alternative}
                </p>
              </details>
            ))}
            {r.score != null && (
              <label>
                Review {r.module} answers
                <select
                  value={filters[r.module] || "All"}
                  onChange={(e) => setFilters({ ...filters, [r.module]: e.target.value })}
                >
                  {["All", "Correct", "Incorrect", "Unanswered"].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
            )}
            {r.parts.map((p, partIndex) => (
              <details key={p.title}>
                <summary>
                  {p.title}{" "}
                  {r.score !== null &&
                    `${p.items.filter((q) => r.correct[q.number - 1]).length}/${p.items.length}`}
                  <ChevronDown />
                </summary>
                {p.table && (
                  <table>
                    <tbody>
                      {p.table.map((row) => (
                        <tr key={row[0]}>
                          {row.map((v, i) => (
                            <td key={i}>{v}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
                {r.module === "Listening" && (
                  <audio
                    aria-label={`Replay part ${partIndex + 1}`}
                    controls
                    preload="none"
                    src={trackSource(partIndex)}
                  />
                )}
                <p className="whitespace-pre-wrap">{p.text}</p>
                {r.draft.annotations
                  ?.filter((a) => a.part === partIndex)
                  .map((a, i) => (
                    <blockquote key={i}>
                      “{p.text.slice(a.start, a.end)}” · {a.note}
                    </blockquote>
                  ))}
                {p.items.map((q) => {
                  const i = q.number - 1;
                  const status = !r.draft.answers[i]?.trim()
                    ? "Unanswered"
                    : r.correct[i]
                      ? "Correct"
                      : "Incorrect";
                  const filter = filters[r.module];
                  if (filter && filter !== "All" && filter !== status) return null;
                  return (
                    <div key={i}>
                      <strong>
                        {q.number}. {q.prompt}
                      </strong>
                      <p className="whitespace-pre-wrap">
                        {(q.count > 1
                          ? r.draft.answers[i]?.split("|").join(" + ")
                          : r.draft.answers[i]) || "Unanswered"}
                      </p>
                      {r.module === "Speaking" && <Clip id={data.id} part={i} />}
                      {r.score != null && (
                        <div className="answerNote">
                          {status} · Correct answer: {q.keys.join(q.count > 1 ? " + " : " / ")}
                          <p>{q.explanation}</p>
                          <blockquote>{q.evidence}</blockquote>
                          {!r.correct[i] && (
                            <p>
                              <b>Try next:</b> {advice(q, r.draft.answers[i])}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </details>
            ))}
            <Link className="btn light mt-4" to={"/practice/" + r.module.toLowerCase()}>
              Practice {r.module}
            </Link>
          </article>
        );
      })}
    </div>
  );
}
export default function Exam() {
  const id = new URLSearchParams(location.search).get("id") || "";
  const [expanded, expand] = useState(false);
  const [data, D] = useState<Session>(),
    [draft, F] = useState<Draft>(),
    [error, E] = useState(""),
    [status, S] = useState(""),
    [busy, B] = useState(false),
    [time, T] = useState(0),
    [review, R] = useState(false),
    [source, H] = useState(false),
    [width, W] = useState(50);
  const live = useRef(true),
    latest = useRef<Session | undefined>(undefined),
    local = useRef<Draft | undefined>(undefined),
    offset = useRef(0),
    dirty = useRef(false),
    saving = useRef(false),
    pending = useRef(0),
    retryCount=useRef(0), retryAt=useRef(0),auto = useRef(false), assessment=useRef<string|undefined>(undefined);
  const backup = session() ? sessionStorage : memoryCache;
  const cache = "draft:" + id;
  function change(p: Partial<Draft>) {
    if (!latest.current?.practice && performance.now() + offset.current >= latest.current!.end)
      return;
    const d = { ...local.current!, ...p };
    local.current = d;
    dirty.current = true;
    F(d);
    S("Saving…");
    try {
      backup.setItem(
        cache,
        JSON.stringify({ start: latest.current?.start, revision: latest.current?.revision, d }),
      );
    } catch {
      S("Local backup unavailable");
    }
    window.clearTimeout(pending.current);
    pending.current = window.setTimeout(() => sync("save"), 450);
  }
  async function sync(action: string, extra: object = {}) {
    if (saving.current) return;
    if (action === "save" && !dirty.current) return;
    const before = latest.current,
      snapshot = local.current;
    assessment.current=action==="assess"?String((extra as {module:string}).module):undefined;
    saving.current = true;
    B(true);
    try {
      const result: Session = await run(action, {
        id,
        revision: before?.revision,
        draft: snapshot,
        ...extra,
      });
      if (!live.current) return;
      retryCount.current=0;retryAt.current=0;latest.current = result;
      offset.current = result.now - performance.now();
      T(result.now);
      D(result);
      E("");
      if (!before || before.start !== result.start || before.module !== result.module) {
        expand(false);
        let d = result.draft;
        dirty.current = false;
        if (!before && result.start) {
          const cached = JSON.parse(backup.getItem(cache) || "null");
          if (
            cached?.start === result.start &&
            (backup === memoryCache || cached.revision === result.revision) &&
            cached.d.answers.length === result.draft.answers.length
          ) {
            d = cached.d;
            dirty.current = true;
          }
        }
        local.current = d;
        F(d);
        R(false);

        H(false);
        auto.current = false;
        if (!dirty.current) backup.removeItem(cache);
      } else if (snapshot === local.current && action !== "read") {
        dirty.current = false;
        backup.removeItem(cache);
      } else if (dirty.current && local.current) {
        backup.setItem(
          cache,
          JSON.stringify({ start: result.start, revision: result.revision, d: local.current }),
        );
      }
      S(dirty.current ? "Saving…" : backup === memoryCache ? "Session only" : "Saved");
    } catch (err: any) {
      const transient=err instanceof ServiceError&&err.retryable;
      if(action==='save'||action==='read'){
       retryAt.current=transient&&retryCount.current<3?Date.now()+5000*2**retryCount.current++:Infinity;
      }
      E(err.message);
      S(action==="assess"?"Assessment pending":"Not synced");
      window.setTimeout(() => {
        auto.current = false;
      }, 5000);
    } finally {
      saving.current = false;
      B(false);
    }
  }
  useEffect(() => {
    live.current = true;
    void sync("read");
    const timer = setInterval(() => {
      const now = performance.now() + offset.current;
      T(now);
      const e = latest.current;
      if (!e?.start || saving.current) return;
      if (!e.practice && e.end <= now && !auto.current&&Date.now()>=retryAt.current) {
        auto.current = true;
        void sync("read");
      }
    }, 500);
    const retry = setInterval(() => {
      if (dirty.current && !saving.current&&Date.now()>=retryAt.current) void sync("save");
    }, 5000);
    const guard = (e: BeforeUnloadEvent) => {
      if (dirty.current) e.preventDefault();
    };
    window.addEventListener("beforeunload", guard);
    return () => {
      live.current = false;
      clearInterval(timer);
      clearInterval(retry);
      clearTimeout(pending.current);
      window.removeEventListener("beforeunload", guard);
    };
  }, []);
  const warning = error && (
    <div className="examError" role="alert">
      {error} {assessment.current?<span> Your submitted answers and scores are saved. Request {assessment.current} feedback separately below.</span>:<button disabled={busy} onClick={() => sync("read")}>Reconnect</button>}
    </div>
  );
  if (!data || !draft || !data.start)
    return (
      <div className="examWrap">
        <Link to="/mock-tests">← Examination centre</Link>
        {warning}
        {!data ? (
          <p role="status">{!error && "Restoring session…"}</p>
        ) : !data.module ? (
          <Report data={data} busy={busy} assess={(module) => sync("assess", { module })} />
        ) : (
          <article>
            <h2>Module submitted</h2>
            <p>
              {data.results.map((r) => r.module).join(" · ")} saved. Your examination is not
              complete yet.
            </p>
            <h3>Next: {data.module}</h3>
            <p>
              {durations[data.module]} minutes · You can return here later. The clock starts when
              you continue.
            </p>
            <button className="btn" disabled={busy} onClick={() => sync("begin")}>
              Start {data.module}
            </button>
          </article>
        )}
      </div>
    );
  const { module: m, parts, practice } = data,
    items = parts.flatMap((s) => s.items),
    at = draft.at,
    q = items[at],
    part = parts.findIndex((p) => p.items.includes(q)),
    section = parts[part],
    answer = draft.answers[at],
    left = Math.max(0, Math.ceil((data.end - time) / 1000)),
    locked = !practice && !left;
  const missing = items.flatMap((item, i) => (done(item, draft.answers[i]) ? [] : [i]));
  const listening = m === "Listening";
  const go = (i: number) => {
    if (locked) return;

    R(false);
    H(false);
    if (listening) {
      expand(false);
      requestAnimationFrame(() =>
        document.getElementById("listen-" + i)?.scrollIntoView({ block: "center" }),
      );
    }
    change({ at: i, visited: draft.visited.includes(i) ? draft.visited : [...draft.visited, i] });
  };
  const write = (value: string) => {
    if (!locked) {
      change({ answers: draft.answers.map((a, i) => (i === at ? value : a)) });
    }
  };
  const flagged = draft.flags.includes(at),
    speaking = m === "Speaking";
  function jump(n: number) {
    return (
      <button
        key={n}
        disabled={locked}
        className={
          (missing.includes(n) ? (draft!.visited.includes(n) ? "seen" : "") : "filled") +
          (draft!.flags.includes(n) ? " flagged" : "")
        }
        aria-current={at === n ? "step" : undefined}
        aria-label={`Question ${n + 1}, ${missing.includes(n) ? "unanswered" : "answered"}${draft!.flags.includes(n) ? ", flagged" : ""}`}
        onClick={() => go(n)}
      >
        {number(n)}
        {draft!.flags.includes(n) && <Flag size={12} />}
      </button>
    );
  }
  return (
    <div className="paper">
      <div className="examBar">
        <Logo />
        <b>
          River 01 · {m}· {m === "Writing" ? "Task" : m === "Reading" ? "Section" : "Part"}{" "}
          {part + 1}
        </b>
        <span className="examCounts">
          {items.length - missing.length}/{items.length} answered · {draft.flags.length} flagged
        </span>
        <small role="status">{status}</small>
        <strong className={left <= 300 && !practice ? "urgent" : ""}>
          <AlarmClock size={18} />
          {practice ? "Practice" : clock(left)}
        </strong>
        <button className="btn" disabled={locked} onClick={() => R(!review)}>
          {review ? "Return" : "Review"}
        </button>
      </div>
      {warning}
      {locked && <div role="alert">Time expired · Responses locked. Synchronising submission…</div>}
      <div className="paperBody">
        <div className="sectionTabs">
          {parts.map((p, i) => (
            <button
              key={p.title}
              aria-pressed={i === part}
              onClick={() => go(p.items[0].number - 1)}
            >
              {m === "Reading" && data.academic
                ? "Passage"
                : speaking
                  ? "Part"
                  : m === "Writing"
                    ? "Task"
                    : "Section"}{" "}
              {i + 1} {p.items.every((x) => !missing.includes(x.number - 1)) && <Check size={15} />}
            </button>
          ))}
          <button disabled={busy || locked} onClick={() => sync("save")}>
            <Save size={16} /> Save
          </button>
        </div>
        {m === "Listening" && (
          <ListeningPlayer
            data={data}
            part={part}
            now={time}
            busy={busy || locked}
            play={(track) => {
              if (track !== part) go(track * 10);
              void sync("play", { track });
            }}
          />
        )}
        {review ? (
          <section className="reviewBox">
            <h2>Review {m}</h2>
            <p>
              {data.order
                .map(
                  (name, i) =>
                    `${name}: ${i < data.results.length ? "submitted" : m === name ? "in progress" : "pending"}`,
                )
                .join(" · ")}
            </p>
            <h3>Unanswered ({missing.length})</h3>
            <div className="jump">{missing.map(jump)}</div>
            <h3>Flagged ({draft.flags.length})</h3>
            <div className="jump">{draft.flags.map(jump)}</div>
            <p>Submitting locks this module, including blank answers.</p>
            <button
              className="btn"
              disabled={locked || busy}
              onClick={() =>
                confirm(`Submit ${m} with ${missing.length} unanswered? This cannot be undone.`) &&
                sync("submit")
              }
            >
              Submit {m}
            </button>
          </section>
        ) : listening && data.edition === 2 ? (
          <ListeningSheet
            key={part}
            section={section}
            draft={draft}
            change={change}
            locked={locked}
          />
        ) : (
          <>
            <button className="swap" onClick={() => H(!source)}>
              {source ? "Show questions" : "Show source & instructions"}
            </button>
            <div
              className={"sheet " + (source ? "source" : "questions")}
              style={{
                gridTemplateColumns: `minmax(0,${width}fr) 22px minmax(0,${100 - width}fr)`,
              }}
            >
              <section key={section.title}>
                <h3>{section.title}</h3>
                {m === "Reading" ? (
                  <ReadingDesk
                    part={part}
                    passages={parts.map((p) => p.text)}
                    draft={draft}
                    change={change}
                    jump={(i) => {
                      go(parts[i].items[0].number - 1);
                      H(true);
                    }}
                  />
                ) : section.text ? (
                  <p className="whitespace-pre-wrap">{section.text}</p>
                ) : (
                  <p>Listen to section {part + 1}. The transcript is available after the exam.</p>
                )}
                {section.table && (
                  <table>
                    <tbody>
                      {section.table.map((row) => (
                        <tr key={row[0]}>
                          {row.map((c) => (
                            <td key={c}>{c}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
                {m === "Listening" && part === 1 && (
                  <div className="farmMap">
                    North ↑<br />D<br />C — Fountain — E<br />A — Entrance — B
                  </div>
                )}
                <h4>In this section</h4>
                {section.items.map((x) => (
                  <button className="summaryQ" key={x.number} onClick={() => go(x.number - 1)}>
                    {x.number}. {x.prompt}
                  </button>
                ))}
              </section>
              <div
                className="divider"
                role="separator"
                tabIndex={0}
                aria-label="Resize panels"
                aria-orientation="vertical"
                aria-valuenow={width}
                onKeyDown={(e) =>
                  W(
                    Math.min(
                      70,
                      Math.max(
                        30,
                        width + (e.key === "ArrowLeft" ? -5 : e.key === "ArrowRight" ? 5 : 0),
                      ),
                    ),
                  )
                }
                onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
                onPointerMove={(e) => {
                  if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                    const box = e.currentTarget.parentElement!.getBoundingClientRect();
                    W(Math.max(30, Math.min(70, ((e.clientX - box.left) * 100) / box.width)));
                  }
                }}
              />
              <section key={at}>
                {m === "Writing" && (
                  <small>
                    Write at least {at ? 250 : 150} words · {at ? 40 : 20} minutes suggested
                  </small>
                )}
                <div className="row">
                  <b>
                    {q.kind} · {number(at)}
                  </b>
                  <button
                    className="markButton"
                    aria-pressed={flagged}
                    onClick={() => change({ flags: toggle(draft.flags, at) })}
                  >
                    <Flag size={16} /> {flagged ? "Flagged" : "Flag"}
                  </button>
                </div>
                {(q.options.length > 0 || q.kind === "Response") && <h3>{q.prompt}</h3>}
                {speaking && (
                  <Recorder
                    id={id}
                    part={part}
                    prompt={q.prompt}
                    value={answer}
                    write={write}
                    practice={practice}
                    elapsed={Math.floor((time - data.start) / 1000)}
                  />
                )}
                <fieldset disabled={locked}>
                  <Answer q={q} value={answer} onChange={write} />
                </fieldset>
                <div className="row mt-4">
                  <button disabled={!answer || locked} onClick={() => write("")}>
                    Clear answer
                  </button>
                </div>
              </section>
            </div>
          </>
        )}
        <div className="navigator">
          <div className="row">
            <button disabled={!at || locked} onClick={() => go(at - 1)}>
              <ArrowLeft size={16} /> Previous
            </button>
            <b>
              Answered: {items.length - missing.length}/{items.length} · Flagged:{" "}
              {draft.flags.length}
            </b>
            <button
              disabled={locked}
              onClick={() => (at === items.length - 1 ? R(true) : go(at + 1))}
            >
              {at === items.length - 1 ? "Review" : "Next"} <ArrowRight size={16} />
            </button>
          </div>
          {listening ? (
            <>
              <button
                className="expandJump"
                aria-expanded={expanded}
                onClick={() => expand(!expanded)}
              >
                {expanded ? "Hide" : "Show"} all questions
              </button>
              <div className={"partJumps " + (expanded ? "allParts" : "")}>
                {parts.map((p, i) => (
                  <div key={p.title} className={i === part ? "activePart" : ""}>
                    <span>Part {i + 1}</span>
                    <div className="jump">{p.items.map((q) => jump(q.number - 1))}</div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="jump">{items.map((_, i) => jump(i))}</div>
          )}
        </div>
      </div>
    </div>
  );
}
