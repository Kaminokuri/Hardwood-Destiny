import { seasonStartDate, type GameState } from '@hd/engine';
import { useTranslation } from 'react-i18next';
import { GrowthPreview } from '../components/GrowthPreview';
import { ProfileCard } from '../components/ProfileCard';

interface CareerScreenProps {
  state: GameState;
  onAbandon: () => void;
}

/** Écran de carrière : pour l'instant la fiche du joueur ; les tours de jeu arrivent en 0.3. */
export function CareerScreen({ state, onAbandon }: CareerScreenProps) {
  const { t } = useTranslation();

  return (
    <main className="career">
      <ProfileCard state={state} />
      <p className="caption">{t('career.comingSoon')}</p>
      {import.meta.env.DEV && (
        <GrowthPreview player={state.player} today={seasonStartDate(state.clock.season)} />
      )}
      <p className="notice">{t('career.seed', { seed: state.rng.seed })}</p>
      <div className="actions">
        <button className="button button-ghost" onClick={onAbandon}>
          {t('home.abandon')}
        </button>
      </div>
    </main>
  );
}
