import { profileStats, type Profile } from '@hd/engine';
import { useTranslation } from 'react-i18next';

/** Galerie des carrières terminées, de la plus récente à la plus ancienne. */
export function GalleryScreen({ profile, onBack }: { profile: Profile; onBack: () => void }) {
  const { t } = useTranslation();
  const { record } = profileStats(profile);
  const careers = [...profile.careers].reverse();
  return (
    <main className="badges-screen">
      <button className="button button-ghost back-button" onClick={onBack}>
        ← {t('home.back')}
      </button>
      <h2 className="screen-title">{t('gallery.title')}</h2>
      {careers.length === 0 ? (
        <p className="caption">{t('gallery.empty')}</p>
      ) : (
        <ul className="gallery">
          {careers.map((c) => (
            <li
              key={c.id}
              className={`panel gallery-card ${c.points === record ? 'is-record' : ''}`}
            >
              <div>
                <strong>
                  {c.firstName} {c.lastName}
                </strong>
                <small>
                  {t(`positions.${c.position}.short`)} · {c.years}
                </small>
              </div>
              <div className="gallery-legacy">
                {t(`end.legacy.${c.legacy}`)} · {t('gallery.nbaSeasons', { count: c.nbaSeasons })}
              </div>
              <div className="gallery-points">
                {c.points === record && `${t('gallery.record')} · `}
                {t('gallery.points', { points: c.points })}
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
