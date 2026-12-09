"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

type Battle = {
  id: string;
  format: string;
  rated: number;
  status: string;
  p1: string;
  p2: string | null;
  winner: string | null;
  turns: number | null;
  log: string | null;
  note?: string;
  error?: string;
};

export default function BattlePage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const [battle, setBattle] = useState<Battle | null>(null);
  const [error, setError] = useState("");
  const [joining, setJoining] = useState(false);
  const [config, setConfig] = useState<{ battleWorkerBound?: boolean }>({});

  useEffect(() => {
    fetch("/api/config")
      .then((r) => r.json())
      .then(setConfig)
      .catch(() => setConfig({}));
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/battles/${id}`, { credentials: "same-origin" });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
        if (!cancelled) setBattle(data);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (error) {
    return (
      <div className="panel">
        <p className="error">{error}</p>
        <Link href="/lobby">Back to lobby</Link>
      </div>
    );
  }
  if (!battle) return <p className="muted">Loading battle…</p>;

  return (
    <div>
      <div className="panel">
        <div className="row" style={{ marginBottom: 10 }}>
          <h2 style={{ margin: 0, flex: 1 }}>
            Battle <code>{battle.id}</code>
          </h2>
          <span className="badge">{battle.status}</span>
          {battle.rated ? <span className="badge">rated</span> : <span className="badge">unrated</span>}
        </div>
        <p>
          <strong>{battle.format}</strong> — {battle.p1} vs {battle.p2 || "waiting for opponent"}
        </p>
        {battle.winner != null ? (
          <p className="muted">
            Winner: {battle.winner || "tie"}
            {battle.turns != null ? ` · ${battle.turns} turns` : ""}
          </p>
        ) : null}

        {battle.status === "waiting" ? (
          <div className="row" style={{ marginTop: 12 }}>
            <button
              type="button"
              disabled={joining}
              onClick={async () => {
                setJoining(true);
                setError("");
                try {
                  const res = await fetch(`/api/battles/${id}/join`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    credentials: "same-origin",
                    body: "{}",
                  });
                  const data = await res.json().catch(() => ({}));
                  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
                  window.location.reload();
                } catch (err) {
                  setError(err instanceof Error ? err.message : String(err));
                  setJoining(false);
                }
              }}
            >
              Join as player 2
            </button>
          </div>
        ) : null}

        {!config.battleWorkerBound ? (
          <p className="muted" style={{ marginTop: 16 }}>
            Live WebSocket protocol needs the battle simulator Worker. Deploy{" "}
            <code>cloudflare/</code> as <code>pokemon-showdown</code>, then uncomment{" "}
            <code>BATTLE_WORKER</code> in <code>cloudflare.config.ts</code>.
          </p>
        ) : (
          <p className="muted" style={{ marginTop: 16 }}>
            Battle Worker is bound. Open a WebSocket to{" "}
            <code>/api/battles/{id}/ws</code> (proxied) to play or spectate.
          </p>
        )}
      </div>

      {battle.log ? (
        <div className="panel">
          <h2>Replay log</h2>
          <pre style={{ whiteSpace: "pre-wrap", fontSize: 13, maxHeight: 420, overflow: "auto" }}>
            {battle.log}
          </pre>
        </div>
      ) : null}

      {error ? <p className="error">{error}</p> : null}
      <Link href="/lobby">← Lobby</Link>
    </div>
  );
}
