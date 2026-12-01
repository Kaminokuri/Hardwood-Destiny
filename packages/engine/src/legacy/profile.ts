import { z } from 'zod';
import { seasonStartYear } from '../core/season';
import type { GameState } from '../core/state';
import { careerEpilogue } from './epilogue';
import { PLATINUM, availableBadges, earnedBadges } from './badges';
import { careerScore } from './score';
import { dreamOutcome } from './dream';
import { temperamentOf } from '../player/personality';
import {
  QUEST_REWARDS,
  REROLL_COST,
  STREAK_REWARDS,
  WEEKLY_REWARD,
  dailyQuests,
  weeklyChallenges,
} from '../modes/quests';
import {
  MAX_EQUIPPED_PERKS,
  MAX_STREAK_JOKERS,
  priceOf,
  type JerseyId,
  type PerkId,
  type ShopItemId,
} from '../modes/shop';
import { challengeStars, challengeValue } from '../modes/daily';

/** Une saison de la fiche détaillée (2.9) : équipe, rôle, statistiques, distinctions. */
export const SheetSeasonSchema = z.object({
  season: z.string(),
  phase: z.string(),
  teamId: z.string().optional(),
  league: z.string().optional(),
  role: z.string(),
  games: z.number().int(),
  pts: z.number().int(),
  reb: z.number().int(),
  ast: z.number().int(),
  awards: z.array(z.string()).optional(),
  champion: z.boolean().optional(),
});
export type SheetSeason = z.infer<typeof SheetSeasonSchema>;

/** Fiche détaillée d'une carrière (2.9) : saison par saison, personnalité, rêve, gains. */
export const CareerSheetSchema = z.object({
  seasons: z.array(SheetSeasonSchema),
  traits: z.array(z.string()),
  temperament: z.string().optional(),
  style: z.string().optional(),
  dream: z.string().optional(),
  dreamAchieved: z.boolean().optional(),
  earned: z.number(),
  currency: z.string(),
  peakValue: z.number().optional(),
});
export type CareerSheet = z.infer<typeof CareerSheetSchema>;

/** Une carrière terminée, dans le vestiaire des légendes (anciennement galerie). */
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
  /** Épinglée en tête de liste (2.9). */
  pinned: z.boolean().optional(),
  /** Fiche détaillée (depuis la 2.9 ; absente pour les carrières plus anciennes). */
  sheet: CareerSheetSchema.optional(),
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
  /** Jetons gagnés avec les quêtes et les séries, dépensés en boutique. */
  tokens: z.number().int().min(0).default(0),
  /** Série de jours joués. */
  streak: z
    .object({
      current: z.number().int().min(0),
      best: z.number().int().min(0),
      lastDay: z.string().optional(),
      jokers: z.number().int().min(0),
    })
    .default({ current: 0, best: 0, jokers: 0 }),
  /** Quêtes du jour réussies et re-tirages achetés, par date. */
  quests: z
    .record(
      z.string(),
      z.object({ done: z.array(z.string()), rerolls: z.record(z.string(), z.number().int()) }),
    )
    .default({}),
  /** Défi de la semaine (progression) et défi légendaire, par semaine. */
  weekly: z
    .record(
      z.string(),
      z.object({ count: z.number().int(), done: z.boolean(), legendaryDone: z.boolean() }),
    )
    .default({}),
  /** Carrières déjà prises en compte pour les quêtes. */
  questIds: z.array(z.string()).default([]),
  /** Quêtes validées par la dernière carrière terminée (affichées en fin de carrière). */
  lastQuests: z
    .object({
      careerId: z.string(),
      completed: z.array(z.object({ id: z.string(), tokens: z.number() })),
    })
    .optional(),
  /** Boutique : objets achetés, avantages équipés, maillot porté. */
  owned: z.array(z.string()).default([]),
  equippedPerks: z.array(z.string()).default([]),
  jersey: z.string().optional(),
});
export type Profile = z.infer<typeof ProfileSchema>;

export const PROFILE_SLOT = 'profile';

export function emptyProfile(): Profile {
  return ProfileSchema.parse({ version: 1, careers: [], badges: {} });
}

/** Identifiant stable d'une carrière (graine + date de création). */
export function careerId(state: GameState): string {
  return `${state.rng.seed}:${state.meta.createdAt}`;
}

