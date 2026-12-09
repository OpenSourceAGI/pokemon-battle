#!/usr/bin/env node
/**
 * Scrape public crob.at team pages into data/crob-teams fixtures.
 *
 * Respects https://crob.at/robots.txt:
 * - Allowed: public HTML pages under / (teams listings, team pages)
 * - Disallowed: /api/ and /auth/ (never requested)
 *
 * Prefer structured JSON-LD ItemList / CreativeWork embedded in HTML over
 * brittle DOM scraping. Team exports come from the public #exportText textarea.
 *
 * Usage:
 *   node tools/crob-teams/scrape.js
 *   node tools/crob-teams/scrape.js --limit=100 --delay-ms=1200
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { Teams } = require('../../dist/sim');

const ROOT = path.resolve(__dirname, '../..');
const OUT_DIR = path.join(ROOT, 'data/crob-teams');
const BASE = 'https://crob.at';
const USER_AGENT =
	'PokemonShowdownFixtureBot/1.0 (+https://github.com/vtempest/pokemon-showdown; educational offline fixtures; respects robots.txt; delay>=1s; no /api)';

const MAJOR_FORMATS = [
	'gen9ou',
	'gen9uu',
	'gen9ubers',
	'gen9ru',
	'gen9nu',
	'gen9doublesou',
	'gen9monotype',
	'nationaldex',
	'vgc',
	'champions',
	'gen8ou',
	'gen7ou',
	'gen6ou',
	'gen4ou',
];

/** Soft minimum teams per major format when available on crob.at. */
const MIN_PER_FORMAT = 8;

function parseArgs(argv) {
	const opts = {
		limit: 1000,
		delayMs: 2000,
		pageSize: 20,
		outDir: OUT_DIR,
		resume: true,
	};
	for (const arg of argv) {
		if (arg.startsWith('--limit=')) opts.limit = Number(arg.slice(8));
		else if (arg.startsWith('--delay-ms=')) opts.delayMs = Number(arg.slice(11));
		else if (arg.startsWith('--out=')) opts.outDir = path.resolve(arg.slice(6));
		else if (arg === '--no-resume') opts.resume = false;
		else if (arg === '--help' || arg === '-h') {
			console.log(`Usage: node tools/crob-teams/scrape.js [--limit=1000] [--delay-ms=2000] [--no-resume]`);
			process.exit(0);
		}
	}
	if (!Number.isFinite(opts.limit) || opts.limit < 1) throw new Error('invalid --limit');
	if (!Number.isFinite(opts.delayMs) || opts.delayMs < 1000) {
		throw new Error('--delay-ms must be >= 1000 to stay gentle on crob.at');
	}
	return opts;
}

function sleep(ms) {
	return new Promise(resolve => {
		setTimeout(resolve, ms);
	});
}

