/**
 * Built-in format catalog used when the battle Worker (../cloudflare) is not
 * service-bound. Enough for lobby UI + ladder browsing. Full format/team
 * validation still lives in the simulator Worker.
 */
export type FormatInfo = {
  id: string;
  name: string;
  section: string;
  gameType: string;
  mod: string;
  team: string | null;
  rated: boolean;
};

export const BUILTIN_FORMATS: FormatInfo[] = [
  { id: "gen9randombattle", name: "Random Battle", section: "OM of the Month", gameType: "singles", mod: "gen9", team: "random", rated: true },
  { id: "gen9ou", name: "[Gen 9] OU", section: "Past Gens OU", gameType: "singles", mod: "gen9", team: null, rated: true },
  { id: "gen9uu", name: "[Gen 9] UU", section: "Past Gens OU", gameType: "singles", mod: "gen9", team: null, rated: true },
  { id: "gen9ru", name: "[Gen 9] RU", section: "Past Gens OU", gameType: "singles", mod: "gen9", team: null, rated: true },
  { id: "gen9nu", name: "[Gen 9] NU", section: "Past Gens OU", gameType: "singles", mod: "gen9", team: null, rated: true },
  { id: "gen9ubers", name: "[Gen 9] Ubers", section: "Past Gens OU", gameType: "singles", mod: "gen9", team: null, rated: true },
  { id: "gen9monotype", name: "[Gen 9] Monotype", section: "Other Metas", gameType: "singles", mod: "gen9", team: null, rated: true },
  { id: "gen9doublesou", name: "[Gen 9] Doubles OU", section: "Doubles", gameType: "doubles", mod: "gen9", team: null, rated: true },
  { id: "gen9randomdoublesbattle", name: "Random Doubles Battle", section: "Doubles", gameType: "doubles", mod: "gen9", team: "random", rated: true },
  { id: "gen8ou", name: "[Gen 8] OU", section: "Past Gens OU", gameType: "singles", mod: "gen8", team: null, rated: true },
  { id: "gen7ou", name: "[Gen 7] OU", section: "Past Gens OU", gameType: "singles", mod: "gen7", team: null, rated: true },
  { id: "gen6ou", name: "[Gen 6] OU", section: "Past Gens OU", gameType: "singles", mod: "gen6", team: null, rated: true },
  { id: "gen5ou", name: "[Gen 5] OU", section: "Past Gens OU", gameType: "singles", mod: "gen5", team: null, rated: true },
  { id: "gen4ou", name: "[Gen 4] OU", section: "Past Gens OU", gameType: "singles", mod: "gen4", team: null, rated: true },
  { id: "gen3ou", name: "[Gen 3] OU", section: "Past Gens OU", gameType: "singles", mod: "gen3", team: null, rated: true },
  { id: "gen2ou", name: "[Gen 2] OU", section: "Past Gens OU", gameType: "singles", mod: "gen2", team: null, rated: true },
  { id: "gen1ou", name: "[Gen 1] OU", section: "Past Gens OU", gameType: "singles", mod: "gen1", team: null, rated: true },
];
