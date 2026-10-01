import type { GameState } from '../core/state';
import type { CalendarStep, ContentPack, PhaseCalendar } from './schema';

/** Calendrier de la phase de carrière en cours (undefined : pas encore de contenu pour cette phase). */
export function phaseCalendar(state: GameState, content: ContentPack): PhaseCalendar | undefined {
  return content.calendar.find((c) => c.phase === state.phase);
}

/** Étape du calendrier en cours, ou undefined si la phase n'a pas (encore) de contenu. */
export function currentStep(state: GameState, content: ContentPack): CalendarStep | undefined {
  const calendar = phaseCalendar(state, content);
  if (!calendar) return undefined;
  const step = calendar.season[state.clock.stepIndex];
  const schoolYear = calendar.years[state.clock.yearIndex];
  if (!step || !schoolYear) return undefined;
  return { ...step, phase: calendar.phase, schoolYear, yearIndex: state.clock.yearIndex };
}
