# Game design — principes

## Règle d'or : ne jamais ennuyer

Chaque choix doit avoir un impact réel, et aucune partie ne doit ressembler à la précédente.

| Levier                 | Mise en œuvre                                                                                                        |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Pas de répétition      | Délais avant réapparition (cooldowns), événements « une seule fois », pondération qui baisse après chaque apparition |
| Rareté                 | Événements courants / peu courants / rares / légendaires : on peut jouer 20 parties et découvrir encore des choses   |
| Arcs narratifs         | Histoires en plusieurs épisodes (rival, conflit avec le coach, retour de blessure, transfert…)                       |
| Conséquences différées | Un choix peut ressurgir des saisons plus tard (« tu te souviens de ce coach ? »)                                     |
| Options inégales       | Toujours un vrai dilemme : sécurité / risque, court terme / long terme, argent / progression                         |
| Départs variés         | État d'origine, milieu familial, poste, potentiel caché, courbe de croissance                                        |
| Rythme                 | 6 à 10 choix par saison, mélangeant préparation, matchs, moments décisifs et vie hors terrain                        |
| Mesure                 | Le simulateur d'équilibrage mesure le taux de répétition et la variété des carrières                                 |

## Difficulté maîtrisée : rester fun

Le jeu doit rester amusant et rapide à jouer, jamais punitif. À chaque nouvelle mécanique :

- **Un échec ouvre une autre histoire**, il ne bloque pas la partie (pas de NBA ? G League, étranger, plan B).
- **Pas de corvée** : pas de micro-gestion répétitive, pas de grind ; une mécanique doit tenir en un choix par tour.
- **Lisible** : des indications qualitatives (favorable / incertain / risqué) plutôt que des calculs.
- **Rêve accessible** : un joueur attentif peut viser la NBA ; les sommets (MVP, Hall of Fame) restent rares.
- **Méta-jeu sans pression** : séries, quêtes et boutique sont des bonus, jamais une obligation de revenir.

## Structure d'une saison (6 à 10 tours)

1. Intersaison : entraînement, argent, camps, contrats ou recrutement
2. Présaison : place dans l'équipe, objectifs de la saison
3. Saison régulière (2 à 4 tours) : événements, dont des **moments décisifs** en match
4. Fin de saison régulière : bilan et statistiques
5. Playoffs / tournoi : moments décisifs
6. Bilan de saison : panneau de stats, récompenses, conséquences

## Moments décisifs en match

- Le moteur simule le match. À certains moments clés, il s'arrête sur une situation
  (quart-temps, chrono, score, enjeu) et propose 4 options.
- La réussite dépend des attributs, du sang-froid, de la fatigue, de la pression et du « clutch gene » caché.
- Le résultat modifie la feuille de match, le score final, la réputation et parfois une légende qui se construit.

## Argent : un vrai rôle

L'argent ouvre des options et pèse dans les dilemmes.

- **Au lycée** : budget familial limité. Payer un coach perso, un camp élite ou des chaussures, ou prendre
  un petit boulot (argent contre temps d'entraînement). Premiers NIL selon l'État.
- **À la fac** : bourse, NIL, partage de revenus. Choisir l'université qui paie ou celle qui fait progresser.
- **En pro** : salaire, commission de l'agent, impôts. Dépenses qui font progresser (staff perso : préparateur,
  kiné, nutritionniste = moins de blessures), train de vie (moral, image, mais risque), aide à la famille
  (relations), investissements (rendement ou perte).
- **Risque de faillite** réaliste : une carrière brillante peut mal finir financièrement.
- Certaines options de choix ont un **coût** : sans l'argent, l'option est grisée.

## Défis et récompenses

- **Objectifs de saison** fixés par le coach, l'agent, un sponsor ou soi-même, avec récompense et sanction.
- **Jalons de carrière** : premier match varsity, 5 étoiles, McDonald's All-American, Final Four, draft,
  All-Star, MVP, titre, Hall of Fame…
- **Succès persistants** (bronze → légendaire), conservés d'une partie à l'autre, certains cachés.
- **Legacy score** et classement historique en fin de carrière, avec comparaison aux légendes.
- **Vestiaire des légendes** : toutes les carrières terminées, avec leur fiche détaillée.
- **Badges et trophées** par catégorie, jusqu'au Platine ; chaque badge garde la trace du joueur et de la
  carrière qui l'ont débloqué.
- **Points de carrière** gagnés selon les performances ; les jetons des quêtes se dépensent en boutique.

## Réalisme vs rêve

- Probabilités calibrées sur les vraies statistiques : une petite partie des lycéens joue en D1, une infime partie
  arrive en NBA.
- Mais un joueur bien construit, avec de bons choix et un peu de chance, **doit pouvoir** devenir une légende.
- Objectifs d'équilibrage mesurés par le simulateur (valeurs cibles à affiner) : part de carrières NBA,
  d'All-Stars, de Hall of Famers, selon la qualité des choix.

## Croissance physique

- Départ à 14 ans. Taille adulte cachée tirée d'une distribution réaliste, légèrement orientée par le poste choisi.
- Courbe de croissance (précoce / normale / tardive) : pic de croissance vers 13-15 ans, fin vers 17-19 ans.
- Le poids et la masse musculaire dépendent de l'entraînement, de la nutrition (dépenses) et des choix.
- Le vieillissement en pro : pic athlétique vers 25-28 ans, déclin physique ensuite. Le QI basket et le tir
  déclinent plus tard. Fin de carrière à 42 ans maximum.
- Un joueur peut « sortir » de son poste (un meneur qui grandit à 2,03 m) : le jeu le signale et propose d'évoluer.

## Interface (calquée sur la vidéo de référence)

- En haut à gauche : badge **« CHOIX 07 »** + titre de l'événement
- Sous le badge : ligne de contexte **« JUNIOR 2028 · TITULAIRE · #21 »**
- Au centre : la scène (le joueur + un autre personnage), avec le décor selon le lieu
- En bas : bandeau de narration
- 4 options **A / B / C / D**, avec étiquettes, coûts ou prérequis
- Effets en surimpression : **« TIR +3 »**, **« 💰 +25 000 $ »**
- Panneaux : fiche profil (« 14 ANS · 1M78 · 70 KG »), bilan de saison, feuille de match, offres
- V1 en 2D stylisée (silhouettes, fonds) ; la 3D low-poly viendra en 3.0
