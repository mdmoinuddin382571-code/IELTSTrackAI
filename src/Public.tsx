import Theme from "./Theme";
import { session } from "./store";
import Preview from "./Preview";
import AppImage from "./AppImage";
import { useState, useEffect, useRef } from "react";
import { Link } from "react-router";
import {
  ArrowRight,
  CirclePlay,
  Menu,
  Sparkles,
  Check,
  Mic,
  ChevronDown,
  BookOpen,
  PenLine,
  Headphones,
  CalendarCheck,
  ChartColumn,
  ClipboardList,
  MessageCircle,
  Target,
  Timer,
  X,
} from "lucide-react";
export const skills = ["Reading", "Writing", "Listening", "Speaking"];
export const icons = [BookOpen, PenLine, Headphones, Mic];
export const slugs = skills.map((x) => x.toLowerCase());
export function Logo() {
  return (
    <Link to="/" className="logo">
      <AppImage src="/symbol.svg" alt="" width="42" height="42" />
      <span>
        IELTS Track <b>AI</b>
      </span>
    </Link>
  );
}
export function Wave() {
  return (
    <span className="wave">
      {[6, 13, 21, 11, 25, 34, 18, 10, 22, 28, 16, 8, 16, 21, 10, 6].map((h, i) => (
        <i key={i} style={{ height: h, animationDelay: i * 0.09 + "s" }} />
      ))}
    </span>
  );
}
export function Photos() {
  return (
    <div className="photos">
      {[0, 1, 2, 3].map((i) => (
        <Link
          aria-label={"Explore " + skills[[2, 0, 1, 3][i]]}
          key={i}
          to={"/practice/" + slugs[[2, 0, 1, 3][i]]}
        >
          <AppImage src={`/student${i}.webp`} alt="" />
        </Link>
      ))}
      <Link to="/speaking" className="float sound">
        <Mic size={18} />
        <Wave />
      </Link>
      <Link to="/progress" className="float score">
        <b>7.5</b>
        <span>
          Target
          <br />
          Band
        </span>
      </Link>
      <Link to="/study-plan" className="float plan">
        <CalendarCheck />
        <span>
          Study Plan
          <small>
            <i />
          </small>
        </span>
      </Link>
      <svg
        className="doodle"
        viewBox="0 0 500 500"
        fill="none"
        stroke="white"
        strokeWidth="2.5"
        strokeLinecap="round"
      >
        <path d="M25 103l20 5m-13-29 20 16m1-30 9 19M205 333q1-20 15-21-14-3-15-22-2 19-15 22 13 1 15 21ZM181 349v-17m-8 9h16M452 316l7-17m4 26 15-12m-11 24 15-1" />
        <path
          stroke="#142D4E"
          strokeDasharray="4 6"
          strokeWidth="1.6"
          d="M-35 370q-42 35 1 35c26 0 2-44-6-10s35 50 82 31"
        />
        <path
          stroke="white"
          strokeLinejoin="round"
          d="M18 415l55-21-20 47-10-18-25-8 55-21-30 29-2 12 6-5"
        />
      </svg>
    </div>
  );
}
const descriptions = [
  "Understand complex texts",
  "Write with clarity",
  "Train your ear",
  "Speak with confidence",
];
const nav = ["Features", "Practice", "AI Tools", "Mock Tests", "How It Works", "FAQ"];
// Sections of the landing page. Every target exists, so no navigation or footer link is dead.
const anchors: Record<string, string> = {
  Features: "/#features",
  "AI Tools": "/#ai-tools",
  "How It Works": "/#how-it-works",
  FAQ: "/#faq",
};
const target = (label: string) => anchors[label] ?? "/" + slug(label);
const slug = (s: string) => s.toLowerCase().replaceAll(" ", "-");
const menus: Record<string, string[]> = {
  Practice: ["Practice", ...skills, "AI Speaking"],
  Resources: ["Resources", "Learning Library", "Vocabulary", "Grammar", "Study Plan", "Progress"],
};
export function Header() {
  const signedIn = !!session();
  const [open, set] = useState(false),
    [menu, select] = useState("");
  const header = useRef<HTMLElement>(null);
  const close = () => {
    set(false);
    select("");
  };
  useEffect(() => {
    const outside = (e: PointerEvent) => {
      if (!header.current?.contains(e.target as Node)) close();
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, []);
  return (
    <header
      ref={header}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          header.current
            ?.querySelector<HTMLButtonElement>(
              menu ? "nav button[aria-expanded=true]" : ".menu-toggle",
            )
            ?.focus();
          if (menu) select("");
          else close();
        }
      }}
      onBlur={(e) => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) close();
      }}
      onClick={(e) => {
        if ((e.target as Element).closest("a")) close();
      }}
    >
      <div className="wrap row">
        <Logo />
        <nav className={open ? "open" : ""} aria-label="Main navigation">
          {nav.map((n) =>
            menus[n] ? (
              <div key={n} className="navgroup">
                <button aria-expanded={menu === n} onClick={() => select(menu === n ? "" : n)}>
                  {n} <ChevronDown size={15} />
                </button>
                {menu === n && (
                  <div className="flyout">
                    {menus[n].map((item) => (
                      <Link
                        key={item}
                        to={"/" + (skills.includes(item) ? "practice/" : "") + slug(item)}
                      >
                        {item === n ? "All " + item.toLowerCase() : item}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <Link key={n} to={target(n)}>
                {n}
              </Link>
            ),
          )}
          {signedIn ? (
            <Link className="lg:hidden" to="/dashboard">
              Go to Dashboard
            </Link>
          ) : (
            <>
              <Link className="lg:hidden" to="/login">
                Log in
              </Link>
              <Link className="lg:hidden" to="/register">
                Create an account
              </Link>
            </>
          )}
        </nav>
        <div className="row actions">
          <Theme />
          {signedIn ? (
            <Link className="btn" to="/dashboard">
              Go to Dashboard <ArrowRight size={16} />
            </Link>
          ) : (
            <>
              <Link className="hidden lg:block" to="/login">
                Log in
              </Link>
              <Link className="btn" to="/register">
                Get Started <ArrowRight size={16} />
              </Link>
            </>
          )}
          <button
            className="lg:hidden menu-toggle"
            aria-label="Menu"
            aria-expanded={open}
            onClick={() => {
              select("");
              set(!open);
            }}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  );
}
function Landing() {
  const signedIn = !!session();
  return (
    <main className="intro">
      <div className="wrap cover">
        <div className="pitch">
          <div className="kicker">
            <Sparkles size={16} fill="currentColor" /> AI-powered IELTS preparation
          </div>
          <h1>
            Master IELTS with
            <br />
            <span>
              AI-Powered Practice.
              <svg viewBox="0 0 388 20" aria-hidden="true">
                <path d="M2 17Q123 -7 361 7Q397 11 383 16Q170 5 5 20Z" fill="#ffbf20" />
              </svg>
            </span>
          </h1>
          <p>
            Prepare for your IELTS exam with realistic practice tests, intelligent feedback,
            personalised learning and band score tracking.
          </p>
          <div className="introActions">
            <Link className="btn" to={signedIn ? "/dashboard" : "/register"}>
              {signedIn ? "Go to Dashboard" : "Start Practicing"} <ArrowRight size={19} />
            </Link>
            {!signedIn && (
              <Link className="btn light" to="/dashboard">
                <CirclePlay size={21} /> Explore as Guest
              </Link>
            )}
          </div>
          <div className="benefits">
            <span>
              <Check />
              Free to start
            </span>
            <span>
              <Check />
              No credit card required
            </span>
            <span>
              <Check />
              Guest access, no account needed
            </span>
          </div>
        </div>
        <div className="portrait">
          <div className="sky" />
          <div className="dotField" />
          <AppImage
            src="/study.webp"
            className="learner"
            alt="Student wearing headphones and taking notes at her laptop"
            width={1024}
            height={1024}
          />
          <svg aria-hidden="true" className="plane" viewBox="0 0 138 112" fill="none">
            <path
              d="M3 104Q43 112 55 76C63 43 26 49 33 68S85 62 96 33"
              stroke="#669aff"
              strokeDasharray="5 6"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <path d="M69 21 133 2 110 56 96 35 87 42 87 28Z" fill="#2468ef" />
            <path d="M87 28 133 2 96 35 87 42Z" fill="#94bbff" />
            <path d="m96 35-9 7 5-11 41-29Z" fill="#1447bb" />
          </svg>
          <svg
            aria-hidden="true"
            className="sunburst"
            viewBox="0 0 72 80"
            fill="none"
            stroke="#ffb713"
            strokeWidth="6"
            strokeLinecap="round"
          >
            <path d="M9 29 15 6M26 40 50 18M37 57 65 52" />
          </svg>
          <Link to="/study-plan" className="goalFloat">
            <span className="targetRing">8.0</span>
            <span>
              Target Band
              <svg
                aria-hidden="true"
                viewBox="0 0 85 22"
                stroke="#10ac83"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              >
                <path d="m2 19 15-9 13 5 14-9 12 5L79 2M72 2h7v7" />
              </svg>
            </span>
          </Link>
          <Link to="/speaking" className="micFloat">
            <span>
              <Mic size={23} />
            </span>
            <div>
              AI Speaking
              <Wave />
            </div>
          </Link>
        </div>
      </div>
    </main>
  );
}
function Sections() {
  const ai = [
    [MessageCircle, "AI Tutor", "Ask about grammar, vocabulary or strategy and get explanations in English or Bangla.", "/ai-tutor"],
    [PenLine, "Writing evaluation", "Submit Task 1 or Task 2 for criterion-by-criterion feedback and an unofficial band estimate.", "/practice/writing?evaluate=1"],
    [Mic, "AI Speaking examiner", "Answer follow-up questions aloud. Feedback covers vocabulary, grammar and coherence from your transcript. Pronunciation is not assessed.", "/speaking?examiner=1"],
    [Target, "Study plan", "Set a test date and a daily time budget; tasks favour your weaker skills.", "/study-plan"],
    [ChartColumn, "Progress analytics", "Accuracy by question type, recent attempts and score history in one place.", "/progress"],
    [ClipboardList, "Question generator", "Create short original drills on a topic, with an explained answer key.", "/ai-tutor?tool=questions"],
  ] as const;
  return (
    <>
      <section className="wrap featureBand" id="features" tabIndex={-1}>
        <label>WHAT YOU GET</label>
        <h2>Everything for the four IELTS skills</h2>
        <div className="featureGrid">
          {[
            ["Realistic exam screens", "Timed sections, question navigator, flagging and autosave, as on test day."],
            ["Original practice papers", "Reading passages of 2,000+ words and four-part Listening recordings with full answer review."],
            ["Honest scoring", "Raw scores convert to approximate bands. Everything is labelled an estimate, never an official result."],
            ["Practice as a guest", "Try the tools immediately. Create an account whenever you want to keep your progress."],
          ].map(([t, d]) => (
            <div className="panel" key={t}>
              <h3>{t}</h3>
              <p>{d}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="wrap featureBand" id="ai-tools" tabIndex={-1}>
        <label>AI TOOLS</label>
        <h2>Feedback that tells you what to fix</h2>
        <div className="aiGrid">
          {ai.map(([Icon, t, d, u]) => (
            <Link className="panel aiCard" key={t} to={u}>
              <Icon size={24} aria-hidden="true" />
              <h3>{t}</h3>
              <p>{d}</p>
              <strong>
                Open <ArrowRight size={15} />
              </strong>
            </Link>
          ))}
        </div>
        <small>AI feedback can be wrong. Scores are unofficial practice estimates.</small>
      </section>
      <section className="wrap mockBand" id="mock-tests" tabIndex={-1}>
        <div>
          <label>FULL MOCK TESTS</label>
          <h2>Sit the whole test, in order</h2>
          <p>
            One coordinated session: Listening, Reading, Writing, then Speaking. The clock runs on
            the server, answers save as you go, and every module has its own report.
          </p>
          <Link className="btn" to="/mock-tests">
            Open mock tests <ArrowRight size={17} />
          </Link>
        </div>
        <ul>
          {[
            ["Listening", "4 parts · 40 questions · 30 min"],
            ["Reading", "3 passages · 40 questions · 60 min"],
            ["Writing", "Task 1 and Task 2 · 60 min"],
            ["Speaking", "Parts 1–3 · 13 min"],
          ].map(([m, d]) => (
            <li key={m}>
              <Timer size={18} aria-hidden="true" />
              <b>{m}</b>
              <span>{d}</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
function SkillLinks() {
  return (
    <section className="wrap skillLinks">
      <div className="row">
        <h2>Practice by skill</h2>
        <Link to="/practice">
          View all practice <ArrowRight size={17} />
        </Link>
      </div>
      <div className="skillGrid">
        {skills.map((t, i) => (
          <Link key={t} className={"tone" + i} to={"/practice/" + slugs[i]}>
            <div>
              <h3>{t}</h3>
              <span>
                Practice <ArrowRight size={16} />
              </span>
            </div>
            <AppImage src={"/skill" + i + ".webp"} alt="" width={340} height={340} />
          </Link>
        ))}
      </div>
    </section>
  );
}
import { lessons } from "./lessons";
export { lessons };
export const info: Record<string, string> = {
  about:
    "IELTS Track AI is an independent practice platform for IELTS Academic and General Training learners. Revise Better. Score Higher.",
  privacy:
    "Signed-in learning activity is stored in Supabase. Tutor messages and submitted evaluations are sent to OpenRouter and its model providers. Browser speech services may process audio remotely. Avoid sensitive information. Demo progress stays in this browser.",
  terms:
    "Use original practice materials for personal learning. Do not share confidential information. Practice results do not guarantee examination outcomes.",
  "ai-disclaimer":
    "AI feedback can be inaccurate. Scores are unofficial practice estimates, not certification. Text transcripts cannot establish pronunciation.",
  contact:
    "For account recovery use the password reset link below. For official exam bookings or test-centre issues contact your test provider.",
};
export function Public({ page }: { page: string }) {
  const home = !page;
  useEffect(() => {
    if (!home || !location.hash) return;
    const el = document.getElementById(location.hash.slice(1));
    el?.scrollIntoView({
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
    el?.focus({ preventScroll: true });
  }, [home, location.hash]);
  return (
    <>
      <Header />
      {home && (
        <>
          <Landing />
          <SkillLinks />
          <Sections />
        </>
      )}
      <div className="wrap sections">
        {info[page] ? (
          <article>
            <h2>{page.replaceAll("-", " ")}</h2>
            <p>{info[page]}</p>
            <Link className="btn" to={page === "contact" ? "/forgot-password" : "/"}>
              {page === "contact" ? "Reset password" : "Home"}
            </Link>
          </article>
        ) : (
          <>
            {page === "features" && <Preview />}
            {page === "features" && (
              <>
                <label>EXPLORE THE PLATFORM</label>
                <h2>Four skills. One study space.</h2>
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
                  {skills.map((s, i) => (
                    <Link className={`panel tone${i}`} key={s} to={"/practice/" + slugs[i]}>
                      <AppImage
                        src={`/student${[1, 2, 0, 3][i]}.webp`}
                        alt=""
                        loading="lazy"
                        width={506}
                        height={506}
                      />
                      <h3>{s}</h3>
                      {descriptions[i]}
                      <strong>Explore {s} →</strong>
                    </Link>
                  ))}
                </div>
              </>
            )}
            {home && (
              <div id="sample" tabIndex={-1}>
                <Preview />
              </div>
            )}
            {(home || page === "how-it-works") && (
              <article id="how-it-works" tabIndex={-1}>
                <label>HOW IT WORKS</label>
                <h2>From your first step to test day</h2>
                <div className="grid sm:grid-cols-4 gap-5">
                  {[
                    "Create your account",
                    "Set your target band",
                    "Follow your daily plan",
                    "Practice and track progress",
                  ].map((x, i) => (
                    <Link key={x} to={["/register", "/onboarding", "/study-plan", "/progress"][i]}>
                      <h3>0{i + 1}.</h3>
                      {x} →
                    </Link>
                  ))}
                </div>
              </article>
            )}
            {(home || page === "features" || page === "ai-speaking") && (
              <div className="grid md:grid-cols-2 gap-5">
                {[
                  [
                    "Timed mini mocks",
                    "Work against the clock, submit your answers and review the evidence.",
                    "mock-tests",
                  ],
                  [
                    "AI Speaking Examiner",
                    "Speak into your microphone and respond to follow-up questions in English.",
                    "speaking",
                  ],
                  [
                    "Your study plan",
                    "Set a test date, choose a daily time budget and prioritise weaker skills.",
                    "study-plan",
                  ],
                  [
                    "Bilingual AI Tutor",
                    "Ask about grammar or your latest practice. বাংলায় ব্যাখ্যা চাইতে পারেন।",
                    "ai-tutor",
                  ],
                  [
                    "Progress tracking",
                    "Review practice accuracy, XP and recent attempts separately from mock results.",
                    "progress",
                  ],
                ].map(([t, d, u], i) => (
                  <Link className="panel" key={u} to={"/" + u}>
                    {i === 1 && <Wave />}
                    <h3>{t}</h3>
                    <p>{d}</p>
                    <strong>Explore →</strong>
                  </Link>
                ))}
              </div>
            )}
            {(home || page === "resources") && (
              <article>
                <label>LEARNING RESOURCES</label>
                <h2>Learn a little every day.</h2>
                {lessons.slice(0, home ? 4 : lessons.length).map(({ title: t, guide: d }, i) => (
                  <details key={t}>
                    <summary>
                      {t}
                      <ChevronDown />
                    </summary>
                    <p>{d}</p>
                    <Link to={"/learn/" + i}>Open lesson →</Link>
                  </details>
                ))}
                <br />
                <Link className="btn small mr-5" to="/learn">
                  Explore library <ArrowRight size={16} />
                </Link>
                <Link to="/vocabulary">Vocabulary →</Link>　<Link to="/grammar">Grammar →</Link>
              </article>
            )}
            {home && (
              <>
                <section id="faq" tabIndex={-1}>
                <h2>Frequently asked questions</h2>
                {[
                  ["Is IELTS Track AI official?", "No. It is independent preparation and never issues official scores. Practice material is original."],
                  ["Can I try it without an account?", "Yes. Choose Explore as Guest. Guest progress lasts until you refresh or close the tab. Create an account to keep it, and you can transfer your guest session when you sign up."],
                  ["How do I create an account?", "Register with a username and password, or use Continue with Google. A recovery email is optional and is confirmed with a code."],
                  ["How do the AI evaluations work?", "Writing and Speaking responses are assessed against the public IELTS criteria. Speaking is judged from your transcript, so pronunciation is not assessed. Results are estimates."],
                  ["How are band scores estimated?", "Listening and Reading raw scores convert to approximate bands. Writing bands come from AI feedback. None are official, and a full mock only gives an overall band when all four modules are assessed."],
                  ["What practice is available?", "Reading, Listening, Writing and Speaking practice, timed full mock tests, a study planner, vocabulary, grammar and a resource library."],
                  ["Is my progress saved?", "Signed-in progress is stored in your account. Guest progress is kept in memory only."],
                  ["Can I learn in Bangla?", "Yes. Selected lessons and AI explanations support Bangla. Exam prompts remain in English."],
                ].map(([q, a]) => (
                  <details key={q}>
                    <summary>
                      {q}
                      <ChevronDown />
                    </summary>
                    <p>{a}</p>
                  </details>
                ))}
                </section>
              </>
            )}
          </>
        )}
        <div className="center finalCta">
          <h2>{home ? "Your IELTS Journey Starts Here" : "Revise Better. Score Higher."}</h2>
          <div className="introActions">
            <Link className="btn" to={session() ? "/dashboard" : "/register"}>
              {session() ? "Go to Dashboard" : "Start Practicing"} <ArrowRight />
            </Link>
            {!session() && (
              <Link className="btn light" to="/dashboard">
                Explore as Guest
              </Link>
            )}
          </div>
        </div>
      </div>
      <footer>
        <div className="wrap">
          <Logo />
          <div className="flex flex-wrap gap-5 my-6">
            {["About", ...nav, "AI Speaking", "Privacy", "Terms", "AI Disclaimer", "Contact"].map(
              (x) => (
                <Link key={x} to={target(x)}>
                  {x}
                </Link>
              ),
            )}
          </div>
          Independent preparation platform. Not affiliated with or endorsed by IELTS, the British
          Council, IDP or Cambridge.
        </div>
      </footer>
    </>
  );
}
