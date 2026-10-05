# Roadmap — Hardwood Destiny

Suivi des idées et des évolutions prévues. Le détail des étapes jusqu'à la 1.0 est dans
[docs/DEVELOPMENT_PLAN.md](docs/DEVELOPMENT_PLAN.md).

Statuts : 💡 idée · 📋 planifié · 🚧 en cours · ✅ livré

## Où en est-on ? (mise à jour du 2026-10-05)

- ✅ **Terminé** : Version 1 « Carrière USA » (1.0 « Shenron »), Version 2 « International » avec la
  France jouable (2.0 « Kaio »), correctifs 2.0.1 (titres, logos, recrutement américain, choix selon
  le contexte, G League), 2.0.2 (argent, effets, défilement, dossiers des logos) , 2.0.3
  (confort sur téléphone et tablette) et 2.0.4 (changements d'équipe, distinctions de l'All-Star
  Weekend, carrière internationale).
- 🚧 **En cours** : 2.1 « Ranfan », l'Europe vivante (All-Star Game, soirée des trophées, stats de
  coupe, sponsors, prêts, moyenne sur 20). Développée sur `develop` ; reste la validation de
  l'équilibre et les retours de test.
- 📋 **À faire ensuite** : à choisir parmi les idées des sections ci-dessous, notamment celles des
  testeurs (partage de carrière, mode Flash, dépenses en carrière, mode 3x3).

## Version 1 — Carrière USA (0.x → 1.0 « Shenron », livrée)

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
| ✅     | Sponsors : 15 marques, offres selon la popularité, négociation, obligations, image et clause morale, modèle signature, changement d'équipementier — 0.11                                  |
| ✅     | Objectifs de saison, palmarès, points de carrière, badges et Platine, galerie des carrières, Hall of Fame — 0.10 et 0.12                                                                  |
| ✅     | Sauvegarde unique en mode Ironman — 0.4                                                                                                                                                   |

## Version 2 — International (2.0 « Kaio », livrée)

Plan validé le 2026-10-04 : la France, deuxième nation jouable, aussi riche que le parcours américain.

| Statut | Étape                                                                                                                                    | Build   |
| ------ | ---------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| ✅     | Socle multi-nations : filières par nation, phases françaises, monde des ligues européennes simulé, euros, données (lieux, noms, clubs)   | broly.1 |
| ✅     | Création française et formation : club amateur, Pôle Espoirs, carrefour des 15 ans (INSEP, centre de formation, amateur, prep school US) | broly.2 |
| ✅     | Formation 15-20 ans : U18 Élite, NM1 avec l'INSEP, Espoirs, contrats aspirant et stagiaire, premier contrat pro                          | broly.3 |
| ✅     | Pro en France et en Europe : Betclic ÉLITE, ÉLITE 2, coupes d'Europe, transferts, clubs étrangers, vraies personnes (packs)              | broly.4 |
| ✅     | Voies vers la NBA : draft depuis l'Europe, draft-and-stash, NCAA, G League, retour en Europe (aussi pour les Américains)                 | broly.5 |
| ✅     | Équipe de France : EuroBasket U16, U18, U20, Coupes du monde U17 et U19, fenêtres FIBA, Coupe du monde, JO, EuroBasket                   | broly.6 |
| ✅     | Quêtes, badges et défi du jour valables pour les deux nations, équilibrage France, France jouable                                        | broly.7 |

## Version 2.1 — L'Europe vivante (2.1 « Ranfan », en cours)

Choisie le 2026-10-05 : rendre la carrière européenne aussi vivante que la NBA. Développée sur `develop`.

| Statut | Étape                                                                                                        | Build   |
| ------ | ------------------------------------------------------------------------------------------------------------ | ------- |
| ✅     | Temps forts : All-Star Game de Betclic ÉLITE, soirée des trophées, statistiques en coupe d'Europe ; sponsors | broly.1 |
| ✅     | Prêts de jeunes en ÉLITE 2 ou NM1, moyenne scolaire sur 20 pour un joueur scolarisé en France                | broly.2 |
| ✅     | Extras : prêts de stagiaires en NM1, MVP du Final Four en coupe d'Europe                                     | broly.6 |
| 🚧     | Validation de l'équilibre (All-Star du championnat, prêts, sponsors) et retours de test                      | —       |

Idées notées (France et Europe) :

