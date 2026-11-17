import { STATUS_IDS, currencyOf, type GameState } from '@hd/engine';
import { useTranslation } from 'react-i18next';
import { formatMoney } from '../lib/money';
import { useGrade } from '../hooks/grade';

/** Jauges d'état toujours visibles pendant la partie. */
export function StatusBar({ state }: { state: GameState }) {
  const { t } = useTranslation();
  const grade = useGrade(state);
  return (
    <div className="status-bar">
      {STATUS_IDS.map((id) => (
        <div key={id} className={`gauge gauge-${id}`}>
          <span className="gauge-label">{t(`status.${id}`)}</span>
          <span className="gauge-track" aria-hidden="true">
            <span className="gauge-fill" style={{ width: `${state.status[id]}%` }} />
          </span>
          <span className="gauge-value">{Math.round(state.status[id])}</span>
        </div>
      ))}
      <div className="gauge gauge-cash">
        <span className="gauge-value">
          💰 {formatMoney(state.finances.cash, currencyOf(state.finances))}
        </span>
      </div>
      <div className="gauge gauge-gpa">
        <span className="gauge-label">{grade.gauge}</span>
        <span
          className={`gauge-value ${grade.tone(state.academics.gpa) === 'is-danger' ? 'is-danger' : ''}`}
        >
          {grade.format(state.academics.gpa)}
        </span>
      </div>
    </div>
  );
}
