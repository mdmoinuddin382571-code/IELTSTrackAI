import InlineAnswer from "./InlineAnswer";
import { Flag, ArrowDown } from "lucide-react";
import type { Draft } from "../supabase/functions/server/exam/engine";
import type { Item } from "../supabase/functions/server/exam/bank";
type Question = Omit<Item, "keys" | "ref"> & {
  number: number;
  keys?: string[];
  evidence?: string;
  explanation?: string;
};
const groups: [number, string, string][] = [
  [1, "Course enquiry", "Complete the form."],
  [2, "Course choice", "Choose the correct letter, A, B or C."],
  [3, "Riverside Outdoor Centre · Booking form", "Complete the form."],
  [8, "Parking", "Answer the question."],
  [9, "Equipment", "Complete the sentence."],
  [10, "Payment", "Complete the form."],
  [11, "Volunteer induction", "Choose the correct letter, A, B or C."],
  [12, "Checking in", "Complete the sentence using one word from the list."],
  [13, "Route closures", "Choose the correct letter, A, B or C."],
  [14, "Entrance plan and site map", "Label A–D. Choose a place from the list for each location."],
  [18, "Volunteer teams", "Match each description to a team."],
  [21, "Selecting the route", "Choose the correct letter, A, B or C."],
  [22, "Research question", "Complete the sentence."],
  [23, "Route selection", "Complete the summary."],
  [25, "Equipment", "Complete the note."],
  [26, "Research methods", "Choose TWO letters, A–E."],
  [27, "Pilot study", "Complete the table."],
  [29, "Who will do each task?", "Match each task to a person or choose Both."],
  [31, "Identifying ancient plants", "Complete the note."],
  [32, "Equipment", "Answer the question."],
  [33, "Soil conditions", "Complete the note."],
  [34, "Lake-bed sampler", "Label the diagram."],
  [36, "Processing the sample", "Complete the flow chart."],
  [38, "Interpreting the findings", "Choose the correct letter, A, B or C."],
  [39, "Dating", "Answer the question."],
  [40, "Land use", "Complete the note."],
];
export default function ListeningSheet({
  section,
  draft,
  change,
  locked,
}: {
  section: { title: string; text: string; items: Question[] };
  draft: Draft;
  change: (p: Partial<Draft>) => void;
  locked: boolean;
}) {
  const first = section.items[0].number;
  function focus(i: number) {
    return { at: i, visited: draft.visited.includes(i) ? draft.visited : [...draft.visited, i] };
  }
  function field(q: Question) {
    const i = q.number - 1,
      answer = draft.answers[i],
      flag = draft.flags.includes(i),
      selected = answer ? answer.split("|") : [];
    const label = `Answer ${q.number}`;
    function write(v: string) {
      change({ ...focus(i), answers: draft.answers.map((a, j) => (j === i ? v : a)) });
    }

    const choices = ["Choose two", "Multiple choice"].includes(q.kind);
    return (
      <div
        key={i}
        id={"listen-" + i}
        className={"listenRow " + (draft.at === i ? "current" : "")}
        onFocus={() => {
          if (i !== draft.at) change(focus(i));
        }}
      >
        <button
          className="flagItem"
          aria-label={`Flag question ${q.number}`}
          aria-pressed={flag}
          onClick={() =>
            change({
              ...focus(i),
              flags: flag ? draft.flags.filter((n) => n !== i) : [...draft.flags, i],
            })
          }
        >
          {q.number}
          <Flag size={13} fill={flag ? "currentColor" : "none"} />
        </button>
        <div className="listenAnswer">
          {choices ? (
            <fieldset>
              <legend>{q.prompt}</legend>

              {q.options.map((o, j) => (
                <label key={o}>
                  <input
                    type={q.count > 1 ? "checkbox" : "radio"}
                    name={label}
                    value={o}
                    checked={selected.includes(o)}
                    disabled={q.count > 1 && selected.length === q.count && !selected.includes(o)}
                    onChange={() =>
                      write(
                        q.count === 1
                          ? o
                          : (selected.includes(o)
                              ? selected.filter((a) => a !== o)
                              : [...selected, o]
                            ).join("|"),
                      )
                    }
                  />
                  <b>{String.fromCharCode(65 + j)}</b> {o}
                </label>
              ))}
            </fieldset>
          ) : (
            <InlineAnswer
              id={`river-listening-${q.number}`}
              prompt={q.prompt}
              value={answer}
              label={label}
              write={write}
              options={q.options}
            />
          )}
          {!q.options.length && answer.trim().split(/\s+/).length > 2 && (
            <small role="alert">Use no more than two words.</small>
          )}
        </div>
      </div>
    );
  }
  return (
    <fieldset className="listeningSheet" disabled={locked}>
      <h2>
        Part {Math.ceil(first / 10)} · {section.title}
      </h2>
      {groups.map(([n, title, instruction], j) => {
        if (n < first || n >= first + 10) return null;
        const items = section.items.filter(
          (q) => q.number >= n && q.number < (groups[j + 1]?.[0] ?? 41),
        );
        const fields = items.map(field);
        return (
          <section className="listenGroup" key={n}>
            <h3>
              <span>
                {n}
                {items.length > 1 ? `–${items.at(-1)?.number}` : ""}
              </span>
              {title}
            </h3>
            <p>
              {instruction}
              {!items[0].options.length &&
                " Write NO MORE THAN TWO WORDS OR A NUMBER for each answer."}
            </p>
            {n === 14 ? (
              <div className="farmPlan">
                <span>North ↑</span>
                {fields[3]}
                <span />
                {fields[2]}
                <strong>Fountain</strong>
                <span>East path →</span>
                {fields[0]}
                <strong>Entrance ↑</strong>
                {fields[1]}
              </div>
            ) : n === 27 ? (
              <table>
                <thead>
                  <tr>
                    <th>Interview arrangements</th>
                    <th>Details</th>
                  </tr>
                </thead>
                <tbody>
                  {fields.map((f, i) => (
                    <tr key={i}>
                      <th>{i ? "Sample size" : "Location"}</th>
                      <td>{f}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : n === 34 ? (
              <div className="coreDiagram">
                <svg
                  viewBox="0 0 150 190"
                  role="img"
                  aria-label="Sampler cross section. Label 35 points to the column inside the tube; label 34 points to the bottom closure."
                >
                  <path d="M0 40H150V190H0Z" fill="#67bdfb44" />
                  <path d="M0 123H150V190H0Z" fill="#b592603d" />
                  <path d="M32 10V162H80V10" fill="none" stroke="currentColor" strokeWidth="5" />
                  <path d="M36 51H76V156H36Z" fill="#ba8754" />
                  <path d="M36 90H76M36 121H76M36 150H76" stroke="#795438" strokeWidth="7" />
                  <path d="M31 161H81" stroke="#2688f7" strokeWidth="10" />
                  <path d="M57 70H119M57 161H119" stroke="currentColor" strokeWidth="2" />
                  <text x="124" y="75" fill="currentColor">
                    35
                  </text>
                  <text x="124" y="166" fill="currentColor">
                    34
                  </text>
                </svg>
                <div>
                  {fields[1]}
                  {fields[0]}
                </div>
              </div>
            ) : n === 36 ? (
              <div className="sampleFlow">
                Cut thin slices
                <ArrowDown />
                {fields[0]}
                <ArrowDown />
                Mount grains on glass slides
                <ArrowDown />
                {fields[1]}
              </div>
            ) : (
              <div className={n === 3 ? "bookingForm" : ""}>{fields}</div>
            )}
          </section>
        );
      })}
    </fieldset>
  );
}
