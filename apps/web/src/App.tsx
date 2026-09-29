import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { CareerScreen } from './screens/CareerScreen';
import { HomeScreen } from './screens/HomeScreen';
import { IndexedDbStorage } from './storage';
import { useIronmanSave } from './useIronmanSave';
import { APP_CODENAME, APP_VERSION } from './version';

export function App() {
  const { t } = useTranslation();
  const storage = useMemo(() => new IndexedDbStorage(), []);
  const { status, startCareer, abandonCareer } = useIronmanSave(storage);

  const confirmAbandon = () => {
    if (window.confirm(t('home.abandonConfirm'))) void abandonCareer();
  };

  return (
    <div className="app">
      <div className="stage">
        {status.kind === 'ready' ? (
          <CareerScreen state={status.state} onAbandon={confirmAbandon} />
        ) : (
          <HomeScreen
            status={status.kind}
            onNewCareer={() => void startCareer()}
            onAbandon={confirmAbandon}
          />
        )}
      </div>
      <footer className="version">
        {t('app.version', { version: APP_VERSION, codename: APP_CODENAME })}
      </footer>
    </div>
  );
}
