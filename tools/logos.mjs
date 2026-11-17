// Logos du pack réel : prépare un dossier par équipe (identifiant et nom), classé par compétition,
// liste les logos manquants (MANQUANTS.md), puis produit la version allégée de chaque logo fourni
// (dossier logos-web/), seule embarquée dans le jeu. Relancer après avoir déposé des logos :
// `pnpm logos`.
//
// Les originaux ne sont jamais modifiés. Les images (PNG, WebP, JPEG, GIF, AVIF…) sont réduites à
// 128 px en PNG avec l'outil d'images de macOS (`sips`) ; les SVG sont copiés tels quels.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('../packages/data/', import.meta.url);
const json = (path) => JSON.parse(readFileSync(new URL(path, root), 'utf8'));
const names = json('packs/real/names.json');
const logosDir = new URL('packs/real/logos/', root);
const webDir = new URL('packs/real/logos-web/', root);
/** Formats d'image acceptés dans les dossiers d'équipe (majuscules comprises). */
const EXTENSIONS = /\.(svg|png|webp|jpe?g|gif|avif|bmp|tiff?|heic)$/i;
/** Taille des logos embarqués : la plus grande vignette du jeu (≈ 58 px) sur un écran Retina. */
const SIZE = 128;

const teamName = (id) => {
  const entry = names.teams[id];
  return entry.city ? `${entry.city} ${entry.name}` : entry.name;
};
const listOf = (path) => {
  const data = json(path);
  return Array.isArray(data) ? data : data.teams;
};

/** Compétitions et équipes concernées (les universités génériques n'ont pas de logo réel). */
const groups = [
  { dir: 'europe', title: 'Clubs européens', teams: listOf('teams/europe.json').map((t) => t.id) },
  { dir: 'nba', title: 'NBA', teams: listOf('teams/nba.json').map((t) => t.id) },
  { dir: 'g-league', title: 'G League', teams: listOf('teams/g_league.json').map((t) => t.id) },
  { dir: 'ncaa', title: 'Universités (NCAA)', teams: Object.keys(names.colleges) },
].map((g) => ({
  ...g,
  teams: g.teams
    .map((id) => ({ id, name: id.startsWith('ncaa.') ? names.colleges[id].name : teamName(id) }))
    .sort((a, b) => a.name.localeCompare(b.name, 'fr')),
}));

/** Nom de dossier lisible : « eu.asvel (LDLC ASVEL) » (caractères interdits retirés). */
const folderOf = (team) => `${team.id} (${team.name.replace(/[/\\:*?"<>|]/g, '')})`;

/** Fichier du logo d'une équipe : dans son dossier, ou à plat (« eu.asvel.svg »). */
function logoFile(group, team) {
  const folder = new URL(`${group.dir}/${encodeURIComponent(folderOf(team))}/`, logosDir);
  if (existsSync(folder)) {
    const file = readdirSync(folder).find((f) => EXTENSIONS.test(f) && !f.startsWith('.'));
    if (file) return fileURLToPath(new URL(encodeURIComponent(file), folder));
  }
  const flat = readdirSync(logosDir).find(
    (f) => EXTENSIONS.test(f) && f.replace(EXTENSIONS, '') === team.id,
  );
  return flat ? fileURLToPath(new URL(encodeURIComponent(flat), logosDir)) : undefined;
}

/** Version allégée d'un logo (refaite seulement si l'original a changé). */
function optimize(source, teamId) {
  const svg = /\.svg$/i.test(source);
  const target = fileURLToPath(new URL(`${teamId}.${svg ? 'svg' : 'png'}`, webDir));
  const other = fileURLToPath(new URL(`${teamId}.${svg ? 'png' : 'svg'}`, webDir));
  if (existsSync(other)) rmSync(other);
  // Empreinte de l'original (contenu) : tout logo remplacé est refait, quelle que soit sa date.
  const fingerprint = createHash('sha1').update(readFileSync(source)).digest('hex');
  nextSources[teamId] = fingerprint;
  if (existsSync(target) && sources[teamId] === fingerprint) return target;
  if (svg) copyFileSync(source, target);
  else
    execFileSync('sips', ['-Z', String(SIZE), '-s', 'format', 'png', source, '--out', target], {
      stdio: 'ignore',
    });
  return target;
}

mkdirSync(webDir, { recursive: true });
/** Empreintes des originaux déjà traités (fichier caché, ignoré par le jeu). */
const sourcesFile = new URL('.sources.json', webDir);
const sources = existsSync(sourcesFile) ? JSON.parse(readFileSync(sourcesFile, 'utf8')) : {};
const nextSources = {};
const canOptimize = process.platform === 'darwin';
const lines = [
  '# Logos manquants',
  '',
  'Liste générée par `pnpm logos` : relance la commande après avoir déposé des logos.',
  'Dépose le logo (SVG de préférence, sinon PNG, WebP, JPEG ou GIF ; nom de fichier libre) dans le dossier de l’équipe.',
  '',
];
let missingTotal = 0;
let total = 0;
const kept = new Set();
let failed = [];
for (const group of groups) {
  const missing = [];
  for (const team of group.teams) {
    mkdirSync(new URL(`${group.dir}/${encodeURIComponent(folderOf(team))}/`, logosDir), {
      recursive: true,
    });
    const keep = new URL(`${group.dir}/${encodeURIComponent(folderOf(team))}/.gitkeep`, logosDir);
    if (!existsSync(keep)) writeFileSync(keep, '');
    const source = logoFile(group, team);
    if (!source) {
      missing.push(team);
      continue;
    }
    if (!canOptimize) continue;
    try {
      kept.add(optimize(source, team.id));
    } catch {
      failed.push(team.name);
    }
  }
  total += group.teams.length;
  missingTotal += missing.length;
  lines.push(`## ${group.title} — ${missing.length} manquants sur ${group.teams.length}`, '');
  for (const team of missing)
    lines.push(`- [ ] ${team.name} → \`${group.dir}/${folderOf(team)}/\``);
  lines.push('');
}
lines.splice(5, 0, `**${missingTotal} logos manquants sur ${total}.**`, '');
writeFileSync(new URL('MANQUANTS.md', logosDir), lines.join('\n'));

// Logos allégés d'équipes sans logo (logo retiré) : supprimés.
if (canOptimize) {
  for (const file of readdirSync(webDir)) {
    const path = fileURLToPath(new URL(encodeURIComponent(file), webDir));
    if (!file.startsWith('.') && !kept.has(path)) rmSync(path);
  }
  writeFileSync(sourcesFile, `${JSON.stringify(nextSources, null, 2)}\n`);
}
console.log(`Logos : ${total - missingTotal}/${total} fournis, ${missingTotal} manquants.`);
if (!canOptimize) console.log('Versions allégées non refaites : `sips` n’existe que sur macOS.');
if (failed.length) console.log(`Images illisibles (à remplacer) : ${failed.join(', ')}.`);
