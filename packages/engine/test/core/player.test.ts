import { describe, expect, it } from 'vitest';
import {
  ATTRIBUTE_IDS,
  FIRST_SEASON,
  POSITIONS,
  PlayerSchema,
  Rng,
  ageOn,
  bodyAt,
  createPlayer,
  overallRating,
  seasonStartDate,
  type Player,
  type Position,
} from '../../src';
import { setup } from '../fixtures';

const N = 3000;

function population(position: Position, seed = 'POP'): Player[] {
  const rng = Rng.fromSeed(`${seed}-${position}`);
  return Array.from({ length: N }, () => createPlayer({ ...setup, position }, rng, FIRST_SEASON));
}

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const share = <T>(xs: T[], pred: (x: T) => boolean) => xs.filter(pred).length / xs.length;

const byPosition = Object.fromEntries(POSITIONS.map((p) => [p, population(p)])) as Record<
  Position,
  Player[]
>;

describe('création du joueur', () => {
  it('produit un joueur valide', () => {
    for (const player of byPosition.SF.slice(0, 50)) {
      expect(PlayerSchema.parse(player)).toEqual(player);
    }
  });

  it('a 14 ans à la rentrée 2026', () => {
    const start = seasonStartDate(FIRST_SEASON);
    for (const player of byPosition.PG) expect(ageOn(player.identity.birthDate, start)).toBe(14);
  });

  it('garde des attributs de freshman (15 à 70) et une note générale réaliste', () => {
    for (const player of byPosition.C) {
      for (const id of ATTRIBUTE_IDS) {
        expect(player.attributes[id]).toBeGreaterThanOrEqual(15);
        expect(player.attributes[id]).toBeLessThanOrEqual(70);
      }
    }
  });

  it('met tous les postes à égalité au départ, avec un vrai écart entre les joueurs', () => {
    for (const pos of POSITIONS) {
      const overalls = byPosition[pos]
        .map((p) => overallRating(p.attributes, pos))
        .sort((a, b) => a - b);
      expect(mean(overalls), pos).toBeGreaterThan(40);
      expect(mean(overalls), pos).toBeLessThan(44);
      const p5 = overalls[Math.floor(N * 0.05)]!;
      const p95 = overalls[Math.floor(N * 0.95)]!;
      expect(p95 - p5, pos).toBeGreaterThanOrEqual(10);
    }
  });

  it('différencie les postes', () => {
    const avg = (pos: Position, id: (typeof ATTRIBUTE_IDS)[number]) =>
      mean(byPosition[pos].map((p) => p.attributes[id]));
    expect(avg('PG', 'ballHandling')).toBeGreaterThan(avg('C', 'ballHandling') + 12);
    expect(avg('C', 'block')).toBeGreaterThan(avg('PG', 'block') + 12);
    expect(avg('SG', 'threePoint')).toBeGreaterThan(avg('PF', 'threePoint') + 8);
  });

  it('applique les effets du style de vie et de l’entourage', () => {
    const rngA = Rng.fromSeed('LS');
    const rngB = Rng.fromSeed('LS');
    const gymRats = Array.from({ length: N }, () =>
      createPlayer({ ...setup, lifestyle: 'gym_rat' }, rngA, FIRST_SEASON),
    );
    const carefree = Array.from({ length: N }, () =>
      createPlayer({ ...setup, lifestyle: 'carefree' }, rngB, FIRST_SEASON),
    );
    expect(mean(gymRats.map((p) => p.attributes.workEthic))).toBeGreaterThan(
      mean(carefree.map((p) => p.attributes.workEthic)) + 10,
    );
    const rngC = Rng.fromSeed('ENT');
    const rngD = Rng.fromSeed('ENT');
    const brothers = Array.from({ length: N }, () =>
      createPlayer({ ...setup, entourage: 'former_player_brother' }, rngC, FIRST_SEASON),
    );
    const distant = Array.from({ length: N }, () =>
      createPlayer({ ...setup, entourage: 'distant_family' }, rngD, FIRST_SEASON),
    );
    expect(mean(brothers.map((p) => p.attributes.basketballIQ))).toBeGreaterThan(
      mean(distant.map((p) => p.attributes.basketballIQ)) + 3,
    );
  });

  it('valorise le milieu familial', () => {
    const rngA = Rng.fromSeed('BG');
    const rngB = Rng.fromSeed('BG');
    const modest = Array.from({ length: N }, () =>
      createPlayer({ ...setup, background: 'modest' }, rngA, FIRST_SEASON),
    );
    const wealthy = Array.from({ length: N }, () =>
      createPlayer({ ...setup, background: 'wealthy' }, rngB, FIRST_SEASON),
    );
    expect(mean(modest.map((p) => p.attributes.workEthic))).toBeGreaterThan(
      mean(wealthy.map((p) => p.attributes.workEthic)) + 6,
    );
    expect(mean(wealthy.map((p) => p.attributes.threePoint))).toBeGreaterThan(
      mean(modest.map((p) => p.attributes.threePoint)) + 2,
    );
  });
});

describe('morphologie de la population', () => {
  it('a des tailles plausibles à 14 ans', () => {
    for (const pos of POSITIONS) {
      for (const p of byPosition[pos]) {
        expect(p.body.heightCm).toBeGreaterThan(140);
        // Record réel chez un 14 ans : ~2,20 m (Olivier Rioux). Au-delà, c'est irréaliste.
        expect(p.body.heightCm).toBeLessThan(223);
      }
    }
    expect(mean(byPosition.PG.map((p) => p.body.heightCm))).toBeCloseTo(171, -1);
    expect(mean(byPosition.C.map((p) => p.body.heightCm))).toBeCloseTo(188, -1);
  });

  it('laisse une vraie chance de devenir très grand, sans que ce soit la norme', () => {
    const adult = (p: Player) => bodyAt(p.hidden.genetics, 21).heightCm;
    const tallCenters = share(byPosition.C, (p) => adult(p) >= 208);
    expect(tallCenters).toBeGreaterThan(0.15);
    expect(tallCenters).toBeLessThan(0.4);
    // Un meneur sur quatre environ restera sous 1,80 m : le rêve NBA sera plus dur.
    const smallGuards = share(byPosition.PG, (p) => adult(p) < 180);
    expect(smallGuards).toBeGreaterThan(0.15);
    expect(smallGuards).toBeLessThan(0.35);
  });
});
