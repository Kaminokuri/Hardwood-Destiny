import {
  initialFinances,
  type FamilyBackground,
  type GameState,
  type NewGameOptions,
  type PlayerSetup,
} from '../src';

export const setup: PlayerSetup = {
  nationality: 'US',
  position: 'SF',
  origin: 'academy',
  adolescence: 'pro_hygiene',
  entourage: 'family',
  dream: 'nba',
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

/** Fixe le milieu familial (tiré selon le parcours d'origine depuis la 2.4) d'une partie neuve. */
export function withBackground(state: GameState, background: FamilyBackground): GameState {
  return {
    ...state,
    player: { ...state.player, identity: { ...state.player.identity, background } },
    finances: initialFinances(background, state.finances.currency),
  };
}
