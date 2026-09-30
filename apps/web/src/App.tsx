import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { GameScreen } from './game/GameScreen';
import { CreationScreen } from './screens/CreationScreen';
import { HomeScreen } from './screens/HomeScreen';
import { IndexedDbStorage } from './storage';
import { useIronmanSave } from './useIronmanSave';
import { APP_CODENAME, APP_VERSION } from './version';

export function App() {
  const { t } = useTranslation();
  const storage = useMemo(() => new IndexedDbStorage(), []);
  const { status, startCareer, abandonCareer, commit } = useIronmanSave(storage);
  const [creating, setCreating] = useState(false);

  const confirmAbandon = () => {
    if (window.confirm(t('home.abandonConfirm'))) void abandonCareer();
  };

  let screen;
  if (status.kind === 'ready') {
    screen = <GameScreen state={status.state} commit={commit} onAbandon={confirmAbandon} />;
  } else if (creating && status.kind === 'empty') {
    screen = (
      <CreationScreen
        onCancel={() => setCreating(false)}
        // L'assistant reste affiché jusqu'à ce que la carrière soit enregistrée.
        onConfirm={(setup, seed) => void startCareer(setup, seed).then(() => setCreating(false))}
      />
    );
  } else {
    screen = (
      <HomeScreen
        status={status}
        onNewCareer={() => setCreating(true)}
        onAbandon={() => void abandonCareer()}
      />
    );
  }

  return (
    <div className="app">
      <div className="stage">{screen}</div>
      <footer className="version">
        {t('app.version', { version: APP_VERSION, codename: APP_CODENAME })}
      </footer>
    </div>
  );
}
