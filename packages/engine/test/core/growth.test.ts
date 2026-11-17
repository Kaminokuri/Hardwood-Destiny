import { describe, expect, it } from 'vitest';
import { bodyAt, type Genetics } from '../../src';

const genetics: Genetics = {
  adultHeightCm: 200,
  maturityOffset: 0,
  wingspanRatio: 1.04,
  frameBmiOffset: 0,
};

describe('croissance', () => {
  it('atteint la taille adulte à 21 ans', () => {
    expect(bodyAt(genetics, 21).heightCm).toBe(200);
    expect(bodyAt(genetics, 30).heightCm).toBe(200);
  });

  it('ne fait que grandir entre 10 et 21 ans', () => {
    let previous = 0;
    for (let age = 10; age <= 21; age += 0.25) {
      const { heightCm } = bodyAt(genetics, age);
      expect(heightCm).toBeGreaterThanOrEqual(previous);
      previous = heightCm;
    }
  });

  it('place un garçon « normal » à ~93 % de sa taille adulte à 14 ans', () => {
    expect(bodyAt(genetics, 14).heightCm / 200).toBeCloseTo(0.926, 2);
  });

  it('donne de l’avance aux précoces et du retard aux tardifs, qui rattrapent ensuite', () => {
    const early = { ...genetics, maturityOffset: -1 };
    const late = { ...genetics, maturityOffset: 1 };
    expect(bodyAt(early, 14).heightCm).toBeGreaterThan(bodyAt(late, 14).heightCm + 12);
    expect(bodyAt(late, 21).heightCm).toBeCloseTo(bodyAt(early, 21).heightCm, 0);
  });

  it('calcule envergure, hauteur de main et poids cohérents avec un pro', () => {
    const adult = bodyAt(genetics, 25);
    expect(adult.wingspanCm).toBeCloseTo(208, 0);
    expect(adult.standingReachCm).toBeGreaterThan(260);
    expect(adult.standingReachCm).toBeLessThan(270);
    expect(adult.weightKg).toBeGreaterThan(90);
    expect(adult.weightKg).toBeLessThan(102);
  });
});
