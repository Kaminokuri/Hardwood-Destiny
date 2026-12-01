import { z } from 'zod';
import { traitObjectiveFactor } from '../player/traits';
import type { Rng } from '../core/rng';
import type { GameState } from '../core/state';
import type { Effect } from '../events/schema';
import type { SeasonRecord, SeasonState } from './types';

/** Objectif de saison fixé par le coach. */
export const ObjectiveSchema = z.object({
  kind: z.enum(['ppg', 'playoffs', 'gpa', 'starter']),
  /** Cible : points par match, moyenne scolaire (sans objet pour playoffs et starter). */
  target: z.number(),
});
export type Objective = z.infer<typeof ObjectiveSchema>;

/** Points par match attendus selon le rôle, quand il n'y a pas de saison précédente comparable. */
const PPG_BY_ROLE: Record<string, number> = { bench: 3, rotation: 6, starter: 10, star: 15 };

/**
 * Objectif proposé au début de la saison : progresser au scoring, aller en playoffs, tenir ses
 * notes, ou gagner sa place de titulaire. Des cibles atteignables : on vise le dépassement, pas l'échec.
 */
export function pickObjective(state: GameState, season: SeasonState, rng: Rng): Objective {
  const phase = state.phase;
  // Saison précédente comparable : même phase et même niveau d'équipe (JV et varsity diffèrent).
  const previous = state.career.seasons
    .filter(
      (s) => (s.phase ?? 'high_school') === phase && s.level === season.level && s.totals.games > 0,
    )
    .at(-1);
  const base = (PPG_BY_ROLE[season.role] ?? 5) * 0.8;
  const prevPpg = previous ? previous.totals.pts / previous.totals.games : undefined;
  const ppg = Math.max(
    2,
    Math.floor(
      (prevPpg !== undefined ? Math.max(base * 0.8, prevPpg) : base) * traitObjectiveFactor(state),
    ),
  );
  const options: Objective[] = [{ kind: 'ppg', target: ppg }];
  if (season.teamRating >= season.rosterRating + (phase === 'ncaa' ? 2 : -2)) {
    options.push({ kind: 'playoffs', target: 1 });
  }
  if ((phase === 'high_school' || phase === 'ncaa') && state.academics.gpa < 2.8) {
    options.push({
      kind: 'gpa',
      target: Math.max(2, Math.floor(state.academics.gpa * 10) / 10),
    });
  }
  return rng.pick(options);
}

/** L'objectif est-il atteint à la fin de la saison ? */
export function objectiveMet(
  state: GameState,
  objective: Objective,
  summary: SeasonRecord,
): boolean {
  switch (objective.kind) {
    case 'ppg':
      return (
        summary.totals.games > 0 && summary.totals.pts / summary.totals.games >= objective.target
      );
    case 'playoffs':
      return summary.playoffs.qualified;
    case 'gpa':
      return state.academics.gpa >= objective.target;
    case 'starter':
      return summary.role === 'starter' || summary.role === 'star';
  }
}

/** Récompense ou sanction : confiance du coach, moral, réputation ; une prime chez les pros. */
export function objectiveEffects(state: GameState, met: boolean): Effect[] {
  if (!met) {
    return [
      { relation: 'coach', delta: -4 },
      { status: 'morale', delta: -4 },
    ];
  }
  const salary =
    state.pro.contract && (state.phase === 'nba' || state.phase === 'g_league')
      ? state.pro.contract.salary
      : 0;
  return [
    { relation: 'coach', delta: 6 },
    { status: 'morale', delta: 6 },
    { status: 'reputation', delta: 3 },
    ...(salary > 0 ? [{ money: Math.round((salary * 0.03) / 1000) * 1000 }] : []),
  ];
}
