import { JOB_INCOME, SERVICE_COST, tuitionShare, type GameState } from '@hd/engine';
import { useTranslation } from 'react-i18next';
import { formatMoney, formatMoneyDelta } from '../money';

/** Argent, services, petit boulot, frais de scolarité et dernières opérations. */
export function FinancesPanel({ state }: { state: GameState }) {
  const { t } = useTranslation();
  const { finances } = state;
  const share = tuitionShare(state);
  const label = (key: string) => t(`finances.labels.${key}`, { defaultValue: key });

  return (
    <section className="panel finances">
      <h3 className="panel-subtitle">{t('finances.title')}</h3>
      <p className="finances-cash">{formatMoney(finances.cash)}</p>
      <dl className="profile-facts">
        <dt>{t('finances.services')}</dt>
        <dd>
          {finances.services.length === 0
            ? t('finances.noService')
            : finances.services
                .map((s) => `${t(`services.${s}`)} (${formatMoney(SERVICE_COST[s])})`)
                .join(' · ')}
        </dd>
        <dt>{t('finances.job')}</dt>
        <dd>
          {finances.job
            ? `${t(`jobs.${finances.job}`)} (+${formatMoney(JOB_INCOME[finances.job])})`
            : t('finances.noJob')}
        </dd>
        {state.school && state.school.tuition > 0 && (
          <>
            <dt>{t('finances.tuition')}</dt>
            <dd>
              {finances.scholarship
                ? t('finances.scholarshipPaid')
                : t('finances.familyPaid', { amount: formatMoney(share) })}
            </dd>
          </>
        )}
      </dl>
      {finances.ledger.length > 0 && (
        <>
          <h4 className="panel-subtitle">{t('finances.ledger')}</h4>
          <ul className="ledger">
            {finances.ledger
              .slice(-8)
              .reverse()
              .map((entry, i) => (
                <li key={i}>
                  <span>{label(entry.label)}</span>
                  <span className={entry.amount >= 0 ? 'is-positive' : 'is-danger'}>
                    {formatMoneyDelta(entry.amount)}
                  </span>
                </li>
              ))}
          </ul>
        </>
      )}
    </section>
  );
}
