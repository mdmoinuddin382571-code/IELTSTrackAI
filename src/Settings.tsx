import { useState, type FormEvent } from "react";
import { Link } from "react-router";
import { account, day, remember, useStudent } from "./store";
import { Code, Contact, Password } from "./Auth";
import AppImage from "./AppImage";
function Recovery({ method }: { method: "email" | "phone" }) {
  const { profile, updateProfile } = useStudent();
  const [msg, M] = useState(""),
    [busy, B] = useState(false),
    [pending, P] = useState(() => {
      // Set by registration after it sent a verification code to the recovery email.
      const waiting = method === "email" ? sessionStorage.getItem("pending-recovery") : null;
      if (waiting) sessionStorage.removeItem("pending-recovery");
      return waiting || "";
    });
  const label = method === "phone" ? "Phone" : "Email";
  return (
    <form
      className="panel grid gap-3"
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy) return;
        const form = e.currentTarget;
        const op =
          (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "remove"
            ? "remove"
            : pending
              ? "verify"
              : "enroll";
        const fields = Object.fromEntries(new FormData(form));
        B(true);
        M("");
        try {
          const result = await account(op, {
            ...fields,
            method,
            contact: pending || fields.contact,
          });
          if (op === "enroll") {
            P(String(fields.contact));
            M("Check for a verification code. Your method is not changed until confirmed.");
          } else {
            updateProfile(result);
            P("");
            form.reset();
            M(op === "remove" ? "Method removed." : "Verified.");
          }
        } catch (e: any) {
          M(e.message);
        } finally {
          B(false);
        }
      }}
    >
      <h3>{label}</h3>
      <p>
        {profile[method] ? `Verified · ${profile[method]}` : "No verified " + label.toLowerCase()}
      </p>
      {pending ? (
        <>
          <p>{pending}</p>
          <Code />
          <button
            type="button"
            onClick={() => {
              P("");
              M("");
            }}
          >
            Cancel verification
          </button>
        </>
      ) : (
        <Contact method={method} />
      )}
      <label>
        Current password
        <input required name="current" type="password" autoComplete="current-password" />
      </label>
      <button className="btn" disabled={busy}>
        {busy ? "Please wait…" : pending ? "Verify code" : "Send code"}
      </button>
      {!pending && profile.email && profile.phone && (
        <button value="remove" formNoValidate disabled={busy}>
          Remove {method}
        </button>
      )}
      <span role="status">{msg}</span>
    </form>
  );
}
export default function Settings() {
  const { s, save, profile, demo, logout, name, updateProfile } = useStudent();
  const [busy, B] = useState(false),
    [msg, M] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const fields = Object.fromEntries(new FormData(e.currentTarget));
    const op = e.currentTarget.name;
    if (op === "deleteRequest" && !confirm("Request account deletion for review?")) return;
    B(true);
    M("");
    try {
      const result = demo ? null : await account(op, fields);
      if (op === "password" || op === "logoutAll") {
        remember();
        location.replace("/");
        return;
      }
      if (result) updateProfile(result);
      if (op === "profile")
        save({
          name: String(fields.name).trim(),
          birth: fields.birth,
          language: fields.language,
          zone: fields.zone,
          notifications: !!fields.notifications,
          reminder: fields.reminder,
        });
      M(op === "deleteRequest" ? "Deletion requested." : "Profile updated.");
    } catch (e: any) {
      M(e.message);
    } finally {
      B(false);
    }
  }
  return (
    <div className="grid gap-5 max-w-3xl">
      <h2>Profile & settings</h2>
      {msg && (
        <div role="status" className="panel sticky top-2 z-10">
          {msg}
        </div>
      )}
      <form name="profile" className="panel grid gap-3" onSubmit={submit}>
        <h3>Personal information</h3>
        {s.avatar && (
          <AppImage
            avatar
            className="rounded-full size-20 object-cover"
            src={s.avatar}
            alt="Profile photo"
          />
        )}
        <label>
          Profile picture · JPEG, PNG or WebP, up to 100 KB
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              if (
                file.size > 100000 ||
                !["image/png", "image/jpeg", "image/webp"].includes(file.type)
              ) {
                M("Choose a supported image under 100 KB.");
                return;
              }
              const reader = new FileReader();
              reader.onload = async () => {
                const picture = new Image();
                picture.src = String(reader.result);
                try {
                  await picture.decode();
                } catch {
                  M("This photo could not be decoded. Choose a different image.");
                  return;
                }
                save({ avatar: picture.src });
              };
              reader.onerror = () => M("Image could not be read.");
              reader.readAsDataURL(file);
            }}
          />
        </label>
        {s.avatar && (
          <button type="button" onClick={() => save({ avatar: null })}>
            Remove photo
          </button>
        )}
        <label>
          Full name
          <input name="name" defaultValue={s.name || name} required maxLength={100} />
        </label>
        {!demo && (
          <label>
            Username
            <input
              required
              pattern="[a-zA-Z0-9_]{3,24}"
              name="username"
              defaultValue={profile.username || ""}
            />
          </label>
        )}
        <label>
          Date of birth (optional)
          <input type="date" name="birth" max={day()} defaultValue={s.birth} />
        </label>
        <h3>Preferences</h3>
        <label>
          Language
          <select name="language" defaultValue={s.language}>
            <option>English</option>
            <option>বাংলা</option>
            <option>English + বাংলা</option>
          </select>
        </label>
        <label>
          Time zone
          <select
            name="zone"
            defaultValue={s.zone || Intl.DateTimeFormat().resolvedOptions().timeZone}
          >
            {["UTC", ...Intl.supportedValuesOf("timeZone")].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <label>
          <input type="checkbox" name="notifications" defaultChecked={s.notifications !== false} />{" "}
          Study notifications
        </label>
        <label>
          Daily reminder preference
          <input type="time" name="reminder" defaultValue={s.reminder} />
        </label>
        <button disabled={busy} className="btn">
          Save profile
        </button>
        <Link to="/onboarding">Edit study preferences →</Link>
      </form>
      {!demo && (
        <>
          <h2>Account recovery</h2>
          <p>
            Verify at least one contact for password resets. Code delivery depends on the configured
            email and SMS services.
          </p>
          <Recovery method="email" />
          <Recovery method="phone" />
          <form name="password" className="panel grid gap-3" onSubmit={submit}>
            <h3>Security</h3>
            <Password current label="Current password" field="current" />
            <Password label="New password" />
            <button className="btn" disabled={busy}>
              Update password & sign out
            </button>
          </form>
          <form name="logoutAll" className="panel" onSubmit={submit}>
            <h3>Active app sessions</h3>
            {profile.sessions.map((x: any) => (
              <p key={x.created_at}>Signed in {new Date(x.created_at).toLocaleString()}</p>
            ))}
            <button disabled={busy}>Sign out everywhere</button>
          </form>
          <form className="panel grid gap-3" name="deleteRequest" onSubmit={submit}>
            <h3>Account · Active</h3>
            {profile.deletion_requested_at ? (
              "Deletion requested"
            ) : (
              <>
                <label>
                  Current password
                  <input type="password" name="current" autoComplete="current-password" required />
                </label>
                <button disabled={busy}>Request account deletion</button>
              </>
            )}
          </form>
        </>
      )}
      <a
        download="study-data.json"
        href={"data:application/json;charset=utf-8," + encodeURIComponent(JSON.stringify(s))}
      >
        Export study data
      </a>
      <button className="btn" onClick={logout}>
        Log out
      </button>
    </div>
  );
}
