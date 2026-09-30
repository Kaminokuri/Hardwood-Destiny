import type { Rng } from '../core/rng';
import type { Attributes } from '../player/attributes';
import { MINUTES_BY_ROLE } from './role';
import { EMPTY_LINE, type GameRecord, type Role, type StatLine } from './types';

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const mean = (...xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

/** Tirage de Poisson (petits effectifs : méthode de Knuth). */
function poisson(rng: Rng, lambda: number): number {
  if (lambda <= 0) return 0;
  const limit = Math.exp(-lambda);
  let k = 0;
  let p = 1;
  do {
    k++;
    p *= rng.float();
  } while (p > limit);
  return k - 1;
}

function binomial(rng: Rng, n: number, p: number): number {
  let hits = 0;
  for (let i = 0; i < n; i++) if (rng.chance(p)) hits++;
  return hits;
}

/** Possessions d'une équipe de lycée sur 32 minutes. */
const POSSESSIONS = 64;

export interface PlayerContext {
  attributes: Attributes;
  role: Role;
  rosterRating: number;
  fatigue: number;
}

/** Feuille de stats du joueur pour un match, face à une défense de niveau `opponentRating`. */
export function simulateLine(rng: Rng, p: PlayerContext, opponentRating: number): StatLine {
  const a = p.attributes;
  const min = Math.round(clamp(rng.normal(MINUTES_BY_ROLE[p.role], 3), 0, 32));
  if (min === 0) return { ...EMPTY_LINE, games: 1 };

  const offense = mean(a.closeShot, a.midRange, a.finishing, a.threePoint, a.ballHandling);
  const starBonus = p.role === 'star' ? 0.05 : 0;
  const usage = clamp(0.16 + (offense - p.rosterRating) / 100 + starBonus, 0.08, 0.36);
  const possessions = (POSSESSIONS * min * usage) / 32;
  const tired = p.fatigue / 500;

  const tovRate = clamp(0.16 - a.ballHandling / 600, 0.05, 0.16);
  const ftRate = clamp(0.1 + (mean(a.finishing, a.strength) - 40) / 200, 0.04, 0.3);
  const tov = poisson(rng, possessions * tovRate);
  const fta = 2 * poisson(rng, possessions * ftRate * 0.5);
  const fga = Math.max(0, Math.round(possessions * (1 - tovRate) - fta * 0.44 + rng.normal(0, 1)));
  const threeShare = clamp(0.12 + (a.threePoint - 40) / 70, 0.02, 0.6);
  const tpa = binomial(rng, fga, threeShare);
  const twoPa = fga - tpa;

  const p2 = clamp(
    0.44 + (mean(a.closeShot, a.finishing, a.midRange) - opponentRating) / 120 - tired,
    0.25,
    0.7,
  );
  const p3 = clamp(0.3 + (a.threePoint - opponentRating) / 160 - tired, 0.12, 0.47);
  const pft = clamp(0.48 + (a.freeThrow - 40) / 120, 0.3, 0.92);
  const twoPm = binomial(rng, twoPa, p2);
  const tpm = binomial(rng, tpa, p3);
  const ftm = binomial(rng, fta, pft);

  const rebounding = mean(a.offReb, a.defReb) / 100;
  const reb = poisson(rng, min * rebounding * rebounding * 1.2);
  const ast = poisson(rng, min * (a.passing / 100) ** 2 * 0.5 * clamp(usage / 0.2, 0.6, 1.5));
  const stl = poisson(rng, min * (a.steal / 100) ** 2 * 0.1);
  const blk = poisson(rng, min * (a.block / 100) ** 2 * 0.1);

  return {
    games: 1,
    min,
    pts: twoPm * 2 + tpm * 3 + ftm,
    fgm: twoPm + tpm,
    fga,
    tpm,
    tpa,
    ftm,
    fta,
    reb,
    ast,
    stl,
    blk,
    tov,
  };
}

/** Score d'une équipe de lycée : ~52 points, selon l'écart de niveau. */
function teamScore(rng: Rng, own: number, other: number): number {
  return Math.max(20, Math.round(rng.normal(52 + (own - other) * 0.7, 8)));
}

/** Simule un match complet : feuille du joueur et score final. */
export function simulateGame(
  rng: Rng,
  player: PlayerContext,
  teamRating: number,
  opponent: { id: string; rating: number },
  playoffRound?: number,
  sitOut = false,
): GameRecord {
  // Un joueur inéligible (moyenne trop basse) regarde le match depuis le banc.
  const line = sitOut ? { ...EMPTY_LINE } : simulateLine(rng, player, opponent.rating);
  let teamPts = Math.max(teamScore(rng, teamRating, opponent.rating), line.pts + 8);
  let oppPts = teamScore(rng, opponent.rating, teamRating);
  // Pas de match nul : prolongation.
  while (teamPts === oppPts) {
    teamPts += rng.int(0, 8);
    oppPts += rng.int(0, 8);
  }
  return {
    opponentId: opponent.id,
    opponentRating: Math.round(opponent.rating),
    teamPts,
    oppPts,
    win: teamPts > oppPts,
    line,
    ...(playoffRound ? { playoffRound } : {}),
  };
}

/** Impose le résultat d'un match phare (moment décisif) en ajustant le score au plus juste. */
export function forceResult(game: GameRecord, win: boolean): GameRecord {
  if (game.win === win) return { ...game, featured: true };
  const margin = 1 + Math.floor(Math.abs(game.teamPts - game.oppPts) / 4);
  return win
    ? { ...game, teamPts: game.oppPts + margin, win: true, featured: true }
    : { ...game, oppPts: game.teamPts + margin, win: false, featured: true };
}
