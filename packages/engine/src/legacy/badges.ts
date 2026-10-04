import { isPlayableNation } from '@hd/data';
import { ageOn } from '../core/date';
import { isYouthTournament } from '../career/international';
import type { GameState } from '../core/state';
import { careerEpilogue, type Epilogue } from '../career/epilogue';
import type { SeasonRecord } from '../season/types';

export const BADGE_CATEGORIES = [
  'precocity',
  'awards',
  'titles',
  'performance',
  'journey',
  'business',
  'national',
] as const;
export type BadgeCategory = (typeof BADGE_CATEGORIES)[number];

interface BadgeContext {
  state: GameState;
  epilogue: Epilogue;
  nba: SeasonRecord[];
  seasons: SeasonRecord[];
}

export interface BadgeDefinition {
  id: string;
  category: BadgeCategory;
  /** Badge secret : sa condition n'est pas montrée avant de l'obtenir. */
  secret?: boolean;
  /** Badge propre au parcours d'une nation : proposé seulement quand elle est jouable. */
  nation?: string;
  test: (ctx: BadgeContext) => boolean;
}

const perGame = (s: SeasonRecord, key: 'pts' | 'reb' | 'ast') =>
  s.totals.games > 0 ? s.totals[key] / s.totals.games : 0;
const phaseOf = (s: SeasonRecord) => s.phase ?? 'high_school';
const tournaments = (c: BadgeContext, ...ids: string[]) =>
  (c.state.international?.tournaments ?? []).filter((t) => ids.includes(t.id));
const titles = (ctx: BadgeContext, phase: string) =>
  ctx.seasons.filter((s) => phaseOf(s) === phase && s.playoffs.champion).length;
const youth = (c: BadgeContext) =>
  (c.state.international?.tournaments ?? []).filter((t) => isYouthTournament(t.id));
const leagueTitles = (c: BadgeContext, league: string) =>
  c.seasons.filter((s) => s.league === league && s.playoffs.champion).length;
const euroAward = (c: BadgeContext, award: string) =>
  c.seasons.some((s) => s.phase === 'euro_pro' && s.awards?.includes(award));

