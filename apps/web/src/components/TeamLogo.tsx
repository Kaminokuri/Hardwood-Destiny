import { names, teams } from '@hd/data';

/**
 * Logos fournis dans le pack réel (packages/data/packs/real/logos), indexés par identifiant
 * d'équipe : un fichier dans le dossier de l'équipe (« nba/nba.bos (Boston Celtics)/logo.svg »),
 * ou à plat, nommé d'après l'identifiant (« nba.bos.svg »).
 */
const FILES = import.meta.glob('../../../../packages/data/packs/real/logos/**/*.{svg,png,webp}', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

/** Identifiant d'équipe d'un fichier de logo, d'après son dossier ou son nom. */
export function logoTeamId(path: string): string {
  const parts = path.split('/');
  const file = parts.at(-1)!.replace(/\.(svg|png|webp)$/, '');
  const folder = parts.at(-2) ?? '';
  // Dossier d'équipe : « nba.bos (Boston Celtics) » ; sinon fichier à plat « nba.bos.svg ».
  return /^[a-z]+\.[a-z0-9-]+( |$)/.test(folder) ? folder.split(' ')[0]! : file;
}

const LOGOS: Record<string, string> = Object.fromEntries(
  Object.entries(FILES).map(([path, url]) => [logoTeamId(decodeURIComponent(path)), url]),
);

/** Couleurs d'écusson pour les équipes sans couleurs connues (universités, clubs amateurs). */
const PALETTE: [string, string][] = [
  ['#1D428A', '#FFFFFF'],
  ['#C8102E', '#FFFFFF'],
  ['#006847', '#F2C75C'],
  ['#4B2E83', '#E8D3A2'],
  ['#E85D04', '#1F1F1F'],
  ['#0B2343', '#B3A369'],
  ['#7A0019', '#FFCC33'],
  ['#00539B', '#F1B82D'],
];

function hash(text: string): number {
  let h = 0;
  for (const char of text) h = (h * 31 + char.charCodeAt(0)) >>> 0;
  return h;
}

/** Initiales d'un nom : « Rouen Métropole Basket » → « RMB ». */
const initials = (label: string) =>
  label
    .split(/[\s-]+/)
    .filter((w) => /^\p{Lu}/u.test(w))
    .map((w) => w[0])
    .join('')
    .slice(0, 3) || label.slice(0, 2).toUpperCase();

interface TeamLogoProps {
  /** Identifiant de l'équipe ; absent : intérêt pressenti, logo inconnu (« ? »). */
  id?: string;
  /** Nom affiché (pour les initiales et le texte alternatif). */
  label?: string;
  size?: 'sm' | 'md' | 'lg';
}

/**
 * Logo d'une équipe : le vrai logo s'il est fourni dans le pack réel, sinon un écusson généré aux
 * couleurs de l'équipe, avec ses initiales.
 */
export function TeamLogo({ id, label = '', size = 'md' }: TeamLogoProps) {
  if (!id) {
    return (
      <span className={`team-logo team-logo-${size} is-unknown`} aria-label="?">
        ?
      </span>
    );
  }
  const file = LOGOS[id];
  if (file) {
    return <img className={`team-logo team-logo-${size}`} src={file} alt={label} />;
  }
  const team = teams.find((t) => t.id === id);
  const [primary, secondary] = team
    ? [team.colors.primary, team.colors.secondary]
    : PALETTE[hash(id) % PALETTE.length]!;
  const short = names.teams[id]?.short ?? initials(label);
  return (
    <span
      className={`team-logo team-logo-${size}`}
      style={{ background: primary, color: secondary, borderColor: secondary }}
      role="img"
      aria-label={label}
    >
      {short}
    </span>
  );
}
