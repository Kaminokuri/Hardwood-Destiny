import { dailyChallenge, isCareerOver, type GameState } from '@hd/engine';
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

type Page = 'home' | 'career' | 'create' | 'daily' | 'badges' | 'gallery';

/** Date locale du joueur (AAAA-MM-JJ) : le Défi du jour change à minuit. */
function localDate(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function App() {
  const { t } = useTranslation();
  const storage = useMemo(() => new IndexedDbStorage(), []);
  const career = useIronmanSave(storage);
  const daily = useIronmanSave(storage, 'daily');
  const { profile, record } = useProfile(storage);
  const [page, setPage] = useState<Page>('home');
  const today = useMemo(() => localDate(), []);
  const challenge = useMemo(() => dailyChallenge(today), [today]);

  // Une partie terminée entre au profil (points, galerie, badges, ou résultat du défi).
  const commitCareer = useCallback(
    async (state: GameState) => {
      await career.commit(state);
      if (isCareerOver(state)) await record(state);
    },
    [career, record],
  );
  const commitDaily = useCallback(
    async (state: GameState) => {
      await daily.commit(state);
      if (isCareerOver(state)) await record(state);
    },
    [daily, record],
  );
  useEffect(() => {
    if (career.status.kind === 'ready' && isCareerOver(career.status.state)) {
      void record(career.status.state);
    }
  }, [career.status, record]);
  // Un défi d'un autre jour n'a plus cours.
  useEffect(() => {
    if (daily.status.kind !== 'ready') return;
    const state = daily.status.state;
    if (state.meta.challenge?.date !== today) void daily.abandonCareer();
    else if (isCareerOver(state)) void record(state);
  }, [daily, today, record]);

  const home = () => setPage('home');
  const confirmAbandon = (abandon: () => Promise<void>) => () => {
    if (window.confirm(t('home.abandonConfirm'))) void abandon().then(home);
  };

  let screen;
  if (page === 'badges') {
    screen = <BadgesScreen profile={profile} onBack={home} />;
  } else if (page === 'gallery') {
    screen = <GalleryScreen profile={profile} onBack={home} />;
  } else if (page === 'create' && career.status.kind === 'empty') {
    screen = (
      <CreationScreen
        onCancel={home}
        // L'assistant reste affiché jusqu'à ce que la carrière soit enregistrée.
        onConfirm={(setup, seed) =>
          void career.startCareer(setup, seed).then(() => setPage('career'))
        }
      />
    );
  } else if (page === 'career' && career.status.kind === 'ready') {
    screen = (
      <GameScreen
        state={career.status.state}
        profile={profile}
        commit={commitCareer}
        onAbandon={confirmAbandon(career.abandonCareer)}
        // Carrière terminée et déjà enregistrée : on peut recommencer sans confirmation.
        onNewCareer={() => void career.abandonCareer().then(home)}
        onBadges={() => setPage('badges')}
        onHome={home}
      />
    );
  } else if (page === 'daily' && daily.status.kind === 'ready') {
    screen = (
      <GameScreen
        state={daily.status.state}
        profile={profile}
        commit={commitDaily}
        onAbandon={confirmAbandon(daily.abandonCareer)}
        onNewCareer={() => void daily.abandonCareer().then(home)}
        onBadges={() => setPage('badges')}
        onHome={home}
      />
    );
  } else {
    screen = (
      <HomeScreen
        careerStatus={career.status}
        dailyStatus={daily.status}
        profile={profile}
        challenge={challenge}
        onCareer={() => setPage(career.status.kind === 'ready' ? 'career' : 'create')}
        onAbandonBroken={() => void career.abandonCareer()}
        onDaily={() => {
          if (daily.status.kind === 'ready') setPage('daily');
          else {
            void daily
              .startCareer(challenge.setup, challenge.seed, challenge.challenge)
              .then(() => setPage('daily'));
          }
        }}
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
