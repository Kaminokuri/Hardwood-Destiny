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
  /** Étiquette de niveau avant le titre (« Public », « Prep nationale »…). */
  tag?: ReactNode;
  /** Élément affiché à côté du titre (logo d'équipe). */
  icon?: ReactNode;
  /** Option affichée mais impossible à choisir (avec la raison en note). */
  disabled?: boolean;
  /** Carte mise en valeur (offre surprise). */
  highlight?: boolean;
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
          className={`option-card ${value === o.id ? 'is-selected' : ''} ${o.highlight ? 'is-highlight' : ''}`}
          aria-pressed={value === o.id}
          disabled={o.disabled}
          onClick={() => onPick(o.id)}
        >
          {o.symbol && (
            <span className="option-card-symbol" aria-hidden="true">
              {o.symbol}
            </span>
          )}
          {(o.tag || o.icon) && (
            <span className="option-card-head">
              {o.tag && <span className="option-card-tag">{o.tag}</span>}
              {o.icon}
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