/** Les badges : des défis de carrière, regroupés par catégorie. Le Platine les réunit tous. */
export const BADGES: readonly BadgeDefinition[] = [
  // Précocité
  { id: 'prodigy', category: 'precocity', test: (c) => c.seasons[0]?.level === 'varsity' },
  {
    id: 'five_star',
    category: 'precocity',
    test: (c) => c.state.recruiting.stars >= 5 || c.state.flags.includes('joined_insep'),
  },
  {
    id: 'one_and_done',
    category: 'precocity',
    test: (c) => !!c.state.pro.draft && c.state.ncaa.seasonsPlayed === 1,
  },
  {
    id: 'teen_lottery',
    category: 'precocity',
    test: (c) => {
      const d = c.state.pro.draft;
      if (!d || d.pick > 14) return false;
      return ageOn(c.state.player.identity.birthDate, `${d.season.slice(0, 4)}-06-26`) <= 19;
    },
  },
  { id: 'rookie_of_year', category: 'precocity', test: (c) => c.epilogue.awards.roy > 0 },

  // Distinctions
  { id: 'all_star', category: 'awards', test: (c) => c.epilogue.awards.all_star > 0 },
  { id: 'all_star_10', category: 'awards', test: (c) => c.epilogue.awards.all_star >= 10 },
  { id: 'mvp', category: 'awards', test: (c) => c.epilogue.awards.mvp > 0 },
  { id: 'mvp_3', category: 'awards', secret: true, test: (c) => c.epilogue.awards.mvp >= 3 },
  { id: 'dpoy', category: 'awards', test: (c) => c.epilogue.awards.dpoy > 0 },
  { id: 'finals_mvp', category: 'awards', test: (c) => c.epilogue.awards.finals_mvp > 0 },

  // Titres
  {
    id: 'state_champion',
    category: 'titles',
    test: (c) => titles(c, 'high_school') > 0 || titles(c, 'fr_youth') > 0,
  },
  { id: 'ncaa_champion', category: 'titles', test: (c) => titles(c, 'ncaa') > 0 },
  { id: 'nba_champion', category: 'titles', test: (c) => titles(c, 'nba') > 0 },
  { id: 'dynasty', category: 'titles', test: (c) => titles(c, 'nba') >= 3 },
  {
    id: 'triple_crown',
    category: 'titles',
    secret: true,
    test: (c) => titles(c, 'high_school') > 0 && titles(c, 'ncaa') > 0 && titles(c, 'nba') > 0,
  },
  { id: 'g_league_champion', category: 'titles', test: (c) => titles(c, 'g_league') > 0 },

  // Performances
  { id: 'points_10k', category: 'performance', test: (c) => c.epilogue.nbaTotals.pts >= 10_000 },
  { id: 'points_25k', category: 'performance', test: (c) => c.epilogue.nbaTotals.pts >= 25_000 },
  {
    id: 'scoring_30',
    category: 'performance',
    test: (c) => c.nba.some((s) => perGame(s, 'pts') >= 30),
  },
  {
    id: 'triple_double',
    category: 'performance',
    secret: true,
    test: (c) =>
      c.nba.some(
        (s) => perGame(s, 'pts') >= 10 && perGame(s, 'reb') >= 10 && perGame(s, 'ast') >= 10,
      ),
  },
  { id: 'iron_man', category: 'performance', test: (c) => c.epilogue.nbaTotals.games >= 1000 },

  // Parcours
  {
    id: 'undrafted_to_nba',
    category: 'journey',
    test: (c) => !!c.state.pro.undrafted && c.nba.length > 0,
  },
  {
    id: 'juco_to_nba',
    category: 'journey',
    test: (c) => c.state.ncaa.jucoYears > 0 && c.nba.length > 0,
  },
  {
    id: 'one_team',
    category: 'journey',
    test: (c) => c.nba.length >= 10 && new Set(c.nba.map((s) => s.teamId)).size === 1,
  },
  {
    id: 'globetrotter',
    category: 'journey',
    test: (c) => new Set(c.nba.map((s) => s.teamId)).size >= 5,
  },
  {
    id: 'longevity',
    category: 'journey',
    test: (c) => c.nba.length > 0 && (c.state.pro.exit?.age ?? 0) >= 40,
  },
  { id: 'scholar', category: 'journey', test: (c) => c.epilogue.degree && c.nba.length > 0 },
  { id: 'hall_of_fame', category: 'journey', test: (c) => c.epilogue.legacy === 'hall_of_fame' },

  // Argent et image
  { id: 'hundred_million', category: 'business', test: (c) => c.epilogue.earned >= 100_000_000 },
  { id: 'signature_shoe', category: 'business', test: (c) => !!c.state.sponsors.signatureShoe },

  // Sélection nationale
  {
    id: 'youth_team_usa',
    category: 'national',
    test: (c) => youth(c).length > 0,
  },
  {
    id: 'youth_gold',
    category: 'national',
    test: (c) => youth(c).some((t) => t.medal === 'gold'),
  },
  {
    id: 'world_champion',
    category: 'national',
    test: (c) => tournaments(c, 'world_cup').some((t) => t.medal === 'gold'),
  },
  {
    id: 'olympic_gold',
    category: 'national',
    test: (c) => tournaments(c, 'olympics').some((t) => t.medal === 'gold'),
  },
  {
    id: 'golden_triple',
    category: 'national',
    secret: true,
    test: (c) =>
      tournaments(c, 'olympics').some((t) => t.medal === 'gold') &&
      tournaments(c, 'world_cup').some((t) => t.medal === 'gold') &&
      youth(c).some((t) => t.medal === 'gold'),
  },

  // Parcours européen
  {
    id: 'insep',
    category: 'journey',
    nation: 'FR',
    test: (c) => c.state.flags.includes('joined_insep'),
  },
  {
    id: 'french_champion',
    category: 'titles',
    nation: 'FR',
    test: (c) => leagueTitles(c, 'fr.betclic') > 0,
  },
  {
    id: 'euroleague_winner',
    category: 'titles',
    nation: 'FR',
    test: (c) => euroAward(c, 'euroleague_champion'),
  },
  { id: 'euro_mvp', category: 'awards', nation: 'FR', test: (c) => euroAward(c, 'euro_mvp') },
  {
    id: 'eurobasket_gold',
    category: 'national',
    nation: 'FR',
    test: (c) => tournaments(c, 'eurobasket').some((t) => t.medal === 'gold'),
  },
  {
    id: 'europe_to_nba',
    category: 'journey',
    nation: 'FR',
    test: (c) => c.state.flags.includes('europe_to_nba'),
  },
  {
    id: 'philanthropist',
    category: 'business',
    test: (c) => c.state.log.some((l) => l.eventId === 'n.foundation' && l.optionId === 'a'),
  },
  {
    id: 'broke',
    category: 'business',
    secret: true,
    test: (c) => c.epilogue.reconversion === 'broke',
  },
];

/** Badge ultime : tous les autres. */
export const PLATINUM = 'platinum';

/** Badges proposés aux joueurs : ceux des nations jouables. */
export function availableBadges(): BadgeDefinition[] {
  return BADGES.filter((b) => !b.nation || isPlayableNation(b.nation));
}

/** Badges obtenus au cours d'une carrière terminée. */
export function earnedBadges(state: GameState): string[] {
  const ctx: BadgeContext = {
    state,
    epilogue: careerEpilogue(state),
    seasons: state.career.seasons,
    nba: state.career.seasons.filter((s) => s.phase === 'nba'),
  };
  return availableBadges()
    .filter((b) => b.test(ctx))
    .map((b) => b.id);
}
