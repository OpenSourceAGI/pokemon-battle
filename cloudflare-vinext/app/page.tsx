import Link from "next/link";

export default function HomePage() {
  return (
    <div>
      <section className="hero">
        <p className="badge" style={{ display: "inline-block", marginBottom: 12 }}>
          vinext · Cloudflare Workers · Better Auth · Drizzle D1
        </p>
        <h2>Battle on the edge.</h2>
        <p>
          This is the Pokémon Showdown Cloudflare app adapted to the vinext harness:
          Next.js App Router on Workers, Better Auth sessions in D1 via Drizzle, and an
          optional service binding to the battle simulator Worker.
        </p>
        <div className="row" style={{ marginTop: 20 }}>
          <Link href="/demo">
            <button type="button">Try demo</button>
          </Link>
          <Link href="/lobby">
            <button type="button" className="secondary">
              Open lobby
            </button>
          </Link>
          <Link href="/login">
            <button type="button" className="secondary">
              Sign in
            </button>
          </Link>
          <Link href="/ladder">
            <button type="button" className="secondary">
              Ladder
            </button>
          </Link>
        </div>
      </section>

      <div className="grid-2">
        <div className="panel">
          <h2>Demo & admin</h2>
          <p className="muted">
            <Link href="/demo">/demo</Link> seeds trainers, ladder ranks, and open challenges so
            the lobby feels alive. <Link href="/admin">/admin</Link> (protected) inspects users,
            sessions, battles, and can reset seed data.
          </p>
        </div>
        <div className="panel">
          <h2>Simulator</h2>
          <p className="muted">
            Live battles and team validation run in <code>../cloudflare</code> (Durable Objects).
            Bind <code>BATTLE_WORKER</code> to enable them from this app.
          </p>
        </div>
      </div>
    </div>
  );
}
