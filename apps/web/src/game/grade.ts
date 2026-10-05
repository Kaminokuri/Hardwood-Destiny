import { frenchGrade, usesFrenchGrades, type GameState } from '@hd/engine';
import { useTranslation } from 'react-i18next';

const gpaFormat = new Intl.NumberFormat('fr-FR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const gradeFormat = new Intl.NumberFormat('fr-FR', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

/**
 * Affichage de la moyenne scolaire : sur 20 pour un joueur scolarisé en France, en GPA aux
 * États-Unis. Le ton signale une moyenne fragile (sous 12/20 ou 2,3) ou en danger (sous 10/20 ou 2,0).
 */
export function useGrade(state: GameState) {
  const { t } = useTranslation();
  const french = usesFrenchGrades(state);
  return {
    french,
    label: t(french ? 'academicsPanel.grade' : 'academicsPanel.gpa'),
    gauge: t(french ? 'academicsPanel.gaugeFr' : 'academicsPanel.gauge'),
    format: (gpa: number) =>
      french
        ? t('academicsPanel.gradeValue', { grade: gradeFormat.format(frenchGrade(gpa)) })
        : gpaFormat.format(gpa),
    tone: (gpa: number): '' | 'is-warning' | 'is-danger' => {
      const [danger, warning] = french ? [10, 12] : [2, 2.3];
      const value = french ? frenchGrade(gpa) : gpa;
      return value < danger ? 'is-danger' : value < warning ? 'is-warning' : '';
    },
  };
}
