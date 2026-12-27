import { useRef, useEffect, useState } from "react";
import { Highlighter, NotebookPen, Trash2 } from "lucide-react";
import type { Draft, Annotation } from "../supabase/functions/server/exam/engine";
type RangeInfo = { start: number; end: number };
export default function ReadingDesk({
  part,
  passages,
  draft,
  change,
  jump,
}: {
  part: number;
  passages: string[];
  draft: Draft;
  change: (p: Partial<Draft>) => void;
  jump: (part: number) => void;
}) {
  const text = passages[part],
    marks = draft.annotations || [],
    root = useRef<HTMLDivElement>(null),
    [range, select] = useState<RangeInfo>(),
    [open, show] = useState(false),
    [color, pick] = useState<Annotation["color"]>("gold");
  useEffect(() => {
    function capture() {
      const sel = getSelection(),
        node = root.current;
      if (!sel?.rangeCount || !node || sel.isCollapsed) return;
      const selected = sel.getRangeAt(0);
      if (!node.contains(selected.commonAncestorContainer)) return;
      const prefix = document.createRange();
      prefix.selectNodeContents(node);
      prefix.setEnd(selected.startContainer, selected.startOffset);
      const start = prefix.toString().length;
      const end = start + selected.toString().length;
      if (text.slice(start, end).trim()) select({ start, end });
    }
    document.addEventListener("selectionchange", capture);
    return () => document.removeEventListener("selectionchange", capture);
  }, [text]);
  const overlaps = (a: Annotation) =>
    range && a.part === part && a.start < range.end && a.end > range.start;
  const index = marks.findIndex(overlaps);
  function update(annotations: Annotation[]) {
    change({ annotations });
    getSelection()?.removeAllRanges();
    select(undefined);
  }
  function add(note: boolean) {
    if (!range) return;
    const i = index < 0 ? marks.length : index;
    const copy = marks.slice();
    copy[i] =
      index < 0
        ? { part, ...range, color, note: "" }
        : { ...copy[i], color: note ? copy[i].color : color };
    update(copy);
    if (note) {
      show(true);
      requestAnimationFrame(() => document.getElementById("comment-" + i)?.focus());
    }
  }
  const cuts = new Set([0, text.length]);
  marks.forEach((a) => {
    if (a.part === part) {
      cuts.add(a.start);
      cuts.add(a.end);
    }
  });
  const legacy: RangeInfo[] = [];
  for (const word of draft.highlights) {
    if (!word) continue;
    let i = text.indexOf(word);
    while (i >= 0) {
      legacy.push({ start: i, end: i + word.length });
      cuts.add(i);
      cuts.add(i + word.length);
      i = text.indexOf(word, i + word.length);
    }
  }
  const paragraphs = [0, ...Array.from(text.matchAll(/\n/g), (m) => m.index + 1)];
  for (const n of paragraphs) cuts.add(n);
  const positions = [...cuts].sort((a, b) => a - b);
  const blocked = !range || range.end - range.start > 400 || (index < 0 && marks.length >= 60);
  return (
    <>
      <div className="noteTools">
        <button onClick={() => show(!open)} aria-expanded={open}>
          <NotebookPen size={16} /> Notes ({marks.length})
        </button>
        <select
          aria-label="Select paragraph to annotate"
          value=""
          onChange={(e) => {
            const i = +e.target.value;
            const rows = text.split("\n");
            const start = rows.slice(0, i).reduce((n, s) => n + s.length + 1, 0);
            select({ start, end: start + Math.min(400, rows[i].length) });
          }}
        >
          <option disabled value="">
            Select text or paragraph
          </option>
          {text.split("\n").map((t, i) => (
            <option value={i} key={i}>
              Paragraph {i + 1}
              {t.length > 400 ? " · first 400 characters" : ""}
            </option>
          ))}
        </select>
        {draft.highlights.length > 0 && (
          <button onClick={() => change({ highlights: [] })}>Clear legacy highlights</button>
        )}
        {range && (
          <div className="noteTools">
            {(["gold", "mint", "sky"] as const).map((c) => (
              <button
                key={c}
                aria-label={c}
                aria-pressed={color === c}
                data-mark={c}
                onClick={() => pick(c)}
              />
            ))}
            <button disabled={blocked} onClick={() => add(false)}>
              <Highlighter size={14} /> Highlight
            </button>
            <button disabled={blocked} onClick={() => add(true)}>
              Add note
            </button>
            {index >= 0 && (
              <button onClick={() => update(marks.filter((_, i) => i !== index))}>
                Remove highlight
              </button>
            )}
            <button onClick={() => select(undefined)}>Cancel</button>
            {blocked && <small>Select up to 400 characters · maximum 60 highlights.</small>}
          </div>
        )}
      </div>
      {open && (
        <div className="notesList">
          {!marks.length && <small>Select passage text to add your first note.</small>}
          {marks.map((a, i) => (
            <div key={i}>
              <button
                onClick={() => {
                  if (a.part !== part) jump(a.part);
                  requestAnimationFrame(() =>
                    requestAnimationFrame(() => {
                      const el = document.getElementById("mark-" + i);
                      el?.focus();
                      el?.scrollIntoView({ block: "center" });
                    }),
                  );
                }}
              >
                Passage {a.part + 1} · {passages[a.part].slice(a.start, a.end).slice(0, 55)} →
              </button>
              <textarea
                id={"comment-" + i}
                aria-label={"Note " + (i + 1)}
                value={a.note}
                maxLength={500}
                onChange={(e) =>
                  change({
                    annotations: marks.map((m, j) =>
                      i === j ? { ...m, note: e.target.value } : m,
                    ),
                  })
                }
              />
              <button
                onClick={() =>
                  change({ annotations: marks.map((m, j) => (i === j ? { ...m, note: "" } : m)) })
                }
              >
                Delete note
              </button>{" "}
              <button
                aria-label={"Delete highlight " + (i + 1)}
                onClick={() => update(marks.filter((_, j) => j !== i))}
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>
      )}
      <div className="passageBody" ref={root} tabIndex={0}>
        {positions.slice(0, -1).map((start, i) => {
          const chunk = text.slice(start, positions[i + 1]);
          const j = marks.findIndex((a) => a.part === part && a.start <= start && a.end > start);
          return (
            <span key={start}>
              {paragraphs.includes(start) && (
                <b className="paraNo" data-number={paragraphs.indexOf(start) + 1} />
              )}
              {j >= 0 ? (
                <mark
                  key={start}
                  id={"mark-" + j}
                  tabIndex={0}
                  data-mark={marks[j].color}
                  title={marks[j].note}
                  onClick={() => select(marks[j])}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") select(marks[j]);
                  }}
                >
                  {chunk}
                </mark>
              ) : legacy.some((a) => a.start <= start && a.end > start) ? (
                <mark key={start}>{chunk}</mark>
              ) : (
                chunk
              )}
            </span>
          );
        })}
      </div>
    </>
  );
}
