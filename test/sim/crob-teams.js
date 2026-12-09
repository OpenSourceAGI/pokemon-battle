'use strict';

/**
 * Matchup simulations using offline crob.at team fixtures.
 *
 * Fixtures: data/crob-teams/ (scraped via tools/crob-teams/scrape.js).
 * Pairings and PRNG seeds are fixed so failures stay reproducible.
 */

const assert = require('./../assert');
const common = require('./../common');
const { Teams } = require('../../dist/sim');
const {
	loadIndex,
	loadAllTeams,
	loadSeed,
	sampleMatchups,
	isDoublesFormat,
	toFormatId,
	resolveFormatKey,
} = require('../../tools/crob-teams/load');

/** Fixed PRNG seed (4x16-bit style array accepted by TestTools / Battle). */
const MATCHUP_SEED = [0x1234, 0x5678, 0x9abc, 0xdef0];

const SAMPLE_FORMATS = [
	'gen9ou',
	'gen9uu',
	'gen9ubers',
	'gen9doublesou',
	'gen9monotype',
	'gen9nationaldex',
	'nationaldex',
	'gen9vgc2026regi',
	'vgc',
	'gen9championsvgc2026regmc',
	'champions',
	'gen8ou',
	'gen7ou',
];

let battle;

function battleFormatId(crobFormat) {
	let id = toFormatId(crobFormat);
	const { Dex } = require('../../dist/sim');
	const resolved = Dex.formats.get(id, true);
	if (!resolved.exists || resolved.effectType !== 'Format') {
		id = isDoublesFormat(crobFormat) || isDoublesFormat(id) ?
			'gen9doublescustomgame' :
			'gen9customgame';
	}
	return id;
}

function unpackTeam(fixture) {
	assert(fixture.packed, `fixture ${fixture.id} missing packed team`);
	const team = Teams.unpack(fixture.packed);
	assert(Array.isArray(team) && team.length >= 1, `failed to unpack ${fixture.id}`);
	return team;
}

function runMatchup(matchup, maxTurns = 25) {
	const formatid = battleFormatId(matchup.format);
	const p1 = unpackTeam(matchup.p1);
	const p2 = unpackTeam(matchup.p2);

	battle = common.createBattle({
		formatid,
		seed: MATCHUP_SEED,
		// Full teams can force switches / waits; allow soft choice errors for sim smoke tests.
		strictChoices: false,
	}, [p1, p2]);
	assert.equal(battle.p1.pokemon.length, p1.length);
	assert.equal(battle.p2.pokemon.length, p2.length);

	let turns = 0;
	if (battle.requestState === 'teampreview') {
		battle.makeChoices();
	}
	while (!battle.ended && turns < maxTurns) {
		if (!battle.p1.activeRequest && !battle.p2.activeRequest) break;
		battle.makeChoices('auto', 'auto');
		turns++;
	}

	assert(battle.turn >= 1, `battle never progressed (${matchup.format} ${matchup.p1.id} vs ${matchup.p2.id})`);
	assert(turns >= 1, `no choices made for ${matchup.p1.id} vs ${matchup.p2.id}`);
	return { turns, ended: battle.ended, winner: battle.winner || null };
}

describe(`crob.at fixture teams`, () => {
	afterEach(() => {
		if (battle) {
			battle.destroy();
			battle = null;
		}
	});

	it(`should ship a scraped fixture index with packed teams`, () => {
		const index = loadIndex();
		assert(index.teamCount >= 50, `expected a substantial fixture set, got ${index.teamCount}`);
		assert(index.packedCount >= 50, `expected packed teams, got ${index.packedCount}`);
		assert(Array.isArray(index.formats) && index.formats.length >= 4, `expected multiple formats`);

		const teams = loadAllTeams();
		assert.equal(teams.length, index.teamCount);
		const packed = teams.filter(t => t.packed);
		assert(packed.length >= 50);

		// Round-trip a handful of packed strings
		for (const t of packed.slice(0, 10)) {
			const sets = Teams.unpack(t.packed);
			assert(sets && sets.length >= 1, `unpack failed for ${t.id}`);
			assert(sets[0].species, `missing species on ${t.id}`);
		}
	});

	it(`should expose seed.json slices for major formats`, () => {
		const seed = loadSeed();
		const present = SAMPLE_FORMATS
			.map(f => resolveFormatKey(f, seed))
			.filter((f, i, arr) => arr.indexOf(f) === i && (seed[f] || []).length >= 1);
		assert(present.length >= 4, `seed.json missing major formats, have: ${Object.keys(seed).join(',')}`);
		for (const fmt of present) {
			assert(seed[fmt][0].packed, `${fmt} seed entry missing packed`);
		}
	});

	it(`should simulate deterministic matchups across sample formats`, function () {
		this.timeout(60000);

		const matchups = sampleMatchups({
			formats: SAMPLE_FORMATS,
			maxPerFormat: 2,
		});
		assert(matchups.length >= 4, `expected several matchups, got ${matchups.length}`);

		const results = [];
		for (const matchup of matchups) {
			const result = runMatchup(matchup, 20);
			results.push({
				format: matchup.format,
				p1: matchup.p1.id,
				p2: matchup.p2.id,
				turns: result.turns,
				ended: result.ended,
			});
		}

		// Same inputs => same turn counts (determinism smoke check)
		for (const matchup of matchups.slice(0, 3)) {
			const again = runMatchup(matchup, 20);
			const first = results.find(r => r.p1 === matchup.p1.id && r.p2 === matchup.p2.id);
			assert.equal(again.turns, first.turns, `non-deterministic turns for ${matchup.p1.id} vs ${matchup.p2.id}`);
		}
	});

	it(`should simulate a fixed gen9ou pairing with a fixed seed`, function () {
		this.timeout(20000);
		const ou = (loadSeed().gen9ou || []).filter(t => t.packed);
		assert(ou.length >= 2, 'need at least two gen9ou seed teams');

		const matchup = {
			format: 'gen9ou',
			p1: ou[0],
			p2: ou[1],
		};

		const a = runMatchup(matchup, 30);
		const b = runMatchup(matchup, 30);
		assert.equal(a.turns, b.turns);
		assert.equal(a.ended, b.ended);
		assert.equal(a.winner, b.winner);
	});

	it(`should simulate a doubles/VGC-style pairing when fixtures exist`, function () {
		this.timeout(20000);
		const seed = loadSeed();
		const doublesFmt = ['gen9doublesou', 'vgc', 'champions', 'gen9vgc2026regi', 'gen9championsvgc2026regmc']
			.map(f => resolveFormatKey(f, seed))
			.find(f => (seed[f] || []).length >= 2);
		if (!doublesFmt) {
			this.skip();
			return;
		}
		const teams = seed[doublesFmt];
		const result = runMatchup({ format: doublesFmt, p1: teams[0], p2: teams[1] }, 20);
		assert(result.turns >= 1);
	});
});
