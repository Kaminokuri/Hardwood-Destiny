import { z } from 'zod';
import type { GameState } from '../core/state';
import type { Check } from '../events/schema';
import type { SeasonRecord } from '../season/types';

/**
 * Traits (depuis la 2.7) : gagnés par ce que le joueur fait, jamais au hasard, et définitifs. Chacun
 * pèse fort sur un ou plusieurs domaines : tests, rôle, offres, sponsors, blessures, score.
 */
export const TRAIT_IDS = [
  'clutch',
  'gym_rat',
  'locker_leader',
  'coach_pet',
  'sharpshooter',
  'lockdown',
  'showman',
  'bad_boy',
  'loyal',
  'globetrotter',
  'iron_man',
  'fragile',
  'unmanageable',
] as const;
export const TraitIdSchema = z.enum(TRAIT_IDS);
export type TraitId = z.infer<typeof TraitIdSchema>;

/** Traits négatifs (affichés en rouge). */
export const NEGATIVE_TRAITS: readonly TraitId[] = ['fragile', 'unmanageable'];

export const EarnedTraitSchema = z.object({ id: TraitIdSchema, season: z.string() });
export type EarnedTrait = z.infer<typeof EarnedTraitSchema>;

/** Points de carrière apportés par un trait. */
export const TRAIT_SCORE: Partial<Record<TraitId, number>> = {
  clutch: 5,
  loyal: 8,
  globetrotter: 4,
};

export function hasTrait(state: GameState, id: TraitId): boolean {
  return state.personality.traits?.some((t) => t.id === id) ?? false;
}

const SHOOTING = ['closeShot', 'midRange', 'threePoint', 'freeThrow'];
const DEFENSE = ['perimeterD', 'interiorD', 'steal', 'block'];
const PRO_PHASES = ['nba', 'g_league', 'euro_pro'];
/** Lycée, université, G League et NBA : les États-Unis ; en Europe, le pays de la ligue. */
const countryOf = (s: SeasonRecord) =>
  s.phase === 'fr_youth' || s.phase === 'euro_pro' ? (s.league ?? 'fr').split('.')[0] : 'us';

/**
 * Bonus aux tests (en points de note, comme un attribut) : sous pression pour le Clutch, au tir
 * pour le Tireur d'élite, en défense pour le Mur défensif, face au coach ou au vestiaire.
 */
export function traitCheckBonus(
  state: GameState,
  check: Check,
  scene?: { with?: string | undefined; mood?: string | undefined },
): number {
  if (!state.personality.traits?.length) return 0;
  const attrs = Object.keys(check.attributes);
  const pressure = scene?.mood === 'tense' || state.season?.playoffs !== undefined;
  let bonus = 0;
  if (pressure && hasTrait(state, 'clutch')) bonus += 12;
  if (hasTrait(state, 'sharpshooter') && attrs.some((a) => SHOOTING.includes(a))) bonus += 10;
  if (hasTrait(state, 'lockdown') && attrs.some((a) => DEFENSE.includes(a))) bonus += 10;
  if (scene?.with === 'coach' && hasTrait(state, 'coach_pet')) bonus += 10;
  if ((scene?.with === 'teammate' || scene?.with === 'rival') && hasTrait(state, 'locker_leader'))
    bonus += 8;
  return bonus;
}

/** Confiance du coach (en points de relation) : environ un rang de rôle de plus ou de moins. */
export function traitRoleBonus(state: GameState): number {
  return (hasTrait(state, 'coach_pet') ? 60 : 0) - (hasTrait(state, 'unmanageable') ? 60 : 0);
}

/** Facteur sur les offres de contrat (Tireur d'élite, Ingérable ; Fidèle à la prolongation). */
export function traitContractFactor(state: GameState, renewal = false): number {
  let factor = 1;
  if (hasTrait(state, 'sharpshooter')) factor *= 1.15;
  if (hasTrait(state, 'unmanageable')) factor *= 0.85;
  if (renewal && hasTrait(state, 'loyal')) factor *= 1.15;
  return factor;
}

/** Progression (Rat de salle). */
export function traitProgressFactor(state: GameState): number {
  return hasTrait(state, 'gym_rat') ? 1.2 : 1;
}

