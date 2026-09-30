import { describe, expect, it } from 'vitest';
import {
  FIRST_SEASON,
  Rng,
  addLines,
  createPlayer,
  EMPTY_LINE,
  simulateGame,
  simulateLine,
  type Attributes,
  type Role,
  type StatLine,
} from '../src';
import { setup } from './fixtures';

const base = createPlayer(setup, Rng.fromSeed('SIM'), FIRST_SEASON).attributes;
const flat = (value: number): Attributes =>
  Object.fromEntries(Object.keys(base).map((k) => [k, value])) as Attributes;

function season(attributes: Attributes, role: Role, games = 400, opponent = 47): StatLine {
  const rng = Rng.fromSeed(`line-${role}-${attributes.threePoint}`);
  let total = { ...EMPTY_LINE };
  for (let i = 0; i < games; i++) {
    total = addLines(
      total,
      simulateLine(rng, { attributes, role, rosterRating: 47, fatigue: 10 }, opponent),
    );
  }
  return total;
}

const perGame = (t: StatLine, key: keyof StatLine) => t[key] / t.games;

describe('feuilles de stats', () => {
  it('donne des statistiques de lycéen crédibles selon le rôle', () => {
    const starter = season(flat(47), 'starter');
    expect(perGame(starter, 'min')).toBeGreaterThan(20);
    expect(perGame(starter, 'pts')).toBeGreaterThan(5);
    expect(perGame(starter, 'pts')).toBeLessThan(14);
    const bench = season(flat(47), 'bench');
    expect(perGame(bench, 'pts')).toBeLessThan(3);
  });

  it('fait d’un joueur dominant une vraie star de lycée', () => {
    const star = season(flat(70), 'star');
    expect(perGame(star, 'pts')).toBeGreaterThan(18);
    expect(perGame(star, 'pts')).toBeLessThan(35);
  });

  it('garde des pourcentages réalistes', () => {
    const t = season(flat(50), 'starter', 800);
    expect(t.fgm / t.fga).toBeGreaterThan(0.35);
    expect(t.fgm / t.fga).toBeLessThan(0.55);
    expect(t.tpm / t.tpa).toBeGreaterThan(0.22);
    expect(t.tpm / t.tpa).toBeLessThan(0.42);
    expect(t.ftm / t.fta).toBeGreaterThan(0.5);
    expect(t.ftm / t.fta).toBeLessThan(0.8);
  });

  it('reste cohérente : points = 2×tirs à 2 + 3×tirs à 3 + lancers', () => {
    const rng = Rng.fromSeed('COHERENT');
    for (let i = 0; i < 200; i++) {
      const l = simulateLine(
        rng,
        { attributes: base, role: 'starter', rosterRating: 47, fatigue: 0 },
        47,
      );
      expect(l.pts).toBe((l.fgm - l.tpm) * 2 + l.tpm * 3 + l.ftm);
      expect(l.fgm).toBeLessThanOrEqual(l.fga);
      expect(l.tpm).toBeLessThanOrEqual(l.tpa);
      expect(l.tpa).toBeLessThanOrEqual(l.fga);
      expect(l.ftm).toBeLessThanOrEqual(l.fta);
    }
  });

  it('différencie un pivot d’un meneur', () => {
    const center = { ...flat(45), offReb: 60, defReb: 62, block: 60, passing: 30 };
    const guard = { ...flat(45), offReb: 28, defReb: 30, block: 25, passing: 60 };
    const c = season(center, 'starter');
    const g = season(guard, 'starter');
    expect(perGame(c, 'reb')).toBeGreaterThan(perGame(g, 'reb') * 2);
    expect(perGame(g, 'ast')).toBeGreaterThan(perGame(c, 'ast') * 2);
  });
});

describe('matchs', () => {
  it('fait gagner plus souvent la meilleure équipe, sans match nul', () => {
    const rng = Rng.fromSeed('GAMES');
    const player = { attributes: base, role: 'rotation' as const, rosterRating: 47, fatigue: 10 };
    let wins = 0;
    for (let i = 0; i < 1000; i++) {
      const g = simulateGame(rng, player, 56, { cityId: 'x', rating: 48 });
      expect(g.teamPts).not.toBe(g.oppPts);
      expect(g.teamPts).toBeGreaterThanOrEqual(g.line.pts);
      if (g.win) wins++;
    }
    expect(wins / 1000).toBeGreaterThan(0.6);
    expect(wins / 1000).toBeLessThan(0.9);
  });
});
