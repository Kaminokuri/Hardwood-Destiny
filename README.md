# Hardwood Destiny

Simulateur de carrière de basketteur par choix successifs : du lycée américain jusqu'à la légende NBA.

> Projet privé — tous droits réservés.

## Démarrer

Prérequis : Node.js 22+ et pnpm (`corepack enable pnpm`).

```bash
pnpm install
pnpm dev        # lance le jeu sur http://localhost:5173
```

| Commande      | Rôle                                         |
| ------------- | -------------------------------------------- |
| `pnpm dev`    | Jeu en développement                         |
| `pnpm test`   | Tests automatiques                           |
| `pnpm check`  | Lint + types + tests (ce que vérifie GitHub) |
| `pnpm build`  | Version publiable dans `apps/web/dist`       |
| `pnpm format` | Mise en forme du code                        |

## Organisation

| Dossier            | Contenu                                                                                                                                                                                          |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `packages/engine`  | Moteur de simulation, sans aucune dépendance d'affichage                                                                                                                                         |
| `packages/data`    | Équipes, ligues, personnes réelles, packs de noms                                                                                                                                                |
| `packages/content` | Textes (YAML) et, bientôt, événements narratifs                                                                                                                                                  |
| `apps/web`         | Interface React                                                                                                                                                                                  |
| `docs/`            | Conception : [architecture](docs/ARCHITECTURE.md), [modèle de données](docs/DATA_MODEL.md), [game design](docs/GAME_DESIGN.md), [versions](docs/VERSIONING.md), [plan](docs/DEVELOPMENT_PLAN.md) |

Évolutions : [CHANGELOG.md](CHANGELOG.md) · Idées : [ROADMAP.md](ROADMAP.md)
