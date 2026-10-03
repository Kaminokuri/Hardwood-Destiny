import { useContext } from 'react';
import { SKIN_TONE } from '../theme/cast';
import { JerseyContext } from '../theme/JerseyContext';

interface PlayerFigureProps {
  heightCm: number;
  weightKg: number;
  jerseyColor?: string;
  trimColor?: string;
  number?: string;
}

/** Hauteur maximale représentée (cm) : sert d'échelle commune à toutes les silhouettes. */
const SCALE_MAX_CM = 230;
const VIEW_W = 140;
const VIEW_H = 260;
const GROUND = 252;

/**
 * Silhouette stylisée « jouet » (inspirée de la vidéo de référence), proportionnelle à la taille et à
 * la corpulence réelles du joueur. La future version 3D reprendra les mêmes paramètres.
 */
export function PlayerFigure({
  heightCm,
  weightKg,
  jerseyColor,
  trimColor,
  number,
}: PlayerFigureProps) {
  // Sans couleurs imposées, la silhouette porte le maillot du joueur (boutique).
  const worn = useContext(JerseyContext);
  jerseyColor ??= worn.jersey;
  trimColor ??= worn.trim;
  const h = (heightCm / SCALE_MAX_CM) * (GROUND - 8);
  const bmi = weightKg / (heightCm / 100) ** 2;
  const shoulders = 0.27 * h * Math.sqrt(bmi / 22);
  const cx = VIEW_W / 2;
  const top = GROUND - h;
  const y = (ratio: number) => top + ratio * h;
  const headR = 0.068 * h;
  const armW = shoulders * 0.22;
  const legW = shoulders * 0.3;
  const skin = SKIN_TONE;

  return (
    <svg
      className="player-figure"
      viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
      role="img"
      aria-label={`${Math.round(heightCm)} cm, ${Math.round(weightKg)} kg`}
    >
      <ellipse cx={cx} cy={GROUND} rx={shoulders * 0.9} ry={5} fill="rgba(0,0,0,0.3)" />
      {/* Jambes et chaussures */}
      {[-1, 1].map((side) => (
        <g key={side}>
          <rect
            x={cx + side * shoulders * 0.2 - legW / 2}
            y={y(0.58)}
            width={legW}
            height={y(0.95) - y(0.58)}
            rx={legW / 2}
            fill={skin}
          />
          <rect
            x={cx + side * shoulders * 0.2 - legW * 0.65}
            y={y(0.94)}
            width={legW * 1.3}
            height={y(1) - y(0.94)}
            rx={3}
            fill="#f4f4f4"
          />
        </g>
      ))}
      {/* Bras */}
      {[-1, 1].map((side) => (
        <g key={side}>
          <rect
            x={cx + side * (shoulders / 2 + armW * 0.35) - armW / 2}
            y={y(0.17)}
            width={armW}
            height={y(0.52) - y(0.17)}
            rx={armW / 2}
            fill={skin}
          />
          <circle
            cx={cx + side * (shoulders / 2 + armW * 0.35)}
            cy={y(0.53)}
            r={armW * 0.6}
            fill={skin}
          />
        </g>
      ))}
      {/* Short */}
      <rect
        x={cx - shoulders * 0.47}
        y={y(0.45)}
        width={shoulders * 0.94}
        height={y(0.62) - y(0.45)}
        rx={4}
        fill={jerseyColor}
      />
      {/* Maillot */}
      <rect
        x={cx - shoulders / 2}
        y={y(0.155)}
        width={shoulders}
        height={y(0.48) - y(0.155)}
        rx={shoulders * 0.18}
        fill={jerseyColor}
        stroke={trimColor}
        strokeWidth={2}
      />
      {number && (
        <text
          x={cx}
          y={y(0.36)}
          textAnchor="middle"
          fontFamily="Barlow Condensed, sans-serif"
          fontWeight={800}
          fontSize={shoulders * 0.45}
          fill={trimColor}
        >
          {number}
        </text>
      )}
      {/* Tête */}
      <rect
        x={cx - headR * 0.35}
        y={y(0.12)}
        width={headR * 0.7}
        height={headR * 0.6}
        fill={skin}
      />
      <circle cx={cx} cy={top + headR} r={headR} fill={skin} />
      <path
        d={`M ${cx - headR} ${top + headR * 0.9} a ${headR} ${headR} 0 0 1 ${headR * 2} 0 z`}
        fill="#2b1a12"
      />
    </svg>
  );
}
