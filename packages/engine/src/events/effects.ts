import type { Change, GameState } from '../core/state';
import { applyGpa } from '../player/academics';
import { clampRating } from '../player/attributes';
import type { Effect } from './schema';

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/**
 * Applique des effets à l'état (modifié en place : l'appelant travaille sur une copie).
 * Renvoie les variations réellement appliquées, après bornage.
 */
export function applyEffects(state: GameState, effects: readonly Effect[]): Change[] {
  const changes: Change[] = [];
  const record = (kind: Change['kind'], id: string, delta: number) => {
    if (delta === 0) return;
    const existing = changes.find((c) => c.kind === kind && c.id === id);
    if (existing) existing.delta += delta;
    else changes.push({ kind, id, delta });
  };

  for (const effect of effects) {
    if ('attribute' in effect) {
      const before = state.player.attributes[effect.attribute];
      const after = clampRating(before + effect.delta);
      state.player.attributes[effect.attribute] = after;
      record('attribute', effect.attribute, after - before);
    } else if ('status' in effect) {
      const before = state.status[effect.status];
      const after = clamp(before + effect.delta, 0, 100);
      state.status[effect.status] = after;
      record('status', effect.status, after - before);
    } else if ('relation' in effect) {
      const before = state.relations[effect.relation];
      const after = clamp(before + effect.delta, -100, 100);
      state.relations[effect.relation] = after;
      record('relation', effect.relation, after - before);
    } else if ('setFlag' in effect) {
      if (!state.flags.includes(effect.setFlag)) state.flags.push(effect.setFlag);
    } else if ('clearFlag' in effect) {
      state.flags = state.flags.filter((f) => f !== effect.clearFlag);
    } else if ('setFocus' in effect) {
      state.academics.focus = effect.setFocus;
    } else if ('gpa' in effect) {
      applyGpa(state.academics, effect.gpa);
    } else if ('followUp' in effect) {
      state.story.queue.push({
        eventId: effect.followUp,
        dueTurn: state.clock.turnNumber + effect.inTurns,
      });
    }
    // Les effets de match (gameResult, gameStat) et les transferts sont appliqués par le tour de jeu.
  }
  return changes.filter((c) => c.delta !== 0);
}
