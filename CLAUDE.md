# Hardwood Destiny — consignes de travail

- Langue : échanger en français ; code et identifiants en anglais ; textes du jeu en français dans `packages/content/src/locales/fr/`.
- Aucun texte affiché en dur : toujours une clé de traduction.
- Aucun nom réel (équipe, marque, personne) hors de `packages/data/packs/` ; les données utilisent des identifiants.
- Aucun mineur réel dans les données de personnes.
- `packages/engine` : aucune dépendance d'affichage ni API navigateur, pas de `Math.random` / `Date.now` (utiliser `Rng`, injecter la date).
- Chaque livraison suit [docs/VERSIONING.md](docs/VERSIONING.md) : version complète `X.Y.Z` et nom de code dans le `package.json` racine, entrée dans `CHANGELOG.md`, tag `vX.Y.Z`, release GitHub. Nouvelle étape = mineur, développée sur `develop` en `X.Y.0-broly.N` (« Broly ») ; correctif = `X.Y.Z+1` sur `main`, même nom de code que sa version de base, puis reporté sur `develop`.
- Tenir `ROADMAP.md` à jour avec les idées reportées.
- Avant de livrer : `pnpm check` et `pnpm build` doivent passer.
