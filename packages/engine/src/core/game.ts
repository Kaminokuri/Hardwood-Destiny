import { Rng } from './rng';
import { FIRST_SEASON } from './season';
import { SCHEMA_VERSION, type GameState } from './state';

export interface NewGameOptions {
  /** Graine de la partie : deux parties avec la même graine et les mêmes choix sont identiques. */
  seed: string;
  /** Version du jeu qui crée la partie (fournie par l'application). */
  gameVersion: string;
  /** Date de création (ISO). Injectée pour que le moteur reste déterministe. */
  now: string;
}

export function newGame({ seed, gameVersion, now }: NewGameOptions): GameState {
  return {
    meta: { gameVersion, schemaVersion: SCHEMA_VERSION, createdAt: now, mode: 'ironman' },
    rng: { seed, state: Rng.fromSeed(seed).snapshot() },
    clock: { season: FIRST_SEASON, turnNumber: 0 },
    phase: 'creation',
  };
}

/** Génère une graine lisible à partir d'une source aléatoire fournie par l'application. */
export function randomSeed(random: () => number): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let seed = '';
  for (let i = 0; i < 10; i++) seed += alphabet[Math.floor(random() * alphabet.length)];
  return seed;
}
