import { z } from 'zod';
import { seasonStartYear } from '../core/season';
import type { GameState } from '../core/state';
import { careerEpilogue } from '../career/epilogue';
import { BADGES, PLATINUM, earnedBadges } from './badges';
import { careerScore } from './score';
import { challengeStars, challengeValue } from '../modes/daily';

/** Une carrière terminée, dans la galerie des carrières. */
export const CareerEntrySchema = z.object({
  id: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  position: z.string(),
  nationality: z.string(),
  /** Années de la carrière : « 2026-2047 ». */
  years: z.string(),
  points: z.number().int(),
  legacy: z.string(),
  reconversion: z.string(),
  nbaSeasons: z.number().int(),
  /** Badges débloqués pour la première fois avec cette carrière. */
  newBadges: z.array(z.string()),
  endedAt: z.string(),
});
export type CareerEntry = z.infer<typeof CareerEntrySchema>;

export const BadgeUnlockSchema = z.object({
  careerId: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  position: z.string(),
  nationality: z.string(),
  years: z.string(),
  unlockedAt: z.string(),
});
export type BadgeUnlock = z.infer<typeof BadgeUnlockSchema>;

/** Résultat d'un Défi du jour. */
export const DailyResultSchema = z.object({
  objective: z.string(),
  value: z.number(),
  stars: z.number().int().min(0).max(3),
  firstName: z.string(),
  lastName: z.string(),
});
export type DailyResult = z.infer<typeof DailyResultSchema>;

/** Profil du joueur, conservé d'une partie à l'autre (hors sauvegarde Ironman). */
export const ProfileSchema = z.object({
  version: z.literal(1),
  careers: z.array(CareerEntrySchema),
  badges: z.record(z.string(), BadgeUnlockSchema),
  /** Défis du jour terminés, par date (un seul essai compté par jour). */
  daily: z.record(z.string(), DailyResultSchema).default({}),
  /** Mémoire des événements vécus (anti-répétition d'une carrière à l'autre), qui s'estompe. */
  eventMemory: z.record(z.string(), z.number()).default({}),
  /** Carrières déjà prises en compte dans la mémoire. */
  memoryIds: z.array(z.string()).default([]),
});
export type Profile = z.infer<typeof ProfileSchema>;

export const PROFILE_SLOT = 'profile';

export function emptyProfile(): Profile {
  return { version: 1, careers: [], badges: {}, daily: {}, eventMemory: {}, memoryIds: [] };
}

/** Identifiant stable d'une carrière (graine + date de création). */
export function careerId(state: GameState): string {
  return `${state.rng.seed}:${state.meta.createdAt}`;
}

/** La carrière est-elle terminée (retraite ou départ à l'étranger) ? */
export function isCareerOver(state: GameState): boolean {
  return state.phase === 'retired' || state.phase === 'overseas';
}

function careerYears(state: GameState): string {
  const first = state.career.seasons[0]?.season ?? state.clock.season;
  const last = state.pro.exit?.season ?? state.clock.season;
  return `${seasonStartYear(first)}-${seasonStartYear(last)}`;
}

/** Rétention de la mémoire à chaque nouvelle carrière : un événement oublié revient peu à peu. */
const MEMORY_DECAY = 0.6;

/**
 * Ajoute les événements d'une carrière (terminée, abandonnée ou écrasée) à la mémoire du profil.
 * Sans effet pour un défi du jour ou une carrière déjà prise en compte.
 */
export function rememberEvents(profile: Profile, state: GameState): Profile {
  const id = careerId(state);
  if (state.meta.challenge || profile.memoryIds.includes(id)) return profile;
  const memory: Record<string, number> = {};
  for (const [event, value] of Object.entries(profile.eventMemory)) {
    const decayed = value * MEMORY_DECAY;
    if (decayed >= 0.05) memory[event] = Math.round(decayed * 100) / 100;
  }
  for (const event of Object.keys(state.story.seen)) memory[event] = (memory[event] ?? 0) + 1;
  return { ...profile, eventMemory: memory, memoryIds: [...profile.memoryIds, id].slice(-30) };
}

/** Record de points et nombre de carrières. */
export function profileStats(profile: Profile): {
  careers: number;
  record: number;
  badges: number;
} {
  return {
    careers: profile.careers.length,
    record: profile.careers.reduce((max, c) => Math.max(max, c.points), 0),
    badges: Object.keys(profile.badges).length,
  };
}

/**
 * Enregistre une carrière terminée : points, galerie, badges débloqués (et le Platine quand tous
 * les badges sont obtenus). Sans effet si la carrière est déjà enregistrée.
 */
export function recordCareer(profile: Profile, state: GameState, today: string): Profile {
  const id = careerId(state);
  if (!isCareerOver(state)) return profile;
  // Défi du jour : un résultat à part, qui ne compte ni pour la galerie ni pour les badges.
  const challenge = state.meta.challenge;
  if (challenge) {
    if (profile.daily[challenge.date]) return profile;
    const value = challengeValue(state, challenge.objective);
    const result: DailyResult = {
      objective: challenge.objective,
      value,
      stars: challengeStars(challenge.objective, value),
      firstName: state.player.identity.firstName,
      lastName: state.player.identity.lastName,
    };
    return { ...profile, daily: { ...profile.daily, [challenge.date]: result } };
  }
  if (profile.careers.some((c) => c.id === id)) return profile;
  const { identity } = state.player;
  const years = careerYears(state);
  const who = {
    firstName: identity.firstName,
    lastName: identity.lastName,
    position: state.player.position.primary,
    nationality: identity.nationality,
    years,
  };
  const badges = { ...profile.badges };
  const newBadges: string[] = [];
  for (const badge of earnedBadges(state)) {
    if (badges[badge]) continue;
    badges[badge] = { careerId: id, ...who, unlockedAt: today };
    newBadges.push(badge);
  }
  if (!badges[PLATINUM] && BADGES.every((b) => badges[b.id])) {
    badges[PLATINUM] = { careerId: id, ...who, unlockedAt: today };
    newBadges.push(PLATINUM);
  }
  const epilogue = careerEpilogue(state);
  const entry: CareerEntry = {
    id,
    ...who,
    points: careerScore(state).total,
    legacy: epilogue.legacy,
    reconversion: epilogue.reconversion,
    nbaSeasons: epilogue.nbaSeasons,
    newBadges,
    endedAt: today,
  };
  return rememberEvents({ ...profile, careers: [...profile.careers, entry], badges }, state);
}
