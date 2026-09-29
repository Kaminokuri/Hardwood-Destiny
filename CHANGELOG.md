# Changelog

Toutes les évolutions notables du jeu sont consignées ici.
Format : [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/). Règles de version : [docs/VERSIONING.md](docs/VERSIONING.md).

## [Non publié] « Broly »

## [0.1.0] « Goku » — 2026-09-30

Fondations du projet.

### Ajouté

- Monorepo TypeScript (pnpm) : moteur (`@hd/engine`), données (`@hd/data`), contenu (`@hd/content`), application web (`@hd/web`).
- Moteur : générateur aléatoire déterministe avec graine (sfc32), état de partie validé (Zod), saisons, création de partie.
- Sauvegarde Ironman : emplacement unique, empreinte anti-modification, stockage abstrait (mémoire pour les tests, IndexedDB pour le web).
- Données : les 30 équipes NBA (saison 2026-27, conférences, divisions, couleurs) et le pack de noms réels, séparé des données.
- Schéma des personnes réelles (joueurs, staff, agents) avec rattachement équipe / saison / rôle.
- Traduction : textes externalisés en YAML (français), compilés pour i18next.
- Application web : écran d'accueil et écran de carrière provisoire au style de la vidéo de référence, numéro et nom de version affichés.
- Qualité : ESLint (avec garde-fous de déterminisme sur le moteur), Prettier, 20 tests Vitest, intégration continue GitHub Actions.
- Documentation : architecture, modèle de données, game design, versions, plan de développement, roadmap.
