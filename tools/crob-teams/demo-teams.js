/**
 * Helpers for wiring crob.at fixtures into lobby/demo battle seeds.
 *
 * Example (vinext / server seed):
 *   const { pickDemoTeam } = require('../tools/crob-teams/demo-teams');
 *   const team = pickDemoTeam('gen9ou', 'chili');
 *   // team.packed -> store on challenge / teambuilder stub
 */
'use strict';

const { loadSeed, toFormatId, resolveFormatKey } = require('./load');

/** Stable string hash for deterministic persona → team picks. */
function hashKey(s) {
	let h = 2166136261;
	for (let i = 0; i < s.length; i++) {
		h ^= s.charCodeAt(i);
		h = Math.imul(h, 16777619);
	}
	return h >>> 0;
}

function teamsForFormat(format) {
	const seed = loadSeed();
	const key = resolveFormatKey(format, seed);
	const list = seed[key] || seed[format] || seed[toFormatId(format)] || [];
	return list.filter(t => t.packed);
}

/**
 * Pick a packed fixture for a format, stable for a given persona/key.
 * @param {string} format crob slug or PS formatid (e.g. gen9ou)
 * @param {string} [personaKey] trainer id / email / name
 */
function pickDemoTeam(format, personaKey = 'default') {
	const seed = loadSeed();
	const used = resolveFormatKey(format, seed);
	const list = teamsForFormat(used);
	if (!list.length) return null;
	const idx = hashKey(`${used}:${personaKey}`) % list.length;
	return list[idx];
}

/** Map of format → packed teams suitable for seeding open challenges. */
function demoTeamPool(formats = ['gen9ou', 'gen9doublesou', 'gen9ubers', 'nationaldex']) {
	const out = {};
	for (const fmt of formats) {
		const teams = teamsForFormat(fmt).slice(0, 8);
		if (teams.length) out[fmt] = teams;
	}
	return out;
}

module.exports = {
	hashKey,
	teamsForFormat,
	pickDemoTeam,
	demoTeamPool,
};
