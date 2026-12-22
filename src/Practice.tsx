import ExamLobby from "./ExamLobby";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { api, useStudent } from "./store";
import { skills, slugs, Wave, Logo } from "./Public";
import { cue, passages, topics, writing } from "./data";
function speak(text: string) {
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "en-GB";
  speechSynthesis.speak(u);
}
export default function Practice({ path }: { path: string }) {
  const { s, save, demo, bn, mockTitles } = useStudent(),
    nav = useNavigate();
  const [page, skill, id] = path.split("/"),
    i = slugs.indexOf(skill),
    n = Number(id),
    key = "draft:" + path,
    answers: string[] = s[key] || [];
  const [query, Q] = useState(""),
    [error, E] = useState(""),
    [busy, B] = useState(false),
    [mock, M] = useState<any>(),
    [left, L] = useState(0),
    [hint, H] = useState(false),
    [flag, F] = useState<number[]>([]),
    [index, I] = useState(0),
    [status, T] = useState(""),
    [consent, C] = useState(false),
    [part, P] = useState(1),
    [topic, U] = useState("home");
  const asking = useRef(false);
  const started = useRef(false),
    recognition = useRef<any>(null),
    queue = useRef(Promise.resolve()),
    running = useRef(false);
  const finish = (r: any) => {
    save({ results: [r, ...(s.results || [])], [key]: [], resume: "" });
    nav("/results/" + r.date);
  };
  const action = (op: string, value?: string[]) => {
    queue.current = queue.current.then(async () => {
      try {
        const data = await api(op, value, +skill);
        if (data.result) {
          running.current = false;
          finish(data.result);
        } else if (op === "start") {
          M(data);
          running.current = true;
        }
        E("");
      } catch (e: any) {
        E(e.message);
      }
    });
  };
  useEffect(() => {
    if (path.includes("/session/") && !started.current) {
      started.current = true;
      action("start");
    }
    return () => {
      window.speechSynthesis?.cancel();
      recognition.current?.abort();
    };
  }, []);
  useEffect(() => {
    if (!mock) return;
    const deadline = Date.now() + mock.end - mock.now;
    const tick = () => {
      const sec = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      L(sec);
      if (sec === 0 && running.current) {
        running.current = false;
        action("finish");
      }
    };
    tick();
    const timer = setInterval(tick, 500);
    return () => clearInterval(timer);
  }, [mock?.end]);
  const warning = (
    <p role="alert" className="text-red-700">
      {error}
    </p>
  );
  if (page === "mock-tests") {
    if (path.includes("/session/"))
      return !mock ? (
        <article>
          <Logo />
          {error || "Starting timer…"} <button onClick={() => location.reload()}>Reload</button>
        </article>
      ) : (
        <>
          <div className="row flex-wrap">
            <Logo />
            <b>
              Mini mock · {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
            </b>
            <button
              className="btn"
              onClick={() => confirm("Submit your answers?") && action("finish")}
            >
              Finish
            </button>
          </div>
          {warning}
          <div className="split">
            <section>
              <h3>{mock.title}</h3>
              {mock.text}
            </section>
            <section>
              Write ONE WORD from the passage.
              <p>
                {index + 1}. {mock.questions[index]}
              </p>
              <input
                aria-label="Answer"
                maxLength={100}
                value={mock.answers[index]}
                onChange={(e) => {
                  const a = [...mock.answers];
                  a[index] = e.target.value;
                  M({ ...mock, answers: a });
                  action("answer", a);
                }}
              />
              <button
                onClick={() =>
                  F(flag.includes(index) ? flag.filter((x) => x !== index) : [...flag, index])
                }
              >
                {flag.includes(index) ? "Unflag" : "Flag for review"}
              </button>
            </section>
          </div>
          {mock.questions.map((_: string, j: number) => (
            <button
              key={j}
              className={"btn mr-2 " + (index === j ? "" : "light")}
              onClick={() => I(j)}
            >
              {j + 1} {mock.answers[j] ? "Answered" : ""} {flag.includes(j) ? "Flagged" : ""}
            </button>
          ))}
          {error && <button onClick={() => location.reload()}>Reconnect</button>}
        </>
      );
    return (
      <>
        <ExamLobby />
        <h3>Mini mock tests</h3>
        <p>
          Reading · 3 short answers · 5 minutes per test. No pausing or hints. Your timer continues
          if you leave. Opening another test resumes an active attempt. Desktop recommended.
        </p>
        {demo ? (
          <Link to="/login">Sign in for server-timed tests →</Link>
        ) : (
          ((mockTitles || []) as string[]).map((x, j) => (
            <Link key={x} className="panel row" to={`/mock-tests/${j}/session/current`}>
              <h3>{x}</h3>Start test →
            </Link>
          ))
        )}
      </>
    );
  }
  const voice = page === "speaking" || skill === "speaking",
    chat = voice || page === "ai-tutor";
  const messages: string[] = s[path] || [];
  async function ask(type: string, text: string, done: (a: string) => void) {
    if (asking.current) return;
    asking.current = true;
    E("");
    B(true);
    try {
      const r = await api("ai", text, type);
      done(r.text);
    } catch (e: any) {
      E(e.message);
    } finally {
      asking.current = false;
      B(false);
    }
  }
  if (chat) {
    const list = part === 2 ? cue : topics;
    const send = () => {
      const history = [...messages, query];
      ask(
        voice ? "examiner" : "tutor",
        `${voice ? "" : s.language}\n${history.join("\n").slice(-15000)}`,
        (a) => {
          save({ [path]: [...history, a] });
          Q("");
          if (voice && window.speechSynthesis) speak(a);
        },
      );
    };
    return (
      <>
        <h2>{voice ? "Speaking examiner" : "AI Tutor"}</h2>
        {voice && (
          <Link className="panel mb-5" to="/mock-tests?module=Speaking">
            Full Speaking test · 3 parts · 13 minutes →
          </Link>
        )}
        {demo && (
          <p>
            AI requires a live account. <Link to="/login">Sign in →</Link>
          </p>
        )}
        <div className="panel">
          {voice && (
            <>
              <Wave />
              <p>English · {status || "Ready"} · Pronunciation not assessed</p>
              {!messages.length && (
                <>
                  <select
                    aria-label="Part"
                    value={part}
                    onChange={(e) => {
                      P(+e.target.value);
                      U(+e.target.value === 2 ? cue[0] : topics[0]);
                    }}
                  >
                    {[1, 2, 3].map((x) => (
                      <option key={x} value={x}>
                        Part {x}
                      </option>
                    ))}
                  </select>
                  <select aria-label="Topic" value={topic} onChange={(e) => U(e.target.value)}>
                    {list.map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                  <button
                    className="btn"
                    onClick={() => {
                      const q =
                        part === 1
                          ? `Can you tell me about your ${topic}?`
                          : part === 2
                            ? `Describe ${topic}. Explain when, where and why it was important to you.`
                            : `How has the role of ${topic} in society changed over time?`;
                      save({ [path]: [q] });
                      if (window.speechSynthesis) speak(q);
                    }}
                  >
                    Start practice
                  </button>
                </>
              )}
            </>
          )}
          {messages.map((m, j) => (
            <p
              className={
                "whitespace-pre-wrap p-4 rounded-xl " +
                (j % 2 === Number(voice) ? "bg-blue-50" : "bg-stone-50")
              }
              key={j}
            >
              {m}
            </p>
          ))}
          {(!voice || messages.length > 0) && (
            <>
              {voice && (
                <>
                  <label>
                    <input
                      type="checkbox"
                      checked={consent}
                      onChange={(e) => C(e.target.checked)}
                    />
                    Allow browser speech recognition. Audio may be processed remotely. Only text is
                    saved here.
                  </label>
                  <button
                    className="btn light"
                    disabled={!consent}
                    onClick={() => {
                      if (status) {
                        recognition.current?.stop();
                        return;
                      }
                      const R =
                        (window as any).SpeechRecognition ||
                        (window as any).webkitSpeechRecognition;
                      if (!R) return E("Speech unavailable. Try Chrome or type a response.");
                      const r = (recognition.current = new R());
                      r.lang = "en-GB";
                      r.continuous = true;
                      r.onresult = (e: any) =>
                        Q(Array.from(e.results, (x: any) => x[0].transcript).join(" "));
                      r.onerror = (e: any) =>
                        E("Microphone: " + e.error + ". Check permissions or type below.");
                      r.onend = () => T("");
                      T("Listening");
                      r.start();
                    }}
                  >
                    {status ? "Stop listening" : "Use microphone"}
                  </button>{" "}
                  <button
                    disabled={!window.speechSynthesis}
                    onClick={() => speak(messages.at(-1)!)}
                  >
                    Repeat question
                  </button>
                </>
              )}
              <textarea
                aria-label="Message"
                placeholder={voice ? "Transcript or typed fallback" : "Ask in English or বাংলা…"}
                value={query}
                onChange={(e) => Q(e.target.value)}
              />
              <div className="flex flex-wrap gap-4">
                <button disabled={busy || !query.trim() || demo} className="btn" onClick={send}>
                  {busy ? "Processing…" : "Send"}
                </button>
                {voice && messages.length > 2 && (
                  <button
                    disabled={busy}
                    onClick={() =>
                      ask("speaking", messages.join("\n"), (feedback) =>
                        finish({
                          date: Date.now(),
                          mode: "Practice",
                          skill: "Speaking",
                          title: "Speaking conversation",
                          text: messages.join("\n"),
                          feedback,
                        }),
                      )
                    }
                  >
                    End & assess
                  </button>
                )}
                <button
                  onClick={() => {
                    if (confirm("Clear this conversation?")) save({ [path]: [] });
                  }}
                >
                  Clear conversation
                </button>
              </div>
            </>
          )}
          {warning}
        </div>
      </>
    );
  }
  const items = [
    ...passages.map(([title], j) => ({ title, skill: j < 3 ? 0 : 2, id: j % 3 })),
    ...writing
      .map((title, j) => ({ title, skill: 1, id: j }))
      .filter((x) => x.id >= 10 || (s.type === "Academic" ? x.id < 5 : x.id >= 5)),
    { title: "Voice conversation · Parts 1–3", skill: 3, id: 0 },
  ].filter((x) => (i < 0 || x.skill === i) && x.title.toLowerCase().includes(query.toLowerCase()));
  if (!id || !Number.isInteger(n) || n < 0 || i < 0 || n >= (i === 1 ? writing.length : 3))
    return (
      <>
        <h2>{skills[i] || "All skills"} practice</h2>
        <Link className="panel row mb-5" to={"/mock-tests?module=" + (skills[i] || "Full")}>
          <div>
            <h3>{skills[i] ? `Full ${skills[i]} test` : "Full IELTS mock examination"}</h3>
            {i === 1
              ? "2 tasks · 60 minutes"
              : i === 0
                ? "40 questions · 60 minutes"
                : i === 2
                  ? "40 questions · 30 minutes"
                  : "Listening · Reading · Writing · Speaking"}
          </div>
          <span className="btn">Open test →</span>
        </Link>
        <h3>Short practice sessions</h3>
        <div className="flex flex-wrap gap-3 mb-4">
          {["All", ...skills].map((x, j) => (
            <Link
              className={"btn small " + (i === j - 1 ? "" : "light")}
              key={x}
              to={j ? "/practice/" + slugs[j - 1] : "/practice"}
            >
              {x}
            </Link>
          ))}
        </div>
        <input
          type="search"
          placeholder="Search topics"
          value={query}
          onChange={(e) => Q(e.target.value)}
        />
        <div className="cards">
          {!items.length && "No matching exercises."}
          {items.map((x) => (
            <Link
              className={`panel tone${x.skill}`}
              key={x.title}
              to={x.skill === 3 ? "/speaking" : `/practice/${slugs[x.skill]}/${x.id}`}
            >
              <label>
                {skills[x.skill]} ·{" "}
                {x.skill === 1
                  ? x.id < 10
                    ? "Task 1 · 20 min"
                    : "Task 2 · 40 min"
                  : x.skill === 3
                    ? "Self-paced"
                    : "3 questions · 5 min"}
              </label>
              <h3>{x.title.split("\n")[0]}</h3>Start practice →
            </Link>
          ))}
        </div>
      </>
    );
  const write = i === 1,
    listen = i === 2;
  const [title, text, ...pairs] = write
    ? ([`Writing Task ${n < 10 ? 1 : 2}`, writing[n]] as [string, string])
    : passages[n + (listen ? 3 : 0)];
  const questions = write
      ? [`Write at least ${n < 10 ? 150 : 250} words.`]
      : pairs.map((x) => x[0]),
    keys = pairs.map((x) => x[1]);
  function submit(ai = false) {
    if (!confirm("Submit for review?")) return;
    const r = {
      title,
      text,
      questions,
      keys,
      answers,
      skill: skills[i],
      mode: "Practice",
      date: Date.now(),
      score: write
        ? null
        : keys.filter((k, j) => k.toLowerCase() === answers[j]?.trim().toLowerCase()).length,
    };
    if (ai)
      ask("writing", s.language + "\n" + text + "\n" + answers[0], (feedback) =>
        finish({ ...r, feedback }),
      );
    else finish(r);
  }
  return (
    <>
      <h2>{title}</h2>Practice · Self-paced · Draft autosave
      <div className="split">
        <section>
          {listen ? (
            <>
              <p>Browser narration · original script</p>
              {window.speechSynthesis ? (
                <>
                  <button className="btn" onClick={() => speak(text)}>
                    Play / replay
                  </button>{" "}
                  <button
                    onClick={() =>
                      speechSynthesis.paused ? speechSynthesis.resume() : speechSynthesis.pause()
                    }
                  >
                    Pause / resume
                  </button>
                </>
              ) : (
                "Speech playback unavailable in this browser."
              )}
            </>
          ) : (
            <p className="whitespace-pre-line">{text}</p>
          )}
          <button onClick={() => H(!hint)}>Toggle hint</button>
          {hint && (
            <p>
              {bn
                ? "মূল শব্দ খুঁজুন এবং উত্তরের বানান যাচাই করুন।"
                : write
                  ? "Organise your ideas before drafting. Give a clear overview or position."
                  : "Predict the word type and check spelling."}
            </p>
          )}
          <label>
            Private notes
            <textarea value={s.notes || ""} onChange={(e) => save({ notes: e.target.value })} />
          </label>
          <button onClick={() => save({ ["mark:" + path]: !s["mark:" + path] })}>
            {s["mark:" + path] ? "Remove bookmark" : "Bookmark"}
          </button>
        </section>
        <section>
          {!write && "Use ONE WORD from the material."}
          {questions.map((q, j) => {
            const Field = write ? "textarea" : "input";
            return (
              <label key={q}>
                {q}
                <Field
                  value={answers[j] || ""}
                  onChange={(e) => {
                    const a = [...answers];
                    a[j] = e.target.value;
                    save({ [key]: a, resume: path });
                  }}
                />
              </label>
            );
          })}
          {write && <p>{answers[0]?.trim().split(/\s+/).filter(Boolean).length || 0} words</p>}
          <button disabled={busy} className="btn" onClick={() => submit()}>
            Submit
          </button>{" "}
          {write && (
            <button disabled={busy || !answers[0] || demo} onClick={() => submit(true)}>
              {busy ? "Assessing…" : "Submit for AI assessment"}
            </button>
          )}
          {warning}
        </section>
      </div>
    </>
  );
}
