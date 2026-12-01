import type { GameState } from '../core/state';
import { careerEpilogue } from './epilogue';
import { dreamOutcome } from './dream';
import { TRAIT_SCORE } from '../player/traits';
import type { Award } from '../career/pro/nba';

/** Une ligne du décompte des points de carrière. */
export interface ScoreLine {
  id: string;
  points: number;
}

const AWARD_POINTS: Record<Award, number> = {
  mvp: 20,
  finals_mvp: 12,
  champion: 10,
  dpoy: 8,
  all_nba: 6,
  roy: 6,
  all_star: 4,
  sixth_man: 3,
};

/**
 * Points de carrière : chaque étape compte (lycée, université, draft, pros), les sommets NBA
 * davantage. Une légende dépasse 250 points ; une belle carrière sans NBA en vaut 30 à 60.
 */
export function careerScore(state: GameState): { total: number; lines: ScoreLine[] } {
  const lines: ScoreLine[] = [];
  const add = (id: string, points: number) => {
    if (points > 0) lines.push({ id, points: Math.round(points) });
  };
  const seasons = state.career.seasons;
  const count = (pred: (s: (typeof seasons)[number]) => boolean) => seasons.filter(pred).length;

  add('stars', state.recruiting.stars * 3);
  add(
    'state_titles',
    count((s) => (s.phase ?? 'high_school') === 'high_school' && s.playoffs.champion) * 5,
  );
  add('ncaa_seasons', count((s) => s.phase === 'ncaa' && s.totals.games > 0) * 2);
  add('conference_titles', count((s) => s.phase === 'ncaa' && !!s.conferenceChampion) * 3);
  add('ncaa_titles', count((s) => s.phase === 'ncaa' && s.playoffs.champion) * 12);
  const draft = state.pro.draft;
  if (draft) add('draft', draft.pick <= 14 ? 15 : draft.round === 1 ? 10 : 5);
  add('g_league', count((s) => s.phase === 'g_league') * 2);
  add('g_league_titles', count((s) => s.phase === 'g_league' && s.playoffs.champion) * 4);

  const epilogue = careerEpilogue(state);
  add('nba_seasons', epilogue.nbaSeasons * 3);
  add('nba_points', (epilogue.nbaTotals.pts / 1000) * 2);
  for (const [award, n] of Object.entries(epilogue.awards))
    add(`award_${award}`, AWARD_POINTS[award as Award] * n);
  // All-Star Weekend : concours et MVP du match des étoiles.
  const ALL_STAR_EVENTS: Record<string, number> = {
    dunk_contest: 2,
    three_point_contest: 2,
    all_star_mvp: 4,
  };
  add(
    'all_star_events',
    seasons.reduce(
      (sum, s) => sum + (s.awards ?? []).reduce((a, id) => a + (ALL_STAR_EVENTS[id] ?? 0), 0),
      0,
    ),
  );
  if (epilogue.legacy === 'hall_of_fame') add('hall_of_fame', 30);
  // Traits (2.7) : Clutch, Fidèle, Globe-trotter.
  for (const trait of state.personality.traits ?? []) {
    const points = TRAIT_SCORE[trait.id];
    if (points) add(`trait_${trait.id}`, points);
  }
  // Europe : formation, saisons pros (selon le niveau), titres, coupes et distinctions.
  if (state.flags.includes('joined_insep')) add('formation', 6);
  else if (state.flags.includes('joined_academy')) add('formation', 3);
  const LEAGUE_WEIGHT: Record<string, number> = { 'fr.betclic': 2, 'fr.elite2': 1, 'fr.nm1': 0.5 };
  const euroPro = seasons.filter((s) => s.phase === 'euro_pro' && s.rank !== undefined);
  add(
    'euro_seasons',
    euroPro.reduce((sum, s) => sum + (LEAGUE_WEIGHT[s.league ?? ''] ?? 3), 0),
  );
  add(
    'euro_titles',
    euroPro
      .filter((s) => s.playoffs.champion)
      .reduce(
        (sum, s) =>
          sum +
          (s.league === 'fr.betclic'
            ? 10
            : s.league === 'fr.elite2'
              ? 4
              : s.league === 'fr.nm1'
                ? 2
                : 12),
        0,
      ),
  );
  const EURO_AWARD_POINTS: Record<string, number> = {
    euro_mvp: 10,
    euro_all_league: 4,
    euro_young: 3,
    euro_dpoy: 4,
    euro_all_star: 2,
    leaders_cup_champion: 3,
    euroleague_final_four_mvp: 8,
    eurocup_finals_mvp: 3,
    bcl_final_four_mvp: 3,
    fiba_europe_cup_finals_mvp: 2,
    euroleague_champion: 15,
    eurocup_champion: 6,
    bcl_champion: 6,
    fiba_europe_cup_champion: 4,
  };
  add(
    'euro_awards',
    euroPro.reduce(
      (sum, s) => sum + (s.awards ?? []).reduce((a, id) => a + (EURO_AWARD_POINTS[id] ?? 0), 0),
      0,
    ),
  );
  // Sélections nationales : jeunes, EuroBasket, Coupe du monde, Jeux olympiques.
  const MEDAL_POINTS: Record<string, Record<string, number>> = {
    u16_eurobasket: { gold: 3, silver: 2, bronze: 1, none: 1 },
    u17_world_cup: { gold: 4, silver: 2, bronze: 1, none: 1 },
    u18_eurobasket: { gold: 4, silver: 2, bronze: 1, none: 1 },
    u19_world_cup: { gold: 5, silver: 3, bronze: 2, none: 1 },
    u20_eurobasket: { gold: 4, silver: 2, bronze: 1, none: 1 },
    eurobasket: { gold: 10, silver: 6, bronze: 4, none: 3 },
    world_cup: { gold: 12, silver: 7, bronze: 5, none: 3 },
    olympics: { gold: 15, silver: 9, bronze: 6, none: 3 },
  };
  add(
    'national_team',
    (state.international?.tournaments ?? []).reduce(
      (sum, t) => sum + (MEDAL_POINTS[t.id]?.[t.medal ?? 'none'] ?? 0),
      0,
    ) + (state.flags.includes('fr_capped') ? 2 : 0),
  );
  if (state.sponsors.signatureShoe) add('signature_shoe', 8);
  if (state.pro.exit?.kind === 'overseas') add('overseas', 4);
  if (epilogue.degree) add('degree', 4);
  // Rêve de gosse : sa mise, gagnée ou perdue (la seule ligne qui peut être négative).
  const dream = dreamOutcome(state);
  if (dream)
    lines.push({ id: dream.achieved ? 'dream_achieved' : 'dream_missed', points: dream.points });
  return {
    total: Math.max(
      0,
      lines.reduce((sum, l) => sum + l.points, 0),
    ),
    lines,
  };
}
