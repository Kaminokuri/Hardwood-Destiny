import { getNationData } from '@hd/data';
import { describe, expect, it } from 'vitest';
import { Rng, drawBirthPlace, isValidBirthPlace, rollIdentity } from '../../src';

const { names, places } = getNationData('US');
const N = 20_000;

describe('identité générée', () => {
  it('est déterministe pour une graine', () => {
    expect(rollIdentity('US', 'ABC')).toEqual(rollIdentity('US', 'ABC'));
  });

  it('relance le nom sans changer le lieu de naissance ni la main', () => {
    const first = rollIdentity('US', 'ABC', 0);
    const rerolls = [1, 2, 3, 4, 5].map((n) => rollIdentity('US', 'ABC', n));
    for (const r of rerolls) {
      expect(r.birthPlace).toEqual(first.birthPlace);
      expect(r.hand).toBe(first.hand);
    }
    expect(new Set(rerolls.map((r) => `${r.firstName} ${r.lastName}`)).size).toBeGreaterThan(1);
  });

  it('donne toujours un lieu de naissance valide', () => {
    for (let i = 0; i < 500; i++)
      expect(isValidBirthPlace('US', rollIdentity('US', `S${i}`).birthPlace)).toBe(true);
  });

  it('pondère les États par leur population', () => {
    const rng = Rng.fromSeed('PLACES');
    const counts = new Map<string, number>();
    for (let i = 0; i < N; i++) {
      const { region } = drawBirthPlace('US', rng);
      counts.set(region, (counts.get(region) ?? 0) + 1);
    }
    const total = places.regions.reduce((s, r) => s + r.population, 0);
    for (const code of ['CA', 'TX', 'FL', 'WY']) {
      const expected = places.regions.find((r) => r.code === code)!.population / total;
      expect((counts.get(code) ?? 0) / N, code).toBeCloseTo(expected, 2);
    }
  });

  it('associe prénom et nom d’une même origine', () => {
    const originsOf = (name: string, key: 'firstNames' | 'lastNames') =>
      Object.entries(names.origins)
        .filter(([, lists]) => lists[key].some((e) => e.name === name))
        .map(([origin]) => origin);
    for (let i = 0; i < 2000; i++) {
      const { firstName, lastName } = rollIdentity('US', `N${i}`);
      const shared = originsOf(firstName, 'firstNames').filter((o) =>
        originsOf(lastName, 'lastNames').includes(o),
      );
      expect(shared.length, `${firstName} ${lastName}`).toBeGreaterThan(0);
    }
  });

  it('compte environ 10 % de gauchers', () => {
    let left = 0;
    for (let i = 0; i < 5000; i++) if (rollIdentity('US', `H${i}`).hand === 'left') left++;
    expect(left / 5000).toBeCloseTo(0.1, 1);
  });
});
