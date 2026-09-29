interface AttributeBarProps {
  label: string;
  value: number;
}

function tier(value: number): string {
  if (value >= 80) return 'elite';
  if (value >= 60) return 'good';
  if (value >= 40) return 'average';
  return 'low';
}

export function AttributeBar({ label, value }: AttributeBarProps) {
  return (
    <div className="attr">
      <span className="attr-label">{label}</span>
      <span className="attr-track" aria-hidden="true">
        <span className={`attr-fill attr-${tier(value)}`} style={{ width: `${value}%` }} />
      </span>
      <span className="attr-value">{value}</span>
    </div>
  );
}
