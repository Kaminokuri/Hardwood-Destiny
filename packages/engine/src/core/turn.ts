import { successChance } from '../events/check';
import { matches } from '../events/conditions';
import { currentStep } from '../events/context';
import { applyEffects } from '../events/effects';
import type { CalendarStep, ContentPack, EventOption, GameEvent } from '../events/schema';
import { selectEvent } from '../events/select';
import { clone } from './clone';
import { Rng } from './rng';
import type { GameState, Outcome } from './state';

export interface OptionView {
  id: EventOption['id'];
  available: boolean;
  /**
   * Indication qualitative pour les options avec test de réussite (jamais de pourcentage exact) :
   * favorable (≥ 60 %), incertain (35-60 %), risqué (< 35 %).
   */
  odds?: Odds;
}

export type Odds = 'favorable' | 'uncertain' | 'risky';

export function oddsOf(chance: number): Odds {
  if (chance >= 0.6) return 'favorable';
  if (chance >= 0.35) return 'uncertain';
  return 'risky';
}

export type TurnView =
  | {
      kind: 'event';
      /** Numéro affiché : « CHOIX 07 ». */
      number: number;
      event: GameEvent;
      step: CalendarStep;
      options: OptionView[];
    }
  | { kind: 'end_of_content' };

function findEvent(content: ContentPack, id: string): GameEvent {
  const event = content.events.find((e) => e.id === id);
  if (!event) throw new Error(`Événement inconnu : ${id}`);
  return event;
}

/** Tire le prochain événement et l'enregistre dans l'état (modifié en place). */
function drawNext(state: GameState, content: ContentPack, rng: Rng): void {
  const event = currentStep(state, content) ? selectEvent(state, content, rng) : undefined;
  state.pending = event ? { eventId: event.id } : null;
}

/**
 * Prépare le tour à jouer s'il ne l'est pas encore (nouvelle partie, sauvegarde migrée).
 * Le tour préparé est sauvegardé : recharger la page ne change pas l'événement proposé.
 */
export function prepareTurn(state: GameState, content: ContentPack): GameState {
  if (state.pending !== undefined) return state;
  const next = clone(state);
  const rng = Rng.restore(next.rng.state);
  drawNext(next, content, rng);
  next.rng.state = rng.snapshot();
  return next;
}

export function getTurnView(state: GameState, content: ContentPack): TurnView {
  const step = currentStep(state, content);
  if (!state.pending || !step) return { kind: 'end_of_content' };
  const event = findEvent(content, state.pending.eventId);
  return {
    kind: 'event',
    number: state.clock.turnNumber + 1,
    event,
    step,
    options: event.options.map((o) => ({
      id: o.id,
      available: !o.requires || matches(o.requires, state, step),
      odds: o.check ? oddsOf(successChance(state, o.check)) : undefined,
    })),
  };
}

/** Avance le calendrier provisoire d'un tour. */
function advanceClock(state: GameState, content: ContentPack): void {
  state.clock.turnNumber += 1;
  state.clock.turnInStep += 1;
  const step = content.calendar[state.clock.calendarIndex];
  if (step && state.clock.turnInStep >= step.turns) {
    state.clock.calendarIndex += 1;
    state.clock.turnInStep = 0;
  }
}

/**
 * Joue un choix : test de réussite éventuel, effets, historique, puis tirage du tour suivant.
 * Le résultat et le tour suivant sont dans l'état renvoyé, à sauvegarder aussitôt (Ironman).
 */
export function choose(state: GameState, content: ContentPack, optionId: string): GameState {
  if (state.lastOutcome) throw new Error('Le résultat précédent doit être validé avant de rejouer');
  const view = getTurnView(state, content);
  if (view.kind !== 'event') throw new Error('Aucun choix en attente');
  const option = view.event.options.find((o) => o.id === optionId);
  const optionView = view.options.find((o) => o.id === optionId);
  if (!option || !optionView?.available) throw new Error(`Option indisponible : ${optionId}`);

  const next = clone(state);
  const rng = Rng.restore(next.rng.state);

  let success: boolean | null = null;
  const effects = [...option.effects];
  if (option.check) {
    success = rng.float() < successChance(next, option.check);
    effects.push(...(success ? option.onSuccess : option.onFailure));
  }
  const changes = applyEffects(next, effects);

  const turn = next.clock.turnNumber + 1;
  const seen = next.story.seen[view.event.id];
  next.story.seen[view.event.id] = {
    count: (seen?.count ?? 0) + 1,
    lastTurn: next.clock.turnNumber,
  };
  next.story.queue = next.story.queue.filter(
    (q) => !(q.eventId === view.event.id && q.dueTurn <= next.clock.turnNumber),
  );
  next.log.push({ turn, eventId: view.event.id, optionId, success });
  const outcome: Outcome = { turn, eventId: view.event.id, optionId, success, changes };
  next.lastOutcome = outcome;

  advanceClock(next, content);
  drawNext(next, content, rng);
  next.rng.state = rng.snapshot();
  return next;
}

/** Le joueur a lu le résultat : on passe au tour suivant. */
export function acknowledgeOutcome(state: GameState): GameState {
  if (!state.lastOutcome) return state;
  const next = clone(state);
  delete next.lastOutcome;
  return next;
}
