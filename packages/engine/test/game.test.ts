import { describe, expect, it } from 'vitest';
import { FIRST_SEASON, GameStateSchema, newGame, nextSeason, randomSeed } from '../src';

const options = { seed: 'SEED', gameVersion: '0.1.0', now: '2026-09-30T00:00:00.000Z' };

describe('newGame', () => {
  it('crée un état valide en saison 2026-27, en phase de création', () => {
    const state = newGame(options);
    expect(GameStateSchema.parse(state)).toEqual(state);
    expect(state.clock.season).toBe(FIRST_SEASON);
    expect(state.phase).toBe('creation');
    expect(state.meta.mode).toBe('ironman');
  });

  it('est déterministe', () => {
    expect(newGame(options)).toEqual(newGame(options));
  });
});

describe('saisons', () => {
  it('passe à la saison suivante', () => {
    expect(nextSeason('2026-27')).toBe('2027-28');
    expect(nextSeason('2099-00')).toBe('2100-01');
  });
});

describe('randomSeed', () => {
  it('génère une graine de 10 caractères', () => {
    expect(randomSeed(Math.random)).toMatch(/^[A-Z2-9]{10}$/);
  });
});
