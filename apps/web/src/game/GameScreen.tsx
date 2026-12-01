import {
  acknowledgeOutcome,
  choose,
  getTurnView,
  seasonStartDate,
  type GameState,
  type Profile,
} from '@hd/engine';
import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AcademicsPanel } from '../components/AcademicsPanel';
import { CareerStats } from '../components/CareerStats';
import { CollegePanel } from '../components/CollegePanel';
import { ProPanel } from '../components/ProPanel';
import { EuroPanel } from '../components/EuroPanel';
import { NcaaPanel } from '../components/NcaaPanel';
import { PalmaresPanel } from '../components/PalmaresPanel';
import { InternationalPanel } from '../components/InternationalPanel';
import { SponsorsPanel } from '../components/SponsorsPanel';
import { FinancesPanel } from '../components/FinancesPanel';
import { GrowthPreview } from '../components/GrowthPreview';
import { ProfileCard } from '../components/ProfileCard';
import { content } from '../content';
import { EndScreen } from './EndScreen';
import { OutcomeView } from './OutcomeView';
import { PlayerCard } from '../components/PlayerCard';
import { ScoutingView, isScouting } from './ScoutingView';
import { TurnView } from './TurnView';

interface GameScreenProps {
  state: GameState;
  profile: Profile;
  /** Recommencer après une carrière terminée (déjà enregistrée dans le profil). */
  onNewCareer: () => void;
  onBadges: () => void;
  /** Retour au menu d'accueil (la partie reste sauvegardée). */
  onHome: () => void;
  /** Sauvegarde puis affiche le nouvel état (Ironman). */
  commit: (state: GameState) => Promise<void>;
  onAbandon: () => void;
}

export function GameScreen({
  state,
  profile,
  commit,
  onAbandon,
  onNewCareer,
  onBadges,
  onHome,
}: GameScreenProps) {
  const { t } = useTranslation();
  const [tab, setTab] = useState<'play' | 'profile'>('play');
  // Évite qu'un double clic (ou clic + Entrée) joue deux fois le même tour.
  const busy = useRef(false);

  const run = useCallback(
    async (next: () => GameState) => {
      if (busy.current) return;
      busy.current = true;
      try {
        await commit(next());
      } finally {
        busy.current = false;
      }
    },
    [commit],
  );

  // Nouvel événement ou nouveau résultat : la page revient en haut, une fois le nouvel écran affiché.
  const screenKey = `${state.clock.turnNumber}-${state.lastOutcome ? 'outcome' : 'event'}`;
  useLayoutEffect(() => {
    window.scrollTo({ top: 0 });
  }, [screenKey]);

  const view = getTurnView(state, content);
  const outcome = state.lastOutcome;
  const outcomeEvent = outcome && content.events.find((e) => e.id === outcome.eventId);

  // Premier choix de la carrière : la dernière étape de la création, sans la barre de jeu.
  if (!outcome && tab === 'play' && isScouting(view)) {
    return (
      <ScoutingView
        state={state}
        view={view}
        onChoose={(optionId) => void run(() => choose(state, content, optionId))}
        onHome={onHome}
      />
    );
  }

  return (
    <main className="game game-layout">
      <nav className="game-nav">
          <button className="button button-ghost menu-button" onClick={onHome}>
            ← {t('modes.menu')}
          </button>
          <div className="tabs" role="tablist">
            {(['play', 'profile'] as const).map((id) => (
              <button
                key={id}
                role="tab"
                aria-selected={tab === id}
                className={tab === id ? 'is-selected' : ''}
                onClick={() => setTab(id)}
              >
                {t(`game.${id}`)}
              </button>
            ))}
          </div>
        </nav>
      <PlayerCard state={state} />
      <div className="game-main">
  
        {tab === 'profile' ? (
          <>
            <ProfileCard state={state} />
            <EuroPanel state={state} />
            <NcaaPanel state={state} />
            <ProPanel state={state} />
            <PalmaresPanel state={state} />
            <InternationalPanel state={state} />
            <SponsorsPanel state={state} />
            {state.college && <CollegePanel state={state} />}
            <AcademicsPanel state={state} />
            <FinancesPanel state={state} />
            <CareerStats state={state} />
            {import.meta.env.DEV && (
              <GrowthPreview
                player={state.player}
                today={state.clock.date ?? seasonStartDate(state.clock.season)}
              />
            )}
            <div className="actions">
              <button className="button button-ghost" onClick={onAbandon}>
                {t('home.abandon')}
              </button>
            </div>
          </>
        ) : outcome && outcomeEvent ? (
          <OutcomeView
            state={state}
            outcome={outcome}
            event={outcomeEvent}
            onContinue={() => void run(() => acknowledgeOutcome(state))}
          />
        ) : view.kind === 'event' ? (
          <TurnView
            key={view.number}
            state={state}
            view={view}
            onChoose={(optionId) => void run(() => choose(state, content, optionId))}
          />
        ) : state.phase === 'retired' || state.phase === 'overseas' ? (
          <EndScreen
            state={state}
            profile={profile}
            onNewCareer={onNewCareer}
            onBadges={onBadges}
          />
        ) : (
          <section className="turn">
            <h2 className="screen-title">{t('game.endTitle')}</h2>
            <p className="caption">{t('game.endText')}</p>
            <EuroPanel state={state} />
            <NcaaPanel state={state} />
            <ProPanel state={state} />
            {state.college && <CollegePanel state={state} />}
            <AcademicsPanel state={state} />
            <CareerStats state={state} />
          </section>
        )}

        <p className="notice seed">{t('career.seed', { seed: state.rng.seed })}</p>
      </div>
    </main>
  );
}
