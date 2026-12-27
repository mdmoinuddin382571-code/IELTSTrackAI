import { prepareAudio } from "./audioTracks";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { CheckCircle2, ArrowRight, Headphones, Mic, Clock3 } from "lucide-react";
import { api, useStudent } from "./store";
import "./exam.css";
export const durations = { Listening: 30, Reading: 60, Writing: 60, Speaking: 13 };
export const examLink = (id: string) => "/mock-tests/session/exam?id=" + encodeURIComponent(id);
export const run = (action: string, params: Record<string, unknown> = {}) =>
  api("exam", { ...params, action });
export default function ExamLobby() {
  const { s } = useStudent(),
    nav = useNavigate();
  const [academic, A] = useState(s.type !== "General Training"),
    [module, M] = useState(new URLSearchParams(location.search).get("module") || "Full"),
    [practice, P] = useState(
      module === "Listening" && new URLSearchParams(location.search).get("mode") === "practice",
    ),
    [busy, B] = useState(false),
    [starting,phase]=useState(false),
    [msg, E] = useState(""),
    [list, L] = useState<any[]>(),
    [ready, R] = useState(false),
    [mic, U] = useState(false),
    [typed, allowTyped] = useState(false),
    [audio, V] = useState(false);
  useEffect(() => {
    run("list")
      .then((d) => {
        L(d.list);
        if (d.issues.length) E(d.issues.join("; "));
      })
      .catch((e) => E(e.message));
  }, []);
  const active = list?.find((x) => !x.finished);
  const sound = module === "Full" || module === "Listening",
    voice = module === "Full" || module === "Speaking";
  return (
    <div className="examLobby">
      <h2>Examination centre</h2>
      <section className="panel">
        <div className="row flex-wrap">
          <h3>River series · Test 01</h3>
          <span className="examPill">Computer-delivered</span>
        </div>
        <p>
          Original IELTS-style material. One form per track. The full mock runs in the order below.
          Start each module when ready.
        </p>
        <div className="moduleStrip">
          {Object.entries(durations).map(([name, time]) => (
            <button key={name} aria-pressed={module === name} onClick={() => M(name)}>
              <b>{name}</b>
              <small>
                {name === "Writing" ? "2 tasks" : name === "Speaking" ? "3 parts" : "40 questions"}
              </small>
              <small>
                <Clock3 size={14} /> {time} min
              </small>
            </button>
          ))}
        </div>
        <div className="examSelect">
          <label>
            Test type
            <select
              value={academic ? "Academic" : "General Training"}
              onChange={(e) => A(e.target.value === "Academic")}
            >
              <option>Academic</option>
              <option>General Training</option>
            </select>
          </label>
          <label>
            Scope
            <select value={module} onChange={(e) => M(e.target.value)}>
              <option value="Full">Full mock · 4 modules</option>
              {Object.keys(durations).map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </label>
          <label>
            Mode
            <select
              value={practice ? "practice" : "timed"}
              onChange={(e) => P(e.target.value === "practice")}
            >
              <option value="timed">Realistic exam</option>
              <option value="practice">Learning practice</option>
            </select>
          </label>
        </div>
        <p>
          {practice
            ? "Untimed. Replay audio and review solutions after submission."
            : "Time continues if you leave. Only saved responses count at expiry. Audio plays once per track. No answers until the end."}
        </p>
        {sound && (
          <p>
            Four recordings · 10 questions each. Allow about 15 minutes for audio and use the
            remaining time to preview and review questions. Start each track in order.
          </p>
        )}
        {active ? (
          <Link className="btn" to={examLink(active.id)}>
            Resume {active.order.join(" · ")} <ArrowRight size={18} />
          </Link>
        ) : (
          <>
            {sound && (
              <div className="soundcheck">
                <Headphones size={18} /> Audio check
                <audio
                  aria-label="Test sound"
                  controls
                  src="/sound-check.mp3"
                  onPlaying={() => V(true)}
                  onError={() => E("Audio check unavailable.")}
                />
                {audio && <CheckCircle2 />}
              </div>
            )}
            {voice && (
              <button
                className="btn light"
                onClick={async () => {
                  try {
                    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                    stream.getTracks().forEach((t) => t.stop());
                    U(true);
                    E("");
                  } catch {
                    E(
                      "Microphone unavailable. Allow access in browser settings or use text practice.",
                    );
                  }
                }}
              >
                <Mic size={17} />
                {mic ? "Microphone available" : "Check microphone"}
              </button>
            )}
            {voice && !practice && (
              <label>
                <input
                  type="checkbox"
                  checked={typed}
                  onChange={(e) => allowTyped(e.target.checked)}
                />
                Use typed Speaking responses instead of a microphone
              </label>
            )}
            <label>
              <input type="checkbox" checked={ready} onChange={(e) => R(e.target.checked)} />I am
              ready to begin and understand the rules.
            </label>
            <button
              className="btn mt-3"
              disabled={
                !list ||
                busy ||
                !ready ||
                (!practice && ((sound && !audio) || (voice && !mic && !typed)))
              }
              onClick={async () => {
                B(true);
                try {
                  E("");
                  if (sound) await prepareAudio();
                  phase(true);const row = await run("start", { academic, module, practice });
                  nav(examLink(row.id));
                } catch (e: any) {
                  E(e.message);phase(false);
                  B(false);
                }
              }}
            >
              {busy
                ? sound&&!starting
                  ? "Checking recordings…"
                  : "Starting…"
                : practice
                  ? "Start practice"
                  : "Start exam"}{" "}
              <ArrowRight size={17} />
            </button>
          </>
        )}
        {msg && (
          <p role="alert">
            {msg}{" "}
            <button disabled={busy}
              onClick={() => {
                E("");B(true);
                run("list")
                  .then((d) => L(d.list))
                  .catch((e) => E(e.message)).finally(()=>B(false));
              }}
            >
              Retry
            </button>
          </p>
        )}
      </section>
      {list?.some((x) => x.finished) && (
        <section className="panel">
          <h3>Recent examinations</h3>
          {list
            .filter((x) => x.finished)
            .map((row) => (
              <Link
                className="row flex-wrap py-3 border-b border-slate-100"
                key={row.id}
                to={examLink(row.id)}
              >
                <div>
                  {row.incomplete ? "Incomplete · " : ""}
                  {row.academic ? "Academic" : "General Training"} ·{" "}
                  {row.practice ? "Practice" : "Timed"} ·{" "}
                  {new Date(row.created_at).toLocaleDateString()}
                  <small className="block">
                    {row.results
                      .map(
                        (r: any) =>
                          r.module +
                          (r.score != null ? ` ${r.score}/40` : r.band ? ` ${r.band}` : ""),
                      )
                      .join(" · ")}
                  </small>
                </div>
                Review →
              </Link>
            ))}
        </section>
      )}
    </div>
  );
}
