"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { signOut } from "@/lib/auth/client";

type Me = {
  userid?: string;
  name?: string;
  email?: string | null;
  guest?: boolean;
  hasName?: boolean;
};

export function SiteHeader() {
  const pathname = usePathname();
  const [me, setMe] = useState<Me | null | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/me", { credentials: "same-origin" });
        if (!res.ok) {
          if (!cancelled) setMe(null);
          return;
        }
        const data = await res.json();
        if (!cancelled) setMe(data);
      } catch {
        if (!cancelled) setMe(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  return (
    <header className="site-header">
      <h1>
        <Link href="/">
          Pokémon <span>Showdown</span>
        </Link>
      </h1>
      <Link href="/lobby">Lobby</Link>
      <Link href="/ladder">Ladder</Link>
      <Link href="/demo">Demo</Link>
      <Link href="/admin">Admin</Link>
      <span className="row" style={{ marginLeft: 8 }}>
        {me === undefined ? (
          <span className="muted">…</span>
        ) : me ? (
          <>
            <span>
              {me.hasName ? <strong>{me.name}</strong> : <em>no name yet</em>}
            </span>
            <span className="badge">{me.guest ? "guest" : me.email || "signed in"}</span>
            <button
              type="button"
              className="secondary"
              onClick={async () => {
                await signOut();
                setMe(null);
                window.location.href = "/login";
              }}
            >
              Sign out
            </button>
          </>
        ) : (
          <Link href="/login">
            <button type="button">Sign in</button>
          </Link>
        )}
      </span>
    </header>
  );
}
