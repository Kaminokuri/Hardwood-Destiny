import type { NewGameOptions, PlayerSetup } from '../src';

export const setup: PlayerSetup = {
  firstName: 'Son',
  lastName: 'Goku',
  position: 'SF',
  homeState: 'CA',
  background: 'middle',
  hand: 'right',
};

export const gameOptions: NewGameOptions = {
  setup,
  seed: 'SEED',
  gameVersion: '0.2.0',
  now: '2026-09-30T00:00:00.000Z',
};