- 💡 Vrais clubs amateurs (en plus des noms générés) pour les plus grandes villes.
- 📋 Compléter les vraies personnes (entraîneurs des 12 autres clubs de Betclic ÉLITE, agents, dirigeants, coéquipiers) dès que des sources fiables les confirment.
- 💡 Prêts à l'étranger.
- 💡 All-Star Game dans d'autres championnats européens, s'ils le relancent (aujourd'hui arrêté en Italie, en Allemagne, en Turquie, en Lituanie et en Grèce).
- 💡 Vie de sponsor en Europe (tournages, posts, marques rivales) sans prendre la place des événements de progression.
- 💡 Autres nations européennes (Espagne, Serbie, Allemagne…) sur le modèle de la France.

## Idées des testeurs (2026-10-05)

| Statut | Idée                 | Notes                                                                                                                                                                    |
| ------ | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 💡     | Partage de carrière  | En fin de partie, partager facilement sa carrière : image récapitulative (palmarès, stats, moments forts), lien, texte prêt à coller                                     |
| 💡     | Mode Flash           | Une carrière plus courte pour ceux qui trouvent le mode principal un peu long (le mode actuel reste la référence) : moins de tours par saison, saisons regroupées        |
| 💡     | Dépenses en carrière | Plus de façons de dépenser son argent pour qu'il compte vraiment : achats, investissements, entourage (agent, préparateur, chef), préparation, maison, projets familiaux |
| 💡     | Mode 3x3             | Un mode centré sur le basket 3x3, discipline olympique : circuit FIBA 3x3, équipes de quatre, sélection pour les Jeux                                                    |
| 💡     | Skills Challenge     | Troisième concours de l'All-Star Weekend (dribble, passe, tir), à inscrire au palmarès comme les deux autres                                                             |

## Méta-jeu, modes et compétitions (idées du 2026-10-02)

Ordre d'intégration proposé ; les dépendances sont indiquées entre parenthèses.

| Statut | Idée                              | Version visée | Notes                                                                                                                                                        |
| ------ | --------------------------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 🚧     | Difficulté maîtrisée              | en continu    | Principe de design (voir GAME_DESIGN.md) vérifié à chaque mécanique ; calibrage dédié en 0.13                                                                |
| ✅     | Palmarès complet                  | 0.12 ✅       | Titres collectifs, distinctions et sélections, du lycée aux pros (s'appuie sur les récompenses 0.10)                                                         |
| ✅     | Tableau de carrière « Wikipédia » | 0.12 ✅       | Saison, équipe, niveau (lycée, NCAA, G League, NBA), stats principales, lignes de playoffs                                                                   |
| ✅     | Profil global multi-carrières     | 0.12 ✅       | Stockage persistant hors sauvegarde Ironman : « 24 carrières vécues · record 282 pts » (prérequis des points, badges, quêtes)                                |
| ✅     | Points de carrière                | 0.12 ✅       | Score de fin de carrière selon les performances (dérivé du legacy score ; dépend du profil global)                                                           |
| ✅     | Badges et trophées, Platine       | 0.12 ✅       | Catégories (précocité, distinctions, titres, performances, sélection, parcours), badges secrets, joueur et carrière du déblocage (dépend du profil global)   |
| ✅     | Menu d'accueil par modes          | 0.13 ✅       | Cartes : Carrière, Défi du jour, puis les autres modes au fil de leur arrivée                                                                                |
| ✅     | Défi du jour                      | 0.13 ✅       | Profil et graine imposés par la date, objectif à paliers, identique pour tous ; aucun bonus de boutique (dépend du menu et des points)                       |
| ✅     | Compétitions internationales FIBA | 1.2 ✅ 2.0 ✅ | Team USA : Coupes du monde U17 et U19, Coupe du monde FIBA, Jeux olympiques ; équipe de France : EuroBasket jeunes et A, EuroLeague et coupes d'Europe (2.0) |
| ✅     | Quêtes et séries                  | 1.3 ✅        | Quêtes du jour (facile, moyenne, difficile), défi de la semaine, défi légendaire, série de jours joués avec jokers et paliers                                |
| ✅     | Boutique                          | 1.3 ✅        | Avantages de carrière (2 équipés au plus, jamais au Défi du jour), maillots, jokers de série ; prix et force réglables dans balance.json                     |
| 💡     | Mode Histoire                     | 1.x           | Revivre la carrière d'une légende NBA et faire mieux qu'elle ; données dans les packs de noms (dépend des points pour comparer les scores)                   |
| 💡     | Duel entre amis                   | 1.x           | Même graine et même départ, le meilleur score gagne, via un code de partie à partager (dépend des points)                                                    |
| 💡     | Mode Manager                      | après 2.0     | Après la carrière, diriger une équipe : presque un jeu à part entière (dépend d'une ligue NBA simulée)                                                       |

## Refonte graphique (idée du 2026-10-02)

| Statut | Idée                                      | Version visée | Notes                                                                                                                                                                                |
| ------ | ----------------------------------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 🚧     | Refonte graphique totale                  | à revoir      | Première proposition « Arena Night » livrée en 1.1 mais pas retenue : nouvelle direction à définir quand le jeu sera plus complet (plusieurs pistes, pensées pour mener au rendu 3D) |
| ✅     | Préparation : jetons de design            | 0.13 → 1.0    | Toutes les couleurs, typographies, espacements et rayons en variables (`--color-*`, `--space-*`…), y compris les couleurs des personnages de la scène 2D                             |
| ✅     | Préparation : découpage des styles        | 1.0           | Une feuille de style par composant au lieu d'un fichier unique                                                                                                                       |
| ✅     | Préparation : interface de rendu de scène | 1.0           | La scène reçoit un descripteur (lieu, ambiance, personnages, morphologie) ; le rendu 2D actuel et le futur rendu 3D en sont deux implémentations interchangeables                    |

## Futures mises à jour

| Statut | Idée                                  | Notes                                                                                                   |
| ------ | ------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| 💡     | Collège (middle school)               | Départ avant 14 ans                                                                                     |
| 💡     | Taille des parents                    | Influence la croissance (génétique choisie ou tirée)                                                    |
| 💡     | Choix du mode de sauvegarde           | Ironman ou sauvegardes libres                                                                           |
| 💡     | WNBA / joueuses                       | L'architecture prévoit déjà le champ `sex`, les courbes de croissance par sexe et les ligues en données |
| 💡     | Retour après un arrêt de carrière     | Comeback après une blessure ou une pause                                                                |
| 🚧     | Championnats étrangers                | Europe livrée en 2.0 (Betclic ÉLITE, EuroLeague, ACB…) ; restent l'Australie (NBL), la Chine…           |
| ✅     | Nationalités multiples                | Livré en 2.0 : un joueur français commence en Europe et peut partir aux États-Unis                      |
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
