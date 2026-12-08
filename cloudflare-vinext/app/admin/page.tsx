"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

type Overview = {
  viewer: { email: string | null; name: string | null };
  counts: {
    authUsers: number;
    sessions: number;
    showdownUsers: number;
    battles: number;
    waitingChallenges: number;
    ladderRows: number;
    demoBattles: number;
  };
  demo: { enabled: boolean; seeded?: boolean; demoUsers?: number };
  providers: { google: boolean; guest: boolean; emailPassword: boolean };
  battleWorkerBound: boolean;
  recentBattles: Array<{
    id: string;
    format: string;
    status: string;
    p1: string;
    p2: string | null;
    createdAt: number;
  }>;
};

type Tab = "overview" | "users" | "sessions" | "battles" | "ladder";

export default function AdminPage() {
  const [tab, setTab] = useState<Tab>("overview");
  const [overview, setOverview] = useState<Overview | null>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [sessions, setSessions] = useState<any[]>([]);
  const [battles, setBattles] = useState<any[]>([]);
  const [ladder, setLadder] = useState<any[]>([]);
  const [error, setError] = useState("");
  const [forbidden, setForbidden] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  const loadOverview = useCallback(async () => {
    const res = await fetch("/api/admin/overview", { credentials: "same-origin" });
    if (res.status === 401 || res.status === 403) {
      setForbidden(true);
      return;
    }
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    setOverview(data);
    setForbidden(false);
  }, []);

  useEffect(() => {
    loadOverview().catch((err) => setError(err instanceof Error ? err.message : String(err)));
  }, [loadOverview]);

  useEffect(() => {
    if (forbidden) return;
    let cancelled = false;
    (async () => {
      try {
        if (tab === "users") {
          const res = await fetch("/api/admin/users", { credentials: "same-origin" });
          const data = await res.json();
          if (!cancelled && res.ok) setUsers(data.users || []);
        } else if (tab === "sessions") {
          const res = await fetch("/api/admin/sessions", { credentials: "same-origin" });
          const data = await res.json();
          if (!cancelled && res.ok) setSessions(data.sessions || []);
        } else if (tab === "battles") {
          const res = await fetch("/api/admin/battles?limit=80", { credentials: "same-origin" });
          const data = await res.json();
          if (!cancelled && res.ok) setBattles(data.battles || []);
        } else if (tab === "ladder") {
          const res = await fetch("/api/admin/ladder", { credentials: "same-origin" });
          const data = await res.json();
          if (!cancelled && res.ok) setLadder(data.ladder || []);
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [tab, forbidden]);

  if (forbidden) {
    return (
      <div className="panel" style={{ maxWidth: 480, margin: "40px auto" }}>
        <h2>Admin access required</h2>
        <p className="muted">
          Sign in as an allowlisted admin (e.g. demo <code>admin@demo.showdown</code> when{" "}
          <code>DEMO_MODE=true</code>), or set <code>ADMIN_EMAILS</code>.
        </p>
        <div className="row">
          <Link href="/demo">
            <button type="button">Demo personas</button>
          </Link>
          <Link href="/login">
            <button type="button" className="secondary">
              Sign in
            </button>
          </Link>
        </div>
      </div>
    );
  }

  if (!overview) {
    return <p className="muted">{error || "Loading admin…"}</p>;
  }

  const tabs: { id: Tab; label: string }[] = [
    { id: "overview", label: "Overview" },
    { id: "users", label: "Users" },
    { id: "sessions", label: "Sessions" },
    { id: "battles", label: "Battles" },
    { id: "ladder", label: "Ladder" },
  ];

  return (
    <div>
      <div className="row" style={{ marginBottom: 16, justifyContent: "space-between" }}>
        <div>
          <h2 style={{ margin: 0 }}>Admin</h2>
          <p className="muted" style={{ margin: "4px 0 0" }}>
            Signed in as {overview.viewer.name || overview.viewer.email}
          </p>
        </div>
        <div className="row">
          <button
            type="button"
            className="secondary"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              setNote("");
              setError("");
              try {
                const res = await fetch("/api/demo/seed", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  credentials: "same-origin",
                  body: JSON.stringify({ reset: true }),
                });
                const data = await res.json().catch(() => ({}));
                if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
                setNote(
                  `Reset + seeded: ${data.users} users, ${data.battles} battles, ${data.ladder} ladder.`,
                );
                await loadOverview();
                setTab("overview");
              } catch (err) {
                setError(err instanceof Error ? err.message : String(err));
              } finally {
                setBusy(false);
              }
            }}
          >
            Reset & seed demo
          </button>
          <Link href="/demo">
            <button type="button" className="secondary">
              Demo page
            </button>
          </Link>
        </div>
      </div>

      {error ? <p className="error">{error}</p> : null}
      {note ? <p className="muted">{note}</p> : null}

      <div className="row" style={{ marginBottom: 16 }}>
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            className={tab === t.id ? undefined : "secondary"}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "overview" ? (
        <div className="grid-2">
          <div className="panel">
            <h2>Counts</h2>
            <table className="data">
              <tbody>
                {Object.entries(overview.counts).map(([k, v]) => (
                  <tr key={k}>
                    <td>{k}</td>
                    <td>{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="panel">
            <h2>Runtime</h2>
            <p className="muted" style={{ marginTop: 0 }}>
              Demo mode: {overview.demo.enabled ? "on" : "off"}
              {overview.demo.seeded != null ? ` · seeded=${String(overview.demo.seeded)}` : ""}
            </p>
            <p className="muted">
              Providers: guest={String(overview.providers.guest)}, google=
              {String(overview.providers.google)}, email=
              {String(overview.providers.emailPassword)}
            </p>
            <p className="muted">
              Battle worker bound: {String(overview.battleWorkerBound)}
            </p>
            <h2 style={{ marginTop: 16 }}>Recent battles</h2>
            <table className="data">
              <tbody>
                {overview.recentBattles.map((b) => (
                  <tr key={b.id}>
                    <td>
                      <Link href={`/battle/${b.id}`}>{b.id}</Link>
                    </td>
                    <td>{b.status}</td>
                    <td>
                      {b.p1}
                      {b.p2 ? ` vs ${b.p2}` : ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {tab === "users" ? (
        <div className="panel">
          <h2>Auth + Showdown users</h2>
          <table className="data">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Showdown</th>
                <th>Flags</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>{u.name}</td>
                  <td>{u.email}</td>
                  <td>{u.showdownName || "—"}</td>
                  <td>
                    {u.demo ? <span className="badge">demo</span> : null}{" "}
                    {u.isAnonymous ? <span className="badge">guest</span> : null}
                  </td>
                  <td>
                    <button
                      type="button"
                      className="danger"
                      onClick={async () => {
                        if (!confirm(`Delete user ${u.email}?`)) return;
                        const res = await fetch("/api/admin/users", {
                          method: "DELETE",
                          headers: { "Content-Type": "application/json" },
                          credentials: "same-origin",
                          body: JSON.stringify({ userId: u.id }),
                        });
                        const data = await res.json().catch(() => ({}));
                        if (!res.ok) {
                          setError(data.error || `HTTP ${res.status}`);
                          return;
                        }
                        setUsers((prev) => prev.filter((x) => x.id !== u.id));
                      }}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {tab === "sessions" ? (
        <div className="panel">
          <h2>Sessions</h2>
          <p className="muted">Tokens are truncated. Revoke ends that browser session.</p>
          <table className="data">
            <thead>
              <tr>
                <th>User</th>
                <th>Token</th>
                <th>Expires</th>
                <th>IP</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {sessions.map((s) => (
                <tr key={s.id}>
                  <td>
                    {s.name || s.email || s.userId}
                  </td>
                  <td>
                    <code>{s.tokenPreview}</code>
                  </td>
                  <td>{s.expiresAt ? new Date(s.expiresAt).toLocaleString() : "—"}</td>
                  <td>{s.ipAddress || "—"}</td>
                  <td>
                    <button
                      type="button"
                      className="danger"
                      onClick={async () => {
                        const res = await fetch("/api/admin/sessions", {
                          method: "DELETE",
                          headers: { "Content-Type": "application/json" },
                          credentials: "same-origin",
                          body: JSON.stringify({ sessionId: s.id }),
                        });
                        if (!res.ok) {
                          const data = await res.json().catch(() => ({}));
                          setError(data.error || `HTTP ${res.status}`);
                          return;
                        }
                        setSessions((prev) => prev.filter((x) => x.id !== s.id));
                      }}
                    >
                      Revoke
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {tab === "battles" ? (
        <div className="panel">
          <h2>Battles / challenges</h2>
          <table className="data">
            <thead>
              <tr>
                <th>ID</th>
                <th>Format</th>
                <th>Status</th>
                <th>Players</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {battles.map((b) => (
                <tr key={b.id}>
                  <td>
                    <Link href={`/battle/${b.id}`}>{b.id}</Link>
                  </td>
                  <td>{b.format}</td>
                  <td>
                    {b.status}
                    {!b.rated ? (
                      <>
                        {" "}
                        <span className="badge">unrated</span>
                      </>
                    ) : null}
                  </td>
                  <td>
                    {b.p1}
                    {b.p2 ? ` vs ${b.p2}` : ""}
                  </td>
                  <td>
                    <button
                      type="button"
                      className="danger"
                      onClick={async () => {
                        const res = await fetch("/api/admin/battles", {
                          method: "DELETE",
                          headers: { "Content-Type": "application/json" },
                          credentials: "same-origin",
                          body: JSON.stringify({ battleId: b.id }),
                        });
                        if (!res.ok) {
                          const data = await res.json().catch(() => ({}));
                          setError(data.error || `HTTP ${res.status}`);
                          return;
                        }
                        setBattles((prev) => prev.filter((x) => x.id !== b.id));
                      }}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {tab === "ladder" ? (
        <div className="panel">
          <h2>Ladder rows</h2>
          <table className="data">
            <thead>
              <tr>
                <th>Name</th>
                <th>Format</th>
                <th>Elo</th>
                <th>W</th>
                <th>L</th>
                <th>T</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {ladder.map((r) => (
                <tr key={`${r.userid}:${r.format}`}>
                  <td>{r.name || r.userid}</td>
                  <td>{r.format}</td>
                  <td>{Math.round(r.elo)}</td>
                  <td>{r.w}</td>
                  <td>{r.l}</td>
                  <td>{r.t}</td>
                  <td>
                    <button
                      type="button"
                      className="danger"
                      onClick={async () => {
                        const res = await fetch("/api/admin/ladder", {
                          method: "DELETE",
                          headers: { "Content-Type": "application/json" },
                          credentials: "same-origin",
                          body: JSON.stringify({ userid: r.userid, format: r.format }),
                        });
                        if (!res.ok) {
                          const data = await res.json().catch(() => ({}));
                          setError(data.error || `HTTP ${res.status}`);
                          return;
                        }
                        setLadder((prev) =>
                          prev.filter((x) => !(x.userid === r.userid && x.format === r.format)),
                        );
                      }}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}
