import { names } from '@hd/data';
import { useTranslation } from 'react-i18next';

/** Nom affiché d'une université : vrai programme (pack de noms) ou fac générique (D2, JUCO). */
export function useCollegeName() {
  const { t } = useTranslation();
  return (teamId: string | undefined): string => {
    if (!teamId) return '';
    if (teamId.startsWith('generic.'))
      return t(`colleges.generic.${teamId.slice('generic.'.length)}`);
    return names.colleges[teamId]?.name ?? teamId;
  };
}
