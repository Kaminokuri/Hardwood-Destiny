import { teamDisplayName } from '@hd/data';
import type { GameState } from '@hd/engine';
import { useTranslation } from 'react-i18next';
import { formatMoney } from '../money';
import { DraftResultLine } from '../game/DraftResultLine';

/** Draft, contrat et équipe : la carrière professionnelle dans le profil. */
export function ProPanel({ state }: { state: GameState }) {
  const { t } = useTranslation();
  const { pro } = state;
  if (!pro.draft && !pro.undrafted && !pro.contract) return null;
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
              {t(`pro.kinds.${pro.contract.kind}`)} · {teamDisplayName(pro.contract.teamId)}
              <br />
              <small>
                {t('pro.salary', { amount: formatMoney(pro.contract.salary) })} ·{' '}
                {t('pro.years', { count: pro.contract.years })} ·{' '}
                {pro.contract.guaranteed ? t('pro.guaranteed') : t('pro.notGuaranteed')}
              </small>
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
