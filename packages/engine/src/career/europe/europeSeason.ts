import { balance } from '@hd/data';
import { z } from 'zod';
import { ageOn } from '../../core/date';
import type { Rng } from '../../core/rng';
import type { GameState } from '../../core/state';
import { overallRating } from '../../player/overall';
import type { StatLine } from '../../season/types';
import { EURO_ROSTER_OFFSET, ensureWorld, isAmateurClub, leagueOpponents } from './europe';
import { clubRating, CupSchema, simulateStandings, type Cup } from './leagues';

/**
 * Saison professionnelle en Europe : classement de la saison régulière, playoffs en séries,
 * parcours en coupe d'Europe et distinctions de la ligue.
 */

/** Tours de playoffs : quarts au meilleur des 3, demies et finale au meilleur des 5. */
export const EURO_PLAYOFF_ROUNDS = 3;
export const EURO_SERIES_WINS = [2, 3, 3] as const;
/** Clubs qualifiés pour les playoffs. */
export const EURO_PLAYOFF_TEAMS = 8;

/** Parcours en coupe d'Europe : éliminé en phase de groupes, en playoffs, en demies (Final Four)… */
export const CUP_ROUNDS = ['groups', 'playoffs', 'semi', 'final', 'champion'] as const;
export const CupResultSchema = z.object({ id: CupSchema, round: z.enum(CUP_ROUNDS) });
export type CupResult = z.infer<typeof CupResultSchema>;

/** Niveau des adversaires de chaque coupe (échelle des attributs). */
const CUP_FIELD: Record<Cup, number> = {
  euroleague: 70,
  eurocup: 65,
  bcl: 64,
  fiba_europe_cup: 59,
};

/** Équipe première d'un club pro (pas les jeunes, les Espoirs ni les amateurs). */
export function playsEuroPro(state: GameState): boolean {
  const europe = state.europe;
  return state.phase === 'euro_pro' && europe?.level === 'pro' && !isAmateurClub(europe.clubId);
}

/** Rang final de la saison régulière, le club du joueur gardant son vrai bilan. */
export function regularSeasonRank(
  state: GameState,
  league: string,
  winPct: number,
  rng: Rng,
): number {
  // Ligue étrangère peu fournie dans les données : le rang suit le bilan (seize clubs).
  if ((ensureWorld(state).leagues[league] ?? []).length < 6) {
    return Math.max(1, Math.min(16, 1 + Math.round((1 - winPct) * 15)));
  }
  const standings = simulateStandings(ensureWorld(state), league, rng, {
    clubId: state.europe!.clubId,
    winPct,
  });
  const rank = standings.indexOf(state.europe!.clubId) + 1;
  return rank > 0 ? rank : standings.length;
}

/** Adversaire d'un tour de playoffs : le club classé en face (1 contre 8…), puis les mieux classés. */
export function playoffOpponent(
  state: GameState,
  league: string,
  rank: number,
  round: number,
  rng: Rng,
): { id: string; rating: number } {
  const world = ensureWorld(state);
  const clubId = state.europe!.clubId;
  const small = (world.leagues[league] ?? []).length < 6;
  // Ligue étrangère peu fournie : les adversaires sont les grands clubs européens, du plus fort au moins fort.
  const standings = small
    ? leagueOpponents(world, league, clubId).sort(
        (a, b) => clubRating(world, b) - clubRating(world, a),
      )
    : simulateStandings(world, league, rng).filter((id) => id !== clubId);
  const top = standings.slice(0, EURO_PLAYOFF_TEAMS - 1);
  const pick =
    round === 1
      ? (top[Math.min(top.length - 1, EURO_PLAYOFF_TEAMS - rank)] ?? top.at(-1))
      : rng.pick(top.slice(0, round === 2 ? 4 : 2));
  const id = pick ?? standings[0] ?? state.europe!.clubId;
  return { id, rating: clubRating(world, id) + rng.normal(0, 1.5) };
}

/**
 * Parcours en coupe d'Europe, simulé à la fin de la saison : chaque tour passé dépend de la force
 * de l'équipe (avec l'apport du joueur) face au niveau de la coupe.
 */
