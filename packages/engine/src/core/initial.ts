import type { RelationId, StatusId } from '../events/schema';
import type { Entourage } from '../player/player';

export const INITIAL_STATUS: Record<StatusId, number> = { morale: 60, fatigue: 10, reputation: 5 };

/** Relation de départ avec la famille selon l'entourage choisi. */
const FAMILY_BY_ENTOURAGE: Record<Entourage, number> = {
  involved_parents: 35,
  single_mother: 45,
  former_player_brother: 30,
  aau_mentor: 20,
  distant_family: -15,
};

export function initialRelations(entourage: Entourage): Record<RelationId, number> {
  return {
    coach: 0,
    family: FAMILY_BY_ENTOURAGE[entourage],
    teammates: 0,
    teachers: 0,
    mentor: entourage === 'aau_mentor' ? 30 : 0,
  };
}
