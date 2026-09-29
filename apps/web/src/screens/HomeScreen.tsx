import { useTranslation } from 'react-i18next';
import type { SaveStatus } from '../useIronmanSave';

interface HomeScreenProps {
  status: Exclude<SaveStatus['kind'], 'ready'>;
  onNewCareer: () => void;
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

      {status === 'broken' && <p className="notice notice-error">{t('errors.saveCorrupted')}</p>}

      <div className="actions">
        {status === 'broken' ? (
          <button className="button" onClick={onAbandon}>
            {t('home.abandon')}
          </button>
        ) : (
          <button className="button" onClick={onNewCareer} disabled={status === 'loading'}>
            {t('home.newCareer')}
          </button>
        )}
      </div>
      <p className="notice">{t('home.ironmanNotice')}</p>
    </main>
  );
}
