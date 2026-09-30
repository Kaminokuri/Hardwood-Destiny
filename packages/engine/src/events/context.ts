import type { GameState } from '../core/state';
import type { CalendarStep, ContentPack } from './schema';

const cache = new WeakMap<ContentPack, CalendarStep[]>();

/** Calendrier complet : chaque phase de la saison type, pour chaque année jouable. */
export function calendarSteps(content: ContentPack): CalendarStep[] {
  let steps = cache.get(content);
  if (!steps) {
    const { phase, years, season } = content.calendar;
    steps = years.flatMap((schoolYear, yearIndex) =>
      season.map((step) => ({ ...step, phase, schoolYear, yearIndex })),
    );
    cache.set(content, steps);
  }
  return steps;
}

/** Étape du calendrier en cours, ou undefined si tout le contenu a été joué. */
export function currentStep(state: GameState, content: ContentPack): CalendarStep | undefined {
  return calendarSteps(content)[state.clock.calendarIndex];
}
