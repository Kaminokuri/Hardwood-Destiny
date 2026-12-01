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
  originPreview,
  summaryValues,
  overallRating,
  seasonStartDate,
  type Player,
  type Position,
  type SummaryId,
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

  it('applique les effets du parcours, de l’adolescence et de l’entourage', () => {
    const many = (patch: Partial<typeof setup>, seed: string) => {
      const rng = Rng.fromSeed(seed);
      return Array.from({ length: N }, () =>
        createPlayer({ ...setup, ...patch }, rng, FIRST_SEASON),
      );
    };
    const summary = (players: ReturnType<typeof many>, id: SummaryId) =>
      mean(players.map((p) => summaryValues(p.attributes)[id]));
    const athletes = many({ origin: 'other_sport' }, 'OR');
    const playground = many({ origin: 'playground' }, 'OR');
    const academy = many({ origin: 'academy' }, 'OR');
    expect(summary(athletes, 'physical')).toBeGreaterThan(summary(academy, 'physical') + 6);
    expect(summary(playground, 'game')).toBeGreaterThan(summary(academy, 'game') + 4);
    expect(summary(academy, 'shooting')).toBeGreaterThan(summary(athletes, 'shooting') + 6);

    const pros = many({ adolescence: 'pro_hygiene' }, 'AD');
    const party = many({ adolescence: 'good_life' }, 'AD');
    expect(mean(pros.map((p) => p.attributes.workEthic))).toBeGreaterThan(
      mean(party.map((p) => p.attributes.workEthic)) + 8,
    );
  });

  it('tire le milieu familial selon le parcours, et fait grandir plus tard le joueur tardif', () => {
    const rng = Rng.fromSeed('BG');
    const pros = Array.from({ length: N }, () =>
      createPlayer({ ...setup, origin: 'pro_parent' }, rng, FIRST_SEASON),
    );
    const street = Array.from({ length: N }, () =>
      createPlayer({ ...setup, origin: 'playground' }, rng, FIRST_SEASON),
    );
    expect(pros.some((p) => p.identity.background === 'modest')).toBe(false);
    expect(street.some((p) => p.identity.background === 'wealthy')).toBe(false);
    const late = Array.from({ length: N }, () =>
      createPlayer({ ...setup, origin: 'late_bloomer' }, rng, FIRST_SEASON),
    );
    expect(mean(late.map((p) => p.hidden.genetics.adultHeightCm))).toBeGreaterThan(
      mean(street.map((p) => p.hidden.genetics.adultHeightCm)) + 2,
    );
  });

  it('donne un aperçu des parcours proche des joueurs créés', () => {
    const preview = originPreview('SF', 'other_sport');
    expect(preview.reputation).toBe(3);
    expect(preview.physical).toBeGreaterThan(preview.shooting + 8);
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
