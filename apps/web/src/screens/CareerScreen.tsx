import type { GameState } from '@hd/engine';
import { useTranslation } from 'react-i18next';
import { Badge } from '../components/Badge';

interface CareerScreenProps {
  state: GameState;
  onAbandon: () => void;
}

/** Écran provisoire : la création du joueur arrive en 0.2. */
export function CareerScreen({ state, onAbandon }: CareerScreenProps) {
  const { t } = useTranslation();

  return (
    <main className="career">
      <Badge
        label={t('career.inProgress')}
        title={t('career.season', { season: state.clock.season })}
      />
      <p className="caption">{t('career.comingSoon')}</p>
      <p className="notice">{t('career.seed', { seed: state.rng.seed })}</p>
      <div className="actions">
        <button className="button button-ghost" onClick={onAbandon}>
          {t('home.abandon')}
        </button>
      </div>
    </main>
  );
}
