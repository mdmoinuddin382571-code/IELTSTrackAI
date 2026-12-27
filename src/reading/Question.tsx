import { useState } from "react";
import { Flag } from "lucide-react";
import { complete, paragraphs, type Question } from "./paper";
import type { Grade } from "./grade";
const letter = (q: Question, i: number) =>
  q.kind === "Matching headings"
    ? ["i", "ii", "iii", "iv", "v", "vi", "vii", "viii"][i]
    : String.fromCharCode(65 + i);
export function Item({
  q,
  v,
  write,
  flag,
  toggle,
  r,
  jump,
}: {
  q: Question;
  v: string;
  write: (v: string) => void;
  flag: boolean;
  toggle: () => void;
  r?: Grade[number];
  jump: () => void;
}) {
  const i = q.number - 1,
    values = v ? v.split("|") : [],
    matching = q.kind.startsWith("Matching"),
    list = matching && q.kind !== "Matching information",
    flow = q.kind === "Flow-chart completion",
    table = q.kind === "Table completion";
  const [mine, flip] = useState(false);
  const input = (
    <input
      aria-label={`Question ${q.number}: ${q.prompt}`}
      autoComplete="off"
      maxLength={100}
      value={v}
      onChange={(e) => write(e.target.value)}
    />
  );
  const inline = (prompt: string) => {
    const [before, after] = prompt.split("___");
    return (
      <>
        {before}
        {input}
        {after}
      </>
    );
  };
  return (
    <div tabIndex={-1} id={"readQ" + i} data-q={i}>
      {q.first && (
        <div className="longGuide">
          <b>
            {q.kind} · {q.number}
            {q.prompts.length > 1 ? "–" + (i + q.prompts.length) : ""}
          </b>
          <div>{q.instruction}</div>
          {list && (
            <ol>
              {q.options.map((o, j) => (
                <li key={o}>
                  <b>{letter(q, j)}</b> {o}
                </li>
              ))}
            </ol>
          )}
          {flow && (
            <svg
              className="trench"
              viewBox="0 0 380 112"
              role="img"
              aria-label="Cross section of a roadside tree trench with runoff flowing in through an opening, a buried distributor and porous fill"
            >
              <path fill="#9b7655" d="M0 46H380V112H0Z" />
              <path d="M110 46H295V102H110Z" fill="#c3cbd6" />
              <path stroke="#455670" strokeWidth="10" d="M0 42H88M98 42H110" />
              <path stroke="#65442c" strokeWidth="8" d="M335 22V75" />
              <circle cx="335" cy="20" r="19" fill="#248454" />
              <path
                d="M25 27H93V65H228l-8 -7m8 7-8 7"
                stroke="#1765cd"
                fill="none"
                strokeWidth="4"
              />
              <path stroke="#293f57" strokeWidth="9" strokeDasharray="20 4" d="M115 78H277" />
              <g fill="currentColor" fontSize="13">
                <text x="6" y="18">
                  Road
                </text>
                <text x="116" y="24">
                  Runoff → storage trench
                </text>
              </g>
              <g fontSize="12" fontWeight="700" fill="#11233b" textAnchor="middle">
                {[
                  [43, 40],
                  [220, 79],
                  [270, 55],
                  [93, 40],
                ].map(([x, y], n) => (
                  <g key={n}>
                    <circle cx={x} cy={y} r={12} fill="white" stroke="#1549b1" />
                    <text x={x} y={y + 4}>
                      {22 + n}
                    </text>
                  </g>
                ))}
              </g>
            </svg>
          )}
        </div>
      )}
      {flow && !q.first && <div className="flowDown">↓</div>}
      <div className="readItem">
        <div>
          <b id={"label" + i}>
            {q.number}.{" "}
            {r || !q.limit || !q.prompt.includes("___")
              ? q.prompt
              : !table
                ? inline(q.prompt)
                : "Evidence record"}
          </b>
          {!r && (
            <button aria-label={"Flag question " + q.number} aria-pressed={flag} onClick={toggle}>
              <Flag size={17} fill={flag ? "currentColor" : "none"} />
            </button>
          )}
        </div>
        {r ? (
          <div className="readReason">
            <strong>{r.correct ? "Correct" : v.trim() ? "Incorrect" : "Unanswered"}</strong>
            <p>Your answer: {v.replaceAll("|", " + ") || "—"}</p>
            <button className="answerToggle" onClick={() => flip(!mine)}>
              {mine ? "Show correct answer" : "Hide correct answer"}
            </button>
            {!mine && (
              <p>
                Answer: {r.key.replaceAll("|", " + ")}
                {r.alternatives?.length ? " · Also accepted: " + r.alternatives.join(", ") : ""}
              </p>
            )}
            <p>{r.why}</p>
            <button className="answerToggle" onClick={jump}>
              Show paragraph {r.letter} →
            </button>
            <blockquote>{paragraphs[r.evidence]}</blockquote>
          </div>
        ) : q.limit ? (
          <>
            {table ? (
              <table>
                <thead>
                  <tr>
                    <th>Researcher</th>
                    <th>Purpose</th>
                    <th>Source</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    {q.prompt.split(" | ").map((cell, j) => (
                      <td key={j}>{j === 2 ? inline(cell) : cell}</td>
                    ))}
                  </tr>
                </tbody>
              </table>
            ) : !q.prompt.includes("___") ? (
              input
            ) : null}
            {v.trim() && !complete(i, v, q) && (
              <small role="alert">
                {q.numberAllowed
                  ? "Use at most one word and one number."
                  : `Over the ${q.limit}-word limit.`}{" "}
                This answer cannot earn a mark.
              </small>
            )}
          </>
        ) : matching || q.kind === "Summary completion" ? (
          <select aria-labelledby={"label" + i} value={v} onChange={(e) => write(e.target.value)}>
            <option value="">Select a match</option>
            {q.options.map((o, j) => (
              <option key={o} value={o}>
                {list ? letter(q, j) + " · " : ""}
                {o}
              </option>
            ))}
          </select>
        ) : (
          <fieldset aria-labelledby={"label" + i}>
            {q.options.map((o, j) => (
              <label key={o}>
                <input
                  name={"answer" + i}
                  type={q.count === 1 ? "radio" : "checkbox"}
                  checked={values.includes(o)}
                  disabled={q.count > 1 && values.length === q.count && !values.includes(o)}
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
                {q.options.length > 3 && <b>{letter(q, j)}</b>}
                <span>{o}</span>
              </label>
            ))}
            {q.count > 1 && (
              <small role="status">
                {values.length} of {q.count} selected
              </small>
            )}
          </fieldset>
        )}
      </div>
    </div>
  );
}
