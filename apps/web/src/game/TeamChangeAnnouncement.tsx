import type { GameState, TeamChange } from '@hd/engine';
import { useCollegeName } from '../hooks/useCollegeName';
import { useSchoolName } from '../hooks/useSchoolName';
import { useTeamName } from '../hooks/useTeamName';

/**
 * Nom d'une équipe, quel que soit son type (NBA, club européen, université, lycée). Depuis la 2.14,
 * un changement d'équipe n'a plus d'annonce plein écran : la fiche du joueur change de club.
 */
export function useAnyTeamName(state: GameState) {
  const teamName = useTeamName(state);
  const collegeName = useCollegeName();
  const schoolName = useSchoolName(state);
  return (change: Pick<TeamChange, 'school'>, id: string | undefined): string => {
    if (!id) return '';
    if (change.school && change.school.id === id) return schoolName(change.school);
    // Lycée local quitté : son nom dépend de l'objet lycée, qui n'est plus disponible.
    if (id.startsWith('local.')) return '';
    if (id.startsWith('generic.')) return collegeName(id);
    return teamName(id);
  };
}
