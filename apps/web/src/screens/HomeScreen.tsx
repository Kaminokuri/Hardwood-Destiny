import { useTranslation } from 'react-i18next';
import type { SaveStatus } from '../useIronmanSave';

interface HomeScreenProps {
  status: Exclude<SaveStatus, { kind: 'ready' }>;
  onNewCareer: () => void;
  /** Supprime une sauvegarde irrécupérable (sans confirmation : elle est déjà perdue). */
  onAbandon: () => void;
}

export function HomeScreen({ status, onNewCareer, onAbandon }: HomeScreenProps) {
  const { t } = useTranslation();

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
      <p className="notice">{t('home.ironmanNotice')}</p>
    </main>
  );
}
