import type { ReactNode } from 'react';

export interface ChoiceOption<T extends string> {
  id: T;
  title: string;
  description?: string;
  prefix?: string;
  disabled?: boolean;
  badge?: string;
  /** Teinte du badge : favorable (vert), incertain (jaune), risqué (rouge). */
  badgeTone?: 'favorable' | 'uncertain' | 'risky';
  /** Caractère du choix (2.7) : étiquette colorée au-dessus du titre. */
  tag?: { id: string; label: string };
  /** Contenu supplémentaire (ex. notes d'un lycée). */
  extra?: ReactNode;
  /** Logo affiché à côté du titre (équipe, université). */
  icon?: ReactNode;
}

interface ChoiceListProps<T extends string> {
  options: ChoiceOption<T>[];
  value: T | undefined;
  onChange: (value: T) => void;
  columns?: boolean;
}

/**
 * Choix du tour : de grands boutons centrés, l'étiquette (chances, prix, caractère) au-dessus du
 * titre. Un clic choisit l'option.
 */
export function ChoiceList<T extends string>({
  options,
  value,
  onChange,
  columns,
}: ChoiceListProps<T>) {
  return (
    <div className={`choices ${columns ? 'choices-grid' : ''}`}>
      {options.map((option) => (
        <button
          type="button"
          key={option.id}
          className={`choice ${value === option.id ? 'is-selected' : ''}`}
          aria-pressed={value === option.id}
          disabled={option.disabled}
          onClick={() => onChange(option.id)}
        >
          {(option.tag || option.badge) && (
            <span className="choice-badges">
              {option.tag && (
                <em className={`choice-badge choice-tag tag-${option.tag.id}`}>
                  {option.tag.label}
                </em>
              )}
              {option.badge && (
                <em
                  className={`choice-badge ${option.badgeTone ? `tone-${option.badgeTone}` : ''}`}
                >
                  {option.badge}
                </em>
              )}
            </span>
          )}
          <strong className={`choice-title ${option.icon ? 'logo-inline' : ''}`}>
            {option.icon}
            {option.title}
          </strong>
          {option.description && <span className="choice-text">{option.description}</span>}
          {option.extra}
        </button>
      ))}
    </div>
  );
}
