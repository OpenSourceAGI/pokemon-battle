"use client";

import { useEffect, useState } from "react";
import type { FormatInfo } from "@/lib/pokemon/formats";

type LadderRow = {
  userid: string;
  name: string | null;
  elo: number;
  w: number;
  l: number;
  t: number;
};

export default function LadderPage() {
  const [formats, setFormats] = useState<FormatInfo[]>([]);
  const [format, setFormat] = useState("gen9randombattle");
  const [rows, setRows] = useState<LadderRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/formats")
      .then((r) => r.json())
      .then((list: FormatInfo[]) => {
        setFormats(list.filter((f) => f.rated));
      });
  }, []);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/ladder/${format}`)
      .then((r) => r.json())
      .then((data) => setRows(data))
      .finally(() => setLoading(false));
  }, [format]);

  return (
    <div className="panel">
      <div className="row" style={{ marginBottom: 12 }}>
        <h2 style={{ margin: 0, flex: 1 }}>Ladder</h2>
        <select
          className="select"
          style={{ width: "auto" }}
          value={format}
          onChange={(e) => setFormat(e.target.value)}
        >
          {formats.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name}
            </option>
          ))}
        </select>
      </div>
      {loading ? (
        <p className="muted">Loading…</p>
      ) : rows.length ? (
        <table className="data">
          <thead>
            <tr>
              <th>#</th>
              <th>Name</th>
              <th>Elo</th>
              <th>W</th>
              <th>L</th>
              <th>T</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.userid}>
                <td>{i + 1}</td>
                <td>{r.name || r.userid}</td>
                <td>{Math.round(r.elo)}</td>
                <td>{r.w}</td>
                <td>{r.l}</td>
                <td>{r.t}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="muted">No rated battles in this format yet.</p>
      )}
    </div>
  );
}
