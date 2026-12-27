import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { Sparkles, Send, Copy, Plus, RefreshCw } from "lucide-react";
import { api, useStudent, ServiceError } from "./store";
import { skills } from "./Public";
const modes = {
  tutor: "AI Tutor",
  questions: "Question generator",
  cue: "Cue card generator",
  grammar: "Grammar coach",
  vocabulary: "Vocabulary exercises",
};
const prompts = {
  tutor: [
    "How can I avoid Listening distractors?",
    "Compare Band 6 and 7 writing.",
    "Explain False vs Not Given.",
  ],
  cue: ["A memorable teacher", "A place worth protecting"],
  grammar: ["When should I use the present perfect?", "Correct my use of articles."],
  vocabulary: ["Transport and urban life", "Expressions for describing trends"],
  questions: ["Reading: matching headings", "Writing Task 2: education"],
};
function Response({ text }: { text: string }) {
  return (
    <>
      {text.split("\n").map((line, i) => {
        const body = line
          .replace(/^#+ /, "")
          .replace(/^[-*] /, "• ")
          .split("**")
          .map((part, j) => (j % 2 ? <strong key={j}>{part}</strong> : part));
        return <div key={i}>{line.startsWith("#") ? <b>{body}</b> : line ? body : <br />}</div>;
      })}
    </>
  );
}
export default function Tutor() {
  const { s, save } = useStudent();
  const [params] = useSearchParams();
  const raw = params.get("tool") || "tutor";
  const mode = Object.hasOwn(modes, raw) ? (raw as keyof typeof modes) : "tutor";
  const key = mode === "tutor" ? "ai-tutor" : "ai:" + mode;
  const [query, set] = useState(""),
    [skill, choose] = useState("All skills"),
    [busy, wait] = useState(false),
    [error, fail] = useState(""),
    [copied, copy] = useState("");
  const inFlight=useRef(false);const [retryable,canRetry]=useState(false);
  const end = useRef<HTMLDivElement>(null);
  const history: string[] = s[key] || [];
  useEffect(() => {
    if (history.length || busy) end.current?.scrollIntoView({ block: "nearest" });
  }, [history.length, busy]);
  async function send() {
    if (!query.trim() || inFlight.current) return;inFlight.current=true;
    wait(true);
    fail("");
    try {
      const { text } = await api(
        "ai",
        `${s.language || "English"} · ${s.type} · ${skill}\n${[...history, query].join("\n").slice(-15000)}`,
        mode,
      );
      save({ [key]: [...history, query, text].slice(-30) });
      set("");
    } catch (e: any) {
      canRetry(!(e instanceof ServiceError)||e.retryable);fail(e.message);
    } finally {
      inFlight.current=false;wait(false);
    }
  }
  return (
    <div className="tutor">
      <div className="row flex-wrap">
        <h2>{modes[mode]}</h2>
        <button
          className="btn light"
          disabled={busy}
          onClick={() => {
            if (!history.length || confirm("Clear this conversation and start again?")) {
              save({ [key]: [] });
              set("");
              fail("");
              copy("");
            }
          }}
        >
          <Plus size={16} /> New conversation
        </button>
      </div>
      <div className="modeTabs">
        {Object.entries(modes).map(([k, title]) => (
          <Link key={k} aria-current={mode === k ? "page" : undefined} to={"/ai-tutor?tool=" + k}>
            {title}
          </Link>
        ))}
      </div>
      <section className="panel">
        <div className="chatLog" aria-live="polite">
          {!history.length && !busy && (
            <div className="chatIntro">
              <Sparkles size={34} />
              <h3>
                {mode === "tutor"
                  ? "What would you like to improve?"
                  : "Choose a topic to get started"}
              </h3>
              <p>Try a suggestion or write your own request.</p>
              {prompts[mode].map((p) => (
                <button key={p} onClick={() => set(p)}>
                  {p}
                </button>
              ))}
            </div>
          )}
          {history.map((m, i) => (
            <div key={i} className={i % 2 ? "reply" : "mine"}>
              {i % 2 ? (
                <>
                  <Response text={m} />
                  <button
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(m);
                        copy("Copied");
                      } catch {
                        copy("Select text to copy");
                      }
                    }}
                  >
                    <Copy size={15} /> Copy
                  </button>
                </>
              ) : (
                m
              )}
            </div>
          ))}
          {busy && <p role="status">Preparing a response…</p>}
          {error && (
            <div className="savePrompt" role="alert">
              {error}
              {retryable&&<button disabled={busy} type="button" onClick={send}>
                <RefreshCw size={15} /> Retry
              </button>} <Link to="/learn">Browse lessons</Link>
            </div>
          )}
          <div ref={end} />
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
        >
          <textarea
            aria-label="Message"
            disabled={busy}
            maxLength={12000}
            value={query}
            rows={3}
            onChange={(e) => set(e.target.value)}
            placeholder="Ask a question or describe a topic…"
          />
          <div className="row flex-wrap">
            <select aria-label="Skill" value={skill} onChange={(e) => choose(e.target.value)}>
              {["All skills", ...skills].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
            <small>{copied}</small>
            <button className="btn" disabled={busy || !query.trim()}>
              <Send size={16} /> Send
            </button>
          </div>
        </form>
      </section>
      <small>
        AI responses can contain errors. Practice feedback is not an official IELTS score.
      </small>
    </div>
  );
}
