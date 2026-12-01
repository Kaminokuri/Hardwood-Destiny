import { brandName } from '@hd/data';
import { appeal, seasonStartYear, type GameState } from '@hd/engine';
import { Fragment } from 'react';
import { useTranslation } from 'react-i18next';
import { formatMoney } from '../lib/money';

/** Sponsors dans le profil : popularité, image, contrats en cours. */
export function SponsorsPanel({ state }: { state: GameState }) {
  const { t } = useTranslation();
  // Les marques suivent les joueurs de NBA et ceux des équipes premières européennes.
  const followed =
    state.phase === 'nba' || (state.phase === 'euro_pro' && state.europe?.level === 'pro');
  if (!followed && state.sponsors.contracts.length === 0) return null;
  const year = seasonStartYear(state.clock.season);
  const ongoing = state.sponsors.contracts.filter(
    (c) => seasonStartYear(c.startSeason) + c.years > year,
  );
  return (
    <section className="panel academics">
      <h3 className="panel-subtitle">{t('sponsors.title')}</h3>
      <dl className="profile-facts">
        {followed && (
          <>
            <dt>{t('sponsors.appeal')}</dt>
            <dd>{appeal(state)}/100</dd>
          </>
        )}
        <dt>{t('sponsors.image')}</dt>
        <dd>{Math.round(state.sponsors.image)}/100</dd>
        {ongoing.length === 0 ? (
          <>
            <dt>{t('sponsors.title')}</dt>
            <dd>{t('sponsors.none')}</dd>
          </>
        ) : (
          ongoing.map((c) => {
            const start = seasonStartYear(c.startSeason);
            return (
              <Fragment key={`${c.brandId}-${c.startSeason}`}>
                <dt>{t(`sponsors.categories.${c.category}`)}</dt>
                <dd>
                  {brandName(c.brandId)}
                  {c.signature && ` · ⭐ ${t('sponsors.signature')}`}
                  <br />
                  <small>
                    {t('sponsors.offerDetail', {
                      amount: formatMoney(c.annual, c.currency),
                      count: c.years,
                    })}{' '}
                    ·{' '}
                    {start > year
                      ? t('sponsors.upcoming', { season: c.startSeason })
                      : t('sponsors.yearsLeft', { count: start + c.years - year })}{' '}
                    · {t(`sponsors.obligations.${c.obligations}`)}
                  </small>
                </dd>
              </Fragment>
            );
          })
        )}
      </dl>
    </section>
  );
}
