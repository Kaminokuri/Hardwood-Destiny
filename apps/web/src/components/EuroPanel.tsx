import { names } from '@hd/data';
import { euroLeague, euroYearsLeft, worldOf, type GameState } from '@hd/engine';
import { useTranslation } from 'react-i18next';
import { useClubName, useLeagueName } from '../hooks/useClubName';
import { formatMoney } from '../lib/money';
import { TeamLogo } from './TeamLogo';

/** Carrière européenne dans le profil : club, ligue, coupe d'Europe et contrat (en euros). */
export function EuroPanel({ state }: { state: GameState }) {
  const { t } = useTranslation();
  const clubName = useClubName();
  const leagueName = useLeagueName();
  const europe = state.europe;
  if (!europe || (state.phase !== 'fr_youth' && state.phase !== 'euro_pro')) return null;
  const cup = worldOf(state).cups[europe.clubId];
  const contract = europe.contract;
  return (
    <section className="panel academics">
      <h3 className="panel-subtitle">{t('euroPanel.title')}</h3>
      <dl className="profile-facts">
        <dt>{t('euroPanel.club')}</dt>
        <dd>
          <span className="logo-inline">
            <TeamLogo id={europe.clubId} label={clubName(europe.clubId)} size="sm" />
            {clubName(europe.clubId)}
          </span>
          <br />
          <small>
            {leagueName(euroLeague(state))}
            {cup && ` · ${names.leagues[cup]?.name ?? cup}`}
            {europe.loan && (
              <>
                <br />
                {t('euroPanel.loanFrom', { club: clubName(europe.loan.parentClubId) })}
              </>
            )}
          </small>
        </dd>
        {contract && (
          <>
            <dt>{t('euroPanel.contract')}</dt>
            <dd>
              {t(`euroPanel.kinds.${contract.kind}`)}
              <br />
              <small>
                {t('pro.salary', { amount: formatMoney(contract.salary, 'EUR') })} ·{' '}
                {t('pro.yearsLeft', {
                  count: Math.max(1, euroYearsLeft(contract, state.clock.season)),
                })}
              </small>
            </dd>
          </>
        )}
        {europe.proSeasons > 0 && (
          <>
            <dt>{t('euroPanel.seasons')}</dt>
            <dd>{europe.proSeasons}</dd>
          </>
        )}
      </dl>
    </section>
  );
}
