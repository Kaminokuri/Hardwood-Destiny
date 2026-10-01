# Parcours américain : lycée, université, scolarité

Note de référence pour le gameplay. Les chiffres sont des **ordres de grandeur** et les règles NCAA évoluent
vite depuis 2021 : tout ce qui est marqué « à vérifier » le sera au moment de coder l'étape concernée.

## 1. Ce que dit la réalité

### Un entonnoir très étroit

| Étape                                   | Ordre de grandeur (estimations NCAA Research) |
| --------------------------------------- | --------------------------------------------- |
| Garçons qui jouent au basket au lycée   | ~540 000                                      |
| … qui jouent en NCAA (toutes divisions) | ~3,5 %                                        |
| … en Division I                         | ~1 %                                          |
| Joueurs NCAA draftés en NBA             | ~1,2 %                                        |

→ Le « plan B » n'est pas un détail : l'immense majorité des bons lycéens ne vivra pas du basket NBA.
Beaucoup finissent pros à l'étranger ou en G League, ou arrêtent après la fac.

### Le lycée compte… mais l'AAU compte souvent plus

- **Visibilité** : l'essentiel du recrutement se joue au printemps et en été sur les **circuits AAU**
  (Nike EYBL, Adidas 3SSB, Under Armour Association), pendant les périodes où les coachs NCAA ont le droit
  de venir voir les joueurs. Un bon joueur dans un petit lycée peut être repéré grâce à son équipe AAU.
- **Les « prep schools » nationales** (Montverde, IMG Academy, Link Academy, Prolific Prep, Sunrise
  Christian…) jouent un calendrier national (ligue NIBC, tournois télévisés), avec un encadrement proche de
  l'université. Revers : la concurrence interne est énorme, et on peut finir sur le banc.
- **Classements** : 247Sports, ESPN, On3 et Rivals classent chaque promotion. Il y a environ 25 à 30
  « 5 étoiles » par an, et les offres des grands programmes suivent largement ces classements.

### L'université : exposition, encadrement, temps de jeu

- Les grands programmes (Duke, Kentucky, Kansas, North Carolina…) offrent un encadrement de niveau
  quasi pro, une exposition nationale à la télévision et des coéquipiers forts. En contrepartie, le temps
  de jeu est disputé.
- La majorité des premiers tours de draft sont d'anciens recrues très bien classées. Mais les exceptions
  sont réelles et célèbres : Ja Morant (peu recruté, Murray State, 2e choix en 2019), Stephen Curry
  (Davidson), Damian Lillard (Weber State). Aujourd'hui, les recruteurs NBA voient tout (vidéo, données) :
  un joueur qui domine dans une petite fac peut percer.
- **Transfer portal** : depuis 2021, changer d'université sans perdre d'année est devenu courant.
  Les joueurs partent souvent pour le temps de jeu.
