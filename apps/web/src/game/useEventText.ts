import { brandName, cityName, names, teamDisplayName } from '@hd/data';
import { activeContracts } from '@hd/engine';
import type { GameState } from '@hd/engine';
import { useTranslation } from 'react-i18next';
import { frenchTypography } from '../typography';
import { useDraftProjection } from './useDraft';
import { useClubName } from './useClubName';

/** Traduit les textes d'un événement avec les variables du joueur ({{firstName}}, {{city}}…). */
export function useEventText(state: GameState) {
  const { t } = useTranslation();
  const { identity } = state.player;
  const projection = useDraftProjection(state);
  const clubName = useClubName();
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
    club: clubName(state.europe?.clubId),
    tournament: state.international?.invite
      ? t(`international.inText.${state.international.invite.id}`)
      : '',
    year: state.international?.invite ? String(state.international.invite.year) : '',
    brand: brandName(
      [...activeContracts(state)].sort((a, b) => b.annual - a.annual)[0]?.brandId ??
        state.sponsors.contracts.at(-1)?.brandId ??
        '',
    ),
    signatureBrand: state.sponsors.signatureShoe
      ? brandName(state.sponsors.signatureShoe.brandId)
      : '',
    team: state.pro.contract?.teamId.startsWith('nba.')
      ? teamDisplayName(state.pro.contract.teamId)
      : '',
  };
  const text = (key: string, extra: Record<string, string> = {}) =>
    frenchTypography(t(`events:${key}`, { ...params, ...extra }));
  return text;
}
