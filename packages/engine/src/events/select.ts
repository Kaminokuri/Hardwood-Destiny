import type { GameState } from '../core/state';
import type { Rng } from '../core/rng';
import { matches } from './conditions';
import { currentStep } from './context';
import type { ContentPack, GameEvent } from './schema';

const RARITY_FACTOR: Record<GameEvent['rarity'], number> = {
  common: 1,
  uncommon: 0.5,
  rare: 0.2,
  legendary: 0.05,
};

function isAvailable(
  event: GameEvent,
  state: GameState,
  content: ContentPack,
  ignoreCooldown = false,
): boolean {
  const step = currentStep(state, content);
  if (!step || event.phase !== step.phase) return false;
  const seen = state.story.seen[event.id];
  if (event.once && seen) return false;
  if (!ignoreCooldown && seen && state.clock.turnNumber - seen.lastTurn < event.cooldown)
    return false;
  return matches(event.when, state, step);
}

/**
 * Choisit le prochain événement : d'abord les suites programmées arrivées à échéance,
 * sinon un tirage pondéré (poids × rareté, pénalisé par le nombre d'apparitions).
 */
export function selectEvent(
  state: GameState,
  content: ContentPack,
  rng: Rng,
): GameEvent | undefined {
  const byId = new Map(content.events.map((e) => [e.id, e]));

  const due = state.story.queue
    .filter((q) => q.dueTurn <= state.clock.turnNumber)
    .sort((a, b) => a.dueTurn - b.dueTurn)
    .map((q) => byId.get(q.eventId))
    .find((e): e is GameEvent => e !== undefined && isAvailable(e, state, content));
  if (due) return due;

  let pool = content.events.filter((e) => !e.followUpOnly && isAvailable(e, state, content));
  if (pool.length === 0) {
    // Filet de sécurité : plutôt que de bloquer la carrière, on accepte un événement récurrent
    // dont le délai de réapparition n'est pas écoulé (le moins récent en priorité).
    pool = content.events
      .filter((e) => !e.followUpOnly && isAvailable(e, state, content, true))
      .sort(
        (a, b) =>
          (state.story.seen[a.id]?.lastTurn ?? -1) - (state.story.seen[b.id]?.lastTurn ?? -1),
      )
      .slice(0, 1);
  }
  if (pool.length === 0) return undefined;
  return rng.weighted(
    pool.map((event) => ({
      value: event,
      weight:
        (event.weight * RARITY_FACTOR[event.rarity]) /
        (1 + (state.story.seen[event.id]?.count ?? 0)),
    })),
  );
}
