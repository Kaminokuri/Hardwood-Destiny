import type { Rng } from '../core/rng';
import type { Attributes } from '../player/attributes';
import { MINUTES_BY_ROLE, PRO_MINUTES_BY_ROLE } from './role';
import { styleModifiers, type PlayStyle } from '../player/playStyle';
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
  /** Durée d'un match : 32 min au lycée, 40 en NCAA, 48 chez les pros. */
  gameMinutes?: number;
  /** Identité de jeu (2.7) : oriente la feuille de match. */
  style?: PlayStyle;
}

/** Feuille de stats du joueur pour un match, face à une défense de niveau `opponentRating`. */
export function simulateLine(rng: Rng, p: PlayerContext, opponentRating: number): StatLine {
  const a = p.attributes;
  const length = p.gameMinutes ?? 32;
  const expected =
    length >= 48 ? PRO_MINUTES_BY_ROLE[p.role] : (MINUTES_BY_ROLE[p.role] * length) / 32;
  const min = Math.round(clamp(rng.normal(expected, 3), 0, length));
  if (min === 0) return { ...EMPTY_LINE, games: 1 };

  const offense = mean(a.closeShot, a.midRange, a.finishing, a.threePoint, a.ballHandling);
  const starBonus = p.role === 'star' ? 0.05 : 0;
  const style = styleModifiers(p.style);
  const usage = clamp(
    (0.16 + (offense - p.rosterRating) / 100 + starBonus) * style.usage,
    0.08,
    0.36,
  );
  const possessions = (POSSESSIONS * min * usage) / 32;
  const tired = p.fatigue / 500;

  const tovRate = clamp(0.16 - a.ballHandling / 600, 0.05, 0.16);
  const ftRate = clamp(
    (0.1 + (mean(a.finishing, a.strength) - 40) / 200) * style.ftRate,
    0.04,
    0.36,
  );
  const tov = poisson(rng, possessions * tovRate);
  const fta = 2 * poisson(rng, possessions * ftRate * 0.5);
  const fga = Math.max(0, Math.round(possessions * (1 - tovRate) - fta * 0.44 + rng.normal(0, 1)));
  const threeShare = clamp(0.12 + (a.threePoint - 40) / 70 + style.threeShare, 0.02, 0.65);
  const tpa = binomial(rng, fga, threeShare);
  const twoPa = fga - tpa;

  // Université et pros : des défenses fortes, mais des tireurs bien plus adroits qu'au lycée.
  const elite = length >= 40;
  const p2 = clamp(
    (elite ? 0.5 : 0.44) +
      (mean(a.closeShot, a.finishing, a.midRange) - opponentRating) / 120 -
      tired +
      style.twoPct,
    0.25,
    0.7,
  );
  // Face à des défenses bien plus faibles (jeunes, Espoirs), l'avantage s'émousse : même un très
  // bon tireur reste autour de 40-45 % de loin.
  const gap3 = a.threePoint - opponentRating;
  const edge3 = gap3 > 10 ? 10 + (gap3 - 10) * 0.4 : gap3;
  const p3 = clamp((elite ? 0.34 : 0.3) + edge3 / 160 - tired, 0.12, 0.45);
  // Lancers francs : la technique de tir compte aussi, et un bon shooteur à 3 points est
  // toujours nettement plus adroit sur la ligne.
  const pft = clamp(
    Math.max(0.55 + (a.freeThrow - 50) / 110 + (a.threePoint - 50) / 400, p3 + 0.15),
    0.4,
    0.93,
  );
  const twoPm = binomial(rng, twoPa, p2);
  const tpm = binomial(rng, tpa, p3);
  const ftm = binomial(rng, fta, pft);

  let reb: number;
  let ast: number;
  let stl: number;
  let blk: number;
  if (elite) {
    // À l'université et chez les pros, tout le monde est fort : la production dépend de l'écart
    // avec l'adversaire (un rebondeur moyen ≈ 5 rebonds en 33 minutes, un dominant ≈ 12).
    const edge = (value: number, scale = 35) =>
      clamp(1 + (value - opponentRating) / scale, 0.3, 1.8) ** 2;
    reb = poisson(rng, min * 0.15 * edge(mean(a.offReb, a.defReb)));
    ast = poisson(rng, min * 0.11 * edge(a.passing) * clamp(usage / 0.2, 0.6, 1.2));
    stl = poisson(rng, min * 0.028 * edge(a.steal));
    blk = poisson(rng, min * 0.025 * edge(a.block));
  } else {
    const rebounding = mean(a.offReb, a.defReb) / 100;
    reb = poisson(rng, min * rebounding * rebounding * 1.2);
    ast = poisson(rng, min * (a.passing / 100) ** 2 * 0.5 * clamp(usage / 0.2, 0.6, 1.5));
    stl = poisson(rng, min * (a.steal / 100) ** 2 * 0.1);
    blk = poisson(rng, min * (a.block / 100) ** 2 * 0.1);
  }

  reb = Math.round(reb * style.reb);
  ast = Math.round(ast * style.ast);
  stl = Math.round(stl * style.stl);
  blk = Math.round(blk * style.blk);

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

/** Score moyen d'une équipe selon la durée du match (lycée ≈ 52, NCAA ≈ 70, pros ≈ 112). */
const SCORE_BASE: Record<number, number> = { 32: 52, 40: 70, 48: 112 };

function teamScore(rng: Rng, own: number, other: number, gameMinutes: number): number {
  const base = SCORE_BASE[gameMinutes] ?? 52;
  // Les écarts sont plus resserrés chez les pros (écart-type ≈ 9 points par équipe) qu'au lycée.
  const pro = gameMinutes >= 48;
  const spread = pro ? 9 : base / 6.5;
  const impact = (pro ? 0.45 : 0.7) * (base / 52);
  return Math.max(20, Math.round(rng.normal(base + (own - other) * impact, spread)));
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
  const length = player.gameMinutes ?? 32;
  let teamPts = Math.max(teamScore(rng, teamRating, opponent.rating, length), line.pts + 8);
  let oppPts = teamScore(rng, opponent.rating, teamRating, length);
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
