import { describe, expect, it } from 'vitest';
import { FIRST_SEASON, GameStateSchema, newGame, nextSeason, randomSeed } from '../../src';
import { gameOptions, setup, withIdentity } from '../fixtures';

describe('newGame', () => {
  it('crée un état valide en saison 2026-27, au lycée', () => {
    const state = newGame(gameOptions);
    expect(GameStateSchema.parse(state)).toEqual(state);
    expect(state.clock.season).toBe(FIRST_SEASON);
    expect(state.phase).toBe('high_school');
    expect(state.meta.mode).toBe('ironman');
    expect(state.player.identity.firstName).toBe('Marcus');
    expect(state.player.identity.homeRegion).toBe('IN');
  });

  it('est déterministe', () => {
    expect(newGame(gameOptions)).toEqual(newGame(gameOptions));
  });

  it('donne un joueur différent avec une autre graine', () => {
    expect(newGame({ ...gameOptions, seed: 'AUTRE' }).player).not.toEqual(
      newGame(gameOptions).player,
    );
  });

  it('refuse une création invalide', () => {
    expect(() => newGame({ ...gameOptions, setup: withIdentity({ firstName: '' }) })).toThrow();
    expect(() => newGame({ ...gameOptions, setup: withIdentity({ firstName: 'G0ku' }) })).toThrow();
    expect(() =>
      newGame({
        ...gameOptions,
        setup: withIdentity({ birthPlace: { region: 'ZZ', cityId: 'zz.x' } }),
      }),
    ).toThrow();
    // Ville qui n'appartient pas à l'État indiqué.
    expect(() =>
      newGame({
        ...gameOptions,
        setup: withIdentity({ birthPlace: { region: 'IN', cityId: 'tx.dallas' } }),
      }),
    ).toThrow();
    // Nation affichée mais pas encore jouable.
    expect(() => newGame({ ...gameOptions, setup: { ...setup, nationality: 'FR' } })).toThrow();
  });

  it('accepte les noms composés et accentués', () => {
    const state = newGame({
      ...gameOptions,
      setup: withIdentity({ firstName: 'Jean-Émile', lastName: "O'Neal" }),
    });
    expect(state.player.identity.lastName).toBe("O'Neal");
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
