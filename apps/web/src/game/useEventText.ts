import { cityName, names, teamDisplayName } from '@hd/data';
import type { GameState } from '@hd/engine';
import { useTranslation } from 'react-i18next';
import { frenchTypography } from '../typography';
import { useDraftProjection } from './useDraft';

/** Traduit les textes d'un événement avec les variables du joueur ({{firstName}}, {{city}}…). */
export function useEventText(state: GameState) {
  const { t } = useTranslation();
  const { identity } = state.player;
  const projection = useDraftProjection(state);
  const teamId = state.college?.teamId;
  const params = {
    firstName: identity.firstName,
    lastName: identity.lastName,
    city: cityName(identity.nationality, identity.birthPlace.cityId),
    college: teamId
      ? teamId.startsWith('generic.')
        ? t(`colleges.inText.${teamId.slice('generic.'.length)}`)
        : (names.colleges[teamId]?.name ?? '')
      : '',
    projection: t(`draft.${projection}`),
    team: state.pro.contract?.teamId.startsWith('nba.')
      ? teamDisplayName(state.pro.contract.teamId)
      : '',
  };
  return (key: string, extra: Record<string, string> = {}) =>
    frenchTypography(t(`events:${key}`, { ...params, ...extra }));
}
