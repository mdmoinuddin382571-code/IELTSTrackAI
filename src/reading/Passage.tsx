import { useMemo, useEffect, useRef, useState } from "react";
import { Check, NotebookPen, Trash2, X, Undo2, Minus, Plus } from "lucide-react";

const palette = {
  Yellow: "#ffe585",
  Green: "#9de7bb",
  Blue: "#addaff",
  Pink: "#ffbcd7",
  Purple: "#d6baff",
  Orange: "#ffbd85",
};
type Color = keyof typeof palette;
type Span = { start: number; end: number };
export type Mark = Span & { color: Color; note: string };
export default function Passage({
  text,
  title,
  marks,
  save,
  evidence,
}: {
  text: string;
  title: string;
  marks: Mark[];
  evidence?: number;
  save: (marks: Mark[]) => void;
}) {
  const { words, starts } = useMemo(() => {
    const words = Array.from(text.matchAll(/[\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*/gu), (m) => ({
      start: m.index,
      end: m.index + m[0].length,
    }));
    const starts = [0, ...Array.from(text.matchAll(/\n/g), (m) => m.index + 1)];
    return { words, starts };
  }, [text]);
  const [font, size] = useState(19),
    [history, record] = useState<Mark[][]>([]);
  const root = useRef<HTMLDivElement>(null),
    [color, pick] = useState<Color>("Yellow"),
    [notes, show] = useState(false),
    [target, set] = useState<Span & { x: number; y: number }>(),
    [cursor, move] = useState(0);
  function offer(span: Span, r: DOMRect) {
    set({
      ...span,
      x: Math.max(8, Math.min(innerWidth - 310, r.left)),
      y: r.top > 100 ? r.top - 78 : r.bottom + 6,
    });
  }
  useEffect(() => {
    function capture() {
      const selection = getSelection(),
        node = root.current;
      if (!selection?.rangeCount || selection.isCollapsed || !node) return;
      const range = selection.getRangeAt(0);
      if (!node.contains(range.commonAncestorContainer)) return;
      const before = document.createRange();
      before.selectNodeContents(node);
      before.setEnd(range.startContainer, range.startOffset);
      const start = before.toString().length,
        end = start + range.toString().length;
      if (text.slice(start, end).trim()) {
        const first = words.find((w) => w.start <= start && start < w.end),
          last = words.find((w) => w.start < end && end <= w.end);
        offer(
          { start: first?.start ?? start, end: last?.end ?? end },
          range.getClientRects()[0] || range.getBoundingClientRect(),
        );
      }
    }
    function close(e: KeyboardEvent) {
      if (e.key === "Escape") {
        if (document.activeElement?.closest(".inkPopup"))
          root.current?.focus({ preventScroll: true });
        set(undefined);
      }
    }
    function outside(e: PointerEvent) {
      if (e.target instanceof Element && !e.target.closest(".inkPopup,.inkTools,.canonical"))
        set(undefined);
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("selectionchange", capture);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("selectionchange", capture);
      document.removeEventListener("keydown", close);
    };
  }, []);
  const index = marks.findIndex((a) => a.start === target?.start && a.end === target.end);
  function update(next: Mark[], undo = false) {
    record((h) => (undo ? h.slice(0, -1) : [...h.slice(-29), marks]));
    if (document.activeElement?.closest(".inkPopup")) root.current?.focus({ preventScroll: true });
    save(next);
    set(undefined);
    getSelection()?.removeAllRanges();
  }
  function apply(c: Color, note = false) {
    pick(c);
    if (!target) return;
    const next = marks.slice(),
      i = index < 0 ? marks.length : index;
    next[i] = { start: target.start, end: target.end, color: c, note: next[i]?.note || "" };
    update(next);
    if (note) {
      show(true);
      requestAnimationFrame(() => document.getElementById("memo" + i)?.focus());
    }
  }
  function colors(active: Color) {
    return (Object.keys(palette) as Color[]).map((c) => (
      <button
        key={c}
        aria-label={c}
        title={c}
        aria-pressed={c === active}
        style={{ background: palette[c] }}
        onClick={() => apply(c)}
      >
        {active === c && <Check size={16} />}
      </button>
    ));
  }
  const content = useMemo(() => {
    const cuts = new Set([0, text.length, ...starts]);
    marks.forEach((a) => {
      cuts.add(a.start);
      cuts.add(a.end);
    });
    words.forEach((w) => {
      cuts.add(w.start);
      cuts.add(w.end);
    });
    const points = [...cuts].sort((a, b) => a - b);
    // Segment at every word and annotation boundary. Latest overlapping range wins.
    const newest = marks.slice().reverse();
    return points.slice(0, -1).map((start, i) => {
      const end = points[i + 1],
        p = starts.indexOf(start),
        a = newest.find((m) => m.start <= start && m.end >= end);
      return (
        <span
          id={"offset" + start}
          key={start}
          data-evidence={
            (evidence !== undefined &&
              start >= starts[evidence] &&
              start < (starts[evidence + 1] ?? text.length)) ||
            undefined
          }
          data-note={(!!a?.note && a.start === start) || undefined}
          data-letter={p >= 0 ? String.fromCharCode(65 + p) : undefined}
          style={a ? { background: palette[a.color], color: "#11233b" } : undefined}
          onClick={(e) => {
            if (!getSelection()?.isCollapsed) return;
            const w = a || words.find((w) => w.start <= start && w.end >= end);
            if (w) offer(w, e.currentTarget.getBoundingClientRect());
          }}
        >
          {text.slice(start, end)}
        </span>
      );
    });
  }, [marks, evidence]);
  return (
    <section className="longSource" onScroll={() => set(undefined)}>
      <div className="inkTools">
        {colors(color)}
        <button
          title="Undo highlight"
          aria-label="Undo highlight"
          disabled={!history.length}
          onClick={() => update(history[history.length - 1], true)}
        >
          <Undo2 size={17} />
        </button>
        <button
          title="Clear highlights"
          aria-label="Clear highlights"
          disabled={!marks.length}
          onClick={() => {
            if (confirm("Remove all highlights and their notes?")) update([]);
          }}
        >
          <Trash2 size={16} />
        </button>
        <button
          title="Smaller text"
          aria-label="Smaller text"
          disabled={font <= 16}
          onClick={() => size(font - 1)}
        >
          <Minus size={15} />
        </button>
        <button
          title="Larger text"
          aria-label="Larger text"
          disabled={font >= 26}
          onClick={() => size(font + 1)}
        >
          <Plus size={15} />
        </button>
        <button onClick={() => show(!notes)} aria-expanded={notes}>
          <NotebookPen size={16} /> Notes ({marks.length})
        </button>
      </div>
      {notes && (
        <div className="memos">
          {!marks.length && "Select a word or phrase to annotate it."}
          {marks.map((a, i) => (
            <div key={i}>
              <button
                onClick={() => {
                  const el = document.getElementById("offset" + a.start)!;
                  el.scrollIntoView({ block: "center" });
                  requestAnimationFrame(() => offer(a, el.getBoundingClientRect()));
                }}
              >
                {text.slice(a.start, a.end).slice(0, 50)} ↗
              </button>
              <textarea
                aria-label={"Note " + (i + 1)}
                id={"memo" + i}
                maxLength={500}
                value={a.note}
                onChange={(e) =>
                  save(marks.map((m, j) => (j === i ? { ...m, note: e.target.value } : m)))
                }
              />
              <button
                aria-label={"Remove highlight " + (i + 1)}
                onClick={() => update(marks.filter((_, j) => j !== i))}
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </div>
      )}
      <h1>{title}</h1>
      <small>Click a word or select text. Keyboard: arrow between words, Enter to highlight.</small>
      <div
        className="canonical"
        style={{ fontSize: font }}
        ref={root}
        tabIndex={0}
        role="region"
        aria-label="Reading passage"
        onKeyDown={(e) => {
          if (!["ArrowLeft", "ArrowRight", "Enter"].includes(e.key)) return;
          e.preventDefault();
          const n = Math.min(
            words.length - 1,
            Math.max(0, cursor + (e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0)),
          );
          move(n);
          const w = words[n],
            el = document.getElementById("offset" + w.start)!;
          root.current?.querySelector(".keyWord")?.classList.remove("keyWord");
          el.classList.add("keyWord");
          el.scrollIntoView({ block: "nearest" });
          if (e.key === "Enter") {
            requestAnimationFrame(() => {
              offer(w, el.getBoundingClientRect());
              requestAnimationFrame(() =>
                document
                  .querySelector<HTMLButtonElement>(".inkPopup [aria-pressed=true]")
                  ?.focus({ preventScroll: true }),
              );
            });
          }
        }}
      >
        {content}
      </div>
      {target && (
        <div
          role="group"
          aria-label="Highlight selection"
          className="inkPopup"
          style={{ left: target.x, top: Math.max(5, Math.min(innerHeight - 88, target.y)) }}
          onMouseDown={(e) => e.preventDefault()}
        >
          {colors(marks[index]?.color || color)}
          <button
            aria-label="Add note"
            title="Add note"
            onClick={() => apply(marks[index]?.color || color, true)}
          >
            <NotebookPen size={16} />
          </button>
          {index >= 0 && (
            <button
              aria-label="Remove highlight"
              onClick={() => update(marks.filter((_, j) => j !== index))}
            >
              <Trash2 size={16} />
            </button>
          )}
          <button aria-label="Dismiss" onClick={() => set(undefined)}>
            <X size={16} />
          </button>
        </div>
      )}
    </section>
  );
}
