import { describe, expect, it } from 'vitest';
import { getNationData, isPlayableNation, names, nations } from '../src';

describe('nations', () => {
  it('ne rend jouables que les États-Unis en V1', () => {
    expect(isPlayableNation('US')).toBe(true);
    expect(nations.filter((n) => n.playable).map((n) => n.code)).toEqual(['US']);
    expect(isPlayableNation('FR')).toBe(false);
    expect(() => getNationData('FR')).toThrow();
  });
});

describe('données US', () => {
  const { names, places } = getNationData('US');

  it('couvre les 50 États + DC, pour ~331 millions d’habitants', () => {
    expect(places.regions).toHaveLength(51);
    const total = places.regions.reduce((sum, r) => sum + r.population, 0);
    expect(total).toBeGreaterThan(325_000_000);
    expect(total).toBeLessThan(335_000_000);
  });

  it('a des identifiants de ville uniques, préfixés par leur État', () => {
    const ids = places.regions.flatMap((r) => r.cities.map((c) => c.id));
    expect(new Set(ids).size).toBe(ids.length);
    for (const region of places.regions) {
      for (const city of region.cities)
        expect(city.id.startsWith(`${region.code.toLowerCase()}.`)).toBe(true);
    }
  });

  it('a une répartition des origines pour chaque grande région, vers des origines existantes', () => {
    for (const region of new Set(places.regions.map((r) => r.region))) {
      const weights = names.originWeightsByRegion[region];
      expect(weights, region).toBeDefined();
      for (const origin of Object.keys(weights!))
        expect(names.origins[origin], origin).toBeDefined();
    }
  });

  it('respecte le format des noms du jeu', () => {
    const valid = /^[\p{L}][\p{L}' -]*$/u;
    for (const origin of Object.values(names.origins)) {
      for (const { name } of [...origin.firstNames, ...origin.lastNames]) {
        expect(name, name).toMatch(valid);
        expect(name.length).toBeLessThanOrEqual(20);
      }
    }
  });
});

describe('lycées US', () => {
  const { highSchools, places } = getNationData('US');

  it('a des lycées aux identifiants uniques, dans des États et villes existants', () => {
    expect(highSchools.length).toBeGreaterThan(50);
    expect(new Set(highSchools.map((s) => s.id)).size).toBe(highSchools.length);
    for (const school of highSchools) {
      const region = places.regions.find((r) => r.code === school.region);
      expect(region, school.id).toBeDefined();
      if (school.cityId)
        expect(
          region!.cities.some((c) => c.id === school.cityId),
          school.id,
        ).toBe(true);
    }
  });

  it('a un nom pour chaque lycée dans le pack', () => {
    for (const school of highSchools) expect(names.schools[school.id], school.id).toBeDefined();
  });

  it('place les prep schools nationales au-dessus du reste', () => {
    const avg = (type: string) => {
      const list = highSchools.filter((s) => s.type === type);
      return list.reduce((sum, s) => sum + s.profile.level, 0) / list.length;
    };
    expect(avg('national_prep')).toBeGreaterThan(avg('private'));
    expect(avg('private')).toBeGreaterThan(avg('public'));
  });
});

describe('universités US', () => {
  const { colleges, conferences, places } = getNationData('US');

  it('a des universités uniques, dans des États et conférences existants', () => {
    expect(colleges.length).toBeGreaterThan(150);
    expect(new Set(colleges.map((c) => c.id)).size).toBe(colleges.length);
    const regions = new Set(places.regions.map((r) => r.code));
    const confs = new Set(conferences.map((c) => c.id));
    for (const c of colleges) {
      expect(regions.has(c.region), c.id).toBe(true);
      expect(confs.has(c.conferenceId), c.id).toBe(true);
      expect(conferences.find((k) => k.id === c.conferenceId)?.tier, c.id).toBe(c.tier);
    }
  });

  it('a un nom et un surnom pour chaque université, et un nom pour chaque conférence', () => {
    for (const c of colleges) expect(names.colleges[c.id], c.id).toBeDefined();
    for (const c of conferences) expect(names.conferences[c.id], c.id).toBeDefined();
  });

  it('compte au moins 8 équipes par conférence et des grandes conférences plus prestigieuses', () => {
    for (const conf of conferences) {
      expect(
        colleges.filter((c) => c.conferenceId === conf.id).length,
        conf.id,
      ).toBeGreaterThanOrEqual(8);
    }
    const avg = (tier: string) => {
      const list = colleges.filter((c) => c.tier === tier);
      return list.reduce((s, c) => s + c.prestige, 0) / list.length;
    };
    expect(avg('power')).toBeGreaterThan(avg('mid_major'));
    expect(avg('mid_major')).toBeGreaterThan(avg('low_major'));
  });
});
