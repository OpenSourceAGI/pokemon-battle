"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "@/lib/auth/client";

type Providers = { google: boolean; guest: boolean; emailPassword: boolean };

export default function LoginPage() {
  const router = useRouter();
  const [providers, setProviders] = useState<Providers | null>(null);
  const [demoEnabled, setDemoEnabled] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  useEffect(() => {
    fetch("/api/config")
      .then((r) => r.json())
      .then((data) => {
        setProviders(data.providers);
        setDemoEnabled(!!data.demo?.enabled);
      })
      .catch(() => setProviders({ google: false, guest: true, emailPassword: false }));
  }, []);

  return (
    <div className="panel" style={{ maxWidth: 420, margin: "40px auto", textAlign: "center" }}>
      <h2>Sign in to battle</h2>
      <p className="muted">Spectating and the ladder don’t need an account.</p>
      <div style={{ display: "grid", gap: 10, marginTop: 16 }}>
        {demoEnabled ? (
          <Link href="/demo">
            <button type="button" style={{ width: "100%" }}>
              Enter demo mode
            </button>
          </Link>
        ) : null}
        {providers?.google ? (
          <button
            type="button"
            className="google"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              setError("");
              try {
                await signIn.social({ provider: "google", callbackURL: "/lobby" });
              } catch (err) {
                setError(err instanceof Error ? err.message : String(err));
                setBusy(false);
              }
            }}
          >
            Sign in with Google
          </button>
        ) : (
          <p className="muted">Google sign-in isn’t configured (set GOOGLE_CLIENT_ID / SECRET).</p>
        )}
        <button
          type="button"
          className="secondary"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setError("");
            try {
              await signIn.anonymous();
              router.push("/lobby");
              router.refresh();
            } catch (err) {
              setError(err instanceof Error ? err.message : String(err));
              setBusy(false);
            }
          }}
        >
          Play as guest <small className="muted">(unrated only)</small>
        </button>
        {providers?.emailPassword ? (
          <form
            style={{ display: "grid", gap: 8, textAlign: "left", marginTop: 8 }}
            onSubmit={async (e: FormEvent) => {
              e.preventDefault();
              setBusy(true);
              setError("");
              try {
                const result = await signIn.email({ email, password });
                if (result?.error) throw new Error(result.error.message || "Sign-in failed");
                router.push("/lobby");
                router.refresh();
              } catch (err) {
                setError(err instanceof Error ? err.message : String(err));
                setBusy(false);
              }
            }}
          >
            <label className="field">
              Email
              <input
                className="input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </label>
            <label className="field">
              Password
              <input
                className="input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </label>
            <button type="submit" disabled={busy}>
              Sign in with email
            </button>
          </form>
        ) : null}
      </div>
      {error ? <p className="error">{error}</p> : null}
    </div>
  );
}
