import { useRef, useState } from "react";
import { Link } from "react-router";
import { ArrowLeft, Flag, ChevronLeft, ChevronRight } from "lucide-react";
import { useStudent } from "../store";
import Theme from "../Theme";
import Passage, { type Mark } from "./Passage";
import { parts, questions, complete, levels, words, paragraphs } from "./paper";
import type { Grade } from "./grade";
import "./long.css";
type Attempt = { answers: string[]; flags: number[]; marks: Mark[]; at: number; result?: Grade };
const empty: Attempt = { answers: Array(40).fill(""), flags: [], marks: [], at: 0 };
export default function LongRead() {
  const { s, save, guest } = useStudent(),
    d: Attempt = s.longRead1 || empty,
    { answers, flags, marks, at, result } = d;
  const [source, toggle] = useState(false),
    [review, show] = useState(!!result),
    [busy, lock] = useState(false),
    [error, warn] = useState(""),
    panel = useRef<HTMLElement>(null);
  const part = at < 13 ? 0 : at < 26 ? 1 : 2,
    first = parts[part],
    last = parts[part + 1],
    answered = answers.filter((v, i) => complete(i, v)).length,
    score = result?.filter((x) => x.correct).length || 0,
    blank = answers.filter((x) => !x.trim()).length;
  function patch(p: Partial<Attempt>) {
    save({ longRead1: { ...d, ...p } });
  }
  function go(i: number) {
    patch({ at: i });
    toggle(false);
    show(false);
    requestAnimationFrame(() => {
      const node = document.getElementById("readQ" + i);
      node?.scrollIntoView({ block: "start" });
      node?.focus({ preventScroll: true });
    });
  }
  async function submit() {
    if (!confirm("Submit all 40 answers? You cannot change them after submission.")) return;
    lock(true);
    try {
      const { grade } = await import("./grade");
      patch({ result: grade(answers) });
      panel.current?.scrollTo(0, 0);
    } catch {
      warn("Review could not load. Your draft is unchanged. Please retry.");
    } finally {
      lock(false);
    }
  }
  function jump(i: number) {
    const done = complete(i, answers[i]);
    return (
      <button
        key={i}
        aria-current={at === i ? "step" : undefined}
        data-done={done}
        aria-label={`Question ${i + 1}, ${done ? "answered" : "unanswered"}${flags.includes(i) ? ", flagged" : ""}`}
        onClick={() => go(i)}
      >
        {i + 1}
        {flags.includes(i) && <Flag size={10} />}
      </button>
    );
  }
  return (
    <div className={"longRead " + (source ? "sourceOn" : "")}>
      <div className="longBar">
        <Link to="/practice/reading">
          <ArrowLeft size={17} /> Exit
        </Link>
        <b>
          IELTS Track AI <span> / Reading practice</span>
        </b>
        <small>{guest ? "This tab only" : "Account autosave"}</small>
        <Theme />
        <button
          className="btn"
          onClick={() => {
            toggle(false);
            show(!review);
            panel.current?.scrollTo(0, 0);
          }}
        >
          {review ? "Return" : result ? "Results" : "Review"}
        </button>
      </div>
      <div className="readSwitch">
        <button aria-pressed={source} onClick={() => toggle(true)}>
          Passage
        </button>
        <button aria-pressed={!source} onClick={() => toggle(false)}>
          Questions
        </button>
      </div>
      <div className="longPanels">
        <Passage marks={marks} save={(marks) => patch({ marks })} />
        <section
          className="longQs"
          ref={panel}
          onFocus={(e) => {
            const i = e.target.closest<HTMLElement>("[data-q]")?.dataset.q;
            if (i !== undefined && +i !== at) patch({ at: +i });
          }}
        >
          {review ? (
            <>
              <h2>{result ? "Reading results" : "Review answers"}</h2>
              {result && (
                <>
                  <h2>
                    {score}/40 ·{" "}
                    {score < 4
                      ? "Below band range"
                      : "Estimated band " +
                        (2 +
                          [4, 6, 8, 10, 13, 15, 19, 23, 27, 30, 33, 35, 37, 39].filter(
                            (x) => score >= x,
                          ).length /
                            2)}
                  </h2>
                  <p>
                    Practice estimate only, not an official IELTS score. {score} correct ·{" "}
                    {40 - blank - score} incorrect · {blank} unanswered
                  </p>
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
                    return (
                      <button key={i} className="reviewLine" onClick={() => go(i)}>
                        {i + 1}. {v.replaceAll("|", " + ") || "Unanswered"}{" "}
                        {flags.includes(i) && " · Flagged"}{" "}
                        {result
                          ? result[i].correct
                            ? " · Correct"
                            : " · Review"
                          : v && !complete(i, v)
                            ? " · Incomplete"
                            : ""}
                      </button>
                    );
                  })}
                </div>
              ))}
              {error && <p role="alert">{error}</p>}
              {result ? (
                <button
                  className="btn"
                  onClick={() => {
                    if (confirm("Replace this attempt, including notes and results?")) {
                      save({ longRead1: empty });
                      show(false);
                      panel.current?.scrollTo(0, 0);
                    }
                  }}
                >
                  Start again
                </button>
              ) : (
                <button className="btn" disabled={busy} onClick={submit}>
                  Submit test
                </button>
              )}
            </>
          ) : (
            <>
              <h2>
                Part {part + 1} · {levels[part]}
              </h2>
              <p>
                Questions {first + 1}–{last} ·{" "}
                {result ? "Answer review" : "One passage across all three parts"}
              </p>
              {questions.slice(first, last).map((q, j) => {
                const i = first + j,
                  v = answers[i],
                  values = v ? v.split("|") : [],
                  flag = flags.includes(i),
                  r = result?.[i];
                function write(x: string) {
                  patch({ answers: answers.map((a, k) => (k === i ? x : a)), at: i });
                }
                return (
                  <div key={i} tabIndex={-1} id={"readQ" + i} data-q={i}>
                    {questions[i - 1]?.kind !== q.kind && (
                      <div className="longGuide">
                        <b>
                          {q.kind} · {i + 1}
                          {q.prompts.length > 1 ? "–" + (i + q.prompts.length) : ""}
                        </b>
                        <div>{q.instruction}</div>
                      </div>
                    )}
                    <div className="readItem">
                      <div>
                        <b id={"label" + i}>
                          {i + 1}. {q.prompt}
                        </b>
                        <button
                          aria-label={"Flag question " + (i + 1)}
                          aria-pressed={flag}
                          onClick={() =>
                            patch({
                              at: i,
                              flags: flag ? flags.filter((n) => n !== i) : [...flags, i],
                            })
                          }
                        >
                          <Flag size={17} fill={flag ? "currentColor" : "none"} />
                        </button>
                      </div>
                      {r ? (
                        <div className="readReason">
                          <strong>
                            {r.correct ? "Correct" : v ? "Incorrect" : "Unanswered"} ·{" "}
                            {v.replaceAll("|", " + ")}
                          </strong>
                          <p>Answer: {r.key.replaceAll("|", " + ")}</p>
                          {r.why}
                          <details>
                            <summary>Evidence · Paragraph {r.letter}</summary>
                            {paragraphs[r.evidence]}
                          </details>
                        </div>
                      ) : q.limit ? (
                        <>
                          <input
                            aria-labelledby={"label" + i}
                            autoComplete="off"
                            maxLength={100}
                            value={v}
                            onChange={(e) => write(e.target.value)}
                          />
                          {words(v) > q.limit && (
                            <small role="alert">
                              Over the {q.limit}-word limit. This answer cannot earn a mark.
                            </small>
                          )}
                        </>
                      ) : q.kind.startsWith("Matching") ? (
                        <select
                          aria-labelledby={"label" + i}
                          value={v}
                          onChange={(e) => write(e.target.value)}
                        >
                          <option value="">Select a match</option>
                          {q.options.map((o) => (
                            <option key={o}>{o}</option>
                          ))}
                        </select>
                      ) : (
                        <fieldset aria-labelledby={"label" + i}>
                          {q.options.map((o) => (
                            <label key={o}>
                              <input
                                name={"answer" + i}
                                type={q.count === 1 ? "radio" : "checkbox"}
                                checked={values.includes(o)}
                                disabled={q.count > 1 && values.length === 2 && !values.includes(o)}
                                onChange={() =>
                                  write(
                                    q.count === 1
                                      ? o
                                      : (values.includes(o)
                                          ? values.filter((x) => x !== o)
                                          : [...values, o]
                                        ).join("|"),
                                  )
                                }
                              />
                              {o}
                            </label>
                          ))}
                        </fieldset>
                      )}
                    </div>
                  </div>
                );
              })}
              <div className="row">
                {part > 0 && <button onClick={() => go(parts[part - 1])}>← Previous part</button>}
                <button
                  className="btn"
                  onClick={() => {
                    if (part < 2) go(last);
                    else {
                      show(true);
                      panel.current?.scrollTo(0, 0);
                    }
                  }}
                >
                  {part === 2 ? "Review answers" : "Next part →"}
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
          {levels.map((l, k) => (
            <button key={l} aria-pressed={part === k} onClick={() => go(parts[k])}>
              Part {k + 1} · {l}
              <span>
                {" "}
                {parts[k] + 1}–{parts[k + 1]}
              </span>
            </button>
          ))}
          <small>
            {answered}/40 complete · {blank} blank · {flags.length} flagged
          </small>
        </div>
        <div className="numberStrip">
          <button aria-label="Previous question" disabled={!at} onClick={() => go(at - 1)}>
            <ChevronLeft />
          </button>
          {answers.slice(first, last).map((_, i) => jump(first + i))}
          <button aria-label="Next question" disabled={at === 39} onClick={() => go(at + 1)}>
            <ChevronRight />
          </button>
        </div>
      </div>
    </div>
  );
}
