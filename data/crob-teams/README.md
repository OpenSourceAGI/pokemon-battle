# crob.at team fixtures

Offline fixtures scraped from public [crob.at](https://crob.at/) HTML pages for lobby/demo/battle seeding and sim tests.

## Policy

- Respects `robots.txt`: only public pages under `/` (listings + team pages).
- Does **not** call `/api/` or `/auth/`.
- Uses embedded JSON-LD `ItemList` / `CreativeWork` plus the public export textarea.
- Default crawl delay: 2500ms with a descriptive User-Agent.

## Files

| File | Purpose |
| --- | --- |
| `index.json` | Manifest, format counts, scrape metadata |
| `teams.json` | Full fixture set (export + packed) |
| `seed.json` | Compact packed teams keyed by format (demo/lobby) |
| `by-format/*.json` | Per-format slices |

Scraped at: `2026-12-09T07:21:22.553Z`  
Teams: **1000** across **75** formats  
Packed: **1000**  

## Refresh

```sh
node build
node tools/crob-teams/scrape.js --limit=1000 --delay-ms=2000
```
