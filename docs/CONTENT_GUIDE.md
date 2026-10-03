# Écrire un événement

Un événement = **une structure** (YAML, dans `packages/content/src/events/`) + **ses textes**
(YAML, dans `packages/content/src/locales/fr/events/`). Aucune ligne de code à écrire.

## 1. La structure

```yaml
- id: hs.team_dinner # unique, en minuscules : phase.nom
  phase: high_school
  when: { flags: [hs_started], minTurn: 2 } # conditions d'apparition (facultatif)
  weight: 10 # probabilité relative d'être tiré (défaut 10)
  rarity: common # common | uncommon | rare | legendary
  once: true # une seule fois par carrière
  cooldown: 4 # ou : délai en tours avant de revenir
  scene: { location: home, with: teammate, mood: fun }
  options: # toujours 4 options : a, b, c, d
    - id: a
      effects: [{ attribute: leadership, delta: 2 }, { relation: teammates, delta: 8 }]
    - id: b
      check: { attributes: { passing: 1, basketballIQ: 1 }, difficulty: 45 } # test de réussite
      onSuccess: [{ relation: coach, delta: 6 }]
      onFailure: [{ status: morale, delta: -4 }]
    - id: c
      requires: { relations: { coach: { min: 5 } } } # sinon : option grisée
      effects: [{ setFlag: coach_trust }]
    - id: d
      effects: [{ followUp: hs.team_dinner_sequel, inTurns: 3 }] # suite dans 3 tours
```

### Conditions (`when`, `requires`)

