import { models } from "./writingModels";
import { useState, useRef, useEffect } from "react";
import { Link } from "react-router";
import { ArrowLeft, Maximize2, X, Timer, PenLine, Bookmark } from "lucide-react";
import { bank, type FigureData } from "./writingBank";
import { useStudent } from "./store";
import "./studio.css";
const colors = ["#285bc1", "#d3571b", "#118572", "#814db9"];
function Diagram({ figure: f }: { figure: FigureData }) {
  const { labels, rows, unit, kind } = f;
  if (f.stages)
    return (
      <ol className="process">
        {f.stages.map((stage, i) => (
          <li key={stage}>
            <b>{i + 1}</b>
            {stage}
          </li>
        ))}
      </ol>
    );
  if (f.panels)
    return (
      <div className="sitePlans">
        {f.panels.map(([title, sites]) => (
          <div key={title}>
            <b>{title} · ↑ N</b>
            <div className="siteGrid">
              {sites.map((s, i) => (
                <span
                  data-land={
                    /Farm|Wood|Park|Lawn/.test(s)
                      ? "green"
                      : /Pond|Docks|Marina/.test(s)
                        ? "water"
                        : "built"
                  }
                  key={i}
                >
                  {s}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  if (kind === "table")
    return (
      <table>
        <caption>{unit}</caption>
        <thead>
          <tr>
            <th>Faculty</th>
            {labels.map((l) => (
              <th key={l}>{l}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([name, ...vals]) => (
            <tr key={name}>
              <th>{name}</th>
              {vals.map((v, i) => (
                <td key={i}>{v}%</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    );
  if (kind === "pie")
    return (
      <div className="pies">
        {rows.map(([name, ...vals]) => (
          <div key={name}>
            <strong>
              {name} · {unit}
            </strong>
            <svg viewBox="0 0 200 200" aria-label={name}>
              {vals.map((v, i) => {
                const offset = vals.slice(0, i).reduce((a, b) => a + b, 0);
                const angle = ((offset + v / 2) * Math.PI) / 50;
                return (
                  <g key={i}>
                    <circle
                      cx="100"
                      cy="100"
                      r="46"
                      fill="none"
                      strokeWidth="92"
                      stroke={colors[i]}
                      pathLength="100"
                      strokeDasharray={`${v} ${100 - v}`}
                      strokeDashoffset={-offset}
                      transform="rotate(-90 100 100)"
                    />
                    <text
                      textAnchor="middle"
                      x={100 + 63 * Math.sin(angle)}
                      y={105 - 63 * Math.cos(angle)}
                      fill="white"
                      fontSize="13"
                      fontWeight="700"
                    >
                      {v}%
                    </text>
                  </g>
                );
              })}
            </svg>
            {labels.map((label, i) => (
              <div key={label}>
                <i style={{ background: colors[i] }} />
                {label} · {vals[i]}%
              </div>
            ))}
          </div>
        ))}
      </div>
    );
  const max = Math.max(...rows.flatMap(([, ...v]) => v));
  const step = max <= 25 ? 5 : max <= 60 ? 15 : max <= 100 ? 25 : 60;
  const x = (i: number) => 53 + ((i + 0.5) * 442) / labels.length,
    y = (v: number) => 238 - (v * 190) / (step * 4);
  return (
    <svg viewBox="0 0 520 312" fill="currentColor" fontSize="14">
      <text x="16" y="22" fontWeight="600">
        {unit}
      </text>
      {[0, 1, 2, 3, 4].map((n) => (
        <g key={n}>
          <text x="39" textAnchor="end" y={y(n * step) + 5}>
            {n * step}
          </text>
          <path d={`M49 ${y(n * step)}h448`} stroke="currentColor" opacity={n ? 0.15 : 0.6} />
        </g>
      ))}
      {labels.map((l, i) => (
        <text key={l} textAnchor="middle" x={x(i)} y="262">
          {l}
        </text>
      ))}
      {rows.map(([name, ...values], j) => {
        const line = kind === "line" || (kind === "mixed" && j === 1);
        return (
          <g key={name}>
            <rect x={50 + j * 220} y="284" width="13" height="13" rx="3" fill={colors[j]} />
            <text x={70 + j * 220} y="296">
              {name}
            </text>
            {line && (
              <polyline
                points={values.map((v, i) => `${x(i)},${y(v)}`).join(" ")}
                fill="none"
                stroke={colors[j]}
                strokeWidth={3}
              />
            )}{" "}
            {values.map((v, i) => {
              const cx = x(i) + (kind === "bar" && rows.length === 2 ? j * 42 - 21 : 0);
              return (
                <g key={i}>
                  {line ? (
                    <circle cx={cx} cy={y(v)} r="5" fill={colors[j]} />
                  ) : (
                    <rect
                      x={cx - 18}
                      y={y(v)}
                      width="36"
                      height={238 - y(v)}
                      rx={3}
                      fill={colors[j]}
                    />
                  )}
                  <text
                    x={cx}
                    y={
                      y(v) +
                      (kind === "line" && rows.length === 2 && v < Number(rows[1 - j][i + 1])
                        ? 21
                        : -10)
                    }
                    textAnchor="middle"
                    fontWeight="650"
                  >
                    {v}
                  </text>
                </g>
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}
export function Visual({ id }: { id: number }) {
  const task = bank[id];
  const dialog = useRef<HTMLDialogElement>(null);
  if (!task?.figure) return null;
  return (
    <figure className="visual">
      <figcaption className="row">
        <b>{task.title}</b>
        <button aria-label="Enlarge figure" onClick={() => dialog.current?.showModal()}>
          <Maximize2 size={18} />
        </button>
      </figcaption>
      <Diagram figure={task.figure} />
      <details>
        <summary>View source data</summary>
        <p>{task.reference}</p>
      </details>
      <dialog ref={dialog}>
        <div className="row">
          <h3>{task.title}</h3>
          <button aria-label="Close figure" onClick={() => dialog.current?.close()}>
            <X />
          </button>
        </div>
        <Diagram figure={task.figure} />
      </dialog>
    </figure>
  );
}
export default function WritingStudio({
  id,
  busy,
  error,
  submit,
}: {
  id: number;
  busy: boolean;
  error: string;
  submit: (ai?: boolean) => void;
}) {
  const { s, save, guest } = useStudent(),
    item = bank[id],
    key = "practice/writing/" + id,
    draft = "draft:" + key,
    value: string = s[draft]?.[0] || "",
    count = value.trim().split(/\s+/).filter(Boolean).length,
    min = item.task === 1 ? 150 : 250,
    minutes = item.task * 20;
  const model = item.model || models[id];
  const end = s["timer:" + key] || 0,
    [now, tick] = useState(Date.now),
    remaining = Math.max(0, Math.ceil((end - now) / 1000));
  useEffect(() => {
    if (!end) return;
    const timer = setInterval(() => tick(Date.now()), 500);
    return () => clearInterval(timer);
  }, [end]);
  const other = item.task === 1 ? 10 : s.type === "General Training" ? 5 : 0;
  const otherId = Number(s["lastWriting" + (3 - item.task)] ?? other);
  useEffect(() => {
    save({ ["lastWriting" + item.task]: id });
  }, [id]);
  return (
    <div className="writingStudio">
      <Link to="/practice/writing">
        <ArrowLeft size={16} /> Writing library
      </Link>
      <div className="row flex-wrap">
        <h2>{item.title}</h2>
        <Link className="btn light" to={"/practice/writing/" + otherId}>
          Switch to Task {3 - item.task}
        </Link>
      </div>
      <div className="writingGrid">
        <section className="panel">
          <div className="row">
            <strong>
              Task {item.task} · {item.category}
            </strong>
            <button
              aria-label="Bookmark task"
              aria-pressed={!!s["saved:" + key]}
              onClick={() => save({ ["saved:" + key]: !s["saved:" + key] })}
            >
              <Bookmark size={19} fill={s["saved:" + key] ? "currentColor" : "none"} />
            </button>
          </div>
          <small>
            W{String(id + 1).padStart(2, "0")} · {item.level} · {minutes} min · At least {min} words
          </small>
          <p>{item.prompt}</p>
          <Visual id={id} />
          <details>
            <summary>Planning guide</summary>
            <p>{item.overview}</p>
            <p>{item.detail}</p>
            {model && (
              <>
                <b>Paraphrasing example</b>
                <p>
                  {model
                    .split("\n")
                    .filter(Boolean)
                    [item.track === "General Training" ? 1 : 0].split(". ")[0]
                    .replace(/\.$/, "")}
                  .
                </p>
              </>
            )}
            <b>Useful language</b>
            <p>{item.words}</p>
          </details>
          {model && (
            <details>
              <summary>Model answer</summary>
              <p>{model}</p>
            </details>
          )}
          <details>
            <summary>Assessment checklist</summary>
            <p>
              <b>{item.task === 1 ? "Task Achievement" : "Task Response"} · </b>
              {item.overview}
            </p>
            <p>
              <b>Coherence and Cohesion · </b>
              {item.figure
                ? "Group related comparisons or stages rather than listing labels."
                : item.task === 1
                  ? "Give each request its own place and keep the purpose clear from the opening."
                  : "Build one argument per paragraph. Connect examples to your position."}
            </p>
            <p>
              <b>Lexical Resource · </b>Check precise meaning, register, collocations and spelling.
              Avoid forced synonyms.
            </p>
            <p>
              <b>Grammatical Range and Accuracy · </b>Check agreement, tense, punctuation and
              sentence boundaries. Combine ideas only where the relationship is clear.
            </p>
          </details>
          <details>
            <summary>Private notes</summary>
            <textarea
              aria-label="Private notes"
              value={s.notes || ""}
              onChange={(e) => save({ notes: e.target.value })}
            />
          </details>
        </section>
        <section className="panel draftDesk">
          <div className="row flex-wrap">
            <strong>
              <PenLine size={17} /> Your response
            </strong>
            {end && remaining ? (
              <span>
                <Timer size={16} /> {Math.floor(remaining / 60)}:
                {String(remaining % 60).padStart(2, "0")}
              </span>
            ) : (
              <button
                onClick={() => {
                  tick(Date.now());
                  save({ ["timer:" + key]: Date.now() + minutes * 60000 });
                }}
              >
                <Timer size={16} /> {end ? "Time up · Restart" : "Start practice timer"}
              </button>
            )}
          </div>
          <textarea
            disabled={busy}
            aria-label="Your response"
            maxLength={14000}
            value={value}
            placeholder="Start writing here…"
            onChange={(e) => save({ [draft]: [e.target.value], resume: key })}
          />
          <div className="row flex-wrap">
            <b>{count} words</b>
            <small>{guest ? "Draft in this tab" : "Draft autosave"} · Plain text</small>
          </div>
          <progress value={Math.min(count, min)} max={min} aria-label="Minimum word count" />
          <div className="flex flex-wrap gap-3">
            <button className="btn light" disabled={!count || busy} onClick={() => submit()}>
              Submit
            </button>
            <button className="btn" disabled={!count || busy} onClick={() => submit(true)}>
              {busy ? "Assessing…" : "Submit for AI assessment"}
            </button>
          </div>
          {error && <p role="alert">{error}</p>}
        </section>
      </div>
    </div>
  );
}
