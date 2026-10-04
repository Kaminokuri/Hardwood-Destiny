import { cityName, names, teamDisplayName } from '@hd/data';
import { amateurClubVariant } from '@hd/engine';
import { useTranslation } from 'react-i18next';

/**
 * Nom d'un club européen : club professionnel (« eu.… », pack de noms) ou club amateur d'une ville
 * française (« am.<ville> », nom généré).
 */
export function useClubName() {
  const { t } = useTranslation();
  return (clubId: string | undefined): string => {
    if (!clubId) return '';
    if (clubId.startsWith('ncaa.')) return names.colleges[clubId]?.name ?? clubId;
    if (clubId.startsWith('am.')) {
      const city = cityName('FR', clubId.slice(3));
      return t(`teams.amateur.${amateurClubVariant(clubId)}`, { city });
    }
    return names.teams[clubId] ? teamDisplayName(clubId) : clubId;
  };
}

/** Nom d'un championnat européen : jeunes et amateurs (traductions) ou ligue pro (pack de noms). */
export function useLeagueName() {
  const { t, i18n } = useTranslation();
  return (league: string | undefined): string => {
    if (!league) return '';
    const key = `leagues.${league.replace('.', '_')}`;
    if (i18n.exists(key)) return t(key);
    return names.leagues[league]?.name ?? league;
  };
}
