import { names } from '@hd/data';
import { nilIncome, revenueShare, type GameState } from '@hd/engine';
import { useTranslation } from 'react-i18next';
import { useCollegeName } from '../hooks/useCollegeName';
import { useDraftProjection } from '../hooks/useDraft';
import { formatMoney } from '../lib/money';
import { ProfileBars } from './ProfileBars';

const MAX_SEASONS = 4;

/** Université, éligibilité, redshirt, projection draft et revenus NIL (phase NCAA). */
export function CollegePanel({ state }: { state: GameState }) {
  const { t } = useTranslation();
  const collegeName = useCollegeName();
  const projection = useDraftProjection(state);
  const { college, ncaa } = state;
  if (!college) return null;
  const monthly = nilIncome(state) + revenueShare(state);

  return (
    <section className="panel academics">
      <h3 className="panel-subtitle">{t('ncaa.panelTitle')}</h3>
      <div className="academics-school">
        <strong>{collegeName(college.teamId)}</strong>
        <span className="notice">
          {t(`colleges.tiers.${college.tier}`)}
          {college.conferenceId ? ` · ${names.conferences[college.conferenceId] ?? ''}` : ''}
        </span>
        <ProfileBars profile={college.profile} />
      </div>
      <dl className="profile-facts">
        <dt>{t('ncaa.eligibility')}</dt>
        <dd>
          {t('ncaa.seasonsLeft', { count: Math.max(0, MAX_SEASONS - ncaa.seasonsPlayed) })}
          {state.flags.includes('redshirt_year')
            ? ` · ${t('ncaa.redshirt')}`
            : ncaa.redshirtUsed
              ? ` · ${t('ncaa.redshirtUsed')}`
              : ''}
        </dd>
        <dt>{t('ncaa.draft')}</dt>
        <dd className={projection === 'lottery' || projection === 'first_round' ? 'committed' : ''}>
          {t(`draft.short.${projection}`)}
        </dd>
        <dt>{t('ncaa.nil')}</dt>
        <dd>{t('ncaa.perMonth', { amount: formatMoney(monthly) })}</dd>
      </dl>
    </section>
  );
}