export function simulateCup(cup: Cup, teamRating: number, rng: Rng): CupResult {
  const field = CUP_FIELD[cup] + balance.france.cupDifficulty;
  let round = 0;
  for (let step = 0; step < CUP_ROUNDS.length - 1; step++) {
    const chance = 1 / (1 + Math.exp(-(teamRating - field - step * 1.5) / 2.5));
    if (!rng.chance(chance)) break;
    round = step + 1;
  }
  return { id: cup, round: CUP_ROUNDS[round]! };
}

const per = (line: StatLine, key: keyof StatLine) => (line.games > 0 ? line[key] / line.games : 0);

/**
 * Matchs joués en coupe selon le tour atteint : saison régulière de l'EuroLeague (34 matchs),
 * phases de groupes plus courtes ailleurs, puis séries et Final Four.
 */
const CUP_GAMES: Record<Cup, Record<(typeof CUP_ROUNDS)[number], number>> = {
  euroleague: { groups: 34, playoffs: 38, semi: 39, final: 40, champion: 40 },
  eurocup: { groups: 18, playoffs: 20, semi: 22, final: 24, champion: 24 },
  bcl: { groups: 12, playoffs: 15, semi: 16, final: 17, champion: 17 },
  fiba_europe_cup: { groups: 12, playoffs: 14, semi: 16, final: 18, champion: 18 },
};

/** Production face à l'opposition de chaque coupe, comparée au championnat. */
const CUP_OUTPUT: Record<Cup, number> = {
  euroleague: 0.82,
  eurocup: 0.9,
  bcl: 0.92,
  fiba_europe_cup: 0.97,
};

/**
 * Ligne statistique du joueur en coupe d'Europe, tirée de ses moyennes en championnat : un peu
 * moins de production face à une opposition plus relevée, et la forme du moment.
 */
export function cupLine(cup: CupResult, season: StatLine, rng: Rng): StatLine {
  const games = CUP_GAMES[cup.id][cup.round];
  const factor = CUP_OUTPUT[cup.id] * Math.min(1.2, Math.max(0.8, rng.normal(1, 0.08)));
  const scale = (key: keyof StatLine, f = factor) =>
    season.games > 0 ? Math.round((season[key] / season.games) * games * f) : 0;
  const fga = scale('fga', 1);
  const tpa = scale('tpa', 1);
  const fta = scale('fta', 1);
  const fgm = Math.min(fga, scale('fgm'));
  const tpm = Math.min(tpa, fgm, scale('tpm'));
  const ftm = Math.min(fta, scale('ftm'));
  return {
    games,
    min: scale('min', 1),
    pts: 2 * fgm + tpm + ftm,
    fgm,
    fga,
    tpm,
    tpa,
    ftm,
    fta,
    reb: scale('reb'),
    ast: scale('ast'),
    stl: scale('stl'),
    blk: scale('blk'),
    tov: scale('tov', 1),
  };
}

/** Trophée de MVP de la phase finale de chaque coupe d'Europe (Final Four ou finale). */
export const FINAL_MVP: Record<Cup, string> = {
  euroleague: 'euroleague_final_four_mvp',
  eurocup: 'eurocup_finals_mvp',
  bcl: 'bcl_final_four_mvp',
  fiba_europe_cup: 'fiba_europe_cup_finals_mvp',
};

/**
 * MVP de la phase finale d'une coupe gagnée : un leader productif a de vraies chances, un joueur
 * de complément beaucoup moins.
 */
export function finalFourMvp(role: string, cup: StatLine, rng: Rng): boolean {
  const ppg = per(cup, 'pts') + (per(cup, 'reb') + per(cup, 'ast')) * 0.3;
  const weight = role === 'star' ? 1 : role === 'starter' ? 0.55 : role === 'rotation' ? 0.2 : 0.05;
  return rng.chance(Math.min(0.75, Math.max(0, (ppg - 8) / 12)) * weight);
}

/** Ligues qui organisent un All-Star Game en cours de saison. */
const ALL_STAR_LEAGUES = new Set(['fr.betclic']);

