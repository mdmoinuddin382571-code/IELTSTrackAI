import Preview from "./Preview";
import AppImage from "./AppImage";
import { useState } from "react";
import { Link } from "react-router";
import {
  ArrowRight,
  Play,
  Menu,
  Sparkles,
  Check,
  Mic,
  ChevronDown,
  BookOpen,
  PenLine,
  Headphones,
  CalendarCheck,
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
const nav = ["Features", "Practice", "Mock Tests", "AI Speaking", "Resources", "How It Works"];
const slug = (s: string) => s.toLowerCase().replaceAll(" ", "-");
export function Header() {
  const [open, set] = useState(false);
  return (
    <header>
      <div className="wrap row">
        <Logo />
        <nav className={open ? "open" : ""} onClick={() => set(false)}>
          {nav.map((n) => (
            <Link key={n} to={"/" + slug(n)}>
              {n}
            </Link>
          ))}
          <Link className="lg:hidden" to="/login">
            Log in
          </Link>
        </nav>
        <div className="row actions">
          <Link className="hidden lg:block" to="/login">
            Log in
          </Link>
          <Link className="btn" to="/register">
            Get Started Free
          </Link>
          <button
            aria-label="Menu"
            aria-expanded={open}
            className="lg:hidden"
            onClick={() => set(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  );
}
const descriptions = [
  "Understand complex texts",
  "Write with clarity",
  "Train your ear",
  "Speak with confidence",
];
function Strip() {
  return (
    <div className="strip">
      <div className="wrap">
        {skills.map((s, i) => {
          const Icon = icons[i];
          return (
            <Link key={s} to={"/practice/" + slugs[i]}>
              <span className={"art a" + i}>
                <Icon size={36} strokeWidth={1.8} />
                <svg className="glints" viewBox="0 0 64 64" aria-hidden="true" fill="currentColor">
                  <path d="M52 0q1 8 8 9-7 1-8 9-1-8-8-9 7-1 8-9M8 42q1 5 6 6-5 1-6 6-1-5-6-6 5-1 6-6" />
                </svg>
              </span>
              <div>
                <h3>{s}</h3>
                {descriptions[i]}
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
export const lessons = [
  [
    "Skimming for purpose",
    "Read the title, opening and final sentences first. Is the author comparing approaches or arguing for a change? Summarise the purpose in one sentence.",
    "প্রথম ও শেষ বাক্য পড়ে লেখকের উদ্দেশ্য বোঝার চেষ্টা করুন।",
  ],
  [
    "Finding evidence",
    "Scan for names and dates, then read the surrounding sentences. “Demand doubled” means it rose by 100%, not 200%.",
    "নাম ও তারিখ খুঁজে আশেপাশের বাক্য পড়ুন।",
  ],
  [
    "Not given or false?",
    "False requires a contradiction. If the text says a shop opens at nine but gives no closing time, a claim about closing time is Not Given.",
    "তথ্য না থাকলে Not Given, বিপরীত হলে False।",
  ],
  [
    "Task 1 overview",
    "Group similar trends before describing numbers. Example: Overall, both cities grew, but growth was faster in Leeds.",
    "সংখ্যা লেখার আগে প্রধান প্রবণতাগুলি তুলে ধরুন।",
  ],
  [
    "Planning an argument",
    "Choose your position and list two reasons. Support each with a specific example rather than repeating your claim.",
    "নিজের মতামতের পক্ষে দুটি কারণ ও উদাহরণ দিন।",
  ],
  [
    "Listening for changes",
    "Listen past the first possible answer. “Tuesday would work — actually, make that Thursday” confirms Thursday.",
    "প্রথম উত্তরটি বদলে যেতে পারে। শেষ পর্যন্ত শুনুন।",
  ],
  [
    "Predicting an answer",
    "Look at the gap. After “paid £” expect a number. After “travelled by” listen for transport.",
    "শূন্যস্থান দেখে কী ধরনের শব্দ দরকার অনুমান করুন।",
  ],
  [
    "Developing answers",
    "Give a direct answer, a reason and a detail. “I cycle because the bus is slow. It saves ten minutes each way.”",
    "উত্তরের সাথে কারণ ও বিস্তারিত তথ্য দিন।",
  ],
  [
    "Cue card notes",
    "Write keywords for who, where, when and why. Use them as prompts rather than reading complete sentences.",
    "পুরো বাক্যের পরিবর্তে মূল শব্দ লিখুন।",
  ],
  [
    "Test day tips",
    "Check your centre’s instructions and bring the identification used for booking. Plan your journey in advance.",
    "পরীক্ষার আগে পরিচয়পত্র ও কেন্দ্রের নির্দেশনা যাচাই করুন।",
  ],
];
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
  return (
    <>
      <Header />
      {home && (
        <>
          <main className="hero wrap">
            <div className="copy">
              <div className="badge">
                <Sparkles size={16} fill="#FBBF24" color="#e99800" /> AI-POWERED IELTS PREPARATION
              </div>
              <h1>
                Your journey to a<br />
                <em>
                  higher IELTS band
                  <svg viewBox="0 0 500 18">
                    <path fill="#FBBF24" d="M2 15Q207 -9 496 11Q505 15 493 15Q227 4 4 18Z" />
                  </svg>
                </em>
                <br />
                starts here.
                <svg
                  className="rays"
                  viewBox="0 0 54 50"
                  fill="none"
                  stroke="#FBBF24"
                  strokeWidth="5"
                  strokeLinecap="round"
                >
                  <path d="M5 26L13 5M18 33L40 15M26 44L49 41" />
                </svg>
              </h1>
              <p>
                Practice all four IELTS skills, take realistic mock tests, speak with an AI
                examiner, and follow a personalized study plan designed around your target band.
              </p>
              <div className="flex gap-4 flex-wrap">
                <Link className="btn" to="/register">
                  Start Practicing Free <ArrowRight size={19} />
                </Link>
                <Link className="btn light" to="/features">
                  <span className="play">
                    <Play size={12} fill="white" />
                  </span>
                  Explore Platform
                </Link>
              </div>
              <div className="checks">
                <Check />
                Academic & General Training <Check />
                No credit card required
              </div>
            </div>
            <Photos />
          </main>
          <Strip />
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
            {(home || page === "features") && (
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
            {home && <Preview />}
            {(home || page === "how-it-works") && (
              <article>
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
                {lessons.map(([t, d], i) => (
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
                <Link to="/vocabulary">Vocabulary →</Link>　<Link to="/grammar">Grammar →</Link>
              </article>
            )}
            {home && (
              <>
                <h2>Frequently asked questions</h2>
                {[
                  [
                    "Is IELTS Track AI official?",
                    "No. We offer independent preparation and do not issue official scores.",
                  ],
                  [
                    "Which test types can I study?",
                    "Choose Academic or General Training when setting your goals.",
                  ],
                  [
                    "Can I learn in Bangla?",
                    "Yes. Selected lessons and AI explanations support Bangla. Exam prompts remain in English.",
                  ],
                ].map(([q, a]) => (
                  <details key={q}>
                    <summary>
                      {q}
                      <ChevronDown />
                    </summary>
                    <p>{a}</p>
                  </details>
                ))}
              </>
            )}
          </>
        )}
        <div className="center">
          <h2>Revise Better. Score Higher.</h2>
          <Link className="btn" to="/register">
            Get Started Free <ArrowRight />
          </Link>
        </div>
      </div>
      <footer>
        <div className="wrap">
          <Logo />
          <div className="flex flex-wrap gap-5 my-6">
            {["About", ...nav, "Privacy", "Terms", "AI Disclaimer", "Contact"].map((x) => (
              <Link key={x} to={"/" + slug(x)}>
                {x}
              </Link>
            ))}
          </div>
          Independent preparation platform. Not affiliated with or endorsed by IELTS, the British
          Council, IDP or Cambridge.
        </div>
      </footer>
    </>
  );
}