function decodeHtmlEntities(text) {
	return text
		.replace(/&amp;/g, '&')
		.replace(/&lt;/g, '<')
		.replace(/&gt;/g, '>')
		.replace(/&quot;/g, '"')
		.replace(/&#x27;/g, "'")
		.replace(/&#39;/g, "'")
		.replace(/&apos;/g, "'")
		.replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
		.replace(/&#x([0-9a-fA-F]+);/g, (_, n) => String.fromCharCode(parseInt(n, 16)));
}

function extractJsonLd(html) {
	const blocks = [];
	const re = /<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi;
	let match;
	while ((match = re.exec(html))) {
		try {
			const data = JSON.parse(match[1]);
			if (Array.isArray(data)) blocks.push(...data);
			else blocks.push(data);
		} catch {
			// ignore malformed blocks
		}
	}
	return blocks;
}

function teamIdFromUrl(url) {
	const m = String(url).match(/crob\.at\/([^/?#]+)/i);
	return m ? m[1] : null;
}

async function fetchText(url, delayMs, attempt = 0) {
	await sleep(delayMs);
	const res = await fetch(url, {
		headers: {
			'User-Agent': USER_AGENT,
			Accept: 'text/html,application/xhtml+xml',
			'Accept-Language': 'en-US,en;q=0.9',
		},
		redirect: 'follow',
	});
	if (res.status === 429 || res.status === 503) {
		if (attempt >= 8) {
			const err = new Error(`HTTP ${res.status} for ${url} after retries`);
			err.status = res.status;
			throw err;
		}
		const retryAfter = Number(res.headers.get('retry-after'));
		const backoff = Number.isFinite(retryAfter) && retryAfter > 0 ?
			retryAfter * 1000 :
			Math.min(60000, 5000 * (2 ** attempt));
		console.error(`\n[rate-limit] ${res.status} on ${url}; sleeping ${backoff}ms (attempt ${attempt + 1})`);
		await sleep(backoff);
		return fetchText(url, delayMs, attempt + 1);
	}
	if (!res.ok) {
		const err = new Error(`HTTP ${res.status} for ${url}`);
		err.status = res.status;
		throw err;
	}
	return res.text();
}

function checkpointPath(outDir) {
	return path.join(outDir, '.scrape-checkpoint.json');
}

function loadCheckpoint(outDir) {
	const file = checkpointPath(outDir);
	if (!fs.existsSync(file)) return null;
	try {
		return JSON.parse(fs.readFileSync(file, 'utf8'));
	} catch {
		return null;
	}
}

function saveCheckpoint(outDir, data) {
	fs.mkdirSync(outDir, { recursive: true });
	fs.writeFileSync(checkpointPath(outDir), `${JSON.stringify(data)}\n`);
}

function listTeamEntries(html) {
	const entries = [];
	for (const block of extractJsonLd(html)) {
		if (block['@type'] !== 'ItemList') continue;
		for (const item of block.itemListElement || []) {
			const id = teamIdFromUrl(item.url);
			if (!id || id === 'teams' || id.startsWith('teams')) continue;
			entries.push({
				id,
				url: item.url.startsWith('http') ? item.url : `${BASE}/${id}`,
				name: decodeHtmlEntities(item.name || id),
				position: item.position,
			});
		}
	}
	return entries;
}

function parseTeamPage(html, fallback) {
	const ld = extractJsonLd(html);
	const work = ld.find(b => b['@type'] === 'CreativeWork') || {};

	const formatMatch = html.match(/data-format="([^"]+)"/);
	const formatNameMatch = html.match(/data-entity-type="format"[^>]*data-entity-name="([^"]+)"/);
	const statusMatch = html.match(/data-validation-status="([^"]+)"/);
	const trustMatch = html.match(/data-trust-band="([^"]+)"/);
	const slugMatch = html.match(/data-team-slug="([^"]+)"/);

	const exportMatch = html.match(/<textarea[^>]*id="exportText"[^>]*>([\s\S]*?)<\/textarea>/i);
	if (!exportMatch) {
		throw new Error(`missing exportText on ${fallback.url}`);
	}
	const exportText = decodeHtmlEntities(exportMatch[1].replace(/\r\n/g, '\n').trim());
	if (!exportText || !exportText.includes('@') && !exportText.includes('Ability:')) {
		// Some pastes may omit @ on species-only lines; still require Ability: for a real set
		if (!/Ability:/i.test(exportText)) {
			throw new Error(`empty/invalid export on ${fallback.url}`);
		}
	}

	let packed = null;
	let setCount = 0;
	try {
		const sets = Teams.import(exportText);
		if (sets && sets.length) {
			packed = Teams.pack(sets);
			setCount = sets.length;
		}
	} catch {
		// Keep the export even if pack fails; tests can skip unparsable rows.
		packed = null;
	}

	const views =
		work.interactionStatistic &&
		work.interactionStatistic.userInteractionCount != null ?
			Number(work.interactionStatistic.userInteractionCount) :
			null;

	return {
		id: slugMatch?.[1] || fallback.id,
		url: fallback.url,
		name: decodeHtmlEntities(work.name || fallback.name || fallback.id),
		author: work.author?.name ? decodeHtmlEntities(work.author.name) : null,
		format: formatMatch?.[1] || null,
		formatName: formatNameMatch?.[1] ? decodeHtmlEntities(formatNameMatch[1]) : null,
		validationStatus: statusMatch?.[1] || null,
		trustBand: trustMatch?.[1] || null,
		views: Number.isFinite(views) ? views : null,
		createdAt: work.dateCreated || null,
		species: Array.isArray(work.about) ?
			work.about.map(a => a.name).filter(Boolean) :
			[],
		setCount,
		packed,
		export: exportText,
		source: 'crob.at',
	};
}

async function collectListing(pathAndQuery, delayMs, seen, bag, maxNew) {
	let page = 1;
	let added = 0;
	while (added < maxNew) {
		const sep = pathAndQuery.includes('?') ? '&' : '?';
		const url = `${BASE}${pathAndQuery}${sep}page=${page}`;
		let html;
		try {
			html = await fetchText(url, delayMs);
		} catch (e) {
			if (e.status === 404) {
				console.error(`[list] ${url} -> 404, stopping`);
				break;
			}
			throw e;
		}
		const entries = listTeamEntries(html);
		if (!entries.length) break;
		let pageNew = 0;
		for (const entry of entries) {
			if (seen.has(entry.id)) continue;
			seen.add(entry.id);
			bag.push(entry);
			added++;
			pageNew++;
			if (added >= maxNew) break;
		}
		console.error(`[list] ${url} -> ${entries.length} entries, +${pageNew} new (bag=${bag.length})`);
		if (pageNew === 0) break;
		page++;
		// Safety: crob listings are 20/page; stop runaway pagination
		if (page > 200) break;
	}
}

function writeOutputs(outDir, teams, meta) {
	fs.mkdirSync(outDir, { recursive: true });
	fs.mkdirSync(path.join(outDir, 'by-format'), { recursive: true });

	const slim = teams.map(t => ({
		id: t.id,
		url: t.url,
		name: t.name,
		author: t.author,
		format: t.format,
		formatName: t.formatName,
		validationStatus: t.validationStatus,
		trustBand: t.trustBand,
		views: t.views,
		createdAt: t.createdAt,
		species: t.species,
		setCount: t.setCount,
		packed: t.packed,
		export: t.export,
		source: t.source,
	}));

	fs.writeFileSync(path.join(outDir, 'teams.json'), `${JSON.stringify(slim, null, '\t')}\n`);

	const byFormat = new Map();
	for (const t of slim) {
		const key = t.format || 'unknown';
		if (!byFormat.has(key)) byFormat.set(key, []);
		byFormat.get(key).push(t);
	}
	const formatCounts = {};
	for (const [fmt, list] of [...byFormat.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
		formatCounts[fmt] = list.length;
		fs.writeFileSync(
			path.join(outDir, 'by-format', `${fmt}.json`),
			`${JSON.stringify(list, null, '\t')}\n`
		);
	}

	const index = {
		...meta,
		teamCount: slim.length,
		formatCounts,
		formats: Object.keys(formatCounts).sort(),
		packedCount: slim.filter(t => t.packed).length,
		validCount: slim.filter(t => t.validationStatus === 'valid').length,
		ids: slim.map(t => t.id),
	};
	fs.writeFileSync(path.join(outDir, 'index.json'), `${JSON.stringify(index, null, '\t')}\n`);

	// Compact seed file for lobby/demo wiring (packed teams only, capped per format)
	const seed = {};
	for (const [fmt, list] of byFormat) {
		if (fmt === 'unknown') continue;
		seed[fmt] = list
			.filter(t => t.packed && t.setCount >= 1)
			.slice(0, 24)
			.map(t => ({
				id: t.id,
				name: t.name,
				packed: t.packed,
				url: t.url,
			}));
	}
	fs.writeFileSync(path.join(outDir, 'seed.json'), `${JSON.stringify(seed, null, '\t')}\n`);

	return index;
}

async function fetchTeamDetails(entries, delayMs, errors, opts = {}) {
	const {
		outDir = null,
		existing = [],
		phase = 'teams',
	} = opts;
	const byId = new Map(existing.map(t => [t.id, t]));
	const teams = [...byId.values()];

	for (let i = 0; i < entries.length; i++) {
		const entry = entries[i];
		if (byId.has(entry.id)) continue;
		process.stderr.write(`\r[team] ${i + 1}/${entries.length} ${entry.id} (${teams.length} ok)          `);
		try {
			const html = await fetchText(entry.url, delayMs);
			const team = parseTeamPage(html, entry);
			teams.push(team);
			byId.set(team.id, team);
			if (outDir && teams.length % 25 === 0) {
				saveCheckpoint(outDir, { phase, entries, teams, errors, updatedAt: new Date().toISOString() });
			}
		} catch (e) {
			errors.push({ id: entry.id, url: entry.url, error: String(e.message || e) });
			console.error(`\n[error] ${entry.id}: ${e.message || e}`);
			if (outDir) {
				saveCheckpoint(outDir, { phase, entries, teams, errors, updatedAt: new Date().toISOString() });
			}
			// Cool down harder after repeated failures
			if (/429|503/.test(String(e.message || e))) {
				await sleep(Math.max(delayMs * 3, 15000));
			}
		}
	}
	process.stderr.write('\n');
	if (outDir) {
		saveCheckpoint(outDir, { phase, entries, teams, errors, updatedAt: new Date().toISOString() });
	}
	return teams;
}

function selectTeams(teams, limit) {
	const sorted = [...teams].sort((a, b) => (b.views || 0) - (a.views || 0));
	const selected = [];
	const selectedIds = new Set();
	const formatHave = new Map();

	function take(t) {
		if (selectedIds.has(t.id)) return false;
		selected.push(t);
		selectedIds.add(t.id);
		const f = t.format || 'unknown';
		formatHave.set(f, (formatHave.get(f) || 0) + 1);
		return true;
	}

	// Soft format coverage first (may slightly exceed limit; trimmed below if needed)
	for (const fmt of MAJOR_FORMATS) {
		for (const t of sorted.filter(x => x.format === fmt)) {
			if ((formatHave.get(fmt) || 0) >= MIN_PER_FORMAT) break;
			take(t);
		}
	}
	for (const t of sorted) {
		if (selected.length >= limit) break;
		take(t);
	}
	// If format mins pushed us over limit, keep selected as-is up to limit + small slack,
	// preferring already-chosen coverage rows then highest views.
	if (selected.length > limit) {
		const keep = selected.slice(0, limit);
		return keep;
	}
	return selected;
}

async function main() {
	const opts = parseArgs(process.argv.slice(2));
	console.error(`Scraping up to ${opts.limit} teams; delay=${opts.delayMs}ms; out=${opts.outDir}`);
	console.error(`Policy: public HTML only; never hit /api/ or /auth/`);

	const seen = new Set();
	const bag = [];
	let errors = [];
	let teams = [];

	const checkpoint = opts.resume ? loadCheckpoint(opts.outDir) : null;
	if (checkpoint?.teams?.length) {
		teams = checkpoint.teams;
		errors = checkpoint.errors || [];
		console.error(`[resume] loaded ${teams.length} teams from checkpoint (${errors.length} prior errors)`);
		for (const t of teams) seen.add(t.id);
		if (Array.isArray(checkpoint.entries)) {
			for (const e of checkpoint.entries) bag.push(e);
		}
	}

	// Phase 1: top teams by views
	if (bag.length < opts.limit) {
		await collectListing(`/teams?sort=views`, opts.delayMs, seen, bag, opts.limit);
	}
	const topEntries = bag.slice(0, opts.limit);
	teams = await fetchTeamDetails(topEntries, opts.delayMs, errors, {
		outDir: opts.outDir,
		existing: teams,
		phase: 'top',
	});

	// Phase 2: backfill sparse major formats only
	const formatHave = new Map();
	for (const t of teams) {
		const f = t.format || 'unknown';
		formatHave.set(f, (formatHave.get(f) || 0) + 1);
	}
	for (const fmt of MAJOR_FORMATS) {
		const have = formatHave.get(fmt) || 0;
		if (have >= MIN_PER_FORMAT) continue;
		const need = MIN_PER_FORMAT - have;
		const extra = [];
		await collectListing(`/teams/${fmt}`, opts.delayMs, seen, extra, need * 2);
		console.error(`[format-backfill] ${fmt}: have=${have}, fetching ${extra.length}`);
		if (!extra.length) continue;
		teams = await fetchTeamDetails(extra, opts.delayMs, errors, {
			outDir: opts.outDir,
			existing: teams,
			phase: `format:${fmt}`,
		});
		formatHave.clear();
		for (const t of teams) {
			formatHave.set(t.format || 'unknown', (formatHave.get(t.format || 'unknown') || 0) + 1);
		}
	}

	const selected = selectTeams(teams, opts.limit);

	const scrapedAt = new Date().toISOString();
	const index = writeOutputs(opts.outDir, selected, {
		source: 'https://crob.at/',
		scrapedAt,
		method: 'public-html-jsonld+exportText',
		robots: 'https://crob.at/robots.txt (Allow: /; Disallow: /api/, /auth/)',
		userAgent: USER_AGENT,
		delayMs: opts.delayMs,
		requestedLimit: opts.limit,
		candidateCount: teams.length,
		errorCount: errors.length,
		errors: errors.slice(0, 50),
		majorFormats: MAJOR_FORMATS,
		minPerFormat: MIN_PER_FORMAT,
	});

	fs.writeFileSync(
		path.join(opts.outDir, 'README.md'),
		[
			'# crob.at team fixtures',
			'',
			'Offline fixtures scraped from public [crob.at](https://crob.at/) HTML pages for lobby/demo/battle seeding and sim tests.',
			'',
			'## Policy',
			'',
			'- Respects `robots.txt`: only public pages under `/` (listings + team pages).',
			'- Does **not** call `/api/` or `/auth/`.',
			'- Uses embedded JSON-LD `ItemList` / `CreativeWork` plus the public export textarea.',
			`- Default crawl delay: ${opts.delayMs}ms with a descriptive User-Agent.`,
			'',
			'## Files',
			'',
			'| File | Purpose |',
			'| --- | --- |',
			'| `index.json` | Manifest, format counts, scrape metadata |',
			'| `teams.json` | Full fixture set (export + packed) |',
			'| `seed.json` | Compact packed teams keyed by format (demo/lobby) |',
			'| `by-format/*.json` | Per-format slices |',
			'',
			`Scraped at: \`${scrapedAt}\`  `,
			`Teams: **${index.teamCount}** across **${index.formats.length}** formats  `,
			`Packed: **${index.packedCount}**  `,
			'',
			'## Refresh',
			'',
			'```sh',
			'node build',
			'node tools/crob-teams/scrape.js --limit=1000 --delay-ms=2000',
			'```',
			'',
		].join('\n')
	);

	const cp = checkpointPath(opts.outDir);
	if (fs.existsSync(cp)) fs.unlinkSync(cp);

	console.error(
		`Done: wrote ${index.teamCount} teams (${index.packedCount} packed) to ${opts.outDir}`
	);
	console.error(`Formats: ${JSON.stringify(index.formatCounts)}`);
}

main().catch(err => {
	console.error(err);
	process.exit(1);
});
