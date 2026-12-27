import { useState } from "react";
import { Link } from "react-router";
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  ClipboardList,
  History,
  Languages,
  Library,
  MessageCircle,
  Mic,
  Notebook,
  PenLine,
  Search,
  Sparkles,
  Layers,
  BookMarked,
} from "lucide-react";
import AppImage from "./AppImage";
import { useStudent } from "./store";
import { skills, slugs, icons } from "./Public";
const tools = [
  ["AI Tutor", "ai-tutor", MessageCircle],
  ["AI Writing Evaluator", "practice/writing", PenLine],
  ["AI Speaking Examiner", "speaking", Mic],
  ["Cue Card Practice", "speaking?cue=0", Layers],
  ["Vocabulary Builder", "vocabulary", BookOpen],
  ["Grammar Coach", "grammar", Languages],
  ["Resource Library", "learn", Library],
  ["Study Planner", "study-plan", CalendarDays],
  ["Question Bank", "practice", Notebook],
  ["AI Study Planner", "study-plan", Sparkles],
  ["Question Generator", "ai-tutor?tool=questions", Notebook],
  ["AI Cue Cards", "ai-tutor?tool=cue", Layers],
  ["Bookmarks", "bookmarks", BookMarked],
  ["Test History", "results", History],
] as const;
const destinations = [
  ...skills.map((x, i) => [x + " suite", "practice/" + slugs[i]]),
  ["Full mock test", "mock-tests"],
  ...tools.map(([title, url]) => [title, url]),
];
export function StudySearch() {
  const [query, set] = useState("");
  const matches = destinations.filter(([name]) =>
    name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <form
      role="search"
      className="studySearch"
      onSubmit={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (e.key === "Escape") set("");
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) set("");
      }}
    >
      <Search size={17} />
      <input
        type="search"
        aria-label="Search study tools"
        placeholder="Search study tools"
        value={query}
        onChange={(e) => set(e.target.value)}
      />
      {query.trim() && (
        <div>
          {matches.map(([title, path]) => (
            <Link key={title} onClick={() => set("")} to={"/" + path}>
              {title}
            </Link>
          ))}
          <Link onClick={() => set("")} to={"/learn?q=" + encodeURIComponent(query)}>
            Search the library →
          </Link>
        </div>
      )}
    </form>
  );
}
export function SavePrompt({
  result = false,
  message,
  onClose,
}: {
  result?: boolean;
  message?: string;
  onClose?: () => void;
}) {
  const [hidden, hide] = useState(false);
  if (hidden) return null;
  return (
    <div className="savePrompt print:hidden" role="status">
      <span>
        {result
          ? "Your results are available for this session. Create an account to save your progress and access your learning history."
          : message}
      </span>
      <Link to="/register">Create account</Link>
      <Link to="/login">Log in</Link>
      <button
        onClick={() => {
          hide(true);
          onClose?.();
        }}
      >
        {result ? "Continue as guest" : "Not now"}
      </button>
    </div>
  );
}
export default function GuestDashboard({ exams = [] }: { exams?: any[] }) {
  const { s } = useStudent();
  const active = exams.find((r) => !r.finished);
  return (
    <div className="guestHome bento">
      <section className="welcome">
        <AppImage className="campus" src="/campus.webp" alt="" width={1920} height={640} />
        <h2>Welcome to IELTS Track AI</h2>
        <p>
          Practise all four skills, explore learning resources and take mock tests without an
          account.
        </p>
        <div className="flex gap-3 flex-wrap">
          <Link
            className="btn"
            to={active ? "/mock-tests/session/exam?id=" + active.id : "/practice"}
          >
            <BookOpen size={18} />
            {active ? "Resume exam" : "Start practicing"}
            <ArrowRight size={17} />
          </Link>
          <Link className="btn light" to="/ai-tutor">
            <Sparkles size={17} /> AI Tutor
          </Link>
        </div>
      </section>
      <div className="row flex-wrap">
        <h3>Practice by skill</h3>
        <Link to="/practice">All drills →</Link>
      </div>
      <div className="skillDeck">
        {[0, 2, 1, 3].map((i) => {
          const Icon = icons[i];
          return (
            <Link key={i} className={"panel tone" + i} to={"/practice/" + slugs[i]}>
              <div className="row">
                <Icon />
                <AppImage
                  className="skillArt"
                  src={`/skill${i}.webp`}
                  alt=""
                  width={340}
                  height={340}
                />
              </div>
              <h3>{skills[i]} suite</h3>
              <small>
                {
                  [
                    "40 questions · 60 min",
                    "2 tasks · 60 min",
                    "40 questions · 30 min",
                    "3 parts · 13 min",
                  ][i]
                }
              </small>
              <div className="skillStart">
                Start practice <ArrowRight size={16} />
              </div>
            </Link>
          );
        })}
      </div>
      {(s.resume || exams.length > 0 || s.results?.length > 0) && (
        <div className="row panel flex-wrap">
          <b>This session</b>
          {s.resume && <Link to={"/" + s.resume}>Resume practice →</Link>}
          <Link to="/results">View results →</Link>
        </div>
      )}
      <MockBanner />
      <h3>Learning tools</h3>
      <div className="toolGrid">
        {tools.map(([title, path, Icon]) => (
          <Link key={title} to={"/" + path}>
            <Icon size={20} />
            {title}
            <ArrowRight size={16} />
          </Link>
        ))}
      </div>
    </div>
  );
}

export function MockBanner() {
  return (
    <Link className="mockBanner" to="/mock-tests">
      <ClipboardList size={30} />
      <div>
        <h3>Full IELTS mock test</h3>
        <small>River 01 · 4 modules · 2 hr 43 min · Academic or General Training</small>
      </div>
      <b>
        Open full mock <ArrowRight size={16} />
      </b>
    </Link>
  );
}
