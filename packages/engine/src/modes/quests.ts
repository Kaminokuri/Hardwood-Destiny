import { Rng } from '../core/rng';
import type { GameState } from '../core/state';
import { careerEpilogue } from '../legacy/epilogue';
import { careerScore } from '../legacy/score';
import type { SeasonRecord } from '../season/types';
import { isYouthTournament } from '../career/international';

/** Quêtes : des objectifs à remplir au cours d'une carrière, validés quand elle se termine. */
export type QuestTier = 'easy' | 'medium' | 'hard' | 'legendary';

export interface QuestDefinition {
  id: string;
  tier: QuestTier;
  test: (state: GameState) => boolean;
}

const phaseOf = (s: SeasonRecord) => s.phase ?? 'high_school';
const seasons = (c: GameState, phase: string) =>
  c.career.seasons.filter((s) => phaseOf(s) === phase);
const nba = (c: GameState) => seasons(c, 'nba');
const award = (c: GameState, a: string) => nba(c).some((s) => s.awards?.includes(a));
const titles = (c: GameState, phase: string) =>
  seasons(c, phase).filter((s) => s.playoffs.champion).length;
const tournaments = (c: GameState) => c.international?.tournaments ?? [];
const youth = (c: GameState) => tournaments(c).filter((t) => isYouthTournament(t.id));
const flag = (c: GameState, f: string) => c.flags.includes(f);
const winPct = (s: SeasonRecord) => s.wins / Math.max(1, s.wins + s.losses);
/** Saisons pros en Europe (équipe première d'un club). */
const euroPro = (c: GameState) => seasons(c, 'euro_pro').filter((s) => s.rank !== undefined);

/**
 * Banque de quêtes. Fréquences visées (bon joueur / joueur au hasard) : facile ≈ 60 % / 30 %,
 * moyenne ≈ 35 % / 12 %, difficile ≈ 15 % / 4 %, légendaire ≈ 5 % / 1 %.
 */
export const QUESTS: readonly QuestDefinition[] = [
  // Faciles
  {
    id: 'three_stars',
    tier: 'easy',
    test: (c) => c.recruiting.stars >= 3 || flag(c, 'joined_academy') || flag(c, 'joined_insep'),
  },
  {
    id: 'winning_hs_season',
    tier: 'easy',
    test: (c) =>
      seasons(c, 'high_school').some((s) => s.wins >= 17) ||
      seasons(c, 'fr_youth').some((s) => winPct(s) >= 0.68),
  },
  {
    id: 'coach_objectives',
    tier: 'easy',
    test: (c) => c.career.seasons.filter((s) => s.objective?.met).length >= 4,
  },
  { id: 'career_points_30', tier: 'easy', test: (c) => careerScore(c).total >= 30 },
  {
    id: 'go_pro',
    tier: 'easy',
    test: (c) => seasons(c, 'g_league').length > 0 || nba(c).length > 0 || euroPro(c).length > 0,
  },
  {
    id: 'varsity_star',
    tier: 'easy',
    test: (c) =>
      [...seasons(c, 'high_school'), ...seasons(c, 'fr_youth')].some((s) => s.role === 'star'),
  },

  // Moyennes
  { id: 'drafted', tier: 'medium', test: (c) => !!c.pro.draft },
  {
    id: 'state_title',
    tier: 'medium',
    test: (c) => titles(c, 'high_school') > 0 || titles(c, 'fr_youth') > 0,
  },
  {
    id: 'march_madness',
    tier: 'easy',
    test: (c) =>
      seasons(c, 'ncaa').some((s) => s.playoffs.qualified) ||
      seasons(c, 'euro_pro').some((s) => s.league === 'fr.espoirs' && s.playoffs.qualified),
  },
  {
    id: 'nba_starter',
    tier: 'medium',
    test: (c) => nba(c).some((s) => s.role === 'starter' || s.role === 'star'),
  },
  {
    id: 'youth_team_usa',
    tier: 'medium',
    test: (c) => youth(c).length > 0,
  },
  { id: 'sponsor_deal', tier: 'medium', test: (c) => c.sponsors.contracts.length > 0 },
  { id: 'ten_million', tier: 'medium', test: (c) => c.finances.earned >= 10_000_000 },
  {
    id: 'five_stars',
    tier: 'hard',
    test: (c) => c.recruiting.stars >= 5 || flag(c, 'joined_insep'),
  },

  // Difficiles
  { id: 'all_star', tier: 'hard', test: (c) => award(c, 'all_star') },
  { id: 'nba_title', tier: 'hard', test: (c) => award(c, 'champion') },
  { id: 'lottery_pick', tier: 'hard', test: (c) => (c.pro.draft?.pick ?? 99) <= 14 },
  {
    id: 'senior_medal',
    tier: 'hard',
    test: (c) => tournaments(c).some((t) => !isYouthTournament(t.id) && !!t.medal),
  },
  { id: 'rookie_of_year', tier: 'hard', test: (c) => award(c, 'roy') },
  { id: 'signature_shoe', tier: 'hard', test: (c) => !!c.sponsors.signatureShoe },
  {
    id: 'ncaa_title',
    tier: 'hard',
    test: (c) =>
      titles(c, 'ncaa') > 0 ||
      seasons(c, 'euro_pro').some((s) => s.league === 'fr.espoirs' && s.playoffs.champion),
  },
  { id: 'career_points_120', tier: 'hard', test: (c) => careerScore(c).total >= 120 },

  // Légendaires
  { id: 'mvp', tier: 'legendary', test: (c) => award(c, 'mvp') },
  {
    id: 'hall_of_fame',
    tier: 'legendary',
    test: (c) => careerEpilogue(c).legacy === 'hall_of_fame',
  },
  {
    id: 'olympic_gold',
    tier: 'hard',
    test: (c) => tournaments(c).some((t) => t.id === 'olympics' && t.medal === 'gold'),
  },
  { id: 'first_pick', tier: 'legendary', test: (c) => c.pro.draft?.pick === 1 },
  { id: 'dynasty', tier: 'legendary', test: (c) => titles(c, 'nba') >= 3 },
  {
    id: 'all_star_five',
    tier: 'legendary',
    test: (c) => nba(c).filter((s) => s.awards?.includes('all_star')).length >= 5,
  },
];

