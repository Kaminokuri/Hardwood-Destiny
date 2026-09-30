// Vérifie la cohérence entre la version du projet, son nom de code et le changelog
// (règles : docs/VERSIONING.md). Lancé par `pnpm check`, donc aussi par GitHub.
import { readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const changelog = readFileSync(new URL('../CHANGELOG.md', import.meta.url), 'utf8');
const { version } = pkg;
const codename = pkg.hardwood?.codename;
const errors = [];

const match = /^(\d+)\.(\d+)\.(\d+)(?:-broly\.(\d+))?$/.exec(version);
if (!match) {
  errors.push(`Version « ${version} » invalide : attendu X.Y.Z ou X.Y.0-broly.N.`);
} else if (match[4] !== undefined) {
  if (match[3] !== '0')
    errors.push('Une version Broly prépare toujours un mineur : X.Y.0-broly.N.');
  if (codename !== 'Broly')
    errors.push(
      `Version de développement : le nom de code doit être « Broly » (et non « ${codename} »).`,
    );
  if (!changelog.includes('## [Non publié] « Broly »'))
    errors.push('Section « ## [Non publié] « Broly » » absente du changelog.');
} else {
  if (!codename || codename === 'Broly')
    errors.push('Version publiée : un vrai nom de code est requis.');
  const heading = new RegExp(
    `^## \\[${version.replaceAll('.', '\\.')}\\] « ${codename} » — \\d{4}-\\d{2}-\\d{2}$`,
    'm',
  );
  if (!heading.test(changelog))
    errors.push(`Entrée « ## [${version}] « ${codename} » — AAAA-MM-JJ » absente du changelog.`);
  // Un correctif garde le nom de sa version de base.
  if (match[3] !== '0') {
    const base = `${match[1]}.${match[2]}.0`;
    const baseHeading = new RegExp(
      `^## \\[${base.replaceAll('.', '\\.')}\\] « ([^»]+) »`,
      'm',
    ).exec(changelog);
    if (baseHeading && baseHeading[1] !== codename) {
      errors.push(`Le correctif ${version} doit garder le nom de ${base} : « ${baseHeading[1]} ».`);
    }
  }
}

if (errors.length > 0) {
  console.error(`Incohérence de version :\n${errors.map((e) => `  - ${e}`).join('\n')}`);
  process.exit(1);
}
console.log(`Version ${version} « ${codename} » : cohérente.`);
