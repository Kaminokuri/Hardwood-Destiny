import { BADGES, profileStats, type Profile } from '@hd/engine';
import { useTranslation } from 'react-i18next';
import type { SaveStatus } from '../useIronmanSave';

interface HomeScreenProps {
  status: Exclude<SaveStatus, { kind: 'ready' }>;
  profile: Profile;
  onNewCareer: () => void;
  /** Supprime une sauvegarde irrécupérable (sans confirmation : elle est déjà perdue). */
  onAbandon: () => void;
  onBadges: () => void;
  onGallery: () => void;
}

export function HomeScreen({
  status,
  profile,
  onNewCareer,
  onAbandon,
  onBadges,
  onGallery,
}: HomeScreenProps) {
  const { t } = useTranslation();
  const stats = profileStats(profile);

  return (
    <main className="home">
      <h1 className="logo">
        <span>Hardwood</span>
        <span className="logo-accent">Destiny</span>
      </h1>
      <p className="tagline">{t('app.tagline')}</p>

      {status.kind === 'broken' && (
        <p className="notice notice-error">
          {t(status.reason === 'obsolete' ? 'errors.saveObsolete' : 'errors.saveCorrupted')}
        </p>
      )}

      <div className="actions">
        {status.kind === 'broken' ? (
          <button className="button" onClick={onAbandon}>
            {t('home.abandon')}
          </button>
        ) : (
          <button className="button" onClick={onNewCareer} disabled={status.kind === 'loading'}>
            {t('home.newCareer')}
          </button>
        )}
      </div>
      <p className="home-stats">
        {stats.careers > 0
          ? t('home.stats', { ...stats, total: BADGES.length + 1 })
          : t('home.noStats')}
      </p>
      <div className="actions actions-row">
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
