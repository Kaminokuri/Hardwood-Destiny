import type { GameState } from '../core/state';
import { balance } from '@hd/data';
import { addLines, EMPTY_LINE, type StatLine } from '../season/types';
import { careerAwards, type Award } from './nba';

/** Héritage sportif, du Hall of Fame au rêve inachevé. */
export type Legacy =
  | 'hall_of_fame'
  | 'all_star'
  | 'starter'
  | 'journeyman'
  | 'cup_of_coffee'
  | 'euro_legend'
  | 'euro_star'
  | 'euro_pro'
  | 'never_made_it';

/** Plan B : ce que devient le joueur après sa carrière américaine. */
export type Reconversion =
  | 'overseas'
  | 'coach'
  | 'broadcaster'
  | 'business'
  | 'foundation'
  | 'trainer'
  | 'teacher'
  | 'regular_job'
  | 'broke';

export interface Epilogue {
  legacy: Legacy;
  reconversion: Reconversion;
  /** Diplôme universitaire obtenu (quatre ans d'études). */
  degree: boolean;
  nbaSeasons: number;
  nbaTotals: StatLine;
  awards: Record<Award, number>;
  /** Score d'héritage (somme pondérée des distinctions et de la longévité). */
  legacyScore: number;
  earned: number;
  cash: number;
  /** Modèle signature (marque) : la chaussure à son nom. */
  signatureShoe?: string;
  /** Marques passées par la carrière. */
  sponsors: string[];
}

const WEIGHTS: Record<Award, number> = {
  mvp: 10,
  finals_mvp: 6,
  champion: 4,
  all_nba: 3,
  dpoy: 3,
  all_star: 2,
  roy: 1,
  sixth_man: 1,
};

/**
 * Héritage d'une carrière sans NBA : légende européenne (EuroLeague, MVP), star d'une grande ligue
 * (titre, distinctions), pro reconnu (plusieurs saisons au plus haut niveau), sinon rêve inachevé.
 */
function europeanLegacy(state: GameState): Legacy {
  const euro = state.career.seasons.filter((s) => s.phase === 'euro_pro' && s.rank !== undefined);
  const awards = euro.flatMap((s) => s.awards ?? []);
  const top = euro.filter((s) => s.league && s.league !== 'fr.elite2' && s.league !== 'fr.nm1');
  if (
    awards.includes('euroleague_champion') ||
    awards.filter((a) => a === 'euro_mvp').length >= 2
  ) {
    return 'euro_legend';
  }
  if (
    awards.includes('euro_mvp') ||
    awards.includes('euro_all_league') ||
    top.some((s) => s.playoffs.champion)
  ) {
    return 'euro_star';
  }
  return top.length >= 5 ? 'euro_pro' : 'never_made_it';
}

/** Bilan de fin de carrière : héritage, plan B, argent, diplôme. */
export function careerEpilogue(state: GameState): Epilogue {
  const nba = state.career.seasons.filter((s) => s.phase === 'nba');
  const nbaTotals = nba.reduce((sum, s) => addLines(sum, s.totals), { ...EMPTY_LINE });
  const awards = careerAwards(nba);
  const legacyScore =
    Object.entries(awards).reduce((sum, [a, n]) => sum + WEIGHTS[a as Award] * n, 0) +
    nba.length * 0.6 +
    nbaTotals.pts / 2500 +
    // Or olympique et titre mondial comptent dans l'héritage.
    (state.international?.tournaments ?? []).reduce(
      (sum, t) =>
        sum + (t.medal === 'gold' ? (t.id === 'olympics' ? 4 : t.id === 'world_cup' ? 3 : 0) : 0),
      0,
    );
  const legacy: Legacy =
    nba.length === 0
      ? europeanLegacy(state)
      : legacyScore >= balance.legacy.hallOfFame
        ? 'hall_of_fame'
        : awards.all_star > 0
          ? 'all_star'
          : nba.length >= 8
            ? 'starter'
            : nba.length >= 3
              ? 'journeyman'
              : 'cup_of_coffee';
  const degree = state.ncaa.yearsEnrolled >= 4 && state.academics.gpa >= 2;
  const { cash, earned } = state.finances;
  const a = state.player.attributes;
  const reputation = state.status.reputation;

  let reconversion: Reconversion;
  if (state.pro.exit?.kind === 'overseas' && state.pro.exit.age < 33) reconversion = 'overseas';
  else if (earned > 3_000_000 && cash < earned * 0.15) reconversion = 'broke';
  else {
    const scores: [Reconversion, number][] = [
      [
        'coach',
        (a.basketballIQ + a.leadership) / 2 +
          state.relations.coach / 5 +
          Math.min(20, nba.length * 1.5),
      ],
      ['broadcaster', reputation * 0.6 + a.composure * 0.4 + (legacy === 'hall_of_fame' ? 20 : 0)],
      [
        'business',
        cash > 5_000_000
          ? 70 + Math.min(40, cash / 5_000_000) + (state.sponsors.signatureShoe ? 25 : 0)
          : 0,
      ],
      ['foundation', cash > 20_000_000 && state.relations.family > 40 ? 60 + reputation * 0.4 : 0],
      ['trainer', nba.length === 0 ? a.workEthic + 20 : 0],
      ['teacher', degree && nba.length < 3 ? 70 + state.academics.gpa * 10 : 0],
      ['regular_job', 70],
    ];
    reconversion = scores.reduce((best, s) => (s[1] > best[1] ? s : best))[0];
  }
  return {
    legacy,
    reconversion,
    degree,
    nbaSeasons: nba.length,
    nbaTotals,
    awards,
    legacyScore: Math.round(legacyScore * 10) / 10,
    earned,
    cash,
    ...(state.sponsors.signatureShoe
      ? { signatureShoe: state.sponsors.signatureShoe.brandId }
      : {}),
    sponsors: [...new Set(state.sponsors.contracts.map((c) => c.brandId))],
  };
}
