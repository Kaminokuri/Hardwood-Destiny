import { cityName, names } from '@hd/data';
import type { GameState, School } from '@hd/engine';
import { useTranslation } from 'react-i18next';

/** Nom affiché d'un lycée : vrai nom (pack de noms) ou nom généré pour un lycée local. */
export function useSchoolName(state: GameState) {
  const { t } = useTranslation();
  const nation = state.player.identity.nationality;
  return (school: Pick<School, 'id' | 'kind' | 'cityId'>): string => {
    if (school.kind === 'real') return names.schools[school.id] ?? school.id;
    const city = school.cityId ? cityName(nation, school.cityId) : '';
    return t(school.id.endsWith('.catholic') ? 'schools.localCatholic' : 'schools.localPublic', {
      city,
    });
  };
}
