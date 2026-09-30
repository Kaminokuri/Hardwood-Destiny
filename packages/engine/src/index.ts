export { Rng, type RngState } from './core/rng';
export {
  GameStateSchema,
  CareerPhaseSchema,
  SCHEMA_VERSION,
  type GameState,
  type CareerPhase,
} from './core/state';
export { FIRST_SEASON, MAX_CAREER_AGE, seasonStartYear, nextSeason } from './core/season';
export { ageOn, exactAgeOn, seasonStartDate } from './core/date';
export { newGame, randomSeed, type NewGameOptions } from './core/game';

export {
  ATTRIBUTE_GROUPS,
  ATTRIBUTE_IDS,
  type Attributes,
  type AttributeGroup,
  type AttributeId,
} from './player/attributes';
export { POSITIONS, type Position } from './player/positions';
export { bodyAt, type Body, type Genetics } from './player/growth';
export { overallRating } from './player/overall';
export { createPlayer, STARTING_AGE } from './player/create';
export {
  PlayerSetupSchema,
  PlayerSchema,
  FamilyBackgroundSchema,
  LifestyleSchema,
  EntourageSchema,
  type PlayerSetup,
  type Player,
  type FamilyBackground,
  type Lifestyle,
  type Entourage,
} from './player/player';
export {
  rollIdentity,
  drawBirthPlace,
  drawName,
  isValidBirthPlace,
  type BirthPlace,
  type GeneratedIdentity,
} from './player/identity';

export { type SaveStorage, MemoryStorage } from './save/storage';
export { serialize, deserialize, IRONMAN_SLOT } from './save/serialize';
export { SaveError } from './save/errors';
