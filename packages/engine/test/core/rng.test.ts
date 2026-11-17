import { describe, expect, it } from 'vitest';
import { Rng } from '../../src';

describe('Rng', () => {
  it('produit la même suite pour la même graine', () => {
    const a = Rng.fromSeed('GOKU');
    const b = Rng.fromSeed('GOKU');
    const seqA = Array.from({ length: 20 }, () => a.nextUint32());
    const seqB = Array.from({ length: 20 }, () => b.nextUint32());
    expect(seqA).toEqual(seqB);
  });

  it('produit des suites différentes pour des graines différentes', () => {
    const a = Rng.fromSeed('GOKU');
    const b = Rng.fromSeed('VEGETA');
    expect(a.nextUint32()).not.toEqual(b.nextUint32());
  });

  it('reprend exactement là où il s’était arrêté après restauration', () => {
    const rng = Rng.fromSeed('BULMA');
    rng.float();
    rng.float();
    const restored = Rng.restore(rng.snapshot());
    expect(Array.from({ length: 10 }, () => restored.float())).toEqual(
      Array.from({ length: 10 }, () => rng.float()),
    );
  });

  it('respecte les bornes de int()', () => {
    const rng = Rng.fromSeed('KRILLIN');
    const seen = new Set<number>();
    for (let i = 0; i < 2000; i++) {
      const n = rng.int(1, 6);
      expect(n).toBeGreaterThanOrEqual(1);
      expect(n).toBeLessThanOrEqual(6);
      seen.add(n);
    }
    expect(seen.size).toBe(6);
  });

  it('a une distribution uniforme raisonnable', () => {
    const rng = Rng.fromSeed('PICCOLO');
    const buckets = new Array<number>(10).fill(0);
    const n = 100_000;
    for (let i = 0; i < n; i++) buckets[Math.floor(rng.float() * 10)]!++;
    for (const count of buckets) expect(Math.abs(count - n / 10)).toBeLessThan(n / 100);
  });

  it('respecte les poids de weighted()', () => {
    const rng = Rng.fromSeed('GOHAN');
    let rare = 0;
    const n = 50_000;
    for (let i = 0; i < n; i++) {
      if (
        rng.weighted([
          { value: 'rare', weight: 1 },
          { value: 'common', weight: 9 },
        ]) === 'rare'
      )
        rare++;
    }
    expect(rare / n).toBeCloseTo(0.1, 1);
  });

  it('centre normal() sur la moyenne demandée', () => {
    const rng = Rng.fromSeed('TRUNKS');
    const n = 50_000;
    let sum = 0;
    for (let i = 0; i < n; i++) sum += rng.normal(190, 8);
    expect(sum / n).toBeCloseTo(190, 0);
  });

  it('refuse les entrées invalides', () => {
    const rng = Rng.fromSeed('CELL');
    expect(() => rng.int(5, 1)).toThrow(RangeError);
    expect(() => rng.pick([])).toThrow(RangeError);
    expect(() => rng.weighted([{ value: 1, weight: 0 }])).toThrow(RangeError);
  });
});
