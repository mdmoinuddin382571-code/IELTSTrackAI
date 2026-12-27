import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { Eye, EyeOff } from "lucide-react";
import { Logo, lessons } from "./Public";
import AuthStage from "./AuthScene";
import { account, remember } from "./store";
import { destination } from "./routes";
import { finishGoogle, startGoogle } from "./oauth";
import "./auth.css";
export function Password({ label = "Password", current = false, field = "password" }) {
  const [show, toggle] = useState(false);
  return (
    <div>
      <div className="row">
        <label htmlFor={field}>{label}</label>
        <button
          type="button"
          aria-label={show ? "Hide password" : "Show password"}
          aria-pressed={show}
          onClick={() => toggle(!show)}
        >
          {show ? <EyeOff size={19} /> : <Eye size={19} />}
        </button>
      </div>
      <input
        id={field}
        name={field}
        required
        minLength={current ? 1 : 8}
        autoComplete={current ? "current-password" : "new-password"}
        type={show ? "text" : "password"}
        placeholder={current ? "Enter password" : "At least 8 characters"}
      />
    </div>
  );
}
export function Contact({ method }: { method: string }) {
  return (
    <label>
      {method === "phone" ? "Recovery phone" : "Recovery email"}
      <input
        key={method}
        name="contact"
        type={method === "phone" ? "tel" : "email"}
        placeholder={method === "phone" ? "+8801712345678" : "you@example.com"}
        required
      />
    </label>
  );
}
export const Code = () => (
  <label>
    Verification code
    <input
      required
      name="code"
      inputMode="numeric"
      autoComplete="one-time-code"
      pattern="[0-9]{6,10}"
    />
  </label>
);
function GoogleMark({ busy }: { busy: boolean }) {
  return (
    <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true" focusable="false">
      {busy ? (
        <circle
          cx="24"
          cy="24"
          r="18"
          fill="none"
          stroke="#4285F4"
          strokeWidth="6"
          strokeDasharray="70 45"
        />
      ) : (
        <>
          <path
            fill="#EA4335"
            d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
          />
          <path
            fill="#4285F4"
            d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
          />
          <path
            fill="#FBBC05"
            d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
          />
          <path
            fill="#34A853"
            d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
          />
        </>
      )}
    </svg>
  );
}
function GoogleButton({ register, next }: { register: boolean; next: string }) {
  const [busy, B] = useState(false),
    [error, E] = useState("");
  return (
    <div className="oauth">
      <button
        type="button"
        className="googleBtn"
        disabled={busy}
        aria-busy={busy}
        onClick={async () => {
          B(true);
          E("");
          try {
            await startGoogle(next);
          } catch (e: any) {
            E(e.message);
            B(false);
          }
        }}
      >
        <GoogleMark busy={busy} />
        <span>
          {busy ? "Opening Google…" : register ? "Sign up with Google" : "Continue with Google"}
        </span>
      </button>
      {error && <p role="alert">{error}</p>}
      <div className="orRule" role="separator" aria-label="or">
        <span>OR</span>
      </div>
    </div>
  );
}
function GoogleCallback() {
  const navigate = useNavigate(),
    [msg, M] = useState("");
  useEffect(() => {
    let live = true;
    finishGoogle()
      .then(({ handle }) => {
        remember(handle, true);
        const target = destination(sessionStorage.getItem("destination"), lessons.length);
        sessionStorage.removeItem("destination");
        navigate(target, { replace: true });
      })
      .catch((e: Error) => live && M(e.message));
    return () => {
      live = false;
    };
  }, []);
  return (
    <article>
      <Logo />
      <h2>{msg ? "Google sign-in" : "Signing you in…"}</h2>
      <p role={msg ? "alert" : "status"}>{msg || "Finishing your Google sign-in. One moment."}</p>
      {msg && (
        <Link className="btn" to="/login">
          Back to sign in
        </Link>
      )}
    </article>
  );
}
export default function Auth({ page }: { page: string }) {
  const register = page === "register",
    login = page === "login",
    recovery = !register && !login;
  const [busy, B] = useState(false),
    [msg, M] = useState(""),
    [method, methodSet] = useState("email"),
    [sent, S] = useState(""),
    [legacy, L] = useState(false);
  if (page === "auth/callback") return <GoogleCallback />;
  if (page === "verify-email")
    return (
      <article>
        <Logo />
        <h2>Email confirmation</h2>
        <p>
          {page === "verify-email"
            ? "Follow the confirmation link in your email."
            : "Sign in to continue. If confirmation expired, request a new code."}
        </p>
        <Link className="btn" to="/login">
          Sign In
        </Link>
      </article>
    );
  const navigate = useNavigate();
  const next = destination(
    new URLSearchParams(location.search).get("next") || sessionStorage.getItem("destination"),
    lessons.length,
  );
  return (
    <main className="authShell">
      <section className="authPane">
        <div className="authInner">
          <Logo />
          <h1>
            {register
              ? "Create your account"
              : login
                ? "Welcome back"
                : sent
                  ? "Reset password"
                  : "Forgot password?"}
          </h1>
          <p className="lede">
            {register
              ? "Start practising in minutes. It is free to use."
              : login
                ? "Sign in to continue your IELTS preparation."
                : sent
                  ? "Enter the code we sent and choose a new password."
                  : "Enter your recovery method and we will send a verification code."}
          </p>
          {!recovery && <GoogleButton register={register} next={next} />}
          <form
            className="authForm"
            onSubmit={async (e) => {
              e.preventDefault();
              if (busy) return;
              B(true);
              M("");
              const values = Object.fromEntries(new FormData(e.currentTarget));
              try {
                if (recovery) {
                  if (!sent) {
                    await account("recover", { ...values, method });
                    S(String(values.contact));
                  } else {
                    await account("reset", { ...values, method, contact: sent });
                    remember();
                    M("Password updated. Returning to sign in…");
                    setTimeout(() => location.replace("/login"), 1800);
                    return;
                  }
                } else {
                  const persist = register || !!values.remember;
                  if (register && values.password !== values.confirm) {
                    M("Passwords do not match.");
                    B(false);
                    return;
                  }
                  const { recovery: recoveryEmail, ...fields } = values;
                  const { handle } = await account(page, { ...fields, remember: persist });
                  remember(handle, persist);
                  const contact = String(recoveryEmail || "").trim();
                  if (register && contact) {
                    // The email is only trusted after the code is confirmed in Settings.
                    try {
                      await account("enroll", {
                        method: "email",
                        contact,
                        current: values.password,
                      });
                      sessionStorage.setItem("pending-recovery", contact);
                      navigate("/settings", { replace: true });
                    } catch (e: any) {
                      M(
                        `Account created. ${e.message} You can add a recovery email later in Settings.`,
                      );
                      setTimeout(() => navigate(next, { replace: true }), 2800);
                    }
                    return;
                  }
                  navigate(next, { replace: true });
                  return;
                }
              } catch (e: any) {
                M(e.message);
              }
              B(false);
            }}
          >
            {register && (
              <label>
                Full name
                <input required name="name" maxLength={100} autoComplete="name" />
              </label>
            )}
            {!recovery && (
              <label>
                {legacy ? "Existing account email" : "Username"}
                <input
                  key={String(legacy)}
                  required
                  name="username"
                  type={legacy ? "email" : "text"}
                  autoCapitalize="none"
                  autoComplete="username"
                  pattern={legacy ? undefined : "[a-zA-Z0-9_]{3,24}"}
                  title={legacy ? undefined : "3–24 letters, numbers or underscores"}
                />
                {register && <small>3–24 letters, numbers or underscores</small>}
              </label>
            )}
            {recovery &&
              (sent ? (
                <>
                  <p>
                    If this method is verified and delivery is configured, enter the code sent to{" "}
                    {sent}.
                  </p>
                  <Code />
                  <button
                    type="button"
                    onClick={() => {
                      S("");
                      M("");
                    }}
                  >
                    Try another method
                  </button>
                </>
              ) : (
                <>
                  <label>
                    Recover using
                    <select value={method} onChange={(e) => methodSet(e.target.value)}>
                      <option value="email">Email</option>
                      <option value="phone">Text message</option>
                    </select>
                  </label>
                  <Contact method={method} />
                </>
              ))}
            {(!recovery || sent) && (
              <Password current={login} label={sent ? "New password" : "Password"} />
            )}
            {register && <Password label="Confirm password" field="confirm" />}
            {register && (
              <details>
                <summary>Add a recovery email (optional)</summary>
                <label>
                  Recovery email
                  <input
                    name="recovery"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                  />
                  <small>
                    We email a code to confirm it. It is used only to recover your account.
                  </small>
                </label>
              </details>
            )}
            {login && (
              <div className="row flex-wrap">
                <label>
                  <input type="checkbox" name="remember" defaultChecked /> Remember me
                </label>
                <Link to="/forgot-password">Forgot password?</Link>
              </div>
            )}
            {register && (
              <small>
                By continuing you agree to our <Link to="/terms">Terms</Link> and{" "}
                <Link to="/privacy">Privacy Policy</Link>.
              </small>
            )}
            {msg && (
              <p
                className={"formMsg" + (/^Password updated/.test(msg) ? " ok" : "")}
                role={/^Password updated/.test(msg) ? "status" : "alert"}
              >
                {msg}
              </p>
            )}
            <button className="submit" disabled={busy} aria-busy={busy}>
              {busy && <span className="spin" aria-hidden="true" />}
              {busy
                ? "Please wait…"
                : register
                  ? "Create My Account"
                  : login
                    ? "Sign In"
                    : sent
                      ? "Save new password"
                      : "Send verification code"}
            </button>
            {login && (
              <button type="button" className="authLink" onClick={() => L(!legacy)}>
                {legacy
                  ? "Sign in with your username instead"
                  : "Sign in with an email address instead"}
              </button>
            )}
          </form>
          <p className="authAlt">
            {register ? "Already have an account?" : login ? "New to IELTS Track AI?" : ""}
            <Link to={(login ? "/register" : "/login") + "?next=" + encodeURIComponent(next)}>
              {login ? "Create an account" : register ? "Sign in" : "Back to sign in"}
            </Link>
          </p>
          <p className="authGuest">
            <Link to="/dashboard">Continue as guest</Link> · no account needed
          </p>
        </div>
      </section>
      <AuthStage />
    </main>
  );
}
