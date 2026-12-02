import { describe, expect, it } from 'vitest';
import { clubOutlook, type WorldState } from '../../src/career/europe/leagues';

const world: WorldState = {
  season: '2030-31',
  leagues: { 'fr.betclic': ['a', 'b', 'c', 'd'] },
  ratings: { a: 70, b: 62, c: 60, d: 56 },
  cups: {},
};

describe('ambition des clubs (2.14)', () => {
  it('compare un club à la moyenne de sa ligue', () => {
    // Moyenne : 62.
    expect(clubOutlook(world, 'a')).toBe('contender');
    expect(clubOutlook(world, 'b')).toBe('playoff');
    expect(clubOutlook(world, 'd')).toBe('rebuilding');
    expect(clubOutlook(world, 'inconnu')).toBe('playoff');
  });
});
