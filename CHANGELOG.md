# Changelog

Toutes les évolutions notables du jeu sont consignées ici.
Format : [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/). Règles de version : [docs/VERSIONING.md](docs/VERSIONING.md).

## [Non publié] « Broly »

## [0.3.1] « Umigame » — 2026-09-30

Premier correctif : le troisième chiffre de version sert désormais réellement.

### Modifié

- Règles de version clarifiées (docs/VERSIONING.md) : format complet `X.Y.Z` partout, correctifs en `X.Y.Z+1` sous le même nom de code, branches `main` (versions publiées) et `develop` (étape en cours).

### Ajouté

- Vérification automatique de la cohérence version / nom de code / changelog, intégrée à `pnpm check` et donc à GitHub.

## [0.3.0] « Umigame » — 2026-09-30

Refonte de la création du joueur.

### Ajouté

- Création en 5 étapes avec indicateur de progression : nationalité, poste, origine, style de vie, entourage, puis récapitulatif.
- Écran des nations : États-Unis jouables, 12 grandes nations du basket affichées grisées avec « Bientôt disponible ».
- Nom généré automatiquement et cohérent : origine tirée selon la démographie de la région, puis prénom et nom de cette même origine (recensement US, prénoms 2011-2012). Bouton « Changer de nom ».
- Lieu de naissance tiré au hasard, pondéré par la population : État puis ville (51 États, 322 villes).
- Main forte tirée au hasard (~10 % de gauchers).
- Styles de vie (rat de salle, streetballer, studieux, showman, insouciant) et entourages (parents très présents, mère seule, grand frère ancien joueur, coach AAU mentor, famille distante), avec leurs effets sur les attributs.
- Bouton dé sur chaque étape et bouton « Tout aléatoire ».
- Architecture par nation (`data/nations/<pays>/`) pour ajouter facilement de nouveaux pays.
- Note de recherche sur le parcours lycée / université / scolarité (`docs/research/US_PATHWAY.md`).

### Modifié

- Le joueur ne choisit plus son nom, son État ni sa main forte.
- La fiche profil affiche le lieu de naissance, le style de vie et l'entourage.
- Plan de développement renuméroté : le moteur d'événements devient la 0.4 « Kame-Sennin ».
- Format de sauvegarde v3 : les carrières 0.2 ne peuvent pas être reprises.

### Supprimé

- Étape « Identité » (prénom, nom, main forte saisis à la main).

## [0.2.0] « Bulma » — 2026-09-30

Création du joueur et croissance physique.

### Ajouté

- Assistant de création en 3 étapes : identité (prénom, nom, main forte), poste (PG, SG, SF, PF, C), origines (État d'origine, milieu familial).
- Génération du joueur : né en 2011-2012 (14 ans à la rentrée 2026), 24 attributs de 0 à 99 selon le poste, la morphologie, la maturité physique, le milieu familial et un talent individuel.
- Modèle de croissance réaliste (courbes CDC) : taille adulte cachée, maturation précoce ou tardive, envergure, hauteur de main, poids ; précoces avantagés à 14 ans, tardifs qui rattrapent ensuite.
- Données cachées : potentiel, prédisposition aux blessures, « clutch gene ».
- Note générale par poste, équilibrée : tous les postes démarrent à ~42 de moyenne, de 35 à 50 selon le talent.
- Fiche « PROFIL DE DÉPART » façon vidéo de référence (« 14 ANS 1M78 70 KG »), silhouette proportionnelle à la taille et au poids, tailles en mètres et en pieds.
- Liste des 50 États + DC (données) et leurs noms en français (traductions).
- Aperçu de la croissance projetée, visible uniquement en développement.
- Migrations de sauvegarde : une sauvegarde trop ancienne est détectée et signalée clairement.

### Modifié

- Format de sauvegarde v2 (ajout du joueur) : les carrières 0.1 ne peuvent pas être reprises.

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
