import type { OptionView } from '@hd/engine';
import { useTranslation } from 'react-i18next';
import { formatMoney } from '../lib/money';

/**
 * Offre de contrat en lignes compactes (2.14) : pastilles (ambition de l'équipe, clauses), puis
 * « salaire par an · durée », puis le rôle prévu. Le club et sa ligue sont le titre de l'option.
 */
export function ContractFacts({
  salary,
  currency,
  years,
  startSeason,
  role,
  outlook,
  tags = [],
}: {
  salary: number;
  currency: 'USD' | 'EUR';
  years: number;
  startSeason: string;
  role?: OptionView['plannedRole'];
  outlook?: OptionView['outlook'];
  /** Pastilles supplémentaires (club formateur, clause NBA, contrat non garanti…). */
  tags?: { label: string; tone?: 'good' | 'bad' }[];
}) {
  const { t } = useTranslation();
  const lastYear = Number(startSeason.slice(0, 4)) + years;
  return (
    <span className="contract-card">
      {(outlook || tags.length > 0) && (
        <span className="contract-tags">
          {outlook && (
            <span className={`contract-tag outlook-${outlook}`}>
              {t(`pro.ambition.${outlook}`)}
            </span>
          )}
          {tags.map((tag) => (
            <span key={tag.label} className={`contract-tag ${tag.tone ? `is-${tag.tone}` : ''}`}>
              {tag.label}
            </span>
          ))}
        </span>
      )}
      <span className="contract-line">
        {t('contract.line', {
          amount: formatMoney(salary, currency),
          count: years,
          year: lastYear,
        })}
      </span>
      {role && (
        <span className={`contract-role role-${role}`}>
          {t('sequel.plannedRole', { role: t(`roles.${role}`) })}
        </span>
      )}
    </span>
  );
}
