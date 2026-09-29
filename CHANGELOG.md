# Changelog

Toutes les évolutions notables du jeu sont consignées ici.
Format : [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/). Règles de version : [docs/VERSIONING.md](docs/VERSIONING.md).

## [Non publié] « Broly »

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
