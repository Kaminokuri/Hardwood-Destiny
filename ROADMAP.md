# Roadmap — Hardwood Destiny

Suivi des idées et des évolutions prévues. Le détail des étapes jusqu'à la 1.0 est dans
[docs/DEVELOPMENT_PLAN.md](docs/DEVELOPMENT_PLAN.md).

Statuts : 💡 idée · 📋 planifié · 🚧 en cours · ✅ livré

## Version 1 — Carrière USA (0.x → 1.0 « Shenron »)

| Statut | Élément                                                                                                                                                                                   |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ✅     | Création du joueur (14 ans, saison 2026-27, poste choisi) — 0.2                                                                                                                           |
| ✅     | Croissance physique réaliste (modèle) — 0.2                                                                                                                                               |
| ✅     | Création v2 : nationalité, poste, origine, style de vie, entourage ; nom et lieu de naissance générés — 0.3                                                                               |
| ✅     | Scolarité et choix des programmes : profils de programmes, moyenne (GPA), arbitrage basket / études, éligibilité NCAA, plan B — 0.6, 0.8 et 0.10 ([détails](docs/research/US_PATHWAY.md)) |
| ✅     | Moteur d'événements à 4 choix, interface calquée sur la vidéo de référence — 0.4                                                                                                          |
| ✅     | Matchs simulés avec statistiques et moments décisifs jouables — 0.5                                                                                                                       |
| ✅     | Lycée (4 saisons, vrais lycées, choix du lycée, recrutement) — 0.6                                                                                                                        |
| ✅     | Argent : budget, dépenses, services, petit boulot, frais de scolarité, NIL au lycée — 0.7                                                                                                 |
| ✅     | NCAA : ~180 universités, transition lycée-fac (redshirt, JUCO, prep school), saisons, March Madness, NIL, transfer portal, décision de draft — 0.8                                        |
| ✅     | Draft (combine, entretiens, soirée de draft) et G League (31 équipes, appels en NBA, contrats) — 0.9                                                                                      |
| ✅     | Carrière NBA jusqu'à 42 ans maximum : 82 matchs, playoffs en séries, récompenses, free agency, prolongation, transferts, blessures, déclin, retraite, épilogue et plan B — 0.10           |
| 📋     | Sponsors (marques de chaussures et de vêtements)                                                                                                                                          |
| 🚧     | Objectifs, défis, succès, legacy et Hall of Fame — héritage et Hall of Fame simplifiés en 0.10                                                                                            |
| ✅     | Sauvegarde unique en mode Ironman — 0.4                                                                                                                                                   |

## Futures mises à jour

| Statut | Idée                                  | Notes                                                                                                   |
| ------ | ------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| 💡     | Collège (middle school)               | Départ avant 14 ans                                                                                     |
| 💡     | Taille des parents                    | Influence la croissance (génétique choisie ou tirée)                                                    |
| 💡     | Choix du mode de sauvegarde           | Ironman ou sauvegardes libres                                                                           |
| 💡     | WNBA / joueuses                       | L'architecture prévoit déjà le champ `sex`, les courbes de croissance par sexe et les ligues en données |
| 💡     | Retour après un arrêt de carrière     | Comeback après une blessure ou une pause                                                                |
| 💡     | Championnats étrangers                | Europe (EuroLeague, ACB, LNB…), Australie (NBL), Chine…                                                 |
| 💡     | Nationalités multiples                | Départ en Europe avant les USA                                                                          |
| 💡     | Mode Histoire                         | Réécrire la carrière d'un vrai joueur NBA                                                               |
| 💡     | Version anglaise                      | Textes déjà externalisés, il suffira d'ajouter `locales/en`                                             |
| 💡     | Applications mobile et bureau         | Emballage de l'application web (Capacitor / Tauri)                                                      |
| 💡     | Noms modifiés                         | Nouveau pack de noms (`packs/alt`) à la place de `packs/real`                                           |
| 💡     | Autres joueurs nommés                 | Avec leurs vrais noms, via les packs de noms                                                            |
| 💡     | Apparence du joueur (teint, coiffure) | Personnalisation de la silhouette à la création                                                         |
| 📋     | Coachs réels des lycées               | Recherche documentaire, puis ajout dans `data/people/` (correctif 0.6.x)                                |
| 💡     | NIL au lycée selon l'État             | Certains États interdisent encore la rémunération des lycéens : à vérifier et à modéliser par État      |
| 📋     | NCAA complète                         | Compléter les ~360 programmes de Division I et vérifier les conférences 2026-27 (correctif 0.8.x)       |
| 💡     | Récompenses universitaires            | All-American, joueur de l'année de conférence, Wooden Award                                             |
| 📋     | Barèmes salariaux NBA à jour          | Plafond salarial, échelle rookie, minimum, two-way, G League : approximations 2026-27 à vérifier        |
| 💡     | Loterie de la draft réaliste          | Bilans des équipes et probabilités officielles de la loterie                                            |
| 💡     | Écran des nations complet             | Nations aujourd'hui grisées : noms, villes et parcours de formation propres à chaque pays               |
| 💡     | Ligue NBA simulée                     | Classements, play-in, tableau des playoffs, vraie course au MVP face aux autres joueurs                 |
| 💡     | Règles de contrat avancées            | Agent libre restreint, qualifying offer, Bird rights, supermax détaillé, options joueur / équipe        |
| 💡     | Transferts négociés                   | Choisir sa destination, clauses de non-transfert, échanges à la deadline                                |
| 💡     | Blessures détaillées                  | Par zone du corps, opérations, rééducation jouable                                                      |
| 💡     | Reconversion jouable                  | Prolonger la partie en coach, consultant ou dirigeant après la retraite                                 |
| 💡     | Classement all-time                   | Comparer la carrière aux légendes réelles (points, titres, MVP)                                         |
| 💡     | Rendu 3D                              | Style low-poly de la vidéo de référence (React Three Fiber)                                             |