- **Argent** : NIL (droit à l'image) depuis 2021 ; partage de revenus entre universités et joueurs et
  limites d'effectif (15 en basket masculin) à la place des limites de bourses depuis 2025 _(à vérifier)_.

### L'argent et le NIL au lycée

- Depuis 2021, de nombreux États autorisent les lycéens à être rémunérés pour leur image (NIL), sous
  conditions (pas de logo du lycée, pas de lien avec le recrutement). D'autres l'interdisent encore
  _(liste à vérifier et à tenir à jour)_. En 0.7, le jeu propose des contrats NIL locaux partout.
- Les paiements de « boosters » pour influencer un recrutement restent interdits par la NCAA.
- Les frais d'une prep school nationale dépassent souvent 50 000 $ par an, mais les meilleurs
  espoirs y sont généralement aidés financièrement.

### Les résultats scolaires comptent vraiment

**Au lycée**, la plupart des États imposent un minimum scolaire pour jouer. Au Texas, par exemple,
la règle « no pass, no play » rend inéligible pendant plusieurs semaines un élève qui échoue dans une matière.

**Pour jouer en NCAA Division I** (éligibilité initiale, via le NCAA Eligibility Center) :

| Critère                                | Règle                                                                                                                             |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Cours obligatoires (« core courses »)  | 16 cours sur les 4 ans de lycée : 4 anglais, 3 maths, 2 sciences, 1 anglais/maths/sciences en plus, 2 sciences sociales, 4 autres |
| Verrouillage                           | 10 de ces 16 cours validés **avant la dernière année**, dont 7 en anglais, maths ou sciences                                      |
| Moyenne des core courses ≥ 2,3 (sur 4) | **Qualifié** : bourse, entraînement et matchs dès la première année                                                               |
| Moyenne entre 2,0 et 2,299             | **Redshirt académique** : bourse et entraînement, **mais aucun match** la première année                                          |
| Moyenne < 2,0                          | **Non qualifié** : ni bourse sportive, ni entraînement, ni match la première année en D1                                          |
| Tests SAT / ACT                        | Plus exigés en D1 et D2 depuis 2023                                                                                               |

Les voies de rattrapage réelles : une année de **prep school post-bac**, la **fac communautaire** (JUCO,
NJCAA) avant de rejoindre une D1, ou une voie pro (G League, étranger).

**À l'université**, il faut rester éligible : un nombre minimum de crédits par semestre, une moyenne minimale
et une progression vers le diplôme (environ 40 % du diplôme validé à l'entrée en 3e année, 60 % en 4e,
80 % en 5e). L'équipe entière est aussi notée (APR) : sous le seuil, le programme peut être privé de
phase finale. C'est arrivé à UConn en 2013.

**Règle NBA** : il faut avoir 19 ans dans l'année de la draft et être sorti du lycée depuis au moins un an
(d'où les « one-and-done »).

## 2. Traduction en jeu (proposition)

Principe : **peu de gestion, beaucoup de dilemmes**. Aucun emploi du temps ni cours à gérer.

### Profil des programmes

Chaque lycée et chaque université a 4 notes, visibles au moment de choisir :

| Note            | Effet                                                                     |
| --------------- | ------------------------------------------------------------------------- |
| **Encadrement** | Vitesse de progression des attributs                                      |
| **Exposition**  | Visibilité auprès des recruteurs (lycée) et des scouts NBA (fac)          |
| **Niveau**      | Force de l'opposition : stats plus dures à produire, mais qui valent plus |
| **Concurrence** | Profondeur de l'effectif, donc risque de banc                             |

Le temps de jeu découle de ta note face à la profondeur de l'effectif. Or les minutes nourrissent tout :
progression, statistiques, visibilité. Aller dans le plus gros programme n'est donc pas toujours le bon choix.

### La scolarité : une jauge, un choix par saison

- Une seule statistique visible : la **moyenne (GPA, 0 à 4)**.
- Une fois par saison, un choix rapide de **priorité** :
  - **Basket à fond** : progression accélérée, moyenne en baisse, fatigue en hausse ;
  - **Équilibre** : effets neutres ;
  - **Études** : moyenne en hausse, progression ralentie, relations avec les profs et la famille meilleures.
- Le style de vie et l'entourage modulent la jauge. _Studieux_ et _Parents très présents_ aident ;
  _Insouciant_ pèse. Plus tard, l'argent pourra payer du soutien scolaire.
- Des événements ponctuels complètent le tout : examen raté la veille d'un match décisif, prof exigeant,
  tentation de tricher (gros risque de scandale), etc.

### Des seuils dramatiques, pas de la paperasse

- **Lycée** : moyenne trop basse → événement « no pass, no play » : matchs manqués, visibilité perdue.
- **Fin de lycée** : vérification NCAA → qualifié / redshirt académique / non qualifié, avec les vraies
  voies de rattrapage (prep school, JUCO, pro). C'est un tournant de carrière, pas une sanction sèche.
- **Université** : progression vers le diplôme ; un échec rend inéligible pour un semestre.
- **Recrutement** : une moyenne faible fait fuir certaines universités exigeantes et réduit les offres.

### Plan B

La progression vers le diplôme est conservée. Si la carrière s'arrête (blessure, pas de draft), elle
détermine la suite : reconversion, épilogue, legacy. Bien étudier ne fait pas une star, mais évite la
chute libre.

### Caractère et relations

Ces choix nourrissent les relations avec le coach, les coéquipiers, la famille et les profs, et font évoluer
le mental : un joueur qui sacrifie tout au basket gagne en éthique de travail, mais peut perdre en sang-froid
si tout s'effondre.

## 3. Calendrier d'intégration

| Version                | Contenu                                                                                                                               |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| 0.6 « Yamcha » (lycée) | Profils de programmes, choix du lycée, GPA, priorité de saison, « no pass, no play », vérification d'éligibilité NCAA en fin de lycée |
| 0.7 « Puar » (argent)  | Soutien scolaire payant, NIL qui distrait des études                                                                                  |
| 0.8 « Chi-Chi » (NCAA) | Qualifié / redshirt / non qualifié, JUCO et prep school, progression vers le diplôme, transfer portal                                 |
| 0.10 « Pilaf » (NBA)   | Plan B : reconversion et épilogue selon la scolarité                                                                                  |

## Sources à consulter au moment du développement

- NCAA Eligibility Center — _Guide for the College-Bound Student-Athlete_ (édition en vigueur)
- NCAA Research — _Estimated Probability of Competing in College Athletics / in Professional Athletics_
- UIL (Texas) — règles « no pass, no play »
- Convention collective NBA (âge minimum pour la draft)
