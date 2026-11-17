import {
  buyItem,
  dailyChallenge,
  isCareerOver,
  rerollQuest,
  togglePerk,
  touchStreak,
  wearJersey,
  type GameState,
  type PerkId,
  type PlayerSetup,
} from '@hd/engine';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ConfirmDialog } from './components/ConfirmDialog';
import { GameScreen } from './game/GameScreen';
import { BadgesScreen } from './screens/BadgesScreen';
import { CreationScreen } from './screens/CreationScreen';
import { GalleryScreen } from './screens/GalleryScreen';
import { HomeScreen } from './screens/HomeScreen';
import { QuestsScreen } from './screens/QuestsScreen';
import { ShopScreen } from './screens/ShopScreen';
import { JerseyContext } from './theme/JerseyContext';
import { CAST_COLORS, JERSEY_COLORS } from './theme/cast';
import { IndexedDbStorage } from './save/storage';
import {
  loadPendingDuel,
  readDuelFromLocation,
  savePendingDuel,
  type DuelInvite,
} from './share/duelLink';
import { useIronmanSave } from './save/useIronmanSave';
import { useProfile } from './save/useProfile';
import { APP_CODENAME, APP_VERSION } from './version';

type Page =
  'home' | 'career' | 'create' | 'daily' | 'duel' | 'badges' | 'gallery' | 'quests' | 'shop';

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
  const duel = useIronmanSave(storage, 'duel');
  // Défi reçu par un lien (« ?defi=… »), ou gardé d'une visite précédente.
  const [duelLink] = useState(() => readDuelFromLocation());
  const [invite, setInvite] = useState<DuelInvite | undefined>(() =>
    duelLink && duelLink !== 'invalid' ? duelLink : loadPendingDuel(),
  );
  useEffect(() => savePendingDuel(invite), [invite]);
  const { profile, record, remember, update } = useProfile(storage);
  const [page, setPage] = useState<Page>('home');
  /** Confirmation en attente avant une action irréversible. */
  const [dialog, setDialog] = useState<
    'overwrite' | 'abandonCareer' | 'abandonDaily' | 'abandonDuel' | 'overwriteDuel' | null
  >(null);
  const today = useMemo(() => localDate(), []);
  const challenge = useMemo(() => dailyChallenge(today), [today]);

  // Une partie terminée entre au profil (points, galerie, badges, ou résultat du défi).
  const commitCareer = useCallback(
    async (state: GameState) => {
      await career.commit(state);
      await update((p) => touchStreak(p, today).profile);
      if (isCareerOver(state)) await record(state);
    },
    [career, record, update, today],
  );
  const commitDaily = useCallback(
    async (state: GameState) => {
      await daily.commit(state);
      await update((p) => touchStreak(p, today).profile);
      if (isCareerOver(state)) await record(state);
    },
    [daily, record, update, today],
  );
  const commitDuel = useCallback(
    async (state: GameState) => {
      await duel.commit(state);
      await update((p) => touchStreak(p, today).profile);
      if (isCareerOver(state)) await record(state);
    },
    [duel, record, update, today],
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

  const ongoingDuel =
    duel.status.kind === 'ready' && !isCareerOver(duel.status.state)
      ? duel.status.state
      : undefined;
  /** Lance le défi reçu (dans son propre emplacement : la carrière en cours n'est pas touchée). */
  const startDuel = async (next: DuelInvite) => {
    await duel.startCareer(next.setup, next.seed, { duel: next.duel });
    setInvite(undefined);
    setPage('duel');
  };
  const onDuel = () => {
    if (!invite) return setPage('duel');
    if (ongoingDuel) return setDialog('overwriteDuel');
    void startDuel(invite);
  };

  /**
   * Lance une nouvelle carrière (et écrase l'ancienne, mode Ironman). Les événements de la carrière
   * écrasée rejoignent la mémoire du profil, qui guide l'anti-répétition de la nouvelle.
   */
  const startNewCareer = async (setup: PlayerSetup, seed: string) => {
    let memory = profile;
    if (career.status.kind === 'ready') memory = await remember(career.status.state);
    await career.startCareer(setup, seed, {
      familiarity: memory.eventMemory,
      perks: memory.equippedPerks as PerkId[],
    });
    setPage('career');
  };
  const ongoingCareer =
    career.status.kind === 'ready' && !isCareerOver(career.status.state)
      ? career.status.state
      : undefined;
  // Nouvelle carrière : si une partie est en cours, on confirme ; elle ne sera écrasée qu'au lancement.
  const newCareer = () => (ongoingCareer ? setDialog('overwrite') : setPage('create'));

  let screen;
  if (page === 'quests') {
    screen = (
      <QuestsScreen
        profile={profile}
        today={today}
        onReroll={(slot) => void update((p) => rerollQuest(p, today, slot))}
        onBack={home}
      />
    );
  } else if (page === 'shop') {
    screen = (
      <ShopScreen
        profile={profile}
        onBuy={(item) => void update((p) => buyItem(p, item))}
        onTogglePerk={(perk) => void update((p) => togglePerk(p, perk))}
        onWear={(jersey) => void update((p) => wearJersey(p, jersey))}
        onBack={home}
      />
    );
  } else if (page === 'badges') {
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
  } else if (page === 'duel' && duel.status.kind === 'ready') {
    screen = (
      <GameScreen
        state={duel.status.state}
        profile={profile}
        commit={commitDuel}
        onAbandon={() => setDialog('abandonDuel')}
        onNewCareer={() => void duel.abandonCareer().then(home)}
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
        duelInvite={invite}
        duelInvalid={duelLink === 'invalid'}
        ongoingDuel={ongoingDuel}
        onDuel={onDuel}
        onDismissDuel={() => setInvite(undefined)}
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
        onQuests={() => setPage('quests')}
        onShop={() => setPage('shop')}
      />
    );
  }

  const named = dialog === 'overwriteDuel' ? ongoingDuel : ongoingCareer;
  const dialogName = named
    ? `${named.player.identity.firstName} ${named.player.identity.lastName}`
    : '';

  return (
    <JerseyContext.Provider
      value={(profile.jersey && JERSEY_COLORS[profile.jersey]) || CAST_COLORS.player}
    >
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
              else if (action === 'overwriteDuel' && invite) void startDuel(invite);
              else if (action === 'abandonDuel') void duel.abandonCareer().then(home);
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
    </JerseyContext.Provider>
  );
}
