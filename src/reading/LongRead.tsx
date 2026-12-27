import AudioBar from "../AudioBar";
import { papers, timestamp, submitTopic } from "../topics/bank";
import { useState, useRef, useEffect } from "react";
import { Link } from "react-router";
import { ArrowLeft, Flag, Timer, GripVertical } from "lucide-react";
import { useStudent } from "../store";
import Theme from "../Theme";
import Passage, { type Mark } from "./Passage";
import { library, legacy, complete, type Question } from "./paper";
import { Item } from "./Question";
import type { Grade } from "./grade";
import "./long.css";
type Attempt = {
  version?: string;
  answers: string[];
  flags: number[];
  marks: Mark[];
  at: number;
  result?: Array<Grade[number] & { transcript?: string }>;
  end?: number;
  finished?: number;
};

const empty: Attempt = {
  version: library[0].id,
  answers: Array(40).fill(""),
  flags: [],
  marks: [],
  at: 0,
};
function Insights({ questions, result }: { questions: Question[]; result: Grade }) {
  const groups = [...new Set(questions.map((q) => q.kind))]
    .map((kind) => {
      const ids = questions.filter((q) => q.kind === kind).map((q) => q.number - 1);
      const correct = ids.filter((i) => result[i].correct).length;
      return { kind, ids, correct, rate: correct / ids.length };
    })
    .sort((a, b) => a.rate - b.rate);
  const low = groups[0],
    high = groups[groups.length - 1];
  return (
    <details className="insights">
      <summary>Accuracy by question type</summary>
      {high.rate > 0 && (
        <p>
          Strongest: {high.kind} · {high.correct}/{high.ids.length}
        </p>
      )}
      {low.rate < 1 && (
        <p>
          Focus on {low.kind}, especially Q{low.ids.find((i) => !result[i].correct)! + 1}.{" "}
          {low.kind.startsWith("Matching")
            ? "Underline the relationship rather than matching repeated words."
            : low.kind.includes("Not Given")
              ? "Separate direct contradictions from missing information."
              : low.kind.includes("completion")
                ? "Predict the missing word class and check the word limit."
                : "Compare each possible answer with the evidence before choosing."}
        </p>
      )}
      {groups.map((g) => (
        <div key={g.kind} className="row">
          <span>{g.kind}</span>
          <b>
            {g.correct}/{g.ids.length} · {Math.round(g.rate * 100)}%
          </b>
        </div>
      ))}
    </details>
  );
}
export default function LongRead({ index }: { index?: number }) {
  const selected = index === undefined ? null : papers[index];
  const track = selected?.audio ? selected : null;
  const paper = selected || library[0];
  const { parts, levels } = paper;
  const key = selected ? paper.id + ":attempt" : "longRead1",
    hist = selected ? paper.id + ":history" : "readingHistory";
  const fresh = { ...empty, version: paper.id };
  const { s, save, guest } = useStudent();
  const current: Attempt = s[key] || fresh,
    history: Attempt[] = s[hist] || [];
  const [archive, open] = useState(-1),
    [at, setAt] = useState(current.at),
    [source, toggle] = useState(false),
    [review, show] = useState(!!current.result),
    [busy, lock] = useState(false),
    [error, warn] = useState(""),
    [filter, select] = useState("All"),
    [width, resize] = useState(56),
    [now, tick] = useState(Date.now),
    panel = useRef<HTMLElement>(null),
    pending = useRef(false);
  const d = history[archive] || current,
    { answers, flags, marks, result } = d,
    questions = d.version ? paper.questions : legacy;
  const part = track ? Math.floor(at / 10) : at < 13 ? 0 : at < 26 ? 1 : 2,
    first = parts[part],
    last = parts[part + 1],
    done = (i: number) => complete(i, answers[i], questions[i]),
    answered = answers.filter((_, i) => done(i)).length,
    score = result?.filter((x) => x.correct).length || 0,
    blank = answers.filter((x) => !x.trim()).length;
  const remaining = current.end ? Math.max(0, Math.ceil((current.end - now) / 1000)) : 0;
  function patch(p: Partial<Attempt>) {
    if (
      pending.current ||
      archive >= 0 ||
      (current.end && !current.result && Date.now() >= current.end)
    )
      return;
    save({ [key]: { ...current, ...p } });
  }
  function navigate(i: number) {
    setAt(i);
    toggle(false);
    show(false);
    requestAnimationFrame(() => {
      const el = document.getElementById("readQ" + i);
      el?.scrollIntoView({ block: "start" });
      el?.focus({ preventScroll: true });
      document
        .querySelector(".numberStrip [aria-current]")
        ?.scrollIntoView({ block: "nearest", inline: "nearest" });
    });
  }
  function warning(from: number, to: number) {
    const missed = answers.flatMap((_, i) => (i >= from && i < to && !done(i) ? [i + 1] : []));
    return missed.length ? "Incomplete: " + missed.join(", ") + ". " : "";
  }
  function next(i: number) {
    const msg = !result && i >= last ? warning(first, last) : "";
    if (!msg || confirm(msg + "Continue to the next part?")) navigate(i);
  }
  async function submit(auto = false) {
    if (
      pending.current ||
      current.result ||
      (!auto && !confirm(warning(0, 40) + "Submit all 40 answers? This cannot be undone."))
    )
      return;
    pending.current = true;
    lock(true);
    try {
      const results =
        index !== undefined
          ? await submitTopic(index, current.answers)
          : await import("./grade").then(({ grade, audit }) => {
              if (audit().length) throw Error();
              return grade(current.answers, !current.version);
            });
      const finished = {
        ...current,
        result: results,
        finished: Date.now(),
      };
      save({ [key]: finished });
      open(-1);
      toggle(false);
      show(true);
      select("All");
      panel.current?.scrollTo(0, 0);
    } catch {
      warn("Solutions unavailable. Your answers are preserved. Please retry.");
    } finally {
      lock(false);
      pending.current = false;
    }
  }
  useEffect(() => {
    if (!current.end || current.result) return;
    const t = setInterval(() => tick(Date.now()), 500);
    return () => clearInterval(t);
  }, [current.end, current.result]);
  useEffect(() => {
    if (current.end && !remaining && !current.result && !error) void submit(true);
  }, [current.end, remaining, current.result, error]);
  function summary() {
    toggle(false);
    show(true);
    panel.current?.scrollTo(0, 0);
  }
  function status(i: number) {
    return !answers[i].trim() ? "Unanswered" : result?.[i].correct ? "Correct" : "Incorrect";
  }
  function evidence(i: number) {
    setAt(i);
    if (innerWidth <= 800) toggle(true);
    requestAnimationFrame(() =>
      document.querySelector(".longSource [data-evidence]")?.scrollIntoView({ block: "center" }),
    );
  }
  return (
    <div className={"longRead " + (source ? "sourceOn" : "")}>
      <div className="longBar">
        <Link to={track ? "/practice/listening" : "/practice/reading"}>
          <ArrowLeft size={17} /> Exit
        </Link>
        <b>
          IELTS Track AI{" "}
          <span>
            {" "}
            / {track ? "Listening" : "Reading"} practice · Part {part + 1}
            <br />
            {paper.title} · {answered}/40
          </span>
        </b>
        {archive < 0 &&
          !result &&
          (current.end ? (
            <strong className="clock">
              <Timer size={16} />
              {Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, "0")}
            </strong>
          ) : (
            <select
              aria-label="Start timer"
              value=""
              onChange={(e) => {
                tick(Date.now());
                patch({ end: Date.now() + Number(e.target.value) * 60000 });
              }}
            >
              <option value="" disabled>
                Untimed
              </option>
              {[15, 30, 45, 60, 75, 90].map((m) => (
                <option value={m} key={m}>
                  Start {m} min
                </option>
              ))}
            </select>
          ))}
        <Theme />
        <button className="btn" onClick={() => (review ? show(false) : summary())}>
          {review ? "Return" : result ? "Results" : "Review"}
        </button>
      </div>
      {error && (
        <button
          role="alert"
          onClick={() => {
            warn("");
            void submit(true);
          }}
        >
          {error}
        </button>
      )}
      <div className="readSwitch">
        <button aria-pressed={source} onClick={() => toggle(true)}>
          {track ? "Audio" : "Passage"}
        </button>
        <button aria-pressed={!source} onClick={() => toggle(false)}>
          Questions
        </button>
      </div>
      <div
        className="longPanels"
        style={{ gridTemplateColumns: `minmax(0,${width}fr) 14px minmax(0,${100 - width}fr)` }}
        inert={busy}
      >
        {track ? (
          <section className="longSource">
            <h2>
              {track.title} · Part {part + 1}
            </h2>
            <p>Original practice · Synthetic voices</p>
            <AudioBar key={part} src={`/practice/${track.id}-${part}.mp3`} />
            {result &&
              result.slice(first, last).map(({ transcript: line }, j) => (
                <p
                  key={j}
                  data-evidence={first + j === at ? true : undefined}
                  className="whitespace-pre-line my-4"
                >
                  <b>{timestamp(track.id, first + j)}</b> {line}
                </p>
              ))}
          </section>
        ) : (
          <Passage
            text={paper.paragraphs.join("\n")}
            title={paper.title}
            key={archive + ":" + (current.finished || 0)}
            marks={marks}
            evidence={result?.[at]?.evidence}
            save={(marks) =>
              archive < 0
                ? patch({ marks })
                : save({
                    [hist]: history.map((a, j) => (j === archive ? { ...a, marks } : a)),
                  })
            }
          />
        )}
        <div
          className="readHandle"
          role="separator"
          aria-label="Passage width"
          aria-valuemin={40}
          aria-valuemax={65}
          aria-valuenow={width}
          aria-orientation="vertical"
          tabIndex={0}
          onKeyDown={(e) =>
            resize(
              Math.max(
                40,
                Math.min(65, width + (e.key === "ArrowLeft" ? -2 : e.key === "ArrowRight" ? 2 : 0)),
              ),
            )
          }
          onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
          onPointerMove={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId))
              resize(Math.round(Math.max(40, Math.min(65, (e.clientX / innerWidth) * 100))));
          }}
        >
          <GripVertical size={14} />
        </div>
        <section
          className="longQs"
          ref={panel}
          onFocus={(e) => {
            const i = e.target.closest<HTMLElement>("[data-q]")?.dataset.q;
            if (i !== undefined) setAt(+i);
          }}
        >
          {review ? (
            <>
              <h2>
                {result ? (track ? "Listening results" : "Reading results") : "Review answers"}
              </h2>
              {!!history.length && (
                <label>
                  Practice history
                  <select
                    value={archive}
                    onChange={(e) => {
                      const n = +e.target.value;
                      open(n);
                      setAt((history[n] || current).at);
                      select("All");
                    }}
                  >
                    <option value={-1}>Current attempt</option>
                    {history.map((a, i) => (
                      <option key={i} value={i}>
                        {a.finished ? new Date(a.finished).toLocaleString() : "Earlier attempt"} ·{" "}
                        {a.result?.filter((r) => r.correct).length}/40
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {result && (
                <>
                  <h2>
                    {score}/40 · {result.length ? Math.round(score * 2.5) : 0}%
                  </h2>
                  <p>
                    {d.end && d.finished && d.finished >= d.end ? "Time expired · " : ""}
                    {score} correct · {40 - blank - score} incorrect · {blank} unanswered. No
                    official band conversion for this practice format.
                  </p>
                  <button className="btn" onClick={() => navigate(0)}>
                    View solutions &amp; review answers
                  </button>
                  <Insights questions={questions} result={result} />
                  <label>
                    Filter answers
                    <select value={filter} onChange={(e) => select(e.target.value)}>
                      {["All", "Correct", "Incorrect", "Unanswered"].map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                  </label>
                </>
              )}
              <p>
                {answered} complete · {40 - answered} incomplete · {flags.length} flagged
              </p>
              {levels.map((l, j) => (
                <div key={l}>
                  <h3>
                    Part {j + 1} · {l}{" "}
                    {result &&
                      `· ${result.slice(parts[j], parts[j + 1]).filter((x) => x.correct).length}/${parts[j + 1] - parts[j]}`}
                  </h3>
                  {answers.slice(parts[j], parts[j + 1]).map((v, k) => {
                    const i = parts[j] + k;
                    if (result && filter !== "All" && filter !== status(i)) return null;
                    return (
                      <button key={i} className="reviewLine" onClick={() => navigate(i)}>
                        {i + 1}. {v.replaceAll("|", " + ") || "Unanswered"}{" "}
                        {flags.includes(i) && " · Flagged"}{" "}
                        {result ? " · " + status(i) : v && !done(i) ? " · Incomplete" : ""}
                      </button>
                    );
                  })}
                </div>
              ))}
              {archive < 0 &&
                (result ? (
                  <button
                    className="btn"
                    onClick={() => {
                      save({ [hist]: [current, ...history], [key]: fresh });
                      show(false);
                      setAt(0);
                      panel.current?.scrollTo(0, 0);
                    }}
                  >
                    Start again
                  </button>
                ) : (
                  <button className="btn" disabled={busy} onClick={() => submit()}>
                    Submit test
                  </button>
                ))}
            </>
          ) : (
            <>
              <h2>
                Part {part + 1} · {levels[part]}
              </h2>
              <p>
                Questions {first + 1}–{last} ·{" "}
                {result
                  ? "Answer review"
                  : track
                    ? "Listening practice"
                    : "Original practice · Single passage"}
                <br />
                {guest
                  ? "Guest · Sign in for permanent saving. Refresh ends this session."
                  : "Account autosave"}
              </p>
              {questions.slice(first, last).map((q, j) => {
                const i = first + j;
                return (
                  <Item
                    key={q.id}
                    excerpt={
                      result
                        ? (track ? timestamp(track.id, i) + " · " : "") +
                          (result[i].transcript || paper.paragraphs[result[i].evidence])
                        : undefined
                    }
                    audio={!!track}
                    q={q}
                    v={answers[i]}
                    r={result?.[i]}
                    flag={flags.includes(i)}
                    toggle={() =>
                      patch({
                        at: i,
                        flags: flags.includes(i) ? flags.filter((n) => n !== i) : [...flags, i],
                      })
                    }
                    write={(v) =>
                      patch({ at: i, answers: answers.map((a, k) => (i === k ? v : a)) })
                    }
                    jump={() => evidence(i)}
                  />
                );
              })}
              <div className="row">
                {part > 0 && (
                  <button onClick={() => navigate(parts[part - 1])}>← Previous part</button>
                )}
                <button className="btn" onClick={() => (last === 40 ? summary() : next(last))}>
                  {last === 40 ? "Review answers" : "Next part →"}
                </button>
              </div>
            </>
          )}
        </section>
      </div>
      <div className="readFoot">
        <progress
          className="longProgress"
          max={40}
          value={answered}
          aria-label="Reading progress"
        />
        <div className="partStrip">
          {levels.map((l, k) => {
            const count = questions
                .slice(parts[k], parts[k + 1])
                .filter((q) => done(q.number - 1)).length,
              total = parts[k + 1] - parts[k];
            return (
              <button key={l} aria-pressed={part === k} onClick={() => next(parts[k])}>
                Part {k + 1} · {l}
                <span>
                  {" "}
                  {parts[k] + 1}–{parts[k + 1]}
                </span>{" "}
                · {count}/{total}
                <progress value={count} max={total} aria-label={"Part " + (k + 1)} />
              </button>
            );
          })}
          <small>
            {answered}/40 complete · {blank} blank · {flags.length} flagged
          </small>
        </div>
        <div className="numberStrip">
          {answers.map((_, i) => (
            <button
              key={i}
              aria-current={at === i ? "step" : undefined}
              data-done={done(i)}
              data-result={result ? status(i) : undefined}
              aria-label={`Question ${i + 1}, ${result ? status(i) : done(i) ? "answered" : "unanswered"}${flags.includes(i) ? ", flagged" : ""}`}
              onClick={() => next(i)}
            >
              {i + 1}
              {flags.includes(i) && <Flag size={10} />}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
