import { dailyChallenge, isCareerOver, type GameState, type PlayerSetup } from '@hd/engine';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ConfirmDialog } from './components/ConfirmDialog';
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
  const { profile, record, remember } = useProfile(storage);
  const [page, setPage] = useState<Page>('home');
  /** Confirmation en attente avant une action irréversible. */
  const [dialog, setDialog] = useState<'overwrite' | 'abandonCareer' | 'abandonDaily' | null>(null);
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

  /**
   * Lance une nouvelle carrière (et écrase l'ancienne, mode Ironman). Les événements de la carrière
   * écrasée rejoignent la mémoire du profil, qui guide l'anti-répétition de la nouvelle.
   */
  const startNewCareer = async (setup: PlayerSetup, seed: string) => {
    let memory = profile;
    if (career.status.kind === 'ready') memory = await remember(career.status.state);
    await career.startCareer(setup, seed, { familiarity: memory.eventMemory });
    setPage('career');
  };
  const ongoingCareer =
    career.status.kind === 'ready' && !isCareerOver(career.status.state)
      ? career.status.state
      : undefined;
  // Nouvelle carrière : si une partie est en cours, on confirme ; elle ne sera écrasée qu'au lancement.
  const newCareer = () => (ongoingCareer ? setDialog('overwrite') : setPage('create'));

  let screen;
  if (page === 'badges') {
    screen = <BadgesScreen profile={profile} onBack={home} />;
  } else if (page === 'gallery') {
    screen = <GalleryScreen profile={profile} onBack={home} />;
  } else if (
    page === 'create' &&
    (career.status.kind === 'empty' || career.status.kind === 'ready')
  ) {
    screen = (
      <CreationScreen
        onCancel={home}
        // L'assistant reste affiché jusqu'à ce que la carrière soit enregistrée.
        onConfirm={(setup, seed) => void startNewCareer(setup, seed)}
      />
    );
  } else if (page === 'career' && career.status.kind === 'ready') {
    screen = (
      <GameScreen
        state={career.status.state}
        profile={profile}
        commit={commitCareer}
        onAbandon={() => setDialog('abandonCareer')}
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
        onAbandon={() => setDialog('abandonDaily')}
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
        onNewCareer={newCareer}
        onAbandonBroken={() => void career.abandonCareer()}
        onDaily={() => {
          if (daily.status.kind === 'ready') setPage('daily');
          else {
            void daily
              .startCareer(challenge.setup, challenge.seed, { challenge: challenge.challenge })
              .then(() => setPage('daily'));
          }
        }}
        onBadges={() => setPage('badges')}
        onGallery={() => setPage('gallery')}
      />
    );
  }

  const dialogName = ongoingCareer
    ? `${ongoingCareer.player.identity.firstName} ${ongoingCareer.player.identity.lastName}`
    : '';

  return (
    <div className="app">
      <div className="stage">{screen}</div>
      {dialog && (
        <ConfirmDialog
          title={t(`dialogs.${dialog}.title`)}
          message={t(`dialogs.${dialog}.message`, { name: dialogName })}
          confirmLabel={t(`dialogs.${dialog}.confirm`)}
          cancelLabel={t('dialogs.cancel')}
          onCancel={() => setDialog(null)}
          onConfirm={() => {
            const action = dialog;
            setDialog(null);
            if (action === 'overwrite') setPage('create');
            else if (action === 'abandonCareer') {
              const state = career.status.kind === 'ready' ? career.status.state : undefined;
              void (state ? remember(state) : Promise.resolve())
                .then(() => career.abandonCareer())
                .then(home);
            } else void daily.abandonCareer().then(home);
          }}
        />
      )}
      <footer className="version">
        {t('app.version', { version: APP_VERSION, codename: APP_CODENAME })}
      </footer>
    </div>
  );
}
