import { cityName } from '@hd/data';
import type { GameState } from '@hd/engine';
import { useTranslation } from 'react-i18next';
import { frenchTypography } from '../typography';

/** Traduit les textes d'un événement avec les variables du joueur ({{firstName}}, {{city}}…). */
export function useEventText(state: GameState) {
  const { t } = useTranslation();
  const { identity } = state.player;
  const params = {
    firstName: identity.firstName,
    lastName: identity.lastName,
    city: cityName(identity.nationality, identity.birthPlace.cityId),
  };
  return (key: string, extra: Record<string, string> = {}) =>
    frenchTypography(t(`events:${key}`, { ...params, ...extra }));
}