/** La carrière est-elle terminée (retraite ou départ à l'étranger) ? */
export function isCareerOver(state: GameState): boolean {
  return state.phase === 'retired' || state.phase === 'overseas';
}

/** Années de la carrière : « 2026-2049 ». */
export function careerYears(state: GameState): string {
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
  return evaluateQuests(recordCareerOnly(profile, state, today), state, today);
}

function recordCareerOnly(profile: Profile, state: GameState, today: string): Profile {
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
  if (!badges[PLATINUM] && availableBadges().every((b) => badges[b.id])) {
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
    sheet: careerSheet(state),
  };
  return rememberEvents({ ...profile, careers: [...profile.careers, entry], badges }, state);
}

/** Fiche détaillée d'une carrière terminée (2.9). */
function careerSheet(state: GameState): CareerSheet {
  const dream = state.player.identity.dream;
  const outcome = dream ? dreamOutcome(state) : undefined;
  const values = state.career.seasons.flatMap((s) => (s.value !== undefined ? [s.value] : []));
  const temperament = temperamentOf(state.personality);
  return {
    seasons: state.career.seasons.map((s) => ({
      season: s.season,
      phase: s.phase ?? 'high_school',
      ...(s.teamId ? { teamId: s.teamId } : {}),
      ...(s.league ? { league: s.league } : {}),
      role: s.redshirt ? 'redshirt' : s.role,
      games: s.totals.games,
      pts: s.totals.pts,
      reb: s.totals.reb,
      ast: s.totals.ast,
      ...(s.awards?.length ? { awards: [...s.awards] } : {}),
      ...(s.playoffs.champion ? { champion: true } : {}),
    })),
    traits: (state.personality.traits ?? []).map((t) => t.id),
    ...(temperament ? { temperament } : {}),
    ...(state.personality.style ? { style: state.personality.style } : {}),
    ...(dream ? { dream, dreamAchieved: outcome?.achieved ?? false } : {}),
    earned: careerEpilogue(state).earned,
    currency: state.finances.currency ?? 'USD',
    ...(values.length > 0 ? { peakValue: Math.max(...values) } : {}),
  };
}

/** Épingle (ou détache) une carrière en tête de liste. */
export function pinCareer(profile: Profile, id: string, pinned: boolean): Profile {
  return {
    ...profile,
    careers: profile.careers.map((c) =>
      c.id === id ? (pinned ? { ...c, pinned: true } : withoutPin(c)) : c,
    ),
  };
}

function withoutPin(entry: CareerEntry): CareerEntry {
  const copy = { ...entry };
  delete copy.pinned;
  return copy;
}

/**
 * Efface une carrière de la liste. Les badges qu'elle a débloqués restent acquis (le joueur les a
 * gagnés) ; le record est recalculé sur les carrières restantes.
 */
export function deleteCareer(profile: Profile, id: string): Profile {
  return { ...profile, careers: profile.careers.filter((c) => c.id !== id) };
}

/** Rang d'une carrière parmi toutes (1 = meilleur score de carrière). */
export function careerRank(profile: Profile, id: string): number {
  const sorted = [...profile.careers].sort((a, b) => b.points - a.points);
  return sorted.findIndex((c) => c.id === id) + 1;
}

// --- Quêtes, séries, boutique ---

const dayNumber = (date: string) =>
  Math.round(Date.UTC(+date.slice(0, 4), +date.slice(5, 7) - 1, +date.slice(8, 10)) / 86_400_000);

/**
 * Valide les quêtes du jour, le défi de la semaine et le défi légendaire avec une carrière
 * terminée (une seule fois par carrière).
 */
