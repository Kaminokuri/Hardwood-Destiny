import { isCareerOver, type GameState } from '@hd/engine';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { GameScreen } from './game/GameScreen';
import { BadgesScreen } from './screens/BadgesScreen';
import { CreationScreen } from './screens/CreationScreen';
import { GalleryScreen } from './screens/GalleryScreen';
import { HomeScreen } from './screens/HomeScreen';
import { IndexedDbStorage } from './storage';
import { useIronmanSave } from './useIronmanSave';
import { useProfile } from './useProfile';
import { APP_CODENAME, APP_VERSION } from './version';

type Page = 'game' | 'badges' | 'gallery';

export function App() {
  const { t } = useTranslation();
  const storage = useMemo(() => new IndexedDbStorage(), []);
  const { status, startCareer, abandonCareer, commit } = useIronmanSave(storage);
  const { profile, record } = useProfile(storage);
  const [creating, setCreating] = useState(false);
  const [page, setPage] = useState<Page>('game');

  // Une carrière terminée entre au profil (points, galerie, badges) dès qu'elle s'achève.
  const commitAndRecord = useCallback(
    async (state: GameState) => {
      await commit(state);
      if (isCareerOver(state)) await record(state);
    },
    [commit, record],
  );
  useEffect(() => {
    if (status.kind === 'ready' && isCareerOver(status.state)) void record(status.state);
  }, [status, record]);

  const confirmAbandon = () => {
    if (window.confirm(t('home.abandonConfirm'))) void abandonCareer();
  };
  const back = () => setPage('game');

  let screen;
  if (page === 'badges') {
    screen = <BadgesScreen profile={profile} onBack={back} />;
  } else if (page === 'gallery') {
    screen = <GalleryScreen profile={profile} onBack={back} />;
  } else if (status.kind === 'ready') {
    screen = (
      <GameScreen
        state={status.state}
        profile={profile}
        commit={commitAndRecord}
        onAbandon={confirmAbandon}
        // Carrière terminée et déjà enregistrée : on peut recommencer sans confirmation.
        onNewCareer={() => void abandonCareer()}
        onBadges={() => setPage('badges')}
      />
    );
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
        profile={profile}
        onNewCareer={() => setCreating(true)}
        onAbandon={() => void abandonCareer()}
        onBadges={() => setPage('badges')}
        onGallery={() => setPage('gallery')}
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
