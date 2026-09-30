import type { Change, GameEvent, GameState, Outcome } from '@hd/engine';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Badge } from '../components/Badge';
import { Scene } from './Scene';
import { SeasonSummary } from './SeasonSummary';
import { WeekRecap } from './WeekRecap';
import { useEventText } from './useEventText';

interface OutcomeViewProps {
  state: GameState;
  outcome: Outcome;
  event: GameEvent;
  onContinue: () => void;
}

/** Une hausse de fatigue est une mauvaise nouvelle : le code couleur en tient compte. */
function isGood(change: Change): boolean {
  return change.kind === 'status' && change.id === 'fatigue' ? change.delta < 0 : change.delta > 0;
}

export function OutcomeView({ state, outcome, event, onContinue }: OutcomeViewProps) {
  const { t } = useTranslation();
  const text = useEventText(state);
  const base = `${event.id}.options.${outcome.optionId}`;
  const resultKey =
    outcome.success === null
      ? `${base}.result`
      : `${base}.${outcome.success ? 'success' : 'failure'}`;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && !e.repeat) onContinue();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onContinue]);

  const label = (c: Change) =>
    c.kind === 'attribute'
      ? t(`attributes.${c.id}`)
      : c.kind === 'status'
        ? t(`status.${c.id}`)
        : t(`relations.${c.id}`);

  return (
    <section className="turn">
      <Badge
        label={t('game.choice', { number: String(outcome.turn).padStart(2, '0') })}
        title={text(`${event.id}.title`)}
      />
      <Scene
        state={state}
        location={event.scene.location}
        mood={event.scene.mood}
        with={event.scene.with}
      />
      <p className="choice-recall">
        <span className="choice-key-inline">{outcome.optionId.toUpperCase()}</span>
        {text(`${base}.label`)}
        {outcome.success !== null && (
          <span className={`verdict ${outcome.success ? 'verdict-success' : 'verdict-failure'}`}>
            {t(outcome.success ? 'game.success' : 'game.failure')}
          </span>
        )}
      </p>
      <p className="caption">{text(resultKey)}</p>
      {outcome.changes.length > 0 && (
        <ul className="changes">
          {outcome.changes.map((c) => (
            <li key={`${c.kind}-${c.id}`} className={isGood(c) ? 'change-good' : 'change-bad'}>
              {label(c)} {c.delta > 0 ? `+${c.delta}` : c.delta}
            </li>
          ))}
        </ul>
      )}
      {outcome.games && outcome.games.length > 0 && (
        <WeekRecap state={state} games={outcome.games} />
      )}
      {outcome.overall && (outcome.progression?.length ?? 0) > 0 && (
        <p className="progression">
          <strong>{t('game.progression')}</strong>
          {outcome.overall.after !== outcome.overall.before && (
            <span className="overall-up">
              {t('game.overall', { before: outcome.overall.before, after: outcome.overall.after })}
            </span>
          )}
          <span>
            {outcome
              .progression!.slice(0, 6)
              .map((c) => `${t(`attributes.${c.id}`)} +${c.delta}`)
              .join(' · ')}
            {outcome.progression!.length > 6 ? ' …' : ''}
          </span>
        </p>
      )}
      {outcome.seasonSummary && <SeasonSummary summary={outcome.seasonSummary} />}
      <div className="actions">
        <button className="button" onClick={onContinue} autoFocus>
          {t('game.continue')}
        </button>
      </div>
    </section>
  );
}
