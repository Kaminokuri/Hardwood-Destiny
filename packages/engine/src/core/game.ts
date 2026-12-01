import { hasNationData } from '@hd/data';
import { initialAcademics } from '../player/academics';
import { createPlayer } from '../player/create';
import { initialFinances } from '../player/finances';
import { INITIAL_RECRUITING } from '../player/recruiting';
import { INITIAL_NCAA } from '../career/us/college';
import { INITIAL_PRO } from '../career/pro/pro';
import { INITIAL_SPONSORS } from '../career/pro/sponsors';
import { isValidBirthPlace } from '../player/identity';
import { PlayerSetupSchema, type PlayerSetup } from '../player/player';
import type { Duel } from '../modes/duel';
import { INITIAL_STATUS, initialRelations, initialStatus } from './initial';
import { initialPersonality } from '../player/personality';
import { Rng } from './rng';
import { FIRST_SEASON } from './season';
import { SCHEMA_VERSION, type GameState } from './state';
import type { Challenge } from '../modes/challenge';
import { applyPerks, type PerkId } from '../modes/shop';
import { firstPhase, homeCurrency } from './nation';
import { initialEurope } from '../career/europe/europe';
import { initWorld } from '../career/europe/leagues';

export interface NewGameOptions {
  /** Choix du joueur à la création. */
  setup: PlayerSetup;
  /** Graine de la partie : deux parties avec la même graine et les mêmes choix sont identiques. */
  seed: string;
  /** Version du jeu qui crée la partie (fournie par l'application). */
  gameVersion: string;
  /** Date de création (ISO). Injectée pour que le moteur reste déterministe. */
  now: string;
  /** Défi associé à la partie (Défi du jour). */
  challenge?: Challenge;
  /** Défi lancé par un ami (score à battre). */
  duel?: Duel;
  /** Événements déjà vécus dans les carrières précédentes (mémoire du profil). */
  familiarity?: Record<string, number>;
  /** Avantages de carrière équipés (boutique) : jamais pour un défi. */
  perks?: readonly PerkId[];
}

export function newGame({
  setup,
  seed,
  gameVersion,
  now,
  challenge,
  duel,
  familiarity,
  perks,
}: NewGameOptions): GameState {
  const validSetup = PlayerSetupSchema.parse(setup);
  // Le moteur accepte toute nation dont les données existent ; l'application ne propose que les
  // nations publiées (isPlayableNation).
  if (!hasNationData(validSetup.nationality)) {
    throw new RangeError(`Nation non jouable : ${validSetup.nationality}`);
  }
  if (!isValidBirthPlace(validSetup.nationality, validSetup.identity.birthPlace)) {
    throw new RangeError('Lieu de naissance inconnu');
  }
  const rng = Rng.fromSeed(seed);
  const player = createPlayer(validSetup, rng, FIRST_SEASON);
  const academics = initialAcademics(player, rng);
  const state: GameState = {
    meta: {
      gameVersion,
      schemaVersion: SCHEMA_VERSION,
      createdAt: now,
      mode: 'ironman',
      ...(challenge ? { challenge } : {}),
      ...(duel ? { duel } : {}),
    },
    rng: { seed, state: rng.snapshot() },
    clock: { season: FIRST_SEASON, turnNumber: 0, yearIndex: 0, stepIndex: 0, turnInStep: 0 },
    phase: firstPhase(validSetup.nationality),
    player,
    status: { ...INITIAL_STATUS, ...initialStatus(validSetup) },
    relations: initialRelations(validSetup.entourage),
    flags: [],
    story: {
      seen: {},
      queue: [],
      ...(familiarity && Object.keys(familiarity).length > 0 ? { familiarity } : {}),
    },
    career: { seasons: [] },
    academics,
    finances: initialFinances(player.identity.background, homeCurrency(validSetup.nationality)),
    ncaa: { ...INITIAL_NCAA },
    pro: { ...INITIAL_PRO },
    sponsors: { ...INITIAL_SPONSORS, contracts: [] },
    personality: initialPersonality(validSetup.adolescence, validSetup.origin),
    recruiting: { ...INITIAL_RECRUITING, offers: [] },
    log: [],
  };
  // Filière européenne : premier club (celui de sa ville) et monde des ligues dès 14 ans.
  if (state.phase === 'fr_youth') {
    state.europe = initialEurope(state);
    state.world = initWorld(FIRST_SEASON);
  }
  // Les avantages de la boutique ne s'appliquent qu'aux carrières libres (le défi reste équitable).
  if (perks && !challenge) applyPerks(state, perks);
  return state;
}

/** Génère une graine lisible à partir d'une source aléatoire fournie par l'application. */
export function randomSeed(random: () => number): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let seed = '';
  for (let i = 0; i < 10; i++) seed += alphabet[Math.floor(random() * alphabet.length)];
  return seed;
}
