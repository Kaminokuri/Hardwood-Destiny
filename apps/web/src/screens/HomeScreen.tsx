import { BADGES, profileStats, type Profile } from '@hd/engine';
import { useTranslation } from 'react-i18next';
import type { SaveStatus } from '../save/useIronmanSave';
import { HomeHeader } from '../components/HomeHeader';

interface HomeScreenProps {
  careerStatus: SaveStatus;
  profile: Profile;
  /** Commencer ou reprendre la carrière. */
  onCareer: () => void;
  /** Lancer une nouvelle carrière (avec confirmation si une partie est en cours). */
  onNewCareer: () => void;
  /** Supprime une sauvegarde irrécupérable (sans confirmation : elle est déjà perdue). */
  onAbandonBroken: () => void;
  onBadges: () => void;
  onGallery: () => void;
  onQuests: () => void;
  onShop: () => void;
}

/** Menu d'accueil : la barre du haut (langue, profil), puis la carrière joueur. */
export function HomeScreen({
  careerStatus,
  profile,
  onCareer,
  onNewCareer,
  onAbandonBroken,
  onBadges,
  onGallery,
  onQuests,
  onShop,
}: HomeScreenProps) {
  const { t } = useTranslation();
  const stats = profileStats(profile);
  const ongoing = careerStatus.kind === 'ready' ? careerStatus.state : undefined;

  return (
    <main className="home home-menu">
      <HomeHeader
        entries={[
          { id: 'gallery', label: t('home.gallery'), onClick: onGallery },
          { id: 'badges', label: t('home.badges'), onClick: onBadges },
          {
            id: 'quests',
            label: t('header.quests'),
            detail: t('header.streak', { count: profile.streak.current }),
            onClick: onQuests,
          },
          {
            id: 'shop',
            label: t('header.shop'),
            detail: t('header.tokens', { count: profile.tokens }),
            onClick: onShop,
          },
        ]}
      />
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
      </div>

      <p className="notice">{t('home.ironmanNotice')}</p>
    </main>
  );
}
