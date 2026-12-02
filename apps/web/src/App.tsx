import {
  buyItem,
  deleteCareer,
  pinCareer,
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
import { LegendsScreen } from './screens/LegendsScreen';
import { HomeScreen } from './screens/HomeScreen';
import { QuestsScreen } from './screens/QuestsScreen';
import { ShopScreen } from './screens/ShopScreen';
import { IndexedDbStorage } from './save/storage';
import { useIronmanSave } from './save/useIronmanSave';
import { useProfile } from './save/useProfile';
import { APP_AUTHOR, APP_CODENAME, APP_VERSION } from './version';

type Page = 'home' | 'career' | 'create' | 'badges' | 'gallery' | 'quests' | 'shop';

/** Date locale du joueur (AAAA-MM-JJ) : les quêtes du jour et la série changent à minuit. */
function localDate(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function App() {
  const { t } = useTranslation();
  const storage = useMemo(() => new IndexedDbStorage(), []);
  const career = useIronmanSave(storage);
  const { profile, record, remember, update } = useProfile(storage);
  const [page, setPage] = useState<Page>('home');
  /** Confirmation en attente avant une action irréversible. */
  const [dialog, setDialog] = useState<'overwrite' | 'abandonCareer' | null>(null);
  const today = useMemo(() => localDate(), []);

  // Une carrière terminée entre au profil (points, vestiaire des légendes, badges).
  const commitCareer = useCallback(
    async (state: GameState) => {
      await career.commit(state);
      await update((p) => touchStreak(p, today).profile);
      if (isCareerOver(state)) await record(state);
    },
    [career, record, update, today],
  );
  useEffect(() => {
    if (career.status.kind === 'ready' && isCareerOver(career.status.state)) {
      void record(career.status.state);
    }
  }, [career.status, record]);
  const home = () => setPage('home');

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
    screen = (
      <LegendsScreen
        profile={profile}
        onBack={home}
        onPin={(id, pinned) => void update((p) => pinCareer(p, id, pinned))}
        onDelete={(id) => void update((p) => deleteCareer(p, id))}
      />
    );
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
  } else {
    screen = (
      <HomeScreen
        careerStatus={career.status}
        profile={profile}
        onCareer={() => setPage(career.status.kind === 'ready' ? 'career' : 'create')}
        onNewCareer={newCareer}
        onAbandonBroken={() => void career.abandonCareer()}
        onBadges={() => setPage('badges')}
        onGallery={() => setPage('gallery')}
        onQuests={() => setPage('quests')}
        onShop={() => setPage('shop')}
      />
    );
  }

  const named = ongoingCareer;
  const dialogName = named
    ? `${named.player.identity.firstName} ${named.player.identity.lastName}`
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
            else {
              const state = career.status.kind === 'ready' ? career.status.state : undefined;
              void (state ? remember(state) : Promise.resolve())
                .then(() => career.abandonCareer())
                .then(home);
            }
          }}
        />
      )}
      <footer className="site-footer">
        <p className="site-footer-line">
          <strong>HARDWOOD DESTINY</strong>
          <span aria-hidden="true">·</span>
          <span>{t('footer.tagline')}</span>
          <span aria-hidden="true">·</span>
          <span>{t('footer.credit', { author: APP_AUTHOR })}</span>
        </p>
        <p className="site-footer-version">
          {t('app.version', { version: APP_VERSION, codename: APP_CODENAME })}
        </p>
        {/* Inspiration assumée (2.14) : le déroulé de carrière s'inspire de Destiny Eleven. */}
        <p className="site-footer-inspired">
          {t('footer.inspiredBefore')}{' '}
          <a href="https://destinyeleven.com" target="_blank" rel="noopener noreferrer">
            Destiny Eleven
          </a>
          {t('footer.inspiredAfter')}
        </p>
      </footer>
    </div>
  );
}
