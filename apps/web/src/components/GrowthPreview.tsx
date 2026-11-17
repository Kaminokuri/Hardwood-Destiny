import { bodyAt, exactAgeOn, type Player } from '@hd/engine';
import { useTranslation } from 'react-i18next';
import { formatHeight } from '../lib/format';

const AGES = [14, 15, 16, 17, 18, 19, 20, 21, 25];

/** Outil de réglage, affiché uniquement en développement : révèle la croissance cachée. */
export function GrowthPreview({ player, today }: { player: Player; today: string }) {
  const { t } = useTranslation();
  const { genetics, potential } = player.hidden;
  const startAge = Math.floor(exactAgeOn(player.identity.birthDate, today));

  return (
    <details className="dev-panel">
      <summary>{t('dev.growthTitle')}</summary>
      <p className="notice">{t('dev.growthNote')}</p>
      <p className="notice">
        {t('dev.hidden', {
          adult: formatHeight(genetics.adultHeightCm),
          offset: genetics.maturityOffset,
          potential,
        })}
      </p>
      <table>
        <thead>
          <tr>
            <th>{t('dev.ageCol')}</th>
            <th>{t('dev.heightCol')}</th>
            <th>{t('dev.weightCol')}</th>
            <th>{t('dev.wingspanCol')}</th>
          </tr>
        </thead>
        <tbody>
          {AGES.filter((age) => age >= startAge).map((age) => {
            const body = bodyAt(genetics, age);
            return (
              <tr key={age}>
                <td>{age}</td>
                <td>{formatHeight(body.heightCm)}</td>
                <td>{Math.round(body.weightKg)} kg</td>
                <td>{formatHeight(body.wingspanCm)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </details>
  );
}
