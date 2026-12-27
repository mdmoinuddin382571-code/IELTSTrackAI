import "./inlineAnswer.css";
import { segment } from "../supabase/functions/server/exam/gaps";

export default function InlineAnswer({
  id,
  prompt,
  label,
  value,
  write,
  options = [],
}: {
  id: string;
  prompt: string;
  label: string;
  value: string;
  write: (v: string) => void;
  options?: string[];
}) {
  const { before, blank, after } = segment(id, prompt);
  const props = {
    id: blank,
    "aria-label": label,
    value,
    className: "ieltsGap",
    style: { width: `${Math.max(11, Math.min(32, value.length + 5))}ch` },
  };
  return (
    <span className="gapSentence">
      {before}
      {options.length ? (
        <select {...props} onChange={(e) => write(e.target.value)}>
          <option value="">Choose…</option>
          {options.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      ) : (
        <input
          {...props}
          autoComplete="off"
          spellCheck={false}
          maxLength={120}
          onChange={(e) => write(e.target.value)}
        />
      )}
      {after}
    </span>
  );
}
