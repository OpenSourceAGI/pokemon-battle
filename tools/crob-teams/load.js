/**
 * Load crob.at fixture teams for tests, demo seeds, and lobby wiring.
 *
 * Fixtures live in data/crob-teams/ (see README.md there).
 */
'use strict';

const fs = require('fs');
const path = require('path');

const FIXTURE_DIR = path.resolve(__dirname, '../../data/crob-teams');

/**
 * Map browse-page slugs / aliases onto fixture format keys (crob `data-format`)
 * and Pokémon Showdown formatids.
 */
const FORMAT_ALIASES = {
	nationaldex: ['gen9nationaldex'],
	// crob may label VGC pastes with format ids that are not in this PS tree yet;
	// prefer known Showdown formats, then champions VGC doubles as a battle host.
	vgc: [
		'gen9vgc2025regi',
		'gen9vgc2024regg',
		'gen9championsvgc2026regmc',
		'gen9championsvgc2026regmb',
		'gen9doublesou',
	],
	champions: [
		'gen9championsvgc2026regmc',
		'gen9championsvgc2026regmb',
		'gen9championsvgc2026regmd',
		'gen9championsvgc2026regma',
		'gen9championsou',
	],
	gen9vgc2026regi: ['gen9vgc2025regi', 'gen9championsvgc2026regmc', 'gen9doublesou'],
	gen9vgc2026regf: ['gen9vgc2025regi', 'gen9championsvgc2026regmc', 'gen9doublesou'],
};

/** Map fixture format keys onto battle formatids when they are absent from Dex.formats. */
const FORMAT_ID_MAP = {
	nationaldex: 'gen9nationaldex',
	vgc: 'gen9vgc2025regi',
	champions: 'gen9championsvgc2026regmc',
	gen9vgc2026regi: 'gen9doublescustomgame',
	gen9vgc2026regf: 'gen9doublescustomgame',
	unknown: 'gen9customgame',
};

function readJson(filePath) {
	return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function fixtureDir() {
	return FIXTURE_DIR;
}

function loadIndex() {
	return readJson(path.join(FIXTURE_DIR, 'index.json'));
}

function loadAllTeams() {
	return readJson(path.join(FIXTURE_DIR, 'teams.json'));
}

function loadSeed() {
	return readJson(path.join(FIXTURE_DIR, 'seed.json'));
}

function loadFormat(format) {
	const file = path.join(FIXTURE_DIR, 'by-format', `${format}.json`);
	if (!fs.existsSync(file)) return [];
	return readJson(file);
}

function toFormatId(crobFormat) {
	if (!crobFormat || crobFormat === 'unknown') return 'gen9customgame';
	return FORMAT_ID_MAP[crobFormat] || crobFormat;
}

function resolveFormatKey(format, seed) {
	if (seed[format]?.length) return format;
	const aliases = FORMAT_ALIASES[format] || [];
	for (const alt of aliases) {
		if (seed[alt]?.length) return alt;
	}
	if (FORMAT_ID_MAP[format] && seed[FORMAT_ID_MAP[format]]?.length) {
		return FORMAT_ID_MAP[format];
	}
	return format;
}

function isDoublesFormat(formatId) {
	return /doubles|vgc|2v2|triples|multi|freeforall|championsvgc/i.test(formatId);
}

/**
 * Deterministic pairings: for each format with >=2 packed teams, pair
 * (0,1), (2,3), ... using a fixed stride so tests stay stable across refreshes
 * as long as fixture order is stable (views-desc within format files).
 */
function sampleMatchups(options = {}) {
	const {
		formats = null,
		maxPerFormat = 2,
		requirePacked = true,
		minSets = 1,
	} = options;

	const seed = loadSeed();
	const chosenFormats = formats || Object.keys(seed).sort();
	const matchups = [];

	for (const requested of chosenFormats) {
		const fmt = resolveFormatKey(requested, seed);
		let teams = (seed[fmt] || []).filter(t => {
			if (requirePacked && !t.packed) return false;
			return true;
		});
		if (!teams.length) {
			teams = loadFormat(fmt).filter(t => !requirePacked || t.packed);
		}
		teams = teams.filter(t => (t.setCount == null || t.setCount >= minSets));
		if (teams.length < 2) continue;

		let made = 0;
		for (let i = 0; i + 1 < teams.length && made < maxPerFormat; i += 2) {
			matchups.push({
				format: fmt,
				formatId: toFormatId(fmt),
				p1: teams[i],
				p2: teams[i + 1],
			});
			made++;
		}
	}
	return matchups;
}

module.exports = {
	FIXTURE_DIR,
	FORMAT_ID_MAP,
	FORMAT_ALIASES,
	fixtureDir,
	loadIndex,
	loadAllTeams,
	loadSeed,
	loadFormat,
	toFormatId,
	resolveFormatKey,
	isDoublesFormat,
	sampleMatchups,
};
