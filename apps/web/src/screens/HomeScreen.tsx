import { BADGES, profileStats, type DailyChallenge, type Profile } from '@hd/engine';
import { useTranslation } from 'react-i18next';
import { flagEmoji } from '../flags';
import type { SaveStatus } from '../useIronmanSave';

interface HomeScreenProps {
  careerStatus: SaveStatus;
  dailyStatus: SaveStatus;
  profile: Profile;
  challenge: DailyChallenge;
  /** Commencer ou reprendre la carrière. */
  onCareer: () => void;
  /** Lancer une nouvelle carrière (avec confirmation si une partie est en cours). */
  onNewCareer: () => void;
  /** Supprime une sauvegarde irrécupérable (sans confirmation : elle est déjà perdue). */
  onAbandonBroken: () => void;
  onDaily: () => void;
  onBadges: () => void;
  onGallery: () => void;
  onQuests: () => void;
  onShop: () => void;
}

const stars = (n: number) => '★'.repeat(n) + '☆'.repeat(3 - n);

/** Menu d'accueil : un mode de jeu par carte, puis le profil (badges, galerie). */
export function HomeScreen({
  careerStatus,
  dailyStatus,
  profile,
  challenge,
  onCareer,
  onNewCareer,
  onAbandonBroken,
  onDaily,
  onBadges,
  onGallery,
  onQuests,
  onShop,
}: HomeScreenProps) {
  const { t } = useTranslation();
  const stats = profileStats(profile);
  const result = profile.daily[challenge.challenge.date];
  const ongoing = careerStatus.kind === 'ready' ? careerStatus.state : undefined;
  const dailyOngoing = dailyStatus.kind === 'ready';
  const { setup } = challenge;

  return (
    <main className="home home-menu">
      <h1 className="logo">
        <span>Hardwood</span>
        <span className="logo-accent">Destiny</span>
      </h1>
      <p className="home-stats">
        {stats.careers > 0
          ? t('home.stats', { ...stats, total: BADGES.length + 1 })
          : t('home.noStats')}
      </p>

      <div className="mode-grid">
        <article className="mode-card mode-career">
          <span className="mode-label">{t('modes.career.label')}</span>
          <span className="mode-art" aria-hidden>
            🏀
          </span>
          <p>{t('modes.career.pitch')}</p>
          {careerStatus.kind === 'broken' ? (
            <>
              <p className="notice notice-error">
                {t(
                  careerStatus.reason === 'obsolete'
                    ? 'errors.saveObsolete'
                    : 'errors.saveCorrupted',
                )}
              </p>
              <button className="button" onClick={onAbandonBroken}>
                {t('home.abandon')}
              </button>
            </>
          ) : (
            <button
              className="button"
              onClick={onCareer}
              disabled={careerStatus.kind === 'loading'}
            >
              {ongoing
                ? t('modes.career.continue', {
                    name: `${ongoing.player.identity.firstName} ${ongoing.player.identity.lastName}`,
                  })
                : t('modes.career.start')}
            </button>
          )}
          {ongoing && (
            <button className="button button-ghost mode-secondary" onClick={onNewCareer}>
              {t('home.newCareer')}
            </button>
          )}
        </article>

        <article className="mode-card mode-daily">
          <span className="mode-label">{t('modes.daily.label')}</span>
          <div className="mode-chips">
            <span title={t(`geo:countries.${setup.nationality}`)}>
              {flagEmoji(setup.nationality)}
            </span>
            <span>{t(`positions.${setup.position}.short`)}</span>
            <span>{t(`backgrounds.${setup.background}.label`)}</span>
            <span>{t(`lifestyles.${setup.lifestyle}.label`)}</span>
          </div>
          <div className="mode-objective">
            <small>{t('modes.daily.objective')}</small>
            <strong>{t(`modes.daily.kinds.${challenge.challenge.objective}`)}</strong>
            <div className="mode-tiers">
              {challenge.tiers.map((tier, i) => (
                <span key={tier}>
                  {'★'.repeat(i + 1)} {tier}
                </span>
              ))}
            </div>
          </div>
          <p>
            {result
              ? t('modes.daily.done', { stars: stars(result.stars), value: result.value })
              : dailyOngoing
                ? t('modes.daily.ongoing')
                : t('modes.daily.notTried')}
          </p>
          <button className="button" onClick={onDaily} disabled={!!result && !dailyOngoing}>
            {result && !dailyOngoing
              ? t('modes.daily.tomorrow')
              : dailyOngoing
                ? t('modes.daily.continue')
                : t('modes.daily.play')}
          </button>
        </article>
      </div>

      <div className="actions actions-row">
        <button className="button button-ghost" onClick={onQuests}>
          🔥 {t('home.quests', { streak: profile.streak.current })}
        </button>
        <button className="button button-ghost" onClick={onShop}>
          🪙 {t('home.shop', { tokens: profile.tokens })}
        </button>
        <button className="button button-ghost" onClick={onBadges}>
          🏅 {t('home.badges')}
        </button>
        <button className="button button-ghost" onClick={onGallery}>
          🖼️ {t('home.gallery')}
        </button>
      </div>
      <p className="notice">{t('home.ironmanNotice')}</p>
    </main>
  );
}
