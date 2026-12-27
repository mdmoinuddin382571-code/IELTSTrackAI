import ListeningSheet from "./ListeningSheet";
import { session, memoryCache } from "./store";
import { SavePrompt } from "./Guest";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import {
  AlarmClock,
  ArrowLeft,
  ArrowRight,
  Check,
  Flag,
  Highlighter,
  Save,
  ChevronDown,
} from "lucide-react";
import { Logo } from "./Public";
import { run, durations } from "./ExamLobby";
import { Clip, ListeningPlayer, Recorder } from "./ExamMedia";
import type { Draft, Module } from "../supabase/functions/server/exam/engine";
import type { Item } from "../supabase/functions/server/exam/bank";
export const clock = (sec: number) =>
  `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;
type Question = Item & { number: number; evidence?: string };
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
      <label>
        Use no more than two words or a number.
        <input
          aria-label="Answer"
          autoComplete="off"
          spellCheck={false}
          maxLength={120}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      </label>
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
function Text({ text, marks }: { text: string; marks: string[] }) {
  return (
    <>
      {text.split("\n").map((line, i) => {
        if (!marks.length)
          return (
            <p key={i}>
              {text.includes("\n") && <b>{i + 1}. </b>}
              {line}
            </p>
          );
        const chunks = line.split(
          new RegExp(
            "(" +
              marks
                .filter(Boolean)
                .map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
                .join("|") +
              ")",
            "g",
          ),
        );
        return (
          <p key={i}>
            {text.includes("\n") && <b>{i + 1}. </b>}
            {marks.length ? chunks.map((t, j) => (j % 2 ? <mark key={j}>{t}</mark> : t)) : line}
          </p>
        );
      })}
    </>
  );
}
function Breakdown({ result }: { result: Result }) {
  const groups = new Map<string, { correct: number; total: number }>();
  for (const q of result.parts.flatMap((p) => p.items)) {
    const group = groups.get(q.kind) || { correct: 0, total: 0 };
    group.total++;
    if (result.correct[q.number - 1]) group.correct++;
    groups.set(q.kind, group);
  }
  const ranked = [...groups].sort(([, a], [, b]) => a.correct / a.total - b.correct / b.total);
  return (
    <section className="breakdown">
      <h3>Accuracy by question type</h3>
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
            {r.feedback && <p className="whitespace-pre-wrap">AI estimate · {r.feedback}</p>}
            {r.parts.map((p) => (
              <details key={p.title}>
                <summary>
                  {p.title}{" "}
                  {r.score !== null &&
                    `${p.items.filter((q) => r.correct[q.number - 1]).length}/${p.items.length}`}
                  <ChevronDown />
                </summary>
                <p className="whitespace-pre-wrap">{p.text}</p>
                {p.items.map((q) => {
                  const i = q.number - 1;
                  return (
                    <div key={i}>
                      <strong>
                        {q.number}. {q.prompt}
                      </strong>
                      <p className="whitespace-pre-wrap">{r.draft.answers[i] || "Unanswered"}</p>
                      {r.module === "Speaking" && <Clip id={data.id} part={i} />}
                      {r.score != null && (
                        <div className="answerNote">
                          {r.correct[i] ? "Correct" : "Review"} ·{" "}
                          {q.keys.join(q.count > 1 ? " + " : " / ")}
                          <p>{q.evidence}</p>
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
    [width, W] = useState(50),
    [checked, C] = useState(false);
  const live = useRef(true),
    latest = useRef<Session | undefined>(undefined),
    local = useRef<Draft | undefined>(undefined),
    offset = useRef(0),
    dirty = useRef(false),
    saving = useRef(false),
    pending = useRef(0),
    auto = useRef(false);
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
      latest.current = result;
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
        C(false);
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
      E(err.message);
      S("Not synced");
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
      if (!e.practice && e.end <= now && !auto.current) {
        auto.current = true;
        void sync("read");
      }
    }, 500);
    const retry = setInterval(() => {
      if (dirty.current && !saving.current) void sync("save");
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
      {error} <button onClick={() => sync("read")}>Reconnect</button>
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
    C(false);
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
      C(false);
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
          River 01 · {m}
          {listening ? ` · Part ${part + 1}` : ""}
        </b>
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
            practice={practice}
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
                {m === "Reading" && (
                  <button
                    className="markButton"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      const t = window.getSelection()?.toString().trim();
                      if (t && t.length <= 400 && section.text.includes(t))
                        change({ highlights: [...new Set([...draft.highlights, t])].slice(-60) });
                      else alert("Select up to 400 characters in the passage first.");
                    }}
                  >
                    <Highlighter size={15} /> Highlight selection
                  </button>
                )}
                {draft.highlights.length > 0 && (
                  <button onClick={() => change({ highlights: [] })}>Clear highlights</button>
                )}
                {section.text ? (
                  <Text text={section.text} marks={draft.highlights} />
                ) : (
                  <p>
                    Listen to section {part + 1}. Read the questions before starting. The transcript
                    is available after the exam.
                  </p>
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
                <h3>{q.prompt}</h3>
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
                  {practice && items.length === 40 && (
                    <button disabled={missing.includes(at)} onClick={() => C(true)}>
                      Check answer
                    </button>
                  )}
                </div>
                {checked && (
                  <div className="answerNote">
                    Accepted: {q.keys.join(q.count > 1 ? " + " : " / ")}
                    <p>{q.evidence}</p>
                  </div>
                )}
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
