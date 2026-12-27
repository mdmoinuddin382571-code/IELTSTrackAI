import InlineAnswer from "./InlineAnswer";
import Discovery from "./Discovery";
import AudioBar from "./AudioBar";
import WritingStudio from "./WritingStudio";
import { bank } from "./writingBank";
import Drills from "./Drills";
import ExamLobby from "./ExamLobby";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { api, useStudent, ServiceError } from "./store";
import { skills, slugs, Wave, Logo } from "./Public";
import { cue, cuePrompt, passages, topics, writing } from "./data";
function speak(text: string) {
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "en-GB";
  speechSynthesis.speak(u);
}
export default function Practice({ path }: { path: string }) {
  const { s, save, bn, mockTitles } = useStudent(),
    nav = useNavigate();
  const [page, skill, id] = path.split("/"),
    i = slugs.indexOf(skill),
    n = Number(id),
    key = "draft:" + path,
    answers: string[] = s[key] || [];
  const params = new URLSearchParams(location.search);
  const selectedCue = cue[Number(new URLSearchParams(location.search).get("cue") ?? -1)];
  const voiceDraft="pending:"+path;
  const [query, Q] = useState<string>(s[voiceDraft]||""),
    [error, E] = useState(""),
    [busy, B] = useState(false),
    [mock, M] = useState<any>(),
    [left, L] = useState(0),
    [hint, H] = useState(false),
    [flag, F] = useState<number[]>([]),
    [index, I] = useState(0),
    [status, T] = useState(""),
    [consent, C] = useState(false),
    [part, P] = useState(selectedCue ? 2 : params.get("part") === "3" ? 3 : 1),
    [topic, U] = useState(selectedCue || params.get("subject") || "home");
  const [cueEnd, setCueEnd] = useState(0),
    [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (!cueEnd) return;
    const tick = () => {
      const left = Math.max(0, Math.ceil((cueEnd - Date.now()) / 1000));
      setSeconds(left);
      if (!left) setCueEnd(0);
    };
    tick();
    const timer = setInterval(tick, 250);
    return () => clearInterval(timer);
  }, [cueEnd]);
  const asking = useRef(false);
  const [failedTask,setFailedTask]=useState('');
  const [retryable,canRetry]=useState(false);
  const started = useRef(false),
    recognition = useRef<any>(null),
    queue = useRef(Promise.resolve()),
    running = useRef(false);
  const finish = (r: any) => {
    save({
      ["timer:" + path]: 0,
      results: [r, ...(s.results || [])],
      [key]: [],
      resume: "",
      ...(r.skill === "Speaking" ? { [path]: [],[voiceDraft]:"" } : {}),
    });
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
                {index + 1}.{" "}
                <InlineAnswer
                  id={`mini-${index + 1}`}
                  label="Answer"
                  prompt={mock.questions[index]}
                  value={mock.answers[index] || ""}
                  write={(value) => {
                    const a = [...mock.answers];
                    a[index] = value;
                    M({ ...mock, answers: a });
                    action("answer", a);
                  }}
                />
              </p>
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
        <h3>Reading warm-ups · 3 questions each</h3>
        <p>
          Reading · 3 short answers · 5 minutes per test. No pausing or hints. Your timer continues
          if you leave. Opening another test resumes an active attempt. Desktop recommended.
        </p>
        {((mockTitles || []) as string[]).map((x, j) => (
          <Link key={x} className="panel row" to={`/mock-tests/${j}/session/current`}>
            <h3>{x}</h3>Start test →
          </Link>
        ))}
      </>
    );
  }
  const voice = page === "speaking" || skill === "speaking",
    chat = voice || page === "ai-tutor";
  const messages: string[] = s[path] || [];
  async function ask(type: string, text: string, done: (a: string) => void) {
    if (asking.current) return;
    if(type==="examiner"||type==="speaking")save({[voiceDraft]:query});
    asking.current = true;setFailedTask("");
    E("");
    B(true);
    try {
      const r = await api("ai", text, type);
      done(r.text);
    } catch (e: any) {
      setFailedTask(type);canRetry(!(e instanceof ServiceError)||e.retryable);E(e.message);
    } finally {
      asking.current = false;
      B(false);
    }
  }
  if (
    (voice || (i >= 0 && !id)) &&
    !params.has("drills") &&
    !params.has("cue") &&
    !params.has("examiner") &&
    !params.has("evaluate")
  )
    return <Discovery module={voice ? 3 : i} />;
  if (chat) {
    const list = part === 2 ? cue : [...new Set([...topics, topic])];
    const transcript=(lines:string[])=>lines.map((line,i)=>`${i%2?'Candidate':'Examiner'}: ${line}`).join('\n').slice(-15000);
    const assess=()=>{const lines=query.trim()?[...messages,query.trim()]:messages;ask('speaking',transcript(lines),(feedback)=>finish({date:Date.now(),mode:'Practice',skill:'Speaking',title:'Speaking conversation',text:lines.join('\n'),feedback}))};
    const send = () => {
      const history = [...messages, query];
      ask(
        voice ? "examiner" : "tutor",
        voice?`Part ${part}. ${transcript(history)}`:`${s.language}\n${history.join("\n").slice(-15000)}`,
        (a) => {
          save({ [path]: [...history, a],[voiceDraft]:"" });
          Q("");
          if (voice && window.speechSynthesis) speak(a);
        },
      );
    };
    return (
      <>
        <h2>{voice ? "Speaking suite" : "AI Tutor"}</h2>
        {voice && (
          <Link className="panel mb-5" to="/mock-tests?module=Speaking">
            Full Speaking test · 3 parts · 13 minutes →
          </Link>
        )}
        <div className="panel">
          {voice && (
            <>
              <h3>Speaking examiner</h3>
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
                  {part === 2 && (
                    <div className="answerNote">
                      <strong>Prepare for 1 minute · Speak for 1–2 minutes</strong>
                      <p>{cuePrompt(topic)}</p>
                    </div>
                  )}
                  <button
                    className="btn"
                    onClick={() => {
                      const q =
                        part === 1
                          ? `Can you tell me about your ${topic}?`
                          : part === 2
                            ? cuePrompt(topic)
                            : `How has the role of ${topic} in society changed over time?`;
                      if (part === 2) setCueEnd(Date.now() + 180000);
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
          {voice && messages[0]?.startsWith("Describe ") && (
            <div className="savePrompt">
              <span>
                {seconds > 120
                  ? `Preparation · ${seconds - 120}s`
                  : seconds
                    ? `Speaking · ${seconds}s`
                    : "Part 2 · 1 minute to prepare, 2 minutes to speak"}
              </span>
              <button onClick={() => setCueEnd(Date.now() + 180000)}>Restart timer</button>
            </div>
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
                      disabled={busy||!!status} checked={consent}
                      onChange={(e) => C(e.target.checked)}
                    />
                    Allow browser speech recognition. Audio may be processed remotely. Only text is
                    saved here.
                  </label>
                  <button
                    className="btn light"
                    disabled={busy||(!consent&&!status)}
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
                      E("");const prefix=query.trim();r.lang = "en-GB";
                      r.continuous = true;
                      r.onresult = (e: any) =>
                        Q([prefix,...Array.from(e.results,(x:any)=>x[0].transcript)].join(" ").trim());
                      r.onerror = (e: any) =>
                        E("Microphone: " + e.error + ". Check permissions or type below.");
                      r.onend = () => T("");
                      T("Listening");
                      try{r.start()}catch{T("");E("Could not start speech recognition. Check microphone permissions or type below.")}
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
                aria-label="Message" disabled={busy||!!status}
                maxLength={14000} placeholder={voice ? "Transcript or typed fallback" : "Ask in English or বাংলা…"}
                value={query}
                onChange={(e) => Q(e.target.value)}
              />
              <div className="flex flex-wrap gap-4">
                <button disabled={busy || !!status || !query.trim()} className="btn" onClick={send}>
                  {busy ? "Processing…" : failedTask==="examiner"&&retryable?"Retry follow-up":"Send"}
                </button>
                {voice&&(messages.length>2||query.trim())&&<button disabled={busy||!!status} onClick={assess}>{failedTask==='speaking'&&retryable?'Retry assessment':'End & assess'}</button>}
                {voice&&failedTask==='examiner'&&query.trim()&&<button disabled={busy||!!status} onClick={()=>{const fallback=part===3?'What might be the consequences of that change for future generations?':part===2?'Why was this experience significant to you?':'Could you give a specific example and explain why it matters to you?';save({[voiceDraft]:"",[path]:[...messages,query,'Practice prompt (not AI): '+fallback]});Q('');E('');setFailedTask('')}}>Keep answer & use a practice prompt</button>}
                <button disabled={busy||!!status}
                  onClick={() => {
                    if (confirm("Clear this conversation?")){save({ [path]: [],[voiceDraft]:"" });Q("");E("");setFailedTask("")}
                  }}
                >
                  Clear conversation
                </button>
              </div>
            </>
          )}
          {warning}
        </div>
        {voice && !messages.length && (
          <Drills
            skill={3}
            choose={(topic) => {
              P(2);
              U(topic);
              document.querySelector<HTMLSelectElement>('select[aria-label="Topic"]')?.focus();
            }}
          />
        )}
      </>
    );
  }
  if (!id || !Number.isInteger(n) || n < 0 || i < 0 || n >= (i === 1 ? writing.length : 3))
    return (
      <>
        {i === 1 && new URLSearchParams(location.search).has("evaluate") ? (
          <>
            <h2>Writing evaluator</h2>
            <p>
              Choose the task you answered, paste your draft and select “Submit for AI assessment”.
              Estimates are for practice only.
            </p>
          </>
        ) : (
          <h2>{skills[i] ? `${skills[i]} suite` : "All skills practice"}</h2>
        )}
        <Link className="panel row mb-5" to={"/mock-tests?module=" + (skills[i] || "Full")}>
          <div>
            <h3>{skills[i] ? `Full ${skills[i]} test` : "Full IELTS mock examination"}</h3>
            {i === 1
              ? "2 tasks · 60 minutes"
              : i === 0
                ? "40 questions · 60 minutes"
                : i === 2
                  ? "4 parts · 10 questions each · 30 minutes"
                  : "Listening · Reading · Writing · Speaking"}
          </div>
          <span className="btn">Open test →</span>
        </Link>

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
        <Drills skill={i} />
      </>
    );
  const write = i === 1,
    listen = i === 2;
  const [title, text, ...pairs] = write
    ? ([`Writing Task ${bank[n].task} · ${bank[n].title}`, writing[n]] as [string, string])
    : passages[n + (listen ? 3 : 0)];
  const questions = write
      ? [`Write at least ${bank[n].task === 1 ? 150 : 250} words.`]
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
      ...(write ? { writingId: n } : {}),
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
  if (write) return <WritingStudio id={n} submit={submit} busy={busy} error={error} />;
  return (
    <>
      <h2>{title}</h2>Practice · Self-paced · Draft autosave
      <div className="split">
        <section>
          {listen ? (
            <>
              <p>Listening warm-up · Synthetic narration</p>
              <AudioBar src={"/topics/" + n + ".mp3"} />
              <p>Review the transcript after submission.</p>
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
          <h3>{listen ? "Complete the notes below." : "Complete the sentences below."}</h3>
          <p>
            {listen
              ? "Write ONE WORD ONLY for each answer."
              : "Choose ONE WORD ONLY from the passage for each answer."}
          </p>
          {questions.map((q, j) => (
            <p key={j}>
              {j + 1}.{" "}
              <InlineAnswer
                id={`drill-${i}-${n}-${j + 1}`}
                prompt={q}
                label={`Answer ${j + 1}`}
                value={answers[j] || ""}
                write={(v) => {
                  const a = [...answers];
                  a[j] = v;
                  save({ [key]: a, resume: path });
                }}
              />
            </p>
          ))}
          <button disabled={busy} className="btn" onClick={() => submit()}>
            Submit
          </button>
          {warning}
        </section>
      </div>
    </>
  );
}
