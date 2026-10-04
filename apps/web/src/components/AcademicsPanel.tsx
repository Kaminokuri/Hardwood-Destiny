import { TIERS, coreGpa, type GameState } from '@hd/engine';
import { useTranslation } from 'react-i18next';
import { useSchoolName } from '../game/useSchoolName';
import { ProfileBars } from './ProfileBars';
import { Stars } from './Stars';

const gpaFormat = new Intl.NumberFormat('fr-FR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Lycée, scolarité et recrutement, dans le profil. */
export function AcademicsPanel({ state }: { state: GameState }) {
  const { t } = useTranslation();
  const schoolName = useSchoolName(state);
  const { academics, recruiting, school } = state;
  // Recrutement universitaire américain : seulement pour qui passe par le lycée aux États-Unis.
  const recruited =
    state.player.identity.nationality === 'US' ||
    state.phase === 'high_school' ||
    recruiting.stars > 0;
  const offersByTier = TIERS.map((tier) => ({
    tier,
    count: recruiting.offers.filter((o) => o.tier === tier).length,
  })).filter((o) => o.count > 0);

  return (
    <section className="panel academics">
      <h3 className="panel-subtitle">{t('academicsPanel.title')}</h3>
      {school && state.phase === 'high_school' && (
        <div className="academics-school">
          <strong>{schoolName(school)}</strong>
          <span className="notice">{t(`schools.types.${school.type}`)}</span>
          <ProfileBars profile={school.profile} />
        </div>
      )}
      <dl className="profile-facts">
        <dt>{t('academicsPanel.gpa')}</dt>
        <dd className={academics.gpa < 2 ? 'is-danger' : academics.gpa < 2.3 ? 'is-warning' : ''}>
          {gpaFormat.format(academics.gpa)}
          {academics.yearGpas.length > 0 && (
            <small>
              {' '}
              · {t('academicsPanel.core', { gpa: gpaFormat.format(coreGpa(academics)) })}
            </small>
          )}
        </dd>
        <dt>{t('academicsPanel.focus')}</dt>
        <dd>{t(`focus.${academics.focus}`)}</dd>
        {academics.eligibility && (
          <>
            <dt>NCAA</dt>
            <dd>{t(`eligibility.${academics.eligibility}`)}</dd>
          </>
        )}
        {recruited && (
          <>
            <dt>{t('recruiting.offers')}</dt>
            <dd>
              <Stars count={recruiting.stars} />{' '}
              {offersByTier.length === 0
                ? t('recruiting.noOffers')
                : offersByTier.map((o) => `${t(`tiers.short.${o.tier}`)} ×${o.count}`).join(' · ')}
            </dd>
          </>
        )}
        {recruiting.committed && (
          <>
            <dt />
            <dd className="committed">
              {t('recruiting.committed', { target: t(`tiers.${recruiting.committed}`) })}
            </dd>
          </>
        )}
      </dl>
    </section>
  );
}
