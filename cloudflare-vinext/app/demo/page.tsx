"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { signIn, signOut } from "@/lib/auth/client";

type Persona = {
  email: string;
  password: string;
  name: string;
  showdownName: string;
  blurb: string;
  admin?: boolean;
};

export default function DemoPage() {
  const router = useRouter();
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [seeded, setSeeded] = useState(false);
  const [personas, setPersonas] = useState<Persona[]>([]);
  const [passwordHint, setPasswordHint] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function load() {
    setError("");
    const res = await fetch("/api/demo/personas");
    const data = await res.json();
    setEnabled(!!data.enabled);
    setSeeded(!!data.seeded);
    setPersonas(data.personas || []);
    setPasswordHint(data.passwordHint || "");
  }

  useEffect(() => {
    void load();
  }, []);

  async function ensureSeeded() {
    if (seeded) return true;
    setMessage("Seeding demo data…");
    const res = await fetch("/api/demo/seed", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error || `Seed failed (${res.status})`);
      setMessage("");
      return false;
    }
    setSeeded(true);
    setMessage(
      `Seeded ${data.users} users, ${data.ladder} ladder rows, ${data.battles} battles.`,
    );
    return true;
  }

  async function enterAs(persona: Persona) {
    setBusy(persona.email);
    setError("");
    try {
      if (!(await ensureSeeded())) {
        setBusy(null);
        return;
      }
      await signOut().catch(() => undefined);
      const result = await signIn.email({
        email: persona.email,
        password: persona.password,
      });
      if (result?.error) {
        throw new Error(result.error.message || "Sign-in failed");
      }
      router.push(persona.admin ? "/admin" : "/lobby");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setBusy(null);
    }
  }

  if (enabled === null) return <p className="muted">Loading demo…</p>;

  if (!enabled) {
    return (
      <div className="panel" style={{ maxWidth: 520, margin: "40px auto" }}>
        <h2>Demo mode is off</h2>
        <p className="muted">
          Set <code>DEMO_MODE=true</code> in <code>.dev.vars</code> (and{" "}
          <code>EMAIL_PASSWORD_LOGIN=true</code> or rely on DEMO_MODE) then restart{" "}
          <code>npm run dev</code>.
        </p>
        <Link href="/login">
          <button type="button">Normal sign-in</button>
        </Link>
      </div>
    );
  }

  return (
    <div>
      <section className="hero" style={{ paddingTop: 24 }}>
        <p className="badge" style={{ display: "inline-block", marginBottom: 12 }}>
          Demo mode · seeded D1 data
        </p>
        <h2>Try a populated lobby</h2>
        <p>
          Click a persona to sign in with a documented demo account. Ladder ranks, open
          challenges, and finished battles are already in D1 — no live PS traffic needed.
        </p>
        <div className="row" style={{ marginTop: 12 }}>
          <button
            type="button"
            className="secondary"
            disabled={!!busy}
            onClick={async () => {
              setBusy("seed");
              setError("");
              try {
                const res = await fetch("/api/demo/seed", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({}),
                });
                const data = await res.json().catch(() => ({}));
                if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
                setSeeded(true);
                setMessage(
                  `Seeded ${data.users} users, ${data.ladder} ladder rows, ${data.battles} battles.`,
                );
                await load();
              } catch (err) {
                setError(err instanceof Error ? err.message : String(err));
              } finally {
                setBusy(null);
              }
            }}
          >
            {seeded ? "Re-seed demo data" : "Seed demo data"}
          </button>
          <Link href="/ladder">
            <button type="button" className="secondary">
              View ladder
            </button>
          </Link>
          <Link href="/lobby">
            <button type="button" className="secondary">
              Lobby
            </button>
          </Link>
        </div>
        {message ? <p className="muted" style={{ marginTop: 10 }}>{message}</p> : null}
        {error ? <p className="error">{error}</p> : null}
        <p className="muted" style={{ marginTop: 8, fontSize: 13 }}>
          Default demo password for trainers: <code>{passwordHint || "DemoPlay123!"}</code>
          {" · "}
          Admin: <code>DemoAdmin123!</code>
        </p>
      </section>

      <div className="demo-grid">
        {personas.map((p) => (
          <button
            key={p.email}
            type="button"
            className="demo-card"
            disabled={!!busy}
            onClick={() => void enterAs(p)}
          >
            <div className="row" style={{ justifyContent: "space-between", width: "100%" }}>
              <strong>{p.showdownName}</strong>
              {p.admin ? <span className="badge">admin</span> : null}
            </div>
            <span className="muted" style={{ fontSize: 13 }}>
              {p.email}
            </span>
            <p style={{ margin: "8px 0 0", textAlign: "left", color: "var(--muted)", fontSize: 14 }}>
              {p.blurb}
            </p>
            <span style={{ marginTop: 12, fontWeight: 650 }}>
              {busy === p.email ? "Signing in…" : "Enter as this trainer →"}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
