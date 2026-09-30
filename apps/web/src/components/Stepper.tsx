interface StepperProps {
  steps: readonly string[];
  current: number;
  /** Permet de revenir directement à une étape déjà franchie. */
  onSelect?: (index: number) => void;
}

/** Indicateur de progression de l'assistant de création. */
export function Stepper({ steps, current, onSelect }: StepperProps) {
  return (
    <ol className="stepper">
      {steps.map((label, index) => {
        const state = index < current ? 'done' : index === current ? 'current' : 'todo';
        return (
          <li key={label} className={`stepper-item is-${state}`}>
            <button
              type="button"
              disabled={index >= current || !onSelect}
              onClick={() => onSelect?.(index)}
              aria-current={index === current ? 'step' : undefined}
            >
              <span className="stepper-index">{index < current ? '✓' : index + 1}</span>
              <span className="stepper-label">{label}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
