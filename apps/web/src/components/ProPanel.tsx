import { teamDisplayName } from '@hd/data';
import { AWARDS, careerAwards, contractYearsLeft, type GameState } from '@hd/engine';
import { useTranslation } from 'react-i18next';
import { formatMoney } from '../lib/money';
import { TeamLogo } from './TeamLogo';
import { DraftResultLine } from '../game/DraftResultLine';

/** Draft, contrat et équipe : la carrière professionnelle dans le profil. */
export function ProPanel({ state }: { state: GameState }) {
  const { t } = useTranslation();
  const { pro } = state;
  if (!pro.draft && !pro.undrafted && !pro.contract) return null;
  const awards = careerAwards(state.career.seasons);
  const palmares = AWARDS.filter((a) => awards[a] > 0);
  const active = state.phase === 'nba' || state.phase === 'g_league';
  const yearsLeft = pro.contract ? contractYearsLeft(pro.contract, state.clock.season) : 0;
  return (
    <section className="panel academics">
      <h3 className="panel-subtitle">{t('pro.panelTitle')}</h3>
      <dl className="profile-facts">
        <dt>Draft</dt>
        <dd>
          <DraftResultLine draft={pro.draft ?? { undrafted: true }} />
        </dd>
        {pro.contract && (
          <>
            <dt>{t('pro.contract')}</dt>
            <dd>
              <span className="logo-inline">
                <TeamLogo id={pro.contract.teamId} size="sm" />
                {t(`pro.kinds.${pro.contract.kind}`)} · {teamDisplayName(pro.contract.teamId)}
              </span>
              <br />
              <small>
                {t('pro.salary', { amount: formatMoney(pro.contract.salary) })} ·{' '}
                {t('pro.years', { count: pro.contract.years })} ·{' '}
                {pro.contract.guaranteed ? t('pro.guaranteed') : t('pro.notGuaranteed')}
                {active && yearsLeft > 0 && (
                  <>
                    <br />
                    {t('pro.yearsLeft', { count: yearsLeft })}
                  </>
                )}
              </small>
            </dd>
          </>
        )}
        {pro.injury && pro.injury.gamesLeft > 0 && active && (
          <>
            <dt>{t('pro.injuryLabel')}</dt>
            <dd>{t('pro.injured', { count: pro.injury.gamesLeft })}</dd>
          </>
        )}
        {palmares.length > 0 && (
          <>
            <dt>{t('pro.awardsTitle')}</dt>
            <dd>
              {palmares
                .map((a) =>
                  awards[a] > 1 ? `${awards[a]}× ${t(`awards.${a}`)}` : t(`awards.${a}`),
                )
                .join(' · ')}
            </dd>
          </>
        )}
        {pro.gLeagueTeamId && state.phase === 'g_league' && (
          <>
            <dt>{t('pro.gLeagueTeam')}</dt>
            <dd>
              {teamDisplayName(pro.gLeagueTeamId)}
              {pro.callUps > 0 && (
                <>
                  <br />
                  <small>{t('pro.callUps', { count: pro.callUps })}</small>
                </>
              )}
            </dd>
          </>
        )}
      </dl>
    </section>
  );
}
