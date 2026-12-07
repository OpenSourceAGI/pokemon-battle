"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "@/lib/auth/client";

type Providers = { google: boolean; guest: boolean; emailPassword: boolean };

export default function LoginPage() {
  const router = useRouter();
  const [providers, setProviders] = useState<Providers | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/config")
      .then((r) => r.json())
      .then((data) => setProviders(data.providers))
      .catch(() => setProviders({ google: false, guest: true, emailPassword: false }));
  }, []);

  return (
    <div className="panel" style={{ maxWidth: 420, margin: "40px auto", textAlign: "center" }}>
      <h2>Sign in to battle</h2>
      <p className="muted">Spectating and the ladder don’t need an account.</p>
      <div style={{ display: "grid", gap: 10, marginTop: 16 }}>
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
      </div>
      {error ? <p className="error">{error}</p> : null}
    </div>
  );
}
