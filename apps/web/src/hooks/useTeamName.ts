import { cityName, names, teamDisplayName } from '@hd/data';
import { hostNation, type GameState } from '@hd/engine';
import { useTranslation } from 'react-i18next';
import { useClubName } from './useClubName';

/**
 * Nom d'un adversaire : vrai lycée (« hs.… »), vraie université (« ncaa.… »),
 * fac d'une ville (« cc.<ville> »), club européen (« eu.… », « am.<ville> ») ou lycée désigné par sa ville.
 */
export function useTeamName(state: GameState) {
  const { t } = useTranslation();
  const clubName = useClubName();
  const nation = hostNation(state);
  return (opponentId: string) => {
    if (opponentId.startsWith('hs.')) return names.schools[opponentId] ?? opponentId;
    if (opponentId.startsWith('ncaa.')) return names.colleges[opponentId]?.name ?? opponentId;
    if (opponentId.startsWith('gl.') || opponentId.startsWith('nba.'))
      return teamDisplayName(opponentId);
    if (opponentId.startsWith('eu.') || opponentId.startsWith('am.')) return clubName(opponentId);
    if (opponentId.startsWith('nat.')) return t(`geo:countries.${opponentId.slice(4)}`);
    if (opponentId.startsWith('cc.')) {
      return t('teams.communityCollege', { city: cityName(nation, opponentId.slice(3)) });
    }
    return t('teams.highSchool', { city: cityName(nation, opponentId) });
  };
}
