import { brandName, cityName, names, personName, teamDisplayName } from '@hd/data';
import { activeContracts, clubCoach } from '@hd/engine';
import type { GameState } from '@hd/engine';
import { useTranslation } from 'react-i18next';
import { frenchTypography } from '../lib/typography';
import { useDraftProjection } from './useDraft';
import { useClubName } from './useClubName';

/** Entraîneur du club européen du joueur : nom réel ou généré, sinon « ton coach ». */
function coachName(state: GameState, t: (key: string) => string): string {
  const coach = state.europe ? clubCoach(state.europe.clubId, state.clock.season) : undefined;
  if (!coach) return t('people.coachGeneric');
  return 'personId' in coach ? personName(coach.personId) : `${coach.firstName} ${coach.lastName}`;
}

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
    coach: coachName(state, t),
    arena: (state.europe && names.venues[state.europe.clubId]) || t('people.arenaGeneric'),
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
