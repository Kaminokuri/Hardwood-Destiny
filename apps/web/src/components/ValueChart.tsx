/** Un point de la courbe : saison (année de début), valeur, et changement d'équipe à cette saison. */
export interface ValuePoint {
  year: number;
  value: number;
  /** Nouvelle équipe cette saison : un repère vertical pointillé. */
  moved?: boolean;
}

const W = 320;
const H = 110;
const PAD = 8;

/**
 * Courbe de la valeur marchande, saison après saison (SVG, sans bibliothèque). Le sommet est mis
 * en valeur ; les repères verticaux marquent les changements d'équipe.
 */
export function ValueChart({ points, label }: { points: ValuePoint[]; label: string }) {
  if (points.length === 0) return null;
  const max = Math.max(...points.map((p) => p.value), 1);
  const x = (i: number) =>
    points.length === 1 ? W / 2 : PAD + (i * (W - 2 * PAD)) / (points.length - 1);
  const y = (v: number) => H - PAD - (v / max) * (H - 2 * PAD);
  const line = points.map((p, i) => `${x(i)},${y(p.value)}`).join(' ');
  const area = `${x(0)},${H - PAD} ${line} ${x(points.length - 1)},${H - PAD}`;
  const peak = points.findIndex((p) => p.value === max);

  return (
    <figure className="value-chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} preserveAspectRatio="none">
        {points.map((p, i) =>
          p.moved && i > 0 ? (
            <line
              key={`m${i}`}
              x1={x(i)}
              x2={x(i)}
              y1={PAD}
              y2={H - PAD}
              className="value-chart-move"
            />
          ) : null,
        )}
        <polygon points={area} className="value-chart-area" />
        <polyline points={line} className="value-chart-line" />
        {points.map((p, i) => (
          <circle
            key={i}
            cx={x(i)}
            cy={y(p.value)}
            r={i === peak ? 5 : 3}
            className={i === peak ? 'value-chart-peak' : 'value-chart-dot'}
          />
        ))}
      </svg>
      <figcaption className="value-chart-axis">
        <span>{points[0]!.year}</span>
        <span>{points.at(-1)!.year}</span>
      </figcaption>
    </figure>
  );
}
