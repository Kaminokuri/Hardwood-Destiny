// Prépare le dossier des logos du pack réel : un dossier par équipe (identifiant et nom), classé
// par compétition, et la liste des logos manquants (MANQUANTS.md). Relancer après avoir déposé
// des logos pour mettre la liste à jour : `pnpm logos`.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';

const root = new URL('../packages/data/', import.meta.url);
const json = (path) => JSON.parse(readFileSync(new URL(path, root), 'utf8'));
const names = json('packs/real/names.json');
const logosDir = new URL('packs/real/logos/', root);
const EXTENSIONS = /\.(svg|png|webp)$/i;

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

/** Logo déjà fourni : un fichier image dans le dossier de l'équipe, ou à plat (« eu.asvel.svg »). */
function hasLogo(group, team) {
  const folder = new URL(`${group.dir}/${encodeURIComponent(folderOf(team))}/`, logosDir);
  const inFolder = existsSync(folder) && readdirSync(folder).some((f) => EXTENSIONS.test(f));
  const flat = readdirSync(logosDir).some(
    (f) => EXTENSIONS.test(f) && f.replace(EXTENSIONS, '') === team.id,
  );
  return inFolder || flat;
}

const lines = [
  '# Logos manquants',
  '',
  'Liste générée par `pnpm logos` : relance la commande après avoir déposé des logos.',
  'Dépose le logo (`.svg`, `.png` ou `.webp`, nom de fichier libre) dans le dossier de l’équipe.',
  '',
];
let missingTotal = 0;
let total = 0;
for (const group of groups) {
  const missing = [];
  for (const team of group.teams) {
    mkdirSync(new URL(`${group.dir}/${encodeURIComponent(folderOf(team))}/`, logosDir), {
      recursive: true,
    });
    const keep = new URL(`${group.dir}/${encodeURIComponent(folderOf(team))}/.gitkeep`, logosDir);
    if (!existsSync(keep)) writeFileSync(keep, '');
    if (!hasLogo(group, team)) missing.push(team);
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
console.log(`Logos : ${total - missingTotal}/${total} fournis, ${missingTotal} manquants.`);
