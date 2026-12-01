import { nations } from '@hd/data';
import { CHALLENGE_KINDS, type Challenge, type ChallengeKind } from './challenge';
import { Rng } from '../core/rng';
import type { GameState } from '../core/state';
import { careerEpilogue } from '../legacy/epilogue';
import { earnedBadges } from '../legacy/badges';
import { careerHonours, groupHonours } from '../legacy/honours';
import { careerScore } from '../legacy/score';
import { rollIdentity } from '../player/identity';
import { dreamChoices } from '../legacy/dream';
import {
  AdolescenceSchema,
  EntourageSchema,
  OriginSchema,
  type PlayerSetup,
} from '../player/player';
import { POSITIONS } from '../player/positions';

/**
 * Paliers ★ / ★★ / ★★★, calibrés par simulation (joueur au hasard : ★ ≈ une carrière sur deux,
 * ★★★ ≈ une sur vingt). Un joueur attentif fait nettement mieux.
 */
export const CHALLENGE_TIERS: Record<ChallengeKind, [number, number, number]> = {
  career_points: [24, 45, 110],
  honours: [1, 3, 6],
  badges: [1, 3, 5],
  nba_seasons: [1, 5, 12],
};

/** Les objectifs liés à la NBA, plus exigeants, sortent moins souvent. */
const CHALLENGE_WEIGHTS: Record<ChallengeKind, number> = {
  career_points: 3,
  honours: 3,
  badges: 3,
  nba_seasons: 1,
};

export interface DailyChallenge {
  challenge: Challenge;
  seed: string;
  setup: PlayerSetup;
  tiers: [number, number, number];
}

/** Défi du jour : la même graine, le même joueur et le même objectif pour tout le monde. */
export function dailyChallenge(date: string): DailyChallenge {
  const seed = `DAILY-${date}`;
  const rng = Rng.fromSeed(`${seed}:setup`);
  // La nation du jour, parmi les nations publiées (les États-Unis tant qu'elles sont seules).
  const playable = nations.filter((n) => n.playable).map((n) => n.code);
  const nationality = playable.length > 1 ? Rng.fromSeed(`${seed}:nation`).pick(playable) : 'US';
  // Un objectif de saisons NBA ne convient qu'à un parcours américain.
  const kinds = CHALLENGE_KINDS.filter((k) => nationality === 'US' || k !== 'nba_seasons');
  const objective = rng.weighted(
    kinds.map((kind) => ({ value: kind, weight: CHALLENGE_WEIGHTS[kind] })),
  );
  const identity = rollIdentity(nationality, seed);
  return {
    challenge: { kind: 'daily', date, objective },
    seed,
    setup: {
      nationality,
      position: rng.pick(POSITIONS),
      origin: rng.pick(OriginSchema.options),
      adolescence: rng.pick(AdolescenceSchema.options),
      entourage: rng.pick(EntourageSchema.options),
      dream: rng.pick(dreamChoices(nationality, rng)),
      identity,
    },
    tiers: CHALLENGE_TIERS[objective],
  };
}

/** Valeur atteinte pour l'objectif. */
export function challengeValue(state: GameState, kind: ChallengeKind): number {
  switch (kind) {
    case 'career_points':
      return careerScore(state).total;
    case 'honours':
      return groupHonours(careerHonours(state)).reduce((sum, g) => sum + g.count, 0);
    case 'badges':
      return earnedBadges(state).length;
    case 'nba_seasons':
      return careerEpilogue(state).nbaSeasons;
  }
}

/** Étoiles obtenues (0 à 3). */
export function challengeStars(kind: ChallengeKind, value: number): number {
  return CHALLENGE_TIERS[kind].filter((tier) => value >= tier).length;
}