| Clé                                                           | Exemple                                                       |
| ------------------------------------------------------------- | ------------------------------------------------------------- |
| `stage`, `schoolYear`                                         | `stage: [preseason]`, `schoolYear: [freshman]`                |
| `minTurn`                                                     | `minTurn: 3`                                                  |
| `flags` / `notFlags`                                          | `flags: [varsity]`, `notFlags: [ankle_injury]`                |
| `position`, `background`, `lifestyle`, `entourage`            | `lifestyle: [gym_rat, student]`                               |
| `attributes`, `status`, `relations`                           | `attributes: { threePoint: { min: 50 } }`                     |
| `overall` (note générale)                                     | `overall: { min: 44 }`                                        |
| `role` (rôle dans l'équipe)                                   | `role: [starter, star]`                                       |
| `gpa` (moyenne scolaire, 0 à 4)                               | `gpa: { max: 1.99 }`                                          |
| `stars` (étoiles du recrutement) / `offers` (nombre d’offres) | `stars: { min: 3 }`                                           |
| `schoolType`                                                  | `schoolType: [public, private]` (`national_prep`)             |
| `cash` (argent disponible)                                    | `cash: { min: 500 }`                                          |
| `collegeTier` (niveau de l’université)                        | `collegeTier: [power, mid_major]` (`low_major`, `d2`, `juco`) |
| `draft` (projection à la draft)                               | `draft: [lottery, first_round]` (`second_round`, `undrafted`) |
| `job` (petit boulot) / `services` (abonnements)               | `job: [none]`, `services: [trainer]`                          |
| `age` (âge du joueur) / `nbaSeasons` (saisons NBA terminées)  | `age: { min: 34 }`, `nbaSeasons: { max: 0 }`                  |
| `winPct` (victoires de la saison, 0 à 1, dès 4 matchs)        | `winPct: { min: 0.7 }`                                        |
| `recentWins` (victoires sur les 5 derniers matchs)            | `recentWins: { max: 1 }`                                      |

### Effets

| Effet                                                                        | Exemple                                                                           |
| ---------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Attribut (0-99)                                                              | `{ attribute: threePoint, delta: 2 }`                                             |
| Jauge (0-100) : `morale`, `fatigue`, `reputation`                            | `{ status: fatigue, delta: 10 }`                                                  |
| Relation (-100 à 100) : `coach`, `family`, `teammates`, `teachers`, `mentor` | `{ relation: coach, delta: 5 }`                                                   |
| Drapeau (mémoire d'un choix)                                                 | `{ setFlag: rival_friend }` / `{ clearFlag: … }`                                  |
| Suite programmée                                                             | `{ followUp: hs.rival_showdown, inTurns: 3 }` + `followUpOnly: true` sur la suite |
| Résultat du match phare (moment décisif)                                     | `{ gameResult: win }` / `{ gameResult: loss }`                                    |
| Stat ajoutée au match phare                                                  | `{ gameStat: pts, delta: 2 }` (`pts`, `reb`, `ast`, `stl`, `blk`, `tov`)          |
| Priorité de la saison                                                        | `{ setFocus: academics }` (`basketball`, `balanced`, `academics`)                 |
| Variation de la moyenne                                                      | `{ gpa: 0.2 }`                                                                    |
| Transfert de lycée                                                           | `{ transferSchool: national_prep }` (`powerhouse`)                                |
| Gain ou dépense d’argent                                                     | `{ money: 1500 }` / `{ money: -500 }`                                             |
| Abonnement à un service mensuel                                              | `{ subscribe: trainer }` (`tutor`, `physio`) / `{ unsubscribe: all }`             |
| Petit boulot                                                                 | `{ setJob: fast_food }` (`gym`, `none`)                                           |
| Prolongation de contrat NBA (part de la valeur sur le marché)                | `{ extension: 0.9 }`                                                              |
| Transfert vers une autre équipe NBA                                          | `{ trade: true }`                                                                 |
| Image auprès des marques (0-100)                                             | `{ image: -10 }`                                                                  |
| Tournoi Team USA (apport du joueur, 0 à 4) / convocation déclinée            | `{ nationalTeam: 2 }` / `{ declineNationalTeam: true }`                           |
| Revalorisation du principal sponsor / changement d'équipementier             | `{ sponsorRaise: 0.2 }` / `{ sponsorSwitch: true }`                               |
| Blessure / retour anticipé (matchs d'absence en moins)                       | `{ injure: moderate }` (`minor`, `severe`) / `{ heal: 10 }`                       |

### Test de réussite

Moyenne pondérée des attributs listés, comparée à `difficulty` : même niveau = 50 % de chances,
6 points au-dessus ≈ 73 %. Le moral et la fatigue ajustent un peu. Bornes : 5 % à 95 %.
Repères pour un freshman (attributs ~35-45) : **40** facile, **45** moyen, **50** dur, **55** exploit.
Le joueur voit « Favorable / Incertain / Risqué », jamais le pourcentage.

### Scène

- `location` : `hs_gym`, `school`, `home`, `street_court`, `locker_room`, `coach_office`, `hospital`, `arena`, `press_room`
- `with` : `coach`, `parent`, `mother`, `brother`, `mentor`, `teammate`, `rival`, `teacher`, `friend`, `trainer`, `agent`, `reporter`
- `mood` : `calm`, `tense`, `fun`, `sad`, `celebration`

### Options payantes

`cost: 220` sur une option : elle affiche son prix, reste grisée si le joueur n'a pas assez d'argent,
et le montant est déduit quand il la choisit. Chaque tour, le moteur verse l'argent de poche (selon le
milieu, moins les frais de scolarité payés par la famille), le salaire du petit boulot, et prélève les
services (résiliés automatiquement si le joueur ne peut plus payer).

### Draft et G League

Phases `draft` (étapes `combine`, `workouts`, `draft_night`, `summer_league`) et `g_league`. La soirée de
draft est jouée par le moteur juste après le choix de l'étape `draft_night`.

Drapeaux posés par le moteur : `drafted_r1`, `drafted_r2`, `drafted_early_r2` (choix ≤ 45), `undrafted`,
`nba_interest` (fin de saison de G League réussie), `draft_eligible_gl` (jamais passé par la draft, 19 ans),
`gleague_exhausted`. Drapeaux de choix lus en fin de phase : `contract_nba`, `contract_two_way`,
`contract_exhibit10`, `contract_gleague`, `contract_overseas`, `declared_draft`, `retire`.

### Carrière NBA

Phase `nba` : présaison, saison régulière (82 matchs), playoffs sur 2 tours (deux séries au meilleur des
7 matchs par tour), intersaison, été. Repères de difficulté pour un joueur NBA (attributs ~70-85) :
**66** facile, **72** moyen, **76** dur, **82** exploit.

Drapeaux posés par le moteur : `all_star` (sélection de mi-saison), `injured`, `playoffs_qualified` /
`playoffs_missed`, `playoffs_deep` (qualifié pour les deux dernières séries), `playoffs_out` (éliminé),
`playoffs_over` (saison terminée), `free_agent` (contrat terminé à l'intersaison), `extension_eligible`
(rookie après sa 3e saison), `traded`, `changed_team`, `new_contract_season` (vient de signer : pas de
transfert subi), `champion_ring`, `award_<récompense>`. Drapeaux de choix lus en fin de saison :
`retire`, `contract_overseas`. `dynamic: free_agency` génère les offres (équipe actuelle, offre la plus
chère, prétendant au titre, ou étranger / retraite). Variable de texte : `{{team}}`.

### Sponsors

Les marques (`packages/data/brands/brands.json`, noms dans le pack) font des offres selon la **popularité**
du joueur (réputation, rôle, distinctions de la dernière saison, marché de l'équipe, image). Un seul contrat
par catégorie (chaussures, boisson, high-tech, jeu vidéo, automobile, assurance, luxe). Les obligations
ajoutent de la fatigue chaque tour ; sous 30 d'image, une marque invoque sa clause morale.

Drapeaux posés par le moteur : `sponsor_interest` (des marques veulent le joueur), `sponsored`, `shoe_deal`,
`signature_shoe`. `dynamic: sponsor_offer` génère jusqu'à trois offres et une négociation ; les textes ont
`result`, `resultNegotiated` et `resultNoDeal`. Variables de texte : `{{brand}}` (principal sponsor),
`{{signatureBrand}}`.

### Sélections nationales

L'été, le moteur convoque les meilleurs joueurs avec Team USA : Coupe du monde U17 (années paires, lycéens
de 17 ans au plus), U19 (années impaires, 19 ans au plus), Coupe du monde FIBA et Jeux olympiques (stars
NBA). Drapeaux : `intl_invite`, `intl_<compétition>` pendant la convocation, `gold_<compétition>` après un
titre. L'effet `nationalTeam` joue le tournoi (poules, quart, demie, finale ou match pour la 3e place).
Variables de texte : `{{tournament}}` (avec l'article pour les seniors), `{{year}}`.

### Anti-répétition et variantes

Un événement de poids **500 ou plus** est structurel (décision de calendrier : choix du lycée, draft, free
agency…) : il ne subit qu'une légère usure. En dessous, l'événement est narratif : son poids baisse fortement à
chaque apparition, encore plus s'il est récent, et selon sa fréquence dans les carrières précédentes du joueur
(mémoire du profil). Pour varier, préférer des conditions de contexte (poste, rôle, âge, `winPct`,
`recentWins`, `schoolYear`) à un poids élevé.

Un événement qui revient chaque année peut avoir des textes par année : `variants.<année>` (ex.
`variants.junior`) remplace `text` quand il existe.

### Événements dynamiques

`dynamic: school_choice` (choix du lycée), `dynamic: commitment` (engagement universitaire), `dynamic: transfer_portal` (transfert universitaire) et `dynamic: free_agency` (offres NBA) et `dynamic: sponsor_offer` (marques) : les
options sont générées par le moteur (lycées de la région, offres reçues). Le contenu déclare 4 options
vides (a à d) et, dans les textes, un seul `result` avec les variables `{{school}}` ou `{{target}}`.

Drapeaux posés par le moteur : `school_chosen`, `transferred`, `committed`, `ncaa_qualifier` /
`ncaa_redshirt` / `ncaa_nonqualifier` (fin du lycée). Ajouter `vsProgram: true` à un test le rend plus
difficile dans un grand programme.

### Moments décisifs

Pendant la saison régulière (et les playoffs), chaque tour joue une semaine de matchs. Le dernier match
de la semaine est le **match phare** : un événement avec `gameResult` / `gameStat` en décide l'issue.
Drapeaux posés automatiquement par le moteur : `varsity` / `jv` (essais), `playoffs_qualified` /
`playoffs_missed` (fin de saison régulière).

### Calendrier

`src/events/calendar.yaml` décrit un calendrier par phase de carrière (`high_school`, `ncaa`) : les libellés
des années et la saison type (phases, nombre de tours, dates, matchs). Le moteur décide des transitions
(année suivante, sortie du lycée, JUCO, draft). Chaque tour de `regular_season` joue sa part des matchs.
Un événement ne s'affiche que dans la phase indiquée par son champ `phase`.

Drapeaux de l'université posés par le moteur : `redshirt_year` (année sans match), `redshirt_used`,
`rerouted_juco`, `juco_transfer`, `transferred_college`, `conference_champion`, `march_madness` /
`no_tournament` (fin de saison régulière), `eligibility_exhausted`. Un événement pose `declared_draft`
pour envoyer le joueur à la draft en fin d'année. Variables de texte : `{{college}}`, `{{projection}}`.

## 2. Les textes

```yaml
hs:
  team_dinner:
    title: Soirée pizza
    text: 'Le capitaine organise une soirée pizza chez {{firstName}}…'
    options:
      a:
        label: Mettre l'ambiance
        result: Tu fais rire tout le monde. # option sans test
      b:
        label: Parler tactique
        success: Le coach t'entend et sourit. # option avec test
        failure: Tu t'emmêles les pinceaux.
```

- Variables : `{{firstName}}`, `{{lastName}}`, `{{city}}`.
- Mettre le texte entre guillemets s'il contient « : » ou commence par « ».
- Les espaces insécables français sont ajoutés automatiquement.

## 3. Vérifier

`pnpm test` contrôle automatiquement : structure valide, 4 options, textes présents pour chaque option,
suites existantes, et joue 2 000 carrières simulées (aucun blocage, chaque événement atteignable, variété).

## Règles d'écriture

- **Toujours un vrai dilemme** : chaque option gagne quelque chose et en coûte une autre.
- **Pas d'option évidente** : une option « parfaite » tue le choix.
- **Tutoiement**, phrases courtes, ton vivant.
- **Aucun vrai mineur nommé** : les lycéens (coéquipiers, rivaux) sont fictifs.
