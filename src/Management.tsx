import { useEffect, useState } from "react";
import { api } from "./store";
export default function Management({ data, superuser }: { data: any; superuser: boolean }) {
  const [users, U] = useState<any[]>([]),
    [page, P] = useState(1),
    [search, S] = useState(""),
    [filter, F] = useState(""),
    [msg, M] = useState(""),
    [busy, B] = useState(false),
    [refresh, R] = useState(0);
  useEffect(() => {
    let live = true;
    api("users", null, page)
      .then((r) => {
        if (live) U(r.users);
      })
      .catch((e) => M(e.message));
    return () => {
      live = false;
    };
  }, [page, refresh]);
  async function run(op: string, value?: unknown, id?: unknown) {
    if (busy) return;
    B(true);
    try {
      await api(op, value, id);
      M("Changes saved.");
      R((x) => x + 1);
    } catch (e: any) {
      M(e.message);
    } finally {
      B(false);
    }
  }
  return (
    <div className="grid gap-4 mt-5">
      <h3>Accounts</h3>
      <input
        type="search"
        placeholder="Search this page by name or username"
        value={search}
        onChange={(e) => S(e.target.value)}
      />
      <select aria-label="Filter accounts" onChange={(e) => F(e.target.value)}>
        <option value="">All accounts</option>
        <option>student</option>
        <option>admin</option>
        <option>suspended</option>
      </select>
      {msg && (
        <p className="panel sticky top-0 z-10" role="status">
          {msg}
        </p>
      )}
      {users
        .filter(
          (u) =>
            (!filter || filter === u.role || (filter === "suspended" && u.suspended)) &&
            `${u.full_name} ${u.username}`.toLowerCase().includes(search.toLowerCase()),
        )
        .map((u) => (
          <details key={u.id} className="panel">
            <summary>
              {u.full_name} · {u.username || "Email account"} · {u.role}
            </summary>
            <p>
              Joined {new Date(u.created).toLocaleDateString()} ·{" "}
              {u.suspended ? "Suspended" : "Active"}{" "}
              {u.deletion_requested_at && " · Deletion requested"}
            </p>
            {!u.self && u.role !== "super_admin" && (superuser || u.role === "student") && (
              <div className="flex gap-4 flex-wrap">
                <button
                  disabled={busy}
                  onClick={() =>
                    confirm("Change account status?") &&
                    run(u.suspended ? "reactivate" : "suspend", null, u.id)
                  }
                >
                  {u.suspended ? "Reactivate" : "Suspend"}
                </button>
                {superuser && (
                  <button
                    disabled={busy}
                    onClick={() =>
                      confirm("Change administrator access?") &&
                      run("role", u.role === "admin" ? "student" : "admin", u.id)
                    }
                  >
                    {u.role === "admin" ? "Revoke admin" : "Grant admin"}
                  </button>
                )}
              </div>
            )}
          </details>
        ))}
      <div className="row">
        <button disabled={page === 1} onClick={() => P(page - 1)}>
          Previous
        </button>
        Page {page}
        <button disabled={users.length < 50} onClick={() => P(page + 1)}>
          Next
        </button>
      </div>
      {superuser ? (
        <>
          <h3>Recent audit events</h3>
          {data.audit.map((a: any, i: number) => (
            <p key={i}>
              {new Date(a.now).toLocaleString()} · {a.op} · {a.user} {a.target && `→ ${a.target}`}
            </p>
          ))}
        </>
      ) : (
        <>
          <form
            className="panel"
            onSubmit={(e) => {
              e.preventDefault();
              run("announcement", new FormData(e.currentTarget).get("note"));
            }}
          >
            <label>
              Student announcement
              <textarea name="note" defaultValue={data.announcement || ""} />
            </label>
            <button className="btn" disabled={busy}>
              Publish
            </button>
          </form>
          <h3>Mini mock questions</h3>
          {data.tests.map((t: any[], i: number) => (
            <details key={i} className="panel">
              <summary>{t[0]}</summary>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  run("mock", new FormData(e.currentTarget).getAll("item"), i);
                }}
              >
                {t.flat().map((x, j) => (
                  <label key={j}>
                    {
                      [
                        "Title",
                        "Passage",
                        "Question 1",
                        "Answer 1",
                        "Question 2",
                        "Answer 2",
                        "Question 3",
                        "Answer 3",
                      ][j]
                    }
                    <textarea required name="item" defaultValue={x} />
                  </label>
                ))}
                <button className="btn" disabled={busy}>
                  Save mock
                </button>
              </form>
            </details>
          ))}
        </>
      )}
    </div>
  );
}
