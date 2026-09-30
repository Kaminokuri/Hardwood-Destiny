import { cityName } from '@hd/data';
import type { GameState } from '@hd/engine';
import { useTranslation } from 'react-i18next';

/** Nom d'un lycée à partir de sa ville (en attendant la base des vrais lycées, en 0.6). */
export function useTeamName(state: GameState) {
  const { t } = useTranslation();
  return (cityId: string) =>
    t('teams.highSchool', { city: cityName(state.player.identity.nationality, cityId) });
}
