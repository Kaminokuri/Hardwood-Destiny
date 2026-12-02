# Hardwood Destiny

Simulateur de carrière de basketteur par choix successifs : de 14 ans jusqu'à la retraite, du
parquet de ton premier club jusqu'à la légende.

À chaque tour, une situation et quatre choix. Sauvegarde unique en mode Ironman : chaque choix est
définitif. Version actuelle : **2.11.1 « Bora »** ([nouveautés](CHANGELOG.md)). Jouable en français et en anglais.

## Le jeu

**Deux nations jouables**

- **États-Unis** : lycée (4 saisons, recrutement, scolarité), université (179 programmes NCAA,
  March Madness, transfer portal), draft et G League, puis carrière NBA.
- **France** : club amateur, Pôle Espoirs, carrefour des 15 ans (INSEP, centre de formation, prep
  school américaine), Espoirs, premier contrat pro. Ensuite Betclic ÉLITE, ÉLITE 2, coupes d'Europe
  et grands clubs étrangers, dans un monde des ligues qui évolue (montées, descentes, clubs qui se
  renforcent), avec All-Star Game, soirée des trophées, MVP du Final Four, sponsors et prêts de
  jeunes. La NBA reste accessible : draft depuis l'Europe, université américaine ou agent libre.

**Une carrière complète**

- Matchs simulés avec statistiques et moments décisifs jouables, playoffs, titres, récompenses.
- Contrats, transferts annoncés (nouvelle équipe, raison, rôle attendu), blessures, déclin, retraite,
  épilogue et plan B.
- Argent détaillé tour par tour (salaire, sponsors, kiné, préparateur, achats) ; sponsors avec
  image, obligations et modèle signature ; salaires en euros en Europe, en dollars aux États-Unis.
- Sélections nationales : Team USA ou équipe de France, chez les jeunes puis en équipe A (EuroBasket,
  Coupe du monde, Jeux olympiques), avec convocation, tournoi et médaille.
- Choix qui dépendent du contexte : forme du jour, fatigue, moral, relation avec le coach.
- 339 événements narratifs, tous en français.

**Suivi de carrière** : palmarès (titres, distinctions, équipe nationale, jalons), tableau saison par
saison façon Wikipédia, carrière internationale, points de carrière.

**Partage** : en fin de carrière, une carte image à envoyer à ses amis, et le résumé de chaque
carrière à copier depuis le vestiaire des légendes.

**Méta-jeu** : quêtes et séries de jours joués, boutique d'avantages, 44 badges jusqu'au Platine,
vestiaire des légendes (toutes les carrières vécues, avec leur fiche détaillée). Depuis la 2.10, le
jeu se concentre sur la carrière joueur ; d'autres modes reviendront un par un (voir la
[roadmap](ROADMAP.md)).

**Jouable sur ordinateur, tablette et téléphone**, en portrait comme en paysage.

> Projet privé, tous droits réservés. Les logos des équipes sont des marques protégées : ils ne sont
> pas fournis avec le jeu (voir [Logos](#logos)).

## Démarrer

Prérequis : Node.js 22+ et pnpm (`corepack enable pnpm`).

```bash
pnpm install
pnpm dev        # lance le jeu sur http://localhost:5173
```

| Commande          | Rôle                                                 |
| ----------------- | ---------------------------------------------------- |
| `pnpm dev`        | Jeu en développement                                 |
| `pnpm dev:mobile` | Idem, accessible depuis un téléphone du même réseau  |
| `pnpm test`       | Tests automatiques                                   |
| `pnpm check`      | Lint + types + tests (ce que vérifie GitHub)         |
| `pnpm build`      | Version publiable dans `apps/web/dist`               |
| `pnpm format`     | Mise en forme du code                                |
| `pnpm balance`    | Simulation d'équilibre ([réglages](docs/BALANCE.md)) |
| `pnpm logos`      | Dossiers des logos et liste des logos manquants      |

### Tester sur un téléphone ou une tablette

1. Connecte le téléphone au même réseau Wi-Fi que l'ordinateur.
2. Lance `pnpm dev:mobile` : la console affiche une adresse « Network », par exemple
   `http://192.168.1.80:5173/`.
3. Ouvre cette adresse dans le navigateur du téléphone. Les modifications du code s'y affichent
   en direct.

Si la page ne s'ouvre pas, autorise Node.js dans le pare-feu de l'ordinateur (macOS : Réglages
Système → Réseau → Coupe-feu). Pour tester la version publiable : `pnpm build`, puis
`pnpm --filter @hd/web preview --host`.

## Publier en ligne

`pnpm build` produit un site statique dans `apps/web/dist` : il suffit d'en copier le contenu sur
n'importe quel hébergement web (O2switch, Netlify…), à la racine d'un domaine ou dans un
sous-dossier. Aucune base de données n'est nécessaire : les sauvegardes restent dans le navigateur
de chaque joueur.

## Logos

Les vrais logos s'ajoutent dans `packages/data/packs/real/logos/`, un dossier par équipe classé par
compétition, par pays puis par championnat (`us/nba/nba.bos (Boston Celtics)/`,
`fr/betclic-elite/eu.asvel (LDLC ASVEL)/`…). Sans logo, le jeu
affiche un écusson généré aux couleurs de l'équipe. La liste des logos manquants est dans
[MANQUANTS.md](packages/data/packs/real/logos/MANQUANTS.md) ; `pnpm logos` la met à jour.

## Organisation

| Dossier            | Contenu                                                                                                                                                                                                                                                                                                                             |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `packages/engine`  | Moteur de simulation, sans aucune dépendance d'affichage ; carrière rangée par parcours (`us`, `europe`, `pro`)                                                                                                                                                                                                                     |
| `packages/data`    | Données par pays (`nations/<pays>/` : lieux, noms, clubs, lycées, universités, personnes réelles), marques, équilibre ; noms réels et logos dans les packs (`packs/real`)                                                                                                                                                           |
| `packages/content` | Événements et textes (YAML) rangés par pays (`us`, `fr`, `shared`), interface en fichiers par thème ; simulations d'équilibre                                                                                                                                                                                                       |
| `apps/web`         | Interface React : écrans, composants, hooks, partage, sauvegarde, styles par zone                                                                                                                                                                                                                                                   |
| `docs/`            | Structure détaillée dans [l'architecture](docs/ARCHITECTURE.md). Conception : [architecture](docs/ARCHITECTURE.md), [modèle de données](docs/DATA_MODEL.md), [game design](docs/GAME_DESIGN.md), [équilibrage](docs/BALANCE.md), [contenu](docs/CONTENT_GUIDE.md), [versions](docs/VERSIONING.md), [plan](docs/DEVELOPMENT_PLAN.md) |

## Versions

Numérotation `MAJEUR.MINEUR.CORRECTIF` avec un nom de code Dragon Ball par version (règles :
[docs/VERSIONING.md](docs/VERSIONING.md)). La branche `main` porte la dernière version publiée ;
`develop` prépare la suivante (versions « Broly »).

Évolutions : [CHANGELOG.md](CHANGELOG.md) · Feuille de route et idées : [ROADMAP.md](ROADMAP.md)
