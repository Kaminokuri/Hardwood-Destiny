import type { NewGameOptions, PlayerSetup } from '../src';

export const setup: PlayerSetup = {
  nationality: 'US',
  position: 'SF',
  background: 'middle',
  lifestyle: 'gym_rat',
  entourage: 'involved_parents',
  identity: {
    firstName: 'Marcus',
    lastName: 'Hill',
    birthPlace: { region: 'IN', cityId: 'in.gary' },
    hand: 'right',
  },
};

export const withIdentity = (patch: Partial<PlayerSetup['identity']>): PlayerSetup => ({
  ...setup,
  identity: { ...setup.identity, ...patch },
});

export const gameOptions: NewGameOptions = {
  setup,
  seed: 'SEED',
  gameVersion: '0.3.0',
  now: '2026-09-30T00:00:00.000Z',
};

/** Joueur français (Saint-Denis, Seine-Saint-Denis). */
export const frSetup: PlayerSetup = {
  ...setup,
  nationality: 'FR',
  identity: {
    firstName: 'Moussa',
    lastName: 'Diallo',
    birthPlace: { region: 'IDF', cityId: 'idf.saint-denis' },
    hand: 'right',
  },
};

export const frGameOptions: NewGameOptions = { ...gameOptions, setup: frSetup, seed: 'FR-SEED' };
