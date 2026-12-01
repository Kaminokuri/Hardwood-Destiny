import type { Rng } from '../core/rng';
import type { GameState } from '../core/state';
import type { Dream } from '../player/player';
import { careerEpilogue } from './epilogue';
import { careerHonours } from './honours';

/** Fortune visée par le rêve « Mettre ma famille à l'abri » (gains de carrière, monnaie du joueur). */
export const FAMILY_TARGET = 40_000_000;

const honour = (state: GameState, id: string) => careerHonours(state).some((h) => h.id === id);
const seniorTournaments = (state: GameState) =>
  (state.international?.tournaments ?? []).filter((t) => !/^u\d/.test(t.id));

/**
 * Rêves de gosse : mise (points gagnés ou perdus en fin de carrière) et condition de réussite.
 * Mises validées le 2026-12-01 : 6 + 4 × log₂(1 / taux moyen mesuré sur 4 000 carrières simulées).
 */
export const DREAMS: Record<Dream, { stake: number; achieved: (state: GameState) => boolean }> = {
  nba: { stake: 10, achieved: (s) => s.career.seasons.some((season) => season.phase === 'nba') },
  family: { stake: 11, achieved: (s) => careerEpilogue(s).earned >= FAMILY_TARGET },
  national_team: {
    stake: 14,
    achieved: (s) => seniorTournaments(s).some((t) => t.id === 'world_cup' || t.id === 'olympics'),
  },
  national_medal: { stake: 14, achieved: (s) => seniorTournaments(s).some((t) => !!t.medal) },
  all_star: { stake: 15, achieved: (s) => honour(s, 'all_star') },
  nba_ring: { stake: 16, achieved: (s) => honour(s, 'nba_champion') },
  fr_champion: { stake: 16, achieved: (s) => honour(s, 'league_title:fr.betclic') },
  euroleague: { stake: 21, achieved: (s) => honour(s, 'euroleague_champion') },
  mvp: { stake: 26, achieved: (s) => honour(s, 'mvp') },
};

/** Fréquence d'apparition des autres rêves selon la nation (« Jouer en NBA » et la famille : toujours). */
const DREAM_WEIGHTS: Record<string, Partial<Record<Dream, number>>> = {
  US: { national_team: 3, national_medal: 2, all_star: 3, nba_ring: 3, euroleague: 1, mvp: 2 },
  FR: {
    national_team: 3,
    national_medal: 3,
    all_star: 2,
    nba_ring: 2,
    euroleague: 3,
    fr_champion: 3,
    mvp: 1,
  },
};

/** Les six rêves proposés à la création, du plus sûr au plus fou. */
export function dreamChoices(nationality: string, rng: Rng): Dream[] {
  const weights = { ...(DREAM_WEIGHTS[nationality] ?? DREAM_WEIGHTS.US) };
  const picked: Dream[] = ['nba', 'family'];
  while (picked.length < 6) {
    const pool = (Object.entries(weights) as [Dream, number][]).filter(
      ([d, w]) => w > 0 && !picked.includes(d),
    );
    if (pool.length === 0) break;
    picked.push(rng.weighted(pool.map(([value, weight]) => ({ value, weight }))));
  }
  return picked.sort((a, b) => DREAMS[a].stake - DREAMS[b].stake);
}

/** Issue du rêve en fin de carrière (absente si la carrière continue ou n'a pas de rêve). */
export function dreamOutcome(
  state: GameState,
): { dream: Dream; achieved: boolean; points: number } | undefined {
  const dream = state.player.identity.dream;
  if (!dream || state.phase !== 'retired') return undefined;
  const achieved = DREAMS[dream].achieved(state);
  return { dream, achieved, points: achieved ? DREAMS[dream].stake : -DREAMS[dream].stake };
}
