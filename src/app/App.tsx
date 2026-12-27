import {resolveTopic} from "../topics/catalog";
import {
  createBrowserRouter,
  RouterProvider,
  Link,
  Navigate,
  useLocation,
  useNavigate,
} from "react-router";
import AppImage from "../AppImage";
import { StudySearch, SavePrompt } from "../Guest";
import { guestState, saveGuest, hasGuestWork, transferGuest, discardGuest } from "../store";
import Theme, { restoreTheme } from "../Theme";
import { ChevronDown, PanelLeft, UserRound, Layers, PenLine, Mic, ListChecks } from "lucide-react";
import { useState, useEffect, useRef, lazy, Suspense } from "react";
import { Public, info, Logo, lessons, skills, slugs, icons } from "../Public";
import { ExpiredSession, api, ctx, account, session, remember, day } from "../store";
const LongRead = lazy(() => import("../reading/LongRead"));
const Tutor = lazy(() => import("../Tutor"));
const Student = lazy(() => import("../Student"));
const Exam = lazy(() => import("../Exam"));
const Practice = lazy(() => import("../Practice"));
import {
  House,
  CalendarDays,
  Library,
  ChartColumn,
  Ellipsis,
  LogOut,
  Settings,
  GraduationCap,
  ClipboardList,
  MessageCircle,
  BookMarked,
  Trophy,
  Notebook,
  Languages,
  History,
  BookOpen,
  Bell,
} from "lucide-react";
import Auth from "../Auth";
import { canonical, protectedPath, destination, authPages } from "../routes";
const bands = Array.from({ length: 13 }, (_, i) => (3 + i / 2).toFixed(1));
function Setup({ s, save }: { s: any; save: any }) {
  const nav = useNavigate(),
    step = s.step || 0;
  const fields = [
    ["", "Welcome to IELTS Track AI", []],
    ["type", "Choose your IELTS test", ["Academic", "General Training"]],
    [
      "purpose",
      "Why are you preparing?",
      [
        "Higher education",
        "Immigration",
        "Professional registration",
        "Career development",
        "Personal improvement",
      ],
    ],
    ["current", "Your estimated band", ["Not sure", ...bands]],
    ["target", "Your target band", bands],
    ["targets", "Set skill targets", skills],
    ["exam", "When is your exam?", [7, 14, 30, 60, 90, 180]],
    ["minutes", "Daily study minutes", [30, 60, 120, 180, 240, 360, 480]],
    ["language", "Learning language", ["English", "বাংলা", "English + বাংলা"]],
    ["weak", "Which skills need attention?", skills],
    ["", "Your plan is ready", []],
  ] as const;
  const [k, t, opts] = fields[step];
  return (
    <div className="max-w-2xl mx-auto p-5 my-10">
      <Logo />
      <progress value={step + 1} max={11} />
      <article key={step}>
        <p>Step {step + 1} of 11</p>
        <h2>{t}</h2>
        {!step && <p>Let’s build a daily routine around your goals.</p>}
        {step === 10 && (
          <p>
            {s.type} · Target {s.target} · {s.minutes} minutes a day.{" "}
            {s.current === "Not sure" ? "Start with a diagnostic reading exercise." : ""}
          </p>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (step === 10) {
              save({ ready: true, step: 0 });
              const next = destination(sessionStorage.getItem("destination"), lessons.length);
              sessionStorage.removeItem("destination");
              nav(next === "/onboarding" ? "/dashboard" : next);
            } else
              save({
                step: step + 1,
                ...(step === 4 ? { targets: skills.map(() => s.target) } : {}),
              });
          }}
        >
          <div className="flex gap-3 flex-wrap">
            {opts.map((o: any, i: number) => {
              const val = step === 6 ? day(new Date(Date.now() + o * 86400000)) : o;
              return step === 5 ? (
                <label key={i}>
                  {o}
                  <select
                    value={s.targets[i]}
                    onChange={(e) =>
                      save({
                        targets: s.targets.map((x: string, j: number) =>
                          i === j ? e.target.value : x,
                        ),
                      })
                    }
                  >
                    {bands.map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </label>
              ) : (
                <button
                  type="button"
                  className={
                    "btn " + ((step === 9 ? s.weak?.includes(o) : s[k] === val) ? "" : "light")
                  }
                  key={i}
                  onClick={() =>
                    save({
                      [k]:
                        step === 9
                          ? s.weak?.includes(o)
                            ? s.weak.filter((x: string) => x !== o)
                            : [...(s.weak || []), o]
                          : val,
                    })
                  }
                >
                  {o}
                  {step === 6 ? " days" : ""}
                </button>
              );
            })}
          </div>
          {[6, 7].includes(step) && (
            <label>
              Custom
              <input
                required
                type={step === 6 ? "date" : "number"}
                min={step === 6 ? day() : 5}
                max={step === 7 ? 720 : undefined}
                value={s[k] || ""}
                onChange={(e) => save({ [k]: e.target.value })}
              />
            </label>
          )}
          <br />
          <div className="row">
            {step > 0 && (
              <button type="button" onClick={() => save({ step: step - 1 })}>
                Back
              </button>
            )}
            <button className="btn" disabled={!!k && !s[k] && step !== 9}>
              {step === 10 ? "Open dashboard" : "Continue →"}
            </button>
          </div>
        </form>
      </article>
    </div>
  );
}
const groups = [
  [
    "Overview",
    "পড়াশোনা",
    [
      ["dashboard", "Dashboard", "হোম", House],
      ["study-plan", "Study planner", "পড়ার পরিকল্পনা", CalendarDays],
    ],
  ],
  [
    "Practice",
    "দক্ষতা",
    [
      ...[0, 2, 1, 3].map((i) => [
        i === 3 ? "speaking" : "practice/" + slugs[i],
        skills[i],
        ["পঠন", "লেখা", "শ্রবণ", "কথা বলা"][i],
        icons[i],
      ]),
      ["mock-tests", "Full mock test", "মক টেস্ট", ClipboardList],
      ["practice", "All drills", "অনুশীলন", GraduationCap],
    ],
  ],
  [
    "AI tools",
    "এআই",
    [
      ["ai-tutor", "AI Tutor", "এআই শিক্ষক", MessageCircle],
      ["practice/writing?evaluate=1", "Writing evaluator", "লেখা মূল্যায়ন", PenLine],
      ["speaking?examiner=1", "Speaking examiner", "কথা মূল্যায়ন", Mic],
      ["ai-tutor?tool=questions", "Question generator", "প্রশ্ন তৈরি", ListChecks],
    ],
  ],
  [
    "Resources",
    "শিক্ষা",
    [
      ["speaking?cue=0", "Cue cards", "কিউ কার্ড", Layers],
      ["vocabulary", "Vocabulary", "শব্দভাণ্ডার", BookOpen],
      ["grammar", "Grammar", "ব্যাকরণ", Languages],
      ["learn", "Resource library", "পাঠাগার", Library],
    ],
  ],
  [
    "Progress",
    "অগ্রগতি",
    [
      ["results", "Results & history", "ইতিহাস", History],
      ["progress", "Analytics", "অগ্রগতি", ChartColumn],
      ["achievements", "Achievements", "অর্জন", Trophy],
      ["bookmarks", "Bookmarks", "বুকমার্ক", BookMarked],
      ["notes", "Notes", "নোট", Notebook],
    ],
  ],
  [
    "Account",
    "অ্যাকাউন্ট",
    [
      ["settings", "Settings", "সেটিংস", Settings],
      ["profile", "Profile", "প্রোফাইল", UserRound],
    ],
  ],
] as [string, string, [string, string, string, typeof House][]][];
const menu = groups.flatMap((g) => g[2]);
function Loading() {
  return (
    <article className="loading" role="status">
      <Logo />
      <p>Loading study tools…</p>
      <div />
      <div />
      <div />
    </article>
  );
}
function Workspace({ path }: { path: string }) {
  const fold = (next: number[]) => {
    setClosed(next);
    localStorage.setItem("rail-closed", JSON.stringify(next));
  };
  const [data, D] = useState<any>(),
    [error, E] = useState(""),
    [prompt, promptSave] = useState(""),
    [importing, setImporting] = useState(false),
    [offer, setOffer] = useState(() => !!session() && hasGuestWork()),
    [accountOpen, menuOpen] = useState(false),
    [expired, setExpired] = useState(false),
    [more, M] = useState(false),
    [compact, collapse] = useState(() => localStorage.rail === "compact"),
    [closed, setClosed] = useState<number[]>(() => {
      try {
        const saved = JSON.parse(localStorage.getItem("rail-closed") || "[]");
        return Array.isArray(saved) ? saved.filter((n) => Number.isInteger(n)) : [];
      } catch {
        return [];
      }
    }),
    ref = useRef<any>({}),
    queue = useRef(Promise.resolve<any>(null));
  const page = path.split("/")[0];
  const { search } = useLocation();
  const handle = useRef(session());
  useEffect(() => {
    M(false);
    menuOpen(false);
  }, [path, search]);
  useEffect(() => {
    if (!more && !accountOpen) return;
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        M(false);
        menuOpen(false);
      }
    };
    function outside(e: PointerEvent) {
      if (!(e.target instanceof Element)) return;
      if (!e.target.closest(".accountControl")) menuOpen(false);
      if (!e.target.closest("aside,.mobile")) M(false);
    }
    window.addEventListener("pointerdown", outside);
    window.addEventListener("keydown", close);
    return () => {
      window.removeEventListener("pointerdown", outside);
      window.removeEventListener("keydown", close);
    };
  }, [more, accountOpen]);
  useEffect(() => {
    let live = true;
    function check() {
      if (session() !== handle.current) location.reload();
    }
    const expire = () => setExpired(true);
    window.addEventListener("account-expired", expire);
    window.addEventListener("storage", check);
    async function load() {
      const payload = !handle.current
        ? { state: { ...guestState }, guest: true }
        : await api("load").catch((e) => {
            if (!(e instanceof ExpiredSession) || !live) throw e;
            remember();
            handle.current = null;
            setExpired(false);
            return { state: { ...guestState }, guest: true, expired: true };
          });
      if (live && payload.guest)
        void api("catalog")
          .then(({ mockTitles, lesson }) => {
            if (live) D((d: any) => ({ ...d, mockTitles, lesson }));
          })
          .catch(() => {});
      if (live && !payload.guest)
        restoreTheme(payload.state.theme || localStorage.getItem("ielts-theme") || "System");
      if (!live) return;
      ref.current = payload.state;
      D({ ...payload, name: payload.profile?.full_name || "Learner" });
    }
    void Promise.resolve()
      .then(() => (live ? load() : undefined))
      .catch((e) => live && E(e.message));
    return () => {
      live = false;
      window.removeEventListener("account-expired", expire);
      window.removeEventListener("storage", check);
    };
  }, []);
  function save(p: any) {
    const state = { ...ref.current, ...p };
    for (const key of Object.keys(p)) {
      if (key.startsWith("done:") && p[key] && !ref.current[key]) {
        state.completionDays = { ...state.completionDays, [key]: day() };
      }
    }
    ref.current = state;
    D((d: any) => ({ ...d, state }));
    if (data.guest) {
      saveGuest({
        ...p,
        ...(state.completionDays ? { completionDays: state.completionDays } : {}),
      });
      if (Object.keys(p).some((k) => /^(mark:|favorite:|saved:)/.test(k) && p[k]))
        promptSave("Create an account to keep this bookmark across devices.");
      if (p.ready || Object.keys(p).some((k) => k.startsWith("done:") && page === "study-plan"))
        promptSave("Create an account to keep your study plan across devices.");
    } else
      queue.current = queue.current
        .then(() => api("save", state, undefined, handle.current))
        .then(() => E(""))
        .catch((e) => E("Not saved: " + e.message));
  }
  if (!data && !error) return <Loading />;
  if (!data)
    return (
      <article>
        <Logo />
        <p>{error || "Loading workspace…"}</p>
        {error && <button onClick={() => location.reload()}>Retry</button>}
      </article>
    );
  const s = data.state,
    bn = s.language === "বাংলা";
  if (
    (page === "admin" && !["admin", "super_admin"].includes(data.role)) ||
    (page === "super-admin" && data.role !== "super_admin")
  )
    return <Navigate replace to="/dashboard" />;
  if (
    !s.ready &&
    !["dashboard", "onboarding", "settings", "profile", "admin", "super-admin"].includes(page)
  ) {
    sessionStorage.setItem("destination", "/" + path);
    return <Navigate replace to="/onboarding" />;
  }
  const active = menu.some((row) => row[0] === path + search)
    ? path + search
    : path.startsWith("learn/")
      ? "learn"
      : path.startsWith("practice/")
        ? path.split("/").slice(0, 2).join("/")
        : page;
  const links = menu.map(([u, t, b, I]) => (
    <Link
      key={u}
      title={bn ? b : t}
      aria-label={bn ? b : t}
      to={"/" + u}
      aria-current={active === u ? "page" : undefined}
      className={active === u ? "chosen" : ""}
      onClick={() => M(false)}
    >
      <I size={18} />
      <span>{bn ? b : t}</span>
    </Link>
  ));
  const logout = async () => {
    try {
      await queue.current;
      if (handle.current) await account("logout");
      remember();
      location.replace("/");
    } catch (e: any) {
      E(e.message);
    }
  };
  const topicRoute=resolveTopic(path);
 const exam=topicRoute>=0||path.includes("/session/");
  return (
    <ctx.Provider
      value={{
        s,
        save,
        bn,
        ...data,
        logout,
        updateProfile: (profile: any) =>
          D((d: any) => ({ ...d, profile, name: profile.full_name })),
      }}
    >
      {data.expired && (
        <div className="savePrompt">
          Your account session ended. You can continue as a guest.{" "}
          <Link to="/login">Log in for saved progress</Link>
          <button onClick={() => D({ ...data, expired: false })}>Dismiss</button>
        </div>
      )}
      {expired && (
        <form
          className="savePrompt"
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              const persist = !!localStorage.getItem("ielts-session");
              const login = await account("login", {
                ...Object.fromEntries(new FormData(e.currentTarget)),
                remember: persist,
              });
              if (!data.ownerId || login.ownerId !== data.ownerId)
                throw Error("Use the same account to reconnect.");
              remember(login.handle, persist);
              handle.current = login.handle;
              setExpired(false);
              save({});
            } catch (err: any) {
              E(err.message);
            }
          }}
        >
          <span>Session ended. Reconnect the same account without leaving this page.</span>
          <input
            required
            name="username"
            aria-label="Username or email"
            placeholder="Username or email"
            autoComplete="username"
          />
          <input
            required
            type="password"
            aria-label="Password"
            name="password"
            autoComplete="current-password"
            placeholder="Password"
          />
          <button>Reconnect account</button>
        </form>
      )}
      {offer && (
        <div className="savePrompt">
          <span>
            Save this guest session’s practice, notes, AI conversations and exams to your account?
            Existing preferences and conflicting drafts take priority.
          </span>
          <button
            disabled={importing}
            onClick={async () => {
              setImporting(true);
              try {
                await queue.current;
                const state = await transferGuest(ref.current, handle.current!);
                ref.current = state;
                D((d: any) => ({ ...d, state }));
                setOffer(false);
                E("");
              } catch (e: any) {
                E(e.message);
              } finally {
                setImporting(false);
              }
            }}
          >
            Save my session
          </button>
          <button
            disabled={importing}
            onClick={() => {
              discardGuest();
              setOffer(false);
            }}
          >
            Discard guest session
          </button>
        </div>
      )}
      {error && (
        <div role="alert">
          {error} <button onClick={() => save({})}>Retry</button>
        </div>
      )}
      {page === "onboarding" ? (
        <Setup s={s} save={save} />
      ) : (
        <div
          inert={importing}
          className={exam ? "exam" : compact ? "workspace narrowRail" : "workspace"}
        >
          {!exam && (
            <>
              <aside className={more ? "expanded" : ""}>
                <Logo />
                {groups.map(([title, bengali, items], j) => {
                  const hidden = closed.includes(j);
                  return (
                    <div className="railGroup" key={title}>
                      <button
                        className="navLabel"
                        aria-expanded={!hidden}
                        aria-controls={"rail-group-" + j}
                        onClick={() =>
                          fold(hidden ? closed.filter((x) => x !== j) : [...closed, j])
                        }
                      >
                        {bn ? bengali : title}
                        <ChevronDown size={14} />
                      </button>
                      <div id={"rail-group-" + j} className={"railItems" + (hidden ? " folded" : "")} inert={hidden}>
                        <div>
                        {items.map((item) =>
                          item[0] === "profile" && data.guest ? (
                            <Link key="login" to="/login" title="Sign in">
                              <UserRound size={18} />
                              <span>Sign in</span>
                            </Link>
                          ) : (
                            links[menu.indexOf(item)]
                          ),
                        )}
                        </div>
                      </div>
                    </div>
                  );
                })}
                {["admin", "super_admin"].includes(data.role) && <Link to="/admin">Admin</Link>}
                {data.role === "super_admin" && <Link to="/super-admin">Super Admin</Link>}
                {!data.guest && (
                  <button title="Log out" aria-label="Log out" onClick={logout}>
                    <LogOut size={18} />
                    <span>Log out</span>
                  </button>
                )}
              </aside>
              <div className="mobile">
                {[links[0], links[7], links[1], links[17]]}
                <button aria-expanded={more} onClick={() => M(!more)}>
                  <Ellipsis />
                  More
                </button>
              </div>
            </>
          )}
          <main lang={bn && !exam ? "bn" : "en"}>
            {!exam && (
              <div className="studyBar">
                <button
                  className="railToggle"
                  aria-label={compact ? "Expand sidebar" : "Collapse sidebar"}
                  onClick={() => {
                    localStorage.rail = compact ? "full" : "compact";
                    collapse(!compact);
                  }}
                >
                  <PanelLeft size={19} />
                </button>
                <div className="compactBrand">
                  <Logo />
                </div>
                <b className="pageTitle">
                  {menu.find((x) => x[0] === active)?.[bn ? 2 : 1] || "IELTS Track AI"}
                </b>
                <StudySearch />
                <div className="row tools">
                  <Theme />
                  {data.guest ? (
                    <>
                      <Link className="loginLink" to="/login">
                        Log in
                      </Link>
                      <Link className="btn createLink" to="/register">
                        Create account
                      </Link>
                    </>
                  ) : (
                    <>
                      <button onClick={() => save({ language: bn ? "English" : "বাংলা" })}>
                        {bn ? "English" : "বাংলা"}
                      </button>
                      <Link aria-label="Notifications" to="/notifications">
                        <Bell size={20} />
                      </Link>
                      <div
                        className="accountControl"
                        onKeyDown={(e) => {
                          const parent = e.currentTarget;
                          if (e.key === "Escape") parent.querySelector("button")?.focus();
                          if (!["ArrowUp", "ArrowDown"].includes(e.key)) return;
                          e.preventDefault();
                          menuOpen(true);
                          const delta = e.key === "ArrowDown" ? 1 : -1;
                          requestAnimationFrame(() => {
                            const items = Array.from(
                              parent.querySelectorAll<HTMLElement>("div>a,div>button"),
                            );
                            const i = items.indexOf(document.activeElement as HTMLElement);
                            items[
                              i === -1
                                ? delta > 0
                                  ? 0
                                  : items.length - 1
                                : (i + delta + items.length) % items.length
                            ]?.focus();
                          });
                        }}
                        onBlur={(e) => {
                          if (!e.currentTarget.contains(e.relatedTarget)) menuOpen(false);
                        }}
                      >
                        <button
                          className="userLink"
                          aria-expanded={accountOpen}
                          aria-label="Account menu"
                          onClick={() => menuOpen(!accountOpen)}
                        >
                          {s.avatar ? (
                            <AppImage avatar src={s.avatar} alt="" width={24} height={24} />
                          ) : (
                            <UserRound size={18} />
                          )}
                          <span>{s.name || data.name}</span>
                          <ChevronDown size={14} />
                        </button>
                        {accountOpen && (
                          <div>
                            <Link to="/profile">Profile</Link>
                            <Link to="/settings">Settings</Link>
                            <Link to="/results">Test history</Link>
                            <button onClick={logout}>Log out</button>
                          </div>
                        )}
                      </div>
                      <button aria-label="Sign out" onClick={logout}>
                        <LogOut size={16} />
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}
            {data.guest && !exam && (
              <div className="sessionNote">
                Guest mode · Progress lasts until you refresh or close this tab.
              </div>
            )}
            {prompt && !exam && (
              <SavePrompt key={prompt} message={prompt} onClose={() => promptSave("")} />
            )}
            <Suspense fallback={<Loading />}>
              {topicRoute>=0 ? (<LongRead key={path} index={topicRoute}/>
              ) : path === "practice/reading/session/streets" ? (
                <LongRead />
              ) : path === "mock-tests/session/exam" ? (
                <Exam key={search} />
              ) : page === "ai-tutor" ? (
                <Tutor key={search} />
              ) : ["practice", "mock-tests", "speaking"].includes(page) ? (
                <Practice
                  key={path + (/\b(cue|examiner|drills|evaluate)=/.test(search) ? search : "")}
                  path={path}
                />
              ) : (
                <Student key={path} path={path} />
              )}
            </Suspense>
          </main>
        </div>
      )}
    </ctx.Provider>
  );
}
function Root() {
  const path = canonical(useLocation().pathname.slice(1).replace(/\/+$/, "")) || "welcome";
  useEffect(() => {
    window.scrollTo(0, 0);
    document.title =
      (path.split("/")[0].replaceAll("-", " ") || "Revise Better. Score Higher.") +
      " | IELTS Track AI";
  }, [path]);
  if (
    [
      "welcome",
      "features",
      "resources",
      "how-it-works",
      "ai-speaking",
      ...Object.keys(info),
    ].includes(path)
  )
    return <Public page={path === "welcome" ? "" : path} />;
  if (authPages.includes(path)) return <Auth key={path} page={path} />;
  if (!protectedPath(path, lessons.length))
    return (
      <article>
        <Logo />
        <h2>404 · Page not found</h2>
        <p>This address doesn’t match a study page.</p>
        <Link className="btn" to="/dashboard">
          Open dashboard
        </Link>{" "}
        <Link to="/">Return home</Link>
      </article>
    );
  return <Workspace path={path} />;
}
const router = createBrowserRouter([
  {
    path: "*",
    Component: Root,
    errorElement: (
      <article>
        <Logo />
        Unable to load this page. <a href="/">Return home</a>
      </article>
    ),
  },
]);
export default function App() {
  return <RouterProvider router={router} />;
}
