"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { FormatInfo } from "@/lib/pokemon/formats";

type Me = {
  userid?: string;
  name?: string;
  guest?: boolean;
  hasName?: boolean;
};

type BattleRow = {
  id: string;
  format: string;
  rated: number;
  status: string;
  p1: string;
  p2: string | null;
  winner: string | null;
};

export default function LobbyPage() {
  const router = useRouter();
  const [me, setMe] = useState<Me | null>(null);
  const [formats, setFormats] = useState<FormatInfo[]>([]);
  const [open, setOpen] = useState<BattleRow[]>([]);
  const [mine, setMine] = useState<BattleRow[]>([]);
  const [format, setFormat] = useState("gen9randombattle");
  const [team, setTeam] = useState("");
  const [opponent, setOpponent] = useState("");
  const [rated, setRated] = useState(true);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [nameError, setNameError] = useState("");
  const [battleWorkerBound, setBattleWorkerBound] = useState(false);
  const [loading, setLoading] = useState(true);

  const selected = useMemo(() => formats.find((f) => f.id === format), [formats, format]);
  const sections = useMemo(() => {
    const map: Record<string, FormatInfo[]> = {};
    for (const f of formats) (map[f.section || "Other"] ||= []).push(f);
    return map;
  }, [formats]);

  async function refresh() {
    setLoading(true);
    setError("");
    try {
      const [configRes, meRes, formatsRes] = await Promise.all([
        fetch("/api/config"),
        fetch("/api/me", { credentials: "same-origin" }),
        fetch("/api/formats"),
      ]);
      const config = await configRes.json();
      setBattleWorkerBound(!!config.battleWorkerBound);
      setFormats(await formatsRes.json());

      if (!meRes.ok) {
        setMe(null);
        setLoading(false);
        return;
      }
      const profile = await meRes.json();
      setMe(profile);
      if (profile.hasName) {
        const [openRes, mineRes] = await Promise.all([
          fetch("/api/battles?status=waiting&limit=20"),
          fetch(`/api/battles?user=${profile.userid}&limit=10`),
        ]);
        setOpen(await openRes.json());
        setMine(await mineRes.json());
        if (profile.guest) setRated(false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void refresh();
  }, []);

  if (loading) return <p className="muted">Loading…</p>;
  if (!me) {
    return (
      <div className="panel">
        <p>You need to sign in to use the lobby.</p>
        <Link href="/login">
          <button type="button">Sign in</button>
        </Link>
      </div>
    );
  }

  if (!me.hasName) {
    return (
      <div className="panel" style={{ maxWidth: 420, margin: "40px auto" }}>
        <h2>Choose your trainer name</h2>
        <p className="muted">Opponents and the ladder will see this. It can’t be changed later.</p>
        <form
          className="row"
          onSubmit={async (e: FormEvent) => {
            e.preventDefault();
            setNameError("");
            const res = await fetch("/api/users", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              credentials: "same-origin",
              body: JSON.stringify({ name }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
              setNameError(data.error || `HTTP ${res.status}`);
              return;
            }
            await refresh();
          }}
        >
          <input
            className="input"
            maxLength={18}
            placeholder="Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            style={{ flex: 1 }}
            required
          />
          <button type="submit">Save</button>
        </form>
        {nameError ? <p className="error">{nameError}</p> : null}
      </div>
    );
  }

  const formatName = (id: string) => formats.find((f) => f.id === id)?.name || id;

  return (
    <div>
      {!battleWorkerBound ? (
        <div className="panel">
          <p className="muted" style={{ margin: 0 }}>
            Battle Worker not bound — challenges are stored in D1; live simulator battles need{" "}
            <code>BATTLE_WORKER</code> → <code>pokemon-showdown</code> (see README).
          </p>
        </div>
      ) : null}
      <div className="grid-2">
        <div className="panel">
          <h2>New battle</h2>
          <form
            onSubmit={async (e: FormEvent) => {
              e.preventDefault();
              setError("");
              const res = await fetch("/api/battles", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "same-origin",
                body: JSON.stringify({
                  format,
                  team: team || undefined,
                  opponent: opponent || undefined,
                  rated,
                }),
              });
              const data = await res.json().catch(() => ({}));
              if (!res.ok) {
                setError(data.error || `HTTP ${res.status}`);
                return;
              }
              router.push(`/battle/${data.id}`);
            }}
          >
            <label className="field">
              Format
              <select className="select" value={format} onChange={(e) => setFormat(e.target.value)}>
                {Object.entries(sections).map(([section, list]) => (
                  <optgroup key={section} label={section}>
                    {list.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>
            {!selected?.team ? (
              <label className="field">
                Team (paste an export from the teambuilder)
                <textarea className="textarea" value={team} onChange={(e) => setTeam(e.target.value)} spellCheck={false} />
              </label>
            ) : null}
            <label className="field">
              Opponent (optional)
              <input className="input" maxLength={18} value={opponent} onChange={(e) => setOpponent(e.target.value)} />
            </label>
            <label className="row" style={{ marginBottom: 12 }}>
              <input
                type="checkbox"
                checked={rated && !me.guest}
                disabled={!!me.guest}
                onChange={(e) => setRated(e.target.checked)}
              />
              Rated{me.guest ? " (sign in with Google to play rated)" : ""}
            </label>
            <button type="submit">Create battle</button>
            {error ? <p className="error">{error}</p> : null}
          </form>
        </div>
        <div className="panel">
          <h2>Open challenges</h2>
          {open.length ? (
            <table className="data">
              <tbody>
                {open.map((b) => (
                  <tr key={b.id}>
                    <td>{b.p1}</td>
                    <td>
                      {formatName(b.format)}
                      {!b.rated ? (
                        <>
                          {" "}
                          <span className="badge">unrated</span>
                        </>
                      ) : null}
                    </td>
                    <td>
                      <Link href={`/battle/${b.id}`}>{b.p1 === me.userid ? "Open" : "Join"}</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="muted">No one is waiting. Create a battle!</p>
          )}
          <h2 style={{ marginTop: 20 }}>Your battles</h2>
          {mine.length ? (
            <table className="data">
              <tbody>
                {mine.map((b) => (
                  <tr key={b.id}>
                    <td>{formatName(b.format)}</td>
                    <td>vs {(b.p1 === me.userid ? b.p2 : b.p1) || "…"}</td>
                    <td>
                      {b.status === "ended"
                        ? b.winner === me.userid
                          ? "Won"
                          : b.winner
                            ? "Lost"
                            : "Tie"
                        : b.status}
                    </td>
                    <td>
                      <Link href={`/battle/${b.id}`}>View</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="muted">None yet.</p>
          )}
        </div>
      </div>
    </div>
  );
}