/** Le championnat du joueur a-t-il un All-Star Game ? */
export function hasEuroAllStar(league: string | undefined): boolean {
  return ALL_STAR_LEAGUES.has(league ?? '');
}

/**
 * Sélection pour l'All-Star Game du championnat, à mi-saison : seuil de la NBA décalé selon le
 * niveau de la ligue, et plus accessible (24 sélectionnés sur environ 200 joueurs).
 */
export function euroAllStarSelection(
  state: GameState,
  line: StatLine,
  leagueRoster: number,
  rng: Rng,
): boolean {
  if (line.games < 12) return false;
  const overall = overallRating(state.player.attributes, state.player.position.primary);
  const { awardMargin, allStarMargin } = balance.france;
  const shift = 72 + balance.nba.rosterOffset - leagueRoster - awardMargin + allStarMargin;
  const score = overall + per(line, 'pts') * 0.6 + state.status.reputation / 12 + shift;
  return rng.chance(Math.min(0.95, Math.max(0, (score - balance.awards.allStar) / 12)));
}

/** Distinctions individuelles célébrées lors de la soirée des trophées. */
export const TROPHY_NIGHT_AWARDS: readonly string[] = [
  'euro_mvp',
  'euro_all_league',
  'euro_young',
  'euro_dpoy',
];

/** Distinctions d'une ligue européenne. */
export const EURO_AWARDS = ['euro_mvp', 'euro_all_league', 'euro_young', 'euro_dpoy'] as const;
export type EuroAward = (typeof EURO_AWARDS)[number];

/**
 * Distinctions de fin de saison, aux seuils de la NBA décalés selon le niveau de la ligue : un MVP
 * de Betclic ÉLITE domine sa ligue comme un MVP NBA domine la sienne.
 */
export function euroAwards(
  state: GameState,
  season: { totals: StatLine; wins: number; losses: number; role: string },
  leagueRoster: number,
  rng: Rng,
): EuroAward[] {
  const line = season.totals;
  if (line.games < 18) return [];
  const overall = overallRating(state.player.attributes, state.player.position.primary);
  const pts = per(line, 'pts');
  const winPct = season.wins / Math.max(1, season.wins + season.losses);
  const impact =
    overall + pts * 0.5 + (per(line, 'reb') + per(line, 'ast')) * 0.25 + (winPct - 0.5) * 20;
  // Décalage par rapport à la NBA (effectif moyen de 72 + rosterOffset).
  const shift = 72 + balance.nba.rosterOffset - leagueRoster - balance.france.awardMargin;
  const { mvp, allNba, dpoy } = balance.awards;
  const awards: EuroAward[] = [];
  if (impact + shift >= mvp && rng.chance(Math.min(0.8, (impact + shift - mvp) / 10))) {
    awards.push('euro_mvp');
  }
  if (
    awards.includes('euro_mvp') ||
    (impact + shift >= allNba && rng.chance(Math.min(0.95, (impact + shift - allNba) / 8)))
  ) {
    awards.push('euro_all_league');
  }
  const date = state.clock.date ?? `${state.clock.season.slice(0, 4)}-05-01`;
  if (ageOn(state.player.identity.birthDate, date) <= 21 && season.role !== 'bench' && pts >= 8) {
    if (rng.chance(Math.min(0.9, (pts - 6) / 10))) awards.push('euro_young');
  }
  const a = state.player.attributes;
  const defense =
    (a.perimeterD + a.interiorD + a.steal + a.block) / 4 +
    per(line, 'stl') * 3 +
    per(line, 'blk') * 3;
  if (defense + shift >= dpoy && rng.chance(Math.min(0.5, (defense + shift - dpoy) / 12))) {
    awards.push('euro_dpoy');
  }
  return awards;
}

/** Niveau moyen de l'effectif d'une ligue (pour situer les distinctions). */
export function leagueRosterLevel(state: GameState, league: string): number {
  const world = ensureWorld(state);
  const clubs = world.leagues[league] ?? [];
  const mean =
    clubs.length > 0 ? clubs.reduce((s, id) => s + clubRating(world, id), 0) / clubs.length : 60;
  return mean + EURO_ROSTER_OFFSET;
}