/** Contrats des clubs européens (Globe-trotter). */
export function traitEuroFactor(state: GameState): number {
  return hasTrait(state, 'globetrotter') ? 1.1 : 1;
}

/** Facteur sur les contrats de marques (Showman, Bad boy). */
export function traitSponsorFactor(state: GameState): number {
  return (hasTrait(state, 'showman') ? 1.4 : 1) * (hasTrait(state, 'bad_boy') ? 0.7 : 1);
}

/** Facteur sur la récupération (Increvable) et sur le risque de blessure (Fragile). */
export function traitRecoveryFactor(state: GameState): number {
  return hasTrait(state, 'iron_man') ? 1.3 : 1;
}
export function traitInjuryFactor(state: GameState): number {
  return hasTrait(state, 'fragile') ? 1.25 : 1;
}

/** Objectif du coach plus souple pour un leader de vestiaire. */
export function traitObjectiveFactor(state: GameState): number {
  return hasTrait(state, 'locker_leader') ? 0.85 : 1;
}

/** Scandales de la carrière : marques parties après une clause morale, écarts publics. */
function scandals(state: GameState): number {
  return state.sponsors.dropped + (state.personality.scandals ?? 0);
}

/** Saisons professionnelles jouées depuis la dernière blessure longue. */
function healthyProSeasons(state: GameState): number {
  const last = state.personality.injuries?.at(-1) ?? -1;
  return state.career.seasons.filter(
    (s, i) => i >= last && PRO_PHASES.includes(s.phase ?? '') && s.totals.games > 0,
  ).length;
}

/** Saisons consécutives dans la même équipe (la dernière comprise). */
function seasonsWithSameTeam(state: GameState): number {
  // Chez les pros seulement : les années de lycée ou d'université ne comptent pas.
  const seasons = state.career.seasons.filter((s) => PRO_PHASES.includes(s.phase ?? ''));
  const team = seasons.at(-1)?.teamId;
  if (!team) return 0;
  let n = 0;
  for (let i = seasons.length - 1; i >= 0 && seasons[i]!.teamId === team; i--) n++;
  return n;
}

/** Conditions d'obtention de chaque trait. */
const EARNED: Record<TraitId, (state: GameState) => boolean> = {
  clutch: (s) => (s.personality.clutch ?? 0) >= 12,
  gym_rat: (s) => s.personality.discipline >= 80 && s.career.seasons.length > 0,
  locker_leader: (s) => s.relations.teammates >= 25 && s.player.attributes.leadership >= 75,
  coach_pet: (s) => s.relations.coach >= 50,
  sharpshooter: (s) => {
    const last = s.career.seasons.at(-1)?.totals;
    return !!last && last.games >= 20 && last.tpa >= 3 * last.games && last.tpm / last.tpa >= 0.48;
  },
  lockdown: (s) => {
    const last = s.career.seasons.at(-1);
    if (!last) return false;
    if ((last.awards ?? []).includes('dpoy')) return true;
    return last.totals.games >= 10 && last.totals.blk / last.totals.games >= 2;
  },
  showman: (s) => s.sponsors.image >= 75,
  bad_boy: (s) => scandals(s) >= 3,
  loyal: (s) => seasonsWithSameTeam(s) >= 7,
  globetrotter: (s) => new Set(s.career.seasons.map(countryOf)).size >= 3,
  iron_man: (s) => (s.personality.injuries?.length ?? 0) === 0 && healthyProSeasons(s) >= 18,
  fragile: (s) => (s.personality.injuries?.length ?? 0) >= 4,
  unmanageable: (s) => s.relations.coach <= -20,
};

/** Gagne les traits dont les conditions sont remplies ; renvoie les nouveaux. */
export function earnTraits(state: GameState): TraitId[] {
  const earned: TraitId[] = [];
  for (const id of TRAIT_IDS) {
    if (hasTrait(state, id) || !EARNED[id](state)) continue;
    state.personality.traits = [
      ...(state.personality.traits ?? []),
      { id, season: state.clock.season },
    ];
    earned.push(id);
  }
  return earned;
}
