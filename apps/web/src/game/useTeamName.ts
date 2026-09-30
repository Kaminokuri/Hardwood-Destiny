import { cityName, names } from '@hd/data';
import type { GameState } from '@hd/engine';
import { useTranslation } from 'react-i18next';

/** Nom d'un adversaire : vrai lycée (« hs.… ») ou lycée désigné par sa ville. */
export function useTeamName(state: GameState) {
  const { t } = useTranslation();
  return (opponentId: string) =>
    opponentId.startsWith('hs.')
      ? (names.schools[opponentId] ?? opponentId)
      : t('teams.highSchool', { city: cityName(state.player.identity.nationality, opponentId) });
}
