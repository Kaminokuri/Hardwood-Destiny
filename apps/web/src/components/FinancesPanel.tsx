import { JOB_INCOME, SERVICE_COST, currencyOf, tuitionShare, type GameState } from '@hd/engine';
import { useTranslation } from 'react-i18next';
import { useLedgerLabel } from '../hooks/ledger';
import { formatMoney, formatMoneyDelta } from '../lib/money';

/** Argent, services, petit boulot, frais de scolarité et dernières opérations. */
export function FinancesPanel({ state }: { state: GameState }) {
  const { t } = useTranslation();
  const { finances } = state;
  const share = tuitionShare(state);
  const currency = currencyOf(finances);
  const money = (amount: number) => formatMoney(amount, currency);
  const label = useLedgerLabel(state);

  return (
    <section className="panel finances">
      <h3 className="panel-subtitle">{t('finances.title')}</h3>
      <p className="finances-cash">{money(finances.cash)}</p>
      <dl className="profile-facts">
        <dt>{t('finances.services')}</dt>
        <dd>
          {finances.services.length === 0
            ? t('finances.noService')
            : finances.services
                .map((s) => `${t(`services.${s}`)} (${money(SERVICE_COST[s])})`)
                .join(' · ')}
        </dd>
        <dt>{t('finances.job')}</dt>
        <dd>
          {finances.job
            ? `${t(`jobs.${finances.job}`)} (+${money(JOB_INCOME[finances.job])})`
            : t('finances.noJob')}
        </dd>
        {state.school && state.school.tuition > 0 && (
          <>
            <dt>{t('finances.tuition')}</dt>
            <dd>
              {finances.scholarship
                ? t('finances.scholarshipPaid')
                : t('finances.familyPaid', { amount: money(share) })}
            </dd>
          </>
        )}
      </dl>
      {finances.ledger.length > 0 && (
        <>
          <h4 className="panel-subtitle">{t('finances.ledger')}</h4>
          <ul className="ledger">
            {finances.ledger
              .slice(-12)
              .reverse()
              .map((entry, i) => (
                <li key={i}>
                  <span>{label(entry)}</span>
                  <span className={entry.amount >= 0 ? 'is-positive' : 'is-danger'}>
                    {formatMoneyDelta(entry.amount, currency)}
                  </span>
                </li>
              ))}
          </ul>
        </>
      )}
    </section>
  );
}
