import type { GameState } from '../core/state';
import type { CalendarStep, ContentPack } from './schema';

/** Étape du calendrier en cours, ou undefined si tout le contenu a été joué. */
export function currentStep(state: GameState, content: ContentPack): CalendarStep | undefined {
  return content.calendar[state.clock.calendarIndex];
}
