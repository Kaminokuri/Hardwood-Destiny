import { Rng } from '../core/rng';
import { traitCheckBonus } from '../player/traits';
import type { GameState } from '../core/state';
import type { CastRole, Check } from './schema';

/** Écart de points pour passer de 50 % à ~73 % de réussite. */
const SPREAD = 6;
export const MIN_CHANCE = 0.05;
export const MAX_CHANCE = 0.95;

/** Relation qui compte selon le personnage de la scène (le coach pour une discussion avec lui…). */
const RELATION_OF: Partial<Record<CastRole, keyof GameState['relations']>> = {
  coach: 'coach',
  teammate: 'teammates',
  rival: 'teammates',
  parent: 'family',
  mother: 'family',
  brother: 'family',
  mentor: 'mentor',
  teacher: 'teachers',
};

/**
 * Forme du jour : un petit écart caché, propre à chaque tour (de l'ordre de ±5 %). La meilleure
 * option d'un événement n'est jamais tout à fait la même d'une fois sur l'autre.
 */
export function formOfTheDay(state: GameState): number {
  const rng = Rng.fromSeed(`${state.rng.seed}:form:${state.clock.turnNumber}`);
  return Math.max(-0.1, Math.min(0.1, rng.normal(0, 0.05)));
}

/**
 * Probabilité de réussite : moyenne pondérée des attributs face à la difficulté (courbe logistique),
 * ajustée par la situation : moral (+/- 10 %), fatigue (jusqu'à -20 %), relation avec le personnage
 * de la scène (+/- 10 %), rôle dans l'équipe pendant les matchs, et forme du jour.
 */
export function successChance(
  state: GameState,
  check: Check,
  scene?: { with?: CastRole | undefined; mood?: string | undefined },
): number {
  const weights = Object.entries(check.attributes) as [
    keyof GameState['player']['attributes'],
    number,
  ][];
  const total = weights.reduce((sum, [, w]) => sum + w, 0);
  // Les traits (Clutch, Tireur d'élite, Mur défensif…) comptent comme des points d'attribut.
  const score =
    weights.reduce((sum, [id, w]) => sum + state.player.attributes[id] * w, 0) / total +
    traitCheckBonus(state, check, scene);
  // Dans un grand programme, tout est plus dur (essais, concurrence) : +15 environ en prep school.
  const difficulty =
    check.difficulty +
    (check.vsProgram && state.school ? (state.school.profile.level - 50) / 3 : 0);
  const base = 1 / (1 + Math.exp(-(score - difficulty) / SPREAD));
  const morale = (state.status.morale - 50) / 500;
  const fatigue = -state.status.fatigue / 500;
  const relationId = scene?.with ? RELATION_OF[scene.with] : undefined;
  const relation = relationId ? state.relations[relationId] / 1000 : 0;
  // Pendant la saison, une star joue avec assurance ; un remplaçant doit forcer sa chance.
  const role = state.season?.role;
  const status = role === 'star' ? 0.05 : role === 'bench' ? -0.04 : 0;
  const chance = base + morale + fatigue + relation + status + formOfTheDay(state);
  return Math.min(MAX_CHANCE, Math.max(MIN_CHANCE, chance));
}
