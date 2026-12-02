import type { OptionView } from '@hd/engine';
import { useTranslation } from 'react-i18next';
import { formatMoney } from '../lib/money';

/**
 * Carte d'une offre de contrat (2.14) : salaire, durée et rôle prévu en trois cases, puis
 * l'ambition de l'équipe et les clauses en pastilles.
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
      <span className="contract-facts">
        <span className="contract-fact">
          <small>{t('contract.salary')}</small>
          <strong>{formatMoney(salary, currency)}</strong>
          <em>{t('contract.perYear')}</em>
        </span>
        <span className="contract-fact">
          <small>{t('contract.length')}</small>
          <strong>{t('contract.seasons', { count: years })}</strong>
          <em>{t('contract.until', { year: lastYear })}</em>
        </span>
        {role && (
          <span className={`contract-fact role-${role}`}>
            <small>{t('contract.role')}</small>
            <strong>{t(`roles.${role}`)}</strong>
          </span>
        )}
      </span>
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
    </span>
  );
}
