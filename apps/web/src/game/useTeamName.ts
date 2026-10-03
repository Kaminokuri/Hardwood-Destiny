import { cityName, names, teamDisplayName } from '@hd/data';
import type { GameState } from '@hd/engine';
import { useTranslation } from 'react-i18next';

/**
 * Nom d'un adversaire : vrai lycée (« hs.… »), vraie université (« ncaa.… »),
 * fac d'une ville (« cc.<ville> ») ou lycée désigné par sa ville.
 */
export function useTeamName(state: GameState) {
  const { t } = useTranslation();
  const nation = state.player.identity.nationality;
  return (opponentId: string) => {
    if (opponentId.startsWith('hs.')) return names.schools[opponentId] ?? opponentId;
    if (opponentId.startsWith('ncaa.')) return names.colleges[opponentId]?.name ?? opponentId;
    if (opponentId.startsWith('gl.') || opponentId.startsWith('nba.'))
      return teamDisplayName(opponentId);
    if (opponentId.startsWith('nat.')) return t(`geo:countries.${opponentId.slice(4)}`);
    if (opponentId.startsWith('cc.')) {
      return t('teams.communityCollege', { city: cityName(nation, opponentId.slice(3)) });
    }
    return t('teams.highSchool', { city: cityName(nation, opponentId) });
  };
}
