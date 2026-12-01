import type { RelationId, StatusId } from '../events/schema';
import { ORIGINS } from '../player/create';
import type { Entourage, PlayerSetup } from '../player/player';

export const INITIAL_STATUS: Record<StatusId, number> = { morale: 60, fatigue: 10, reputation: 5 };

/** Relation de départ avec la famille selon l'entourage choisi. */
const FAMILY_BY_ENTOURAGE: Record<Entourage, number> = { family: 40, agent: 15, crew: 5 };

export function initialRelations(entourage: Entourage): Record<RelationId, number> {
  return {
    coach: 0,
    family: FAMILY_BY_ENTOURAGE[entourage],
    teammates: 0,
    teachers: 0,
    // L'agent ambitieux tient le rôle du mentor qui ouvre les portes (et prend sa part).
    mentor: entourage === 'agent' ? 30 : 0,
  };
}

/** Jauges de départ : réputation selon le parcours, moral selon l'adolescence et l'entourage. */
export function initialStatus(
  setup: Pick<PlayerSetup, 'origin' | 'adolescence' | 'entourage'>,
): Record<StatusId, number> {
  return {
    morale:
      INITIAL_STATUS.morale +
      (setup.adolescence === 'good_life' ? 8 : 0) +
      (setup.entourage === 'crew' ? 5 : 0),
    fatigue: INITIAL_STATUS.fatigue + (setup.adolescence === 'pro_hygiene' ? -5 : 0),
    reputation: ORIGINS[setup.origin].reputation,
  };
}
