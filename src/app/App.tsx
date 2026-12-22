import {
  createBrowserRouter,
  RouterProvider,
  Link,
  Navigate,
  useLocation,
  useNavigate,
} from "react-router";
import { useState, useEffect, useRef, lazy, Suspense } from "react";
import { Public, info, Logo, Photos, skills, slugs, icons } from "../Public";
import { api, ctx, db, goDemo, day } from "../store";
const Student = lazy(() => import("../Student"));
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
  Eye,
} from "lucide-react";
const authPages = [
  "login",
  "signup",
  "forgot-password",
  "reset-password",
  "verify-email",
  "auth/callback",
];
function destination() {
  const next =
    new URLSearchParams(location.search).get("next") || sessionStorage.getItem("destination") || "";
  return /^\/[a-z0-9/-]+$/.test(next) && !next.startsWith("//") ? next : "/dashboard";
}
function Auth({ page }: { page: string }) {
  const [msg, M] = useState(""),
    [busy, B] = useState(false),
    [show, S] = useState(false);
  const sign = page === "signup",
    reset = page === "reset-password",
    forgot = page === "forgot-password";
  const title = [
    "Welcome back",
    "Create your account",
    "Forgot password?",
    "Set a new password",
    "Check your email",
    "Confirming your email…",
  ][authPages.indexOf(page)];
  useEffect(() => {
    if (page === "auth/callback")
      db.auth
        .getSession()
        .then(({ data }) => location.replace(data.session ? "/dashboard" : "/login"));
  }, [page]);
  return (
    <main className="wrap hero">
      <div>
        <Logo />
        <br />
        <h2>{title}</h2>
        {page === "verify-email" ? (
          <p>Follow the link in your verification email to continue.</p>
        ) : (
          page !== "auth/callback" && (
            <form
              className="max-w-md"
              onSubmit={async (e) => {
                e.preventDefault();
                B(true);
                M("");
                const fields = new FormData(e.currentTarget),
                  get = (k: string) => String(fields.get(k) || "").trim(),
                  email = get("email"),
                  password = String(fields.get("password") || "");
                try {
                  if ((sign || reset) && password !== fields.get("repeat"))
                    throw Error("Passwords must match.");
                  const res = forgot
                    ? await db.auth.resetPasswordForEmail(email, {
                        redirectTo: location.origin + "/reset-password",
                      })
                    : reset
                      ? await db.auth.updateUser({ password })
                      : sign
                        ? await db.auth.signUp({
                            email,
                            password,
                            options: {
                              data: { name: get("name") },
                              emailRedirectTo: location.origin + "/auth/callback",
                            },
                          })
                        : await db.auth.signInWithPassword({ email, password });
                  if (res.error) throw res.error;
                  if (forgot) M("Check your inbox for a password reset link.");
                  else {
                    sessionStorage.removeItem("demo");
                    location.assign(
                      sign && !(await db.auth.getSession()).data.session
                        ? "/verify-email"
                        : destination(),
                    );
                  }
                } catch (e: any) {
                  M(e.message);
                } finally {
                  B(false);
                }
              }}
            >
              {sign && (
                <label>
                  Full name
                  <input name="name" required pattern=".*\S.*" />
                </label>
              )}
              {!reset && (
                <label>
                  Email address
                  <input type="email" required name="email" />
                </label>
              )}
              {!forgot && (
                <>
                  <div className="row">
                    Password
                    <button
                      type="button"
                      aria-label="Show or hide password"
                      onClick={() => S(!show)}
                    >
                      <Eye size={19} />
                    </button>
                  </div>
                  <input
                    aria-label="Password"
                    name="password"
                    type={show ? "text" : "password"}
                    minLength={8}
                    required
                    placeholder="At least 8 characters"
                  />
                  {(sign || reset) && (
                    <label>
                      Confirm password
                      <input required name="repeat" type={show ? "text" : "password"} />
                    </label>
                  )}
                </>
              )}
              {sign && (
                <label>
                  <input required type="checkbox" />I agree to the{" "}
                  <Link target="_blank" to="/terms">
                    Terms
                  </Link>{" "}
                  and{" "}
                  <Link target="_blank" to="/privacy">
                    Privacy Policy
                  </Link>
                </label>
              )}
              {page === "login" && <Link to="/forgot-password">Forgot password?</Link>}
              <p role="status">{msg}</p>
              <button disabled={busy} className="btn w-full">
                {busy
                  ? "Please wait…"
                  : forgot
                    ? "Send reset link"
                    : reset
                      ? "Save password"
                      : sign
                        ? "Create account"
                        : "Log in"}
              </button>
            </form>
          )
        )}
        <p>
          <Link to={sign || page !== "login" ? "/login" : "/signup"}>
            {page === "login" ? "Create a free account" : "Back to login"}
          </Link>
        </p>
        <button className="btn light" onClick={goDemo}>
          Explore browser-only demo →
        </button>
      </div>
      <Photos />
    </main>
  );
}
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
              const next = destination();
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
const menu = [
  ["dashboard", "Overview", "হোম", House],
  ["practice", "Practice", "অনুশীলন", GraduationCap],
  ["study-plan", "Study Plan", "পড়ার পরিকল্পনা", CalendarDays],
  ["progress", "Progress", "অগ্রগতি", ChartColumn],
  ["mock-tests", "Mock Tests", "মক টেস্ট", ClipboardList],
  ...slugs.map((x, i) => [
    x === "speaking" ? x : "practice/" + x,
    skills[i],
    ["পঠন", "লেখা", "শ্রবণ", "কথা বলা"][i],
    icons[i],
  ]),
  ["ai-tutor", "AI Tutor", "এআই শিক্ষক", MessageCircle],
  ["learn", "Learning Library", "পাঠাগার", Library],
  ["vocabulary", "Vocabulary", "শব্দভাণ্ডার", BookOpen],
  ["grammar", "Grammar", "ব্যাকরণ", Languages],
  ["results", "Test History", "ইতিহাস", History],
  ["achievements", "Achievements", "অর্জন", Trophy],
  ["bookmarks", "Bookmarks", "বুকমার্ক", BookMarked],
  ["notes", "Notes", "নোট", Notebook],
  ["settings", "Settings", "সেটিংস", Settings],
] as any[];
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
  const [data, D] = useState<any>(),
    [error, E] = useState(""),
    [more, M] = useState(false),
    ref = useRef<any>({}),
    queue = useRef(Promise.resolve<any>(null));
  const page = path.split("/")[0];
  useEffect(() => {
    let live = true;
    db.auth
      .getSession()
      .then(async ({ data: { session } }) => {
        if (!session && !sessionStorage.demo) {
          sessionStorage.setItem("destination", "/" + path);
          location.replace("/login?next=" + encodeURIComponent("/" + path));
          return;
        }
        const payload = session
          ? await api("load")
          : { state: JSON.parse(localStorage.ielts || "{}"), demo: true };
        if (live) {
          if (payload.state.ready && path !== "onboarding")
            sessionStorage.removeItem("destination");
          ref.current = payload.state;
          D({ ...payload, name: session?.user.user_metadata.name || "Learner" });
        }
      })
      .catch((e) => E(e.message));
    return () => {
      live = false;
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
    if (data.demo) localStorage.ielts = JSON.stringify(state);
    else
      queue.current = queue.current
        .then(() => api("save", state))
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
  if (!s.ready && page !== "onboarding") return <Navigate replace to="/onboarding" />;
  const links = menu.map(([u, t, b, I]) => (
    <Link
      key={u}
      to={"/" + u}
      aria-current={path === u ? "page" : undefined}
      className={path === u ? "chosen" : ""}
      onClick={() => M(false)}
    >
      <I size={18} />
      {bn ? b : t}
    </Link>
  ));
  const logout = async () => {
    await db.auth.signOut();
    sessionStorage.removeItem("demo");
    location.assign("/");
  };
  const exam = path.includes("/session/");
  return (
    <ctx.Provider value={{ s, save, bn, ...data, logout }}>
      {data.demo && (
        <div className="bg-amber-100 text-center p-2 text-sm print:hidden">
          Browser-only demo · No account or live AI · <button onClick={logout}>Exit demo</button>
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
        <div className={exam ? "exam" : "workspace"}>
          {!exam && (
            <>
              <aside className={more ? "expanded" : ""}>
                <Logo />
                {links}
                {["admin", "super_admin"].includes(data.role) && <Link to="/admin">Admin</Link>}
                {data.role === "super_admin" && <Link to="/super-admin">Super Admin</Link>}
                <button onClick={logout}>
                  <LogOut size={18} /> Log out
                </button>
              </aside>
              <div className="mobile">
                {links.slice(0, 4)}
                <button aria-expanded={more} onClick={() => M(!more)}>
                  <Ellipsis />
                  More
                </button>
              </div>
            </>
          )}
          <main lang={bn && !exam ? "bn" : "en"}>
            {!exam && (
              <div className="row mb-8">
                <div className="compactBrand">
                  <Logo />
                </div>
                <b className="pageTitle">
                  {menu.find((x) => x[0] === path)?.[bn ? 2 : 1] || "IELTS Track AI"}
                </b>
                <div className="row">
                  <button onClick={() => save({ language: bn ? "English" : "বাংলা" })}>
                    {bn ? "English" : "বাংলা"}
                  </button>
                  <Link aria-label="Notifications" to="/notifications">
                    <Bell size={20} />
                  </Link>
                  <Link to="/profile">{s.name || data.name}</Link>
                </div>
              </div>
            )}
            {["practice", "mock-tests", "ai-tutor", "speaking"].includes(page) ? (
              <Practice key={path} path={path} />
            ) : (
              <Student key={path} path={path} />
            )}
          </main>
        </div>
      )}
    </ctx.Provider>
  );
}
function Root() {
  const path = useLocation().pathname.slice(1);
  useEffect(() => {
    window.scrollTo(0, 0);
    document.title =
      (path.split("/")[0].replaceAll("-", " ") || "Revise Better. Score Higher.") +
      " | IELTS Track AI";
  }, [path]);
  if (
    ["", "features", "resources", "how-it-works", "ai-speaking", ...Object.keys(info)].includes(
      path,
    )
  )
    return <Public page={path} />;
  if (authPages.includes(path)) return <Auth key={path} page={path} />;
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
  return (
    <Suspense fallback={<Loading />}>
      <RouterProvider router={router} />
    </Suspense>
  );
}
