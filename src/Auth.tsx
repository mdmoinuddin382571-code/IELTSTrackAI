import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { Eye, EyeOff } from "lucide-react";
import { Logo, Photos, lessons } from "./Public";
import { account, remember } from "./store";
import { destination } from "./routes";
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
export default function Auth({ page }: { page: string }) {
  const register = page === "register",
    login = page === "login",
    recovery = !register && !login;
  const [busy, B] = useState(false),
    [msg, M] = useState(""),
    [method, methodSet] = useState("email"),
    [sent, S] = useState(""),
    [legacy, L] = useState(false);
  if (page === "auth/callback" || page === "verify-email")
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
    <main className="wrap hero">
      <div>
        <Logo />
        <br />
        <h2>
          {register
            ? "Create your account"
            : login
              ? "Welcome back"
              : sent
                ? "Reset password"
                : "Forgot password?"}
        </h2>
        <form
          className="grid gap-3 max-w-md"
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
                const { handle } = await account(page, { ...values, remember: persist });
                remember(handle, persist);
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
          {msg && <p role="status">{msg}</p>}
          <button className="btn w-full" disabled={busy}>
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
            <button type="button" onClick={() => L(!legacy)}>
              {legacy ? "Sign in with username" : "Already have an email-based account?"}
            </button>
          )}
        </form>
        <p>
          <Link to={(login ? "/register" : "/login") + "?next=" + encodeURIComponent(next)}>
            {login ? "Create a free account" : "Back to sign in"}
          </Link>
        </p>
        <Link className="btn light" to="/">
          Continue as guest →
        </Link>
      </div>
      <Photos />
    </main>
  );
}