export function evaluateQuests(profile: Profile, state: GameState, today: string): Profile {
  const id = careerId(state);
  if (!isCareerOver(state) || profile.questIds.includes(id)) return profile;
  const day = profile.quests[today] ?? { done: [], rerolls: {} };
  const completed: { id: string; tokens: number }[] = [];
  const done = [...day.done];
  for (const quest of dailyQuests(today, day.rerolls)) {
    if (done.includes(quest.id) || !quest.test(state)) continue;
    done.push(quest.id);
    completed.push({ id: quest.id, tokens: QUEST_REWARDS[quest.tier] });
  }
  const { week, weekly, legendary } = weeklyChallenges(today);
  const progress = profile.weekly[week] ?? { count: 0, done: false, legendaryDone: false };
  const next = { ...progress };
  if (!next.done && weekly.test(state)) {
    next.count += 1;
    if (next.count >= weekly.goal) {
      next.done = true;
      completed.push({ id: weekly.id, tokens: WEEKLY_REWARD });
    }
  }
  if (!next.legendaryDone && legendary.test(state)) {
    next.legendaryDone = true;
    completed.push({ id: legendary.id, tokens: QUEST_REWARDS.legendary });
  }
  return {
    ...profile,
    tokens: profile.tokens + completed.reduce((sum, c) => sum + c.tokens, 0),
    quests: { ...profile.quests, [today]: { ...day, done } },
    weekly: { ...profile.weekly, [week]: next },
    questIds: [...profile.questIds, id].slice(-50),
    lastQuests: { careerId: id, completed },
  };
}

/**
 * Série de jours joués : +1 chaque nouveau jour consécutif ; un joker pardonne un jour manqué.
 * Récompenses aux paliers, un joker gagné tous les 7 jours (2 au plus).
 */
export function touchStreak(profile: Profile, today: string): { profile: Profile; reward: number } {
  const streak = profile.streak;
  if (streak.lastDay === today) return { profile, reward: 0 };
  const gap = streak.lastDay ? dayNumber(today) - dayNumber(streak.lastDay) : Infinity;
  let current = 1;
  let jokers = streak.jokers;
  if (gap === 1) current = streak.current + 1;
  else if (gap === 2 && jokers > 0) {
    jokers -= 1;
    current = streak.current + 1;
  }
  if (current % 7 === 0) jokers = Math.min(MAX_STREAK_JOKERS, jokers + 1);
  const reward = STREAK_REWARDS.find((r) => r.days === current)?.tokens ?? 0;
  return {
    profile: {
      ...profile,
      tokens: profile.tokens + reward,
      streak: { current, best: Math.max(streak.best, current), lastDay: today, jokers },
    },
    reward,
  };
}

/** Achète un objet de la boutique (sans effet si les jetons manquent ou s'il est déjà possédé). */
export function buyItem(profile: Profile, item: ShopItemId): Profile {
  const price = priceOf(item);
  if (profile.tokens < price) return profile;
  if (item === 'streak_joker') {
    if (profile.streak.jokers >= MAX_STREAK_JOKERS) return profile;
    return {
      ...profile,
      tokens: profile.tokens - price,
      streak: { ...profile.streak, jokers: profile.streak.jokers + 1 },
    };
  }
  if (profile.owned.includes(item)) return profile;
  return { ...profile, tokens: profile.tokens - price, owned: [...profile.owned, item] };
}

/** Équipe ou retire un avantage de carrière (2 au plus). */
export function togglePerk(profile: Profile, perk: PerkId): Profile {
  if (profile.equippedPerks.includes(perk)) {
    return { ...profile, equippedPerks: profile.equippedPerks.filter((p) => p !== perk) };
  }
  if (!profile.owned.includes(perk) || profile.equippedPerks.length >= MAX_EQUIPPED_PERKS)
    return profile;
  return { ...profile, equippedPerks: [...profile.equippedPerks, perk] };
}

/** Porte un maillot acheté (ou le maillot d'origine). */
export function wearJersey(profile: Profile, jersey: JerseyId | undefined): Profile {
  if (jersey && !profile.owned.includes(jersey)) return profile;
  const next = { ...profile };
  if (jersey) next.jersey = jersey;
  else delete next.jersey;
  return next;
}

/** Re-tire une quête du jour pas encore réussie, contre des jetons. */
export function rerollQuest(profile: Profile, today: string, slot: 0 | 1 | 2): Profile {
  const day = profile.quests[today] ?? { done: [], rerolls: {} };
  const current = dailyQuests(today, day.rerolls)[slot]!;
  if (profile.tokens < REROLL_COST || day.done.includes(current.id)) return profile;
  const rerolls = { ...day.rerolls, [slot]: (day.rerolls[slot] ?? 0) + 1 };
  return {
    ...profile,
    tokens: profile.tokens - REROLL_COST,
    quests: { ...profile.quests, [today]: { ...day, rerolls } },
  };
}
