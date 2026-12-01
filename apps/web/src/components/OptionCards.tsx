import type { ReactNode } from 'react';

export interface OptionCard<T extends string> {
  id: T;
  title: ReactNode;
  description?: ReactNode;
  /** Ligne mise en valeur sous la description (valeurs de départ, mise d'un rêve…). */
  footer?: ReactNode;
  /** Ligne secondaire, avant le pied (fortune visée…). */
  note?: ReactNode;
  /** Grand symbole au-dessus du titre (drapeau d'une nation). */
  symbol?: ReactNode;
}

/**
 * Grille de grandes cartes blanches : un clic choisit l'option (et passe à l'étape suivante dans
 * l'assistant de création). La carte choisie reste marquée si l'on revient en arrière.
 */
export function OptionCards<T extends string>({
  options,
  value,
  onPick,
  compact = false,
}: {
  options: OptionCard<T>[];
  value: T | undefined;
  onPick: (id: T) => void;
  /** Petites cartes centrées (nationalités). */
  compact?: boolean;
}) {
  return (
    <div className={`option-cards ${compact ? 'is-compact' : ''}`}>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          className={`option-card ${value === o.id ? 'is-selected' : ''}`}
          aria-pressed={value === o.id}
          onClick={() => onPick(o.id)}
        >
          {o.symbol && (
            <span className="option-card-symbol" aria-hidden="true">
              {o.symbol}
            </span>
          )}
          <strong className="option-card-title">{o.title}</strong>
          {o.description && <span className="option-card-text">{o.description}</span>}
          {o.note && <span className="option-card-note">{o.note}</span>}
          {o.footer && <span className="option-card-footer">{o.footer}</span>}
        </button>
      ))}
    </div>
  );
}