/** Défis de la semaine : cumuler un exploit sur plusieurs carrières terminées dans la semaine. */
export const WEEKLY: readonly { id: string; goal: number; test: (state: GameState) => boolean }[] =
  [
    { id: 'weekly_drafted', goal: 3, test: (c) => !!c.pro.draft },
    { id: 'weekly_nba', goal: 3, test: (c) => nba(c).length > 0 },
    {
      id: 'weekly_titles',
      goal: 3,
      test: (c) => c.career.seasons.some((s) => s.playoffs.champion),
    },
    { id: 'weekly_careers', goal: 4, test: () => true },
    { id: 'weekly_team_usa', goal: 2, test: (c) => tournaments(c).length > 0 },
  ];

/** Récompenses en jetons. */
export const QUEST_REWARDS: Record<QuestTier, number> = {
  easy: 10,
  medium: 25,
  hard: 50,
  legendary: 150,
};
export const WEEKLY_REWARD = 60;
export const REROLL_COST = 50;

/** Semaine ISO d'une date (« 2026-W40 ») : le défi de la semaine change chaque lundi. */
export function weekKey(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  const day = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - day + 3);
  const year = d.getUTCFullYear();
  const firstThursday = new Date(Date.UTC(year, 0, 4));
  const week =
    1 +
    Math.round(
      ((d.getTime() - firstThursday.getTime()) / 86_400_000 -
        3 +
        ((firstThursday.getUTCDay() + 6) % 7)) /
        7,
    );
  return `${year}-W${String(week).padStart(2, '0')}`;
}

const byTier = (tier: QuestTier) => QUESTS.filter((q) => q.tier === tier);

/**
 * Quêtes du jour (identiques pour tout le monde) : une facile, une moyenne, une difficile.
 * `rerolls` : nombre de re-tirages achetés pour chaque emplacement.
 */
export function dailyQuests(
  date: string,
  rerolls: Partial<Record<0 | 1 | 2, number>> = {},
): QuestDefinition[] {
  return (['easy', 'medium', 'hard'] as const).map((tier, slot) => {
    const pool = byTier(tier);
    const rng = Rng.fromSeed(`quests:${date}:${slot}`);
    const base = rng.int(0, pool.length - 1);
    return pool[(base + (rerolls[slot as 0 | 1 | 2] ?? 0)) % pool.length]!;
  });
}

/** Défi de la semaine et défi légendaire, renouvelés chaque lundi. */
export function weeklyChallenges(date: string) {
  const week = weekKey(date);
  const rng = Rng.fromSeed(`weekly:${week}`);
  const legendary = byTier('legendary');
  return { week, weekly: rng.pick(WEEKLY), legendary: rng.pick(legendary) };
}

/** Paliers de série (jours consécutifs) et leur récompense. */
export const STREAK_REWARDS: readonly { days: number; tokens: number }[] = [
  { days: 3, tokens: 10 },
  { days: 7, tokens: 30 },
  { days: 14, tokens: 60 },
  { days: 30, tokens: 150 },
];
