# Changelog

Toutes les évolutions notables du jeu sont consignées ici.
Format : [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/). Règles de version : [docs/VERSIONING.md](docs/VERSIONING.md).

## [Non publié] « Broly »

La refonte des cartes et des choix, sur le principe des meilleurs jeux de carrière en choix, adaptée au basket.

### Modifié

- **Plus de « Réussite » ni d'« Échec »** (2.14.0-broly.2) : le test d'un choix reste caché. Le cadre du résultat prend la couleur du bilan des effets (doré s'il est bon, rouge s'il est mauvais, sarcelle s'il est partagé), et une ligne dit ce qui a pesé : ta nature (« Lumière : à contre-nature, ça a pesé contre toi. ») ou la qualité clé du test (« Sang-froid : ça a pesé. »).
- **Carte d'événement épurée** : un emoji de thème au-dessus du titre (lieu de la scène, mercato, moment décisif…), le texte, puis les choix. La ligne de contexte disparaît et l'objectif du coach passe dans la fiche du joueur.
- **Le bilan de saison devient sa propre carte**, après le résultat du choix (« Continuer »), sans second cadre ni détail des matchs.
- **Mercato en lignes compactes** (remplace les cartes en grille de la 2.14.0-broly.1). Chaque offre montre le club avec son logo et sa ligue, l'ambition de l'équipe et les clauses en pastilles, puis « salaire par an · durée, jusqu'en … » et le rôle prévu. La prolongation porte l'étiquette « Prolonger ».
- **Changement d'équipe sans annonce** : la fenêtre plein écran disparaît. La ligne du club s'illumine un instant dans la fiche du joueur.
- **Ta nature se choisit au tout premier tour** (2.14.0-broly.3), avant le lycée ou le club, toujours hors du temps. Les quatre natures s'affichent l'une sous l'autre, chacune avec son emoji (🎯 la gâchette, 🧱 le besogneux, 🧭 le général, 🌟 le soliste), ce qu'elle sert et ce qu'elle coûte.
- **L'argent de chaque tour reste en coulisses** : le détail « Argent ce tour-ci » disparaît, et la pastille d'argent ne montre plus que ce que le choix rapporte ou coûte (prix, gain, perte), pas l'argent de poche ni le salaire.
- L'événement du prof mentor (lycée) demande une relation avec les profs de 12 au lieu de 15 : l'avant-saison, souvent jouée en coulisses, ne lui laissait presque plus de place.

### Ajouté

- **Mention d'inspiration** (2.14.0-broly.4) : le pied de page indique que le jeu est inspiré du jeu de football Destiny Eleven, adapté au basket (lien vers son site), en français et en anglais. Le README le précise aussi : seule l'idée d'une carrière racontée en choix est reprise, tout le reste (code, textes, graphismes, données, réglages) est propre à Hardwood Destiny.
- **Nouveau README**, avec des captures d'écran du jeu prises automatiquement : `pnpm screenshots` joue une carrière reproductible (hasard et date fixés) dans un navigateur et photographie chaque type d'écran ; une automatisation GitHub les refait à chaque envoi sur `main` et `develop`, et les enregistre si elles ont changé.

### Retiré

- **Les logos officiels des clubs ne sont plus versionnés** : ce sont des marques protégées. Ils restent utilisables en local (dossier ignoré par Git) ; sans eux, le jeu affiche les écussons aux initiales des clubs.

### Corrigé

- Un « −1 Discipline » apparaissait dès le premier choix : le lent retour de la discipline vers 50 reste en coulisses, seule une discipline bougée par le choix lui-même s'affiche.
- L'offre surprise des recruteurs reste tirée au premier vrai choix de la carrière, après celui de la nature.
- Une progression négative s'affichait « +-1 » (par exemple « Finition +-1 ») : elle s'affiche désormais « -1 ».

## [2.13.0] « Karin » — 2026-12-02

Un rythme plus rapide : une saison se joue en un ou deux événements, puis le bilan.

### Modifié

- **L'avant-saison devient facultative**, comme l'intersaison et l'été. Elle n'est proposée que s'il y a une vraie décision à prendre (choix du lycée, premier jour, essais, offres…), ou environ une fois sur trois pour un événement ordinaire. Sinon ses semaines se jouent en coulisses, ainsi que les premiers matchs de la saison régulière, et le choix de la saison tombe en pleine saison.
- **Les playoffs se jouent dans le choix de la saison régulière**, avec le bilan dans la foulée. Ils gardent leur propre choix pour une vraie décision, une fois sur deux quand l'équipe est qualifiée (les grands soirs de playoffs), et une fois sur cinq quand elle les a manqués.
- Le rythme est réglé dans le calendrier : phases facultatives, phases jouées avec le choix précédent, et chance de garder un choix.
- Sur 150 carrières simulées par nationalité, une saison compte désormais environ 2,7 choix en Europe (au lieu de 4), 3,7 en NBA (au lieu de 4,7), 3,2 chez les jeunes en France (au lieu de 4,3) et 4,5 en NCAA (au lieu de 5,5, où le recrutement et la draft pèsent beaucoup). Les vraies décisions (recrutement, draft, contrats, sélections) restent toutes proposées.

## [2.12.0] « Tao Pai Pai » — 2026-12-02

Ta nature de joueur, et des choix qui la mettent à l'épreuve.

### Ajouté

- **Ta nature** : au premier vrai match, dans les tout premiers tours de la carrière et sans faire avancer le calendrier, tu décides qui tu es sur un terrain. Il y a quatre natures : la gâchette, le besogneux, le général et le soliste. Chacune dit ce qui te sert et ce qui te coûte. Les carrières déjà commencées la choisissent au tour suivant.
- **L'esprit des choix** : quand un événement oppose une option qui sert ta nature à une option qui la dessert, les deux portent une étiquette (Effort, Va-tout, Collectif, Racines, Lumière, Ego…). L'étiquette est dorée si elle te sert, prune si elle te dessert. C'est le cas d'environ un tour sur quatre, pour qu'elles gardent leur impact. Dans ta nature, un test de réussite est un peu plus facile (+8 %) et un choix sans test donne un peu de moral (+3). À contre-nature, c'est l'inverse.
- Le résultat le dit (« Collectif : c'est tout toi, et ça a pesé. »), la fiche du joueur affiche ta nature, et l'écran de fin compte tes choix faits dans ta nature et à contre-nature, et combien ont bien tourné.

### Modifié

- **La carte de choix tient à l'écran** : les options s'affichent en grille de deux colonnes sur grand écran, les marges sont réduites et le tableau du moment décisif tient sur moins de hauteur.
- Les étiquettes « Favorable », « Incertain » et « Risqué » disparaissent des choix, tout comme les caractères (Bosseur, Audacieux…) affichés sur chaque option. Ces caractères continuent de forger ta personnalité en coulisse.

## [2.11.3] « Bora » — 2026-12-02

Les emojis sont de retour pour habiller le jeu, et les pages du profil sont redessinées.

### Modifié

- **Badges, Quêtes et Boutique ont un nouvel en-tête** : bouton Retour à gauche, titre centré précédé de son emoji (🏅, 🎯, 🛒).
- **Badges** : la progression et le Platine sont regroupés dans une carte blanche, chaque catégorie a sa propre carte avec son emoji et son compteur en pastille. Un badge débloqué devient doré avec l'emoji de sa catégorie (bleu pour le Platine 💎), un badge à débloquer reste lisible avec un petit cadenas.
- **Quêtes** : la série s'ouvre sur une flamme 🔥, les sections ont leur emoji (📅 du jour, 🗓️ de la semaine, 👑 légendaire), les récompenses sont en pastilles et le défi légendaire en carte dorée.
- **Boutique** : les jetons 🪙 et l'introduction tiennent dans une carte, chaque section et chaque avantage a son emoji, les objets sont des cartes claires.
- **Création** : les cartes d'origine, d'adolescence, d'entourage et de rêve affichent un emoji au-dessus du titre (le drapeau du pays pour les rêves en sélection).

### Technique

- Les emojis sont choisis à un seul endroit (`apps/web/src/lib/emoji.ts`) : des objets et des symboles, jamais de visages ni de personnages, affichés en décoration (masqués aux lecteurs d'écran) et jamais dans les textes traduits.

## [2.11.2] « Bora » — 2026-12-02

Une création qui se termine en beauté.

### Modifié

- **L'étape « Ton destin commence » est redessinée** en fiche de joueur : le pays en pastille, le nom en grand, le lieu de naissance et la main, « Changer de nom » en lien discret, et le poste dans une pastille dorée. Les six valeurs de départ (Tir, Jeu, Déf, Phy, Men, Rép) s'affichent en cases. Origine, adolescence et entourage apparaissent en petites cartes, le rêve de gosse en carte dorée avec sa mise. Un grand bouton orange lance la carrière. Sur téléphone, tout s'empile sur une colonne.

## [2.11.1] « Bora » — 2026-12-02

Un accueil plus soigné.

### Modifié

- **La carte Carrière de l'accueil est redessinée** : une carte blanche assortie au reste du jeu. Sans carrière en cours, elle invite à « Écris ta légende » avec un grand bouton orange. Avec une carrière en cours, elle montre le joueur (nom, drapeau, poste, âge), son équipe et sa saison, sa note, et les boutons « Reprendre ma carrière » et « Nouvelle carrière ».
- La mention « Mode Ironman — une seule sauvegarde, aucun retour en arrière » disparaît de l'accueil.

### Ajouté

- **Pied de page** sur toutes les pages : « HARDWOOD DESTINY · Écrivez votre légende du basketball · Créé par Mathéo Fauvel », et la version du jeu juste en dessous. Le nom de l'auteur vient du `package.json` racine.

## [2.11.0] « Bora » — 2026-12-02

Parler au monde : Hardwood Destiny se joue en français ou en anglais.

### Ajouté

- **Le jeu entièrement en anglais** : interface, création, noms de pays et d'États, et les 366 événements (parcours américain et parcours français). Le choix de la langue se fait en haut à gauche de l'accueil (bouton « FR » ou « EN », avec les drapeaux) ; il est retenu d'une visite à l'autre, et à la première visite le jeu prend la langue du navigateur.
- **Barre du haut de l'accueil** : un bouton rond en haut à droite ouvre le panneau de profil (vestiaire des légendes, badges, quêtes et ta série de jours, boutique et tes jetons).
- Les nombres, les moyennes et les montants suivent la langue : « 12,4 » et « 1 250 $ » en français, « 12.4 » et « $1,250 » en anglais.
- Test de traduction : une langue proposée doit avoir toutes les clés du français, avec les mêmes variables.

### Corrigé

- Convocations en sélection : « pour la la Coupe du monde » devient « pour la Coupe du monde ».
- Le rang de draft dans le palmarès (« 1er », « 12e ») n'est plus écrit en dur dans le code.

## [2.10.0] « Upa » — 2026-12-02

Recentrage sur la carrière joueur : les autres modes reviendront un par un.

### Supprimé

- **Défi du jour** et **duel entre amis** (le lien de défi) : l'accueil ne propose plus que la carrière, avec les quêtes, la boutique, les badges et le vestiaire des légendes. Les avantages de la boutique s'appliquent désormais à toutes les carrières.
- La carte de partage de fin de carrière renvoie vers le jeu, sans lien de défi.

### Corrigé

- Une carrière effacée du vestiaire des légendes pouvait réapparaître au démarrage, tant que sa sauvegarde terminée restait chargée.

## [2.9.0] « Arale » — 2026-12-02

Le vestiaire des légendes : toutes tes carrières au même endroit, avec leur fiche détaillée.

### Ajouté

- **Vestiaire des légendes** (remplace la galerie des carrières) : toutes les carrières terminées, avec leur rang au score de carrière, triées par date, par points ou par saisons NBA. Une carrière peut être épinglée en tête de liste, ou effacée après confirmation (les badges qu'elle a débloqués restent acquis).
- **Fiche détaillée** de chaque carrière : tempérament, identité de jeu, rêve de gosse (accompli ou manqué), gains, valeur au sommet, traits, et le tableau saison par saison (équipe, rôle, matchs, points, rebonds, passes, titres et distinctions). Disponible pour les carrières terminées à partir de cette version.
- **Face à face** : deux carrières comparées côte à côte (rang, points, héritage, saisons NBA, moyennes, titres, distinctions, traits).
- **Copier le résumé** d'une carrière, pour le partager où tu veux.

## [2.8.0] « Général Blue » — 2026-12-02

Les grands moments : des fins de match qui décident d'une saison, un mercato en cartes, un bilan de saison ouvert sur le reste du monde.

### Ajouté

- **Moments décisifs** : au plus un par saison (deux saisons sur trois environ), en saison régulière ou en playoffs, en plus des choix habituels. Une carte à part, au cadre rouge et or, avec le tableau d'affichage (score, temps restant, enjeu) : dernière possession, lancers francs ou stop défensif. L'issue décide du match, dont le score final reprend le tableau. Six nouveaux moments (lancers francs à l'université, en G League, en NBA et en Europe ; stops défensifs en Europe et chez les jeunes en France).
- **Mercato en cartes** : chaque offre de contrat NBA ou de club européen affiche le rôle prévu dans l'équipe (Remplaçant, Rotation, Titulaire, Star de l'équipe).
- **Suites signalées** : un choix qui entraîne une suite porte l'étiquette « À suivre » ; l'événement qui en découle s'ouvre sur « Suite : … ».
- **Bilan de saison enrichi** : rang dans les courses aux récompenses (MVP, défenseur, rookie en NBA ; MVP, défenseur, meilleur jeune en Europe), reste du monde (champion et MVP de la ligue) et « Autour de toi » (relation avec le coach, vestiaire, famille, discipline, traits gagnés dans la saison).
- **Quatorze nouveaux événements** : vie de club (nouveau coach, recrue star et sa suite, conflit de vestiaire, colère des supporters), blessures (rééducation, retour anticipé et sa suite, alerte) et insolites (valises perdues, tournage, légende du playground, maillot mal floqué, nuit bloqués par la neige).

### Modifié

- Les moments de fin de match existants (dernier tir, lancers francs, stop défensif, match 7) ne sortent plus que comme moments décisifs, et peuvent aussi tomber en playoffs. Ils n'affichent pas d'étiquette de caractère.

## [2.7.0] « Hatchan » — 2026-12-01

La personnalité : chaque choix a un caractère, et le joueur se forge un tempérament.

### Ajouté

- **Caractère des choix** (2.7.0-broly.1) : une étiquette colorée au-dessus de chaque option, Bosseur, Audacieux, Meneur, Fidèle ou Star, déduite de ce que le choix implique (travail, prise de risque, vestiaire, fidélité, argent et image). Le résultat rappelle le caractère du choix fait.
- **Tempérament** : le caractère que le joueur choisit le plus souvent (Bosseur, Tête brûlée, Meneur d'hommes, Fidèle, Star), affiché sur la carte joueur après quelques choix ; il peut changer en cours de carrière. Les situations qui lui ressemblent reviennent plus souvent.
- **Valeurs de vie** dans une nouvelle section « Personnalité » de la carte joueur : discipline, relation avec le coach et vestiaire, en jauges. La discipline part de l'adolescence choisie, monte avec les choix de Bosseur, baisse avec ceux de Star, et accélère ou freine la progression (de −15 % à +15 %).

- **Traits** (2.7.0-broly.2) : gagnés par ce que le joueur fait, jamais au hasard, et définitifs ; annoncés dans le résultat du tour et rassemblés dans la carte joueur avec leur effet. Clutch (+12 aux tests sous pression), Rat de salle (progression +20 %), Leader de vestiaire (+8 aux tests avec les coéquipiers, objectifs plus souples), Chouchou du coach (un rang de plus dans la hiérarchie, +10 face au coach), Tireur d'élite (+10 aux tests de tir, contrats +15 %), Mur défensif (+10 aux tests défensifs), Showman (marques +40 %), Bad boy (réputation +10, marques −30 %), Fidèle (prolongations +15 %), Globe-trotter (contrats en Europe +10 %), Increvable (récupération +30 %) ; deux traits négatifs, Fragile (risque de blessure +25 %) et Ingérable (un rang de moins, contrats −15 %). Clutch, Fidèle et Globe-trotter rapportent des points au score final. Seuils calés sur 1 200 carrières simulées (`packages/content/balance/traits.sim.ts`) : 1 à 3 traits par carrière.
- **Identité de jeu** (2.7.0-broly.3) : vers 21 ans, un moment décisif propose trois identités qui collent au profil du joueur (la meilleure marquée « Taillé pour toi ») parmi Shooteur, Créateur, Slasher, Pivot dominant, Défenseur verrouilleur et Couteau suisse. L'identité choisie donne +2 à ses attributs clés, les fait progresser 30 % plus vite, oriente la feuille de match (plus de tirs à trois points, de passes, de lancers francs, de rebonds ou d'interceptions) et ouvre une situation de match qui lui est propre. Elle s'affiche dans la section « Personnalité » de la carte joueur.

### Corrigé

- Une offre de marque pouvait se présenter sans aucune proposition quand l'intérêt des marques était retombé entre-temps.
- L'école d'été universitaire, qui sauve une moyenne fragile, devient une vraie décision d'intersaison (elle n'apparaissait presque plus depuis la 2.6).

## [2.6.0] « Murasaki » — 2026-12-01

Le rythme de Destiny Eleven : deux à quatre choix par saison, le reste se joue en coulisses.

### Modifié

- **Une saison se joue en deux à quatre choix** (contre une dizaine avant) : un choix d'avant-saison, un choix en pleine saison régulière, un en playoffs, puis l'intersaison ou l'été seulement s'il y a une vraie décision à prendre (offres, draft, sélection, contrat). Une carrière compte environ 90 choix au lieu de plus de 200. Chaque choix fait jouer plusieurs semaines : matchs, argent, fatigue, études, progression et recrutement continuent semaine après semaine.
- **Chaque choix pèse plus lourd** : le poids des choix sur les attributs passe de 2,15 à 5,2, pour compenser leur nombre ; les probabilités des grands jalons restent proches de la 2.4 (mesurées sur 800 carrières par profil).
- Les événements incontournables (essais du lycée, engagement universitaire, année blanche, candidature à la draft depuis l'Europe) passent avant les autres ; une phase peut accueillir jusqu'à deux choix de plus pour ne pas en perdre un. Le prochain choix tombe en pleine saison, série en cours.
- L'été du lycée américain est toujours joué (circuit AAU, camps, sélections jeunes).
- La présélection All-Star se décide dès le début de la saison régulière, d'après la saison précédente.
- **Les matchs d'un choix** se résument en cinq cases (matchs, bilan, points, rebonds, passes) ; les matchs importants restent affichés, la liste complète se déplie.
- **Nouveau bilan de fin de saison** : une carte encadrée (or pour un titre ou un objectif atteint, rouge pour un objectif manqué), quatre grandes cases (matchs, points, rebonds, passes), équipe, rôle et bilan, objectif du coach, distinctions, valeur en fin de saison, compétitions dépliables et toutes les statistiques à la demande.
- Une carrière en cours reprend au nouveau rythme ; défi du jour et duel suivent le même rythme.

## [2.5.0] « Général White » — 2026-12-01

Le nouvel écran de jeu : le joueur toujours sous les yeux, un choix par carte, des résultats qui se lisent d'un coup d'œil.

### Ajouté

- **Carte joueur** toujours visible à gauche (au-dessus du choix sur téléphone) : nom, drapeau, âge, poste, note dans une pastille dorée avec sa flèche de progression, réputation et potentiel en étoiles, équipe avec son logo, son niveau et sa note, rôle et contrat. Sections repliables : rêve de gosse et sa mise, statistiques (Tir, Jeu, Défense, Physique, Mental, réputation, moyenne scolaire, jauges de forme et de moral), palmarès, carrière (matchs, points, rebonds, passes, saisons, sélections, gains, frise des équipes). Bandeau du bas : saison et fortune.
- **Valeur marchande** : estimée selon la note, l'âge, le potentiel et la réputation, enregistrée à chaque fin de saison. La carte affiche la valeur actuelle, le sommet et sa courbe, avec un repère à chaque changement d'équipe.

### Modifié

- **Le choix du tour** devient une seule carte : le thème et l'âge en en-tête, le récit, puis de grands boutons centrés avec leur étiquette au-dessus (chances, prix). Un clic choisit l'option, sans bouton de validation ; les touches A à D aussi.
- **Le résultat** se lit d'un coup d'œil : cadre doré pour une réussite, rouge pour un échec, sarcelle sans test ; une pastille par effet (vert, rouge, doré pour l'argent, bleu pour un changement d'équipe), la fatigue présentée en forme (« -7 Forme ») et la qualité qui a décidé d'un test (« Décisif : Tir à 3 points »). Le détail de l'argent se déplie à la demande.
- La barre d'état du haut disparaît : moral, forme, réputation, argent et moyenne sont dans la carte joueur.

## [2.4.0] « Colonel Silver » — 2026-12-01

La nouvelle création, premier pas de la refonte de la carrière : une étape par écran, des parcours de vie, un rêve de gosse à miser et les recruteurs qui viennent te voir jouer.

### Ajouté

- Nouvelle création du joueur (2.4.0-broly.2), une étape par écran avec de grandes cartes à choisir : nationalité, poste, origine, adolescence, entourage, rêve de gosse, puis le récapitulatif. Chaque étape a sa phrase d'ambiance ; choisir une carte fait passer à la suivante.
  - **Origine** : cinq parcours de vie (académie de formation, fils d'ancien pro, enfant des playgrounds, venu d'un autre sport, poussée de croissance tardive), chacun avec ses 5 valeurs de départ affichées pour le poste choisi (Tir, Jeu, Déf, Phy, Men) et sa réputation. Le milieu familial (argent de départ) est tiré selon le parcours. Le joueur tardif grandit plus longtemps ; l'ancien athlète a plus de marge de progression.
  - **Adolescence** : discipline de fer, équilibré ou roi des soirées (travail, fatigue, moral, train de vie, études).
  - **Entourage** : tes parents aux commandes, un agent qui voit grand ou les potes du quartier.
  - **Rêve de gosse** : six rêves proposés selon la nation, de « Jouer en NBA » (±10 points) à « Devenir MVP » (±26). Accompli en fin de carrière, il rapporte sa mise ; manqué, il la coûte. Mises fixées d'après 4 000 carrières simulées (`packages/content/balance/dreams.sim.ts`).
- « Les recruteurs t'ont repéré » (2.4.0-broly.3) : le premier choix de la carrière (lycée aux États-Unis, club des 14 ans en France) devient la dernière étape de la création, en grandes cartes : niveau (Public, Privé, Prep nationale ; Ta ville, Régional, Pôle Espoirs, Centre de formation), nom, ce que le choix représente, frais et notes du programme. Une fois sur dix, une **offre surprise** : la prep school nationale (bourse comprise) ou le centre de formation d'un club pro veut le joueur malgré son niveau.
- Le rêve de gosse apparaît dans le profil (avec sa mise) et dans le décompte des points en fin de carrière, accompli ou manqué.

### Modifié

- Une carrière commencée avant la 2.4 continue : ses anciens choix (milieu, style de vie, entourage à cinq choix) sont traduits dans le nouveau modèle, sans rêve de gosse. Les anciens liens de défi restent valables.
- Nouveau thème « Parquet » (2.4.0-broly.1) : fond orange parquet coupé d'une grande diagonale, police ronde et épaisse (Poppins), cartes blanches très arrondies, boutons en pilule, progression de la création en points. Les cartes de mode prennent des couleurs accordées à l'orange (brun espresso, sarcelle, bordeaux, ocre).
- Plus aucun personnage ni emoji dans le jeu, sauf les drapeaux : les silhouettes des scènes, du profil et de la boutique disparaissent (les maillots sont présentés en échantillons de couleur) ; médailles, jetons et blessures sont écrits en toutes lettres ; le bouton du dé affiche « Tirer au hasard ».

### Technique

- Équilibre mesuré sur 1 500 carrières par profil et par nation, comparé à la 2.3 : même niveau en début de carrière (base des attributs ramenée de 36 à 34,8 pour compenser les parcours d'origine). Seules hausses : les offres surprises (centres de formation en France, grandes universités aux États-Unis).
- Sauvegardes au format 12 ; liens de défi en version 2 (les liens de la version 1 restent lisibles).

## [2.3.0] « Bacterian » — 2026-12-01

Les vrais clubs amateurs français, et un projet rangé par pays pour préparer la refonte de la carrière et le jeu mondial.

### Ajouté

- Les 137 villes françaises ont désormais leur **vrai club amateur** (2.3.0-broly.2) : « ASPTT Nantes Basket », « Avenir de Rennes Basket », « SMUC Marseille Basket », « Basket Club Dionysien »… au lieu d'un nom inventé (« Basket Club Nantes »). Ils apparaissent partout : choix du club, saisons, adversaires, palmarès, annonces de changement d'équipe.
  - Un club distinct du club professionnel de la ville a été choisi chaque fois qu'il existe. Sinon, c'est la section amateur ou les équipes de jeunes du club pro (Saint-Quentin, Denain, Gravelines, Charleville-Mézières, Hyères, Fos-sur-Mer, Blois), ou le club voisin (Vichy → Cusset, Le Robert → Le Lamentin).
  - La source consultée pour chaque club est conservée dans `packs/real/sources/fr_amateurs.json`.
  - Les écussons en attendant les logos affichent les initiales du club (« PBA », « SMUC »…). Les dossiers des logos sont prêts : `logos/fr/amateurs/` (137 manquants dans `MANQUANTS.md`).

### Technique

- Projet réorganisé, sans aucun changement de jeu (vérifié : 240 carrières simulées donnent des résultats identiques avant et après, à ordre de lecture des événements égal) :
  - données et contenu rangés **par pays**, prêts pour le jeu mondial : `data/nations/<pays>/` (lieux, noms, clubs, lycées, universités, personnes réelles) ; les clubs européens sont répartis dans le dossier de leur nation ; événements et textes dans `us/`, `fr/` et `shared/` ;
  - logos rangés par pays puis par championnat (`logos/us/nba/`, `logos/fr/betclic-elite/`…) ;
  - textes de l'interface découpés en 9 fichiers par thème (`locales/fr/ui/`) au lieu d'un seul de 1 379 lignes ;
  - moteur : la carrière est rangée par parcours (`career/us`, `career/europe`, `career/pro`), les tests comme le code ;
  - interface : `hooks/`, `lib/` et `save/` séparés des écrans, feuilles de style rangées par zone.
- Le nouvel ordre de lecture des événements modifie les tirages au sort d'une partie donnée, mais pas les règles ni l'équilibre.

### Documentation

- Feuille de route : la refonte de la carrière (deux à quatre choix par saison, nouvelle création, nouvel écran de jeu, personnalité, grands moments, liste de toutes les carrières) arrive de la 2.4 à la 2.9. Les équipes américaines réelles, prévues dans la 2.3, passent en 2.10 ; le reste du plan est décalé d'autant.

## [2.2.4] « Giran » — 2026-11-17

Plus aucun logo sur fond blanc.

### Corrigé

- Logos à fond transparent pour Saint-Étienne, Loon-Plage, Charleville-Mézières, Lyon SO, Besançon, SCAB, Les Sables Vendée, Beşiktaş, Hapoel Tel Aviv et Metropolitans 92 : ils s'affichaient dans un carré blanc ou sombre. Les 110 logos ont été contrôlés un par un (coins transparents).
- `pnpm logos` refait désormais la version allégée de tout logo remplacé, quelle que soit la date du nouveau fichier (empreinte du contenu, dans `logos-web/.sources.json`). Auparavant, un fichier remplacé par un autre plus ancien était ignoré.

## [2.2.3] « Giran » — 2026-11-17

Les vrais logos des 80 clubs européens, et des logos beaucoup plus légers.

### Ajouté

- Logos des 80 clubs européens (Betclic ÉLITE, ÉLITE 2, NM1, Pôle France, grands clubs étrangers), affichés partout où un club apparaît.

### Modifié

- Logos allégés : `pnpm logos` produit désormais une version de 128 px de chaque logo (dossier `logos-web/`), seule embarquée dans le jeu. Les 110 logos passent de 11,4 Mo à moins de 2 Mo, ce qui garde un premier chargement rapide sur téléphone. Les originaux déposés ne sont jamais modifiés.
- Tous les formats d'image sont acceptés dans les dossiers d'équipe (SVG, PNG, WebP, JPEG, GIF, AVIF), y compris avec une extension en majuscules. Auparavant, un logo en JPEG ou en GIF n'apparaissait pas dans le jeu.

## [2.2.2] « Giran » — 2026-11-17

Logos NBA plus lisibles sur le fond sombre du jeu.

### Corrigé

- Logos des Chicago Bulls, Dallas Mavericks, Detroit Pistons et Miami Heat : affichés dans un carré blanc, ils ont désormais un fond transparent.
- Logo des Houston Rockets : presque invisible tant il était petit, il occupe maintenant toute sa place.
- Logos à texte sombre (Portland Trail Blazers, San Antonio Spurs, Utah Jazz) : peu lisibles sur le fond de nuit. Un fin liseré clair entoure désormais chaque vrai logo, ce qui garde aussi lisibles les logos à venir.

## [2.2.1] « Giran » — 2026-11-17

Les vrais logos des 30 équipes NBA.

### Ajouté

- Logos officiels des 30 équipes NBA (pack réel), affichés partout où une équipe apparaît : choix, annonces de transfert, matchs, bilans, tableau de carrière, palmarès. Les autres équipes gardent leur écusson généré en attendant leur logo.

## [2.2.0] « Giran » — 2026-10-06

Le partage de carrière : une carte à envoyer à ses amis, et un lien pour qu'ils tentent de faire mieux avec le même joueur.

### Ajouté

- Partage de carrière : en fin de partie, une carte image aux couleurs du jeu (1080 × 1350, format des réseaux sociaux). Elle reprend le nom, la nation, le poste, les années de carrière, l'héritage, quatre chiffres clés, les quatre faits marquants les plus prestigieux et les points de carrière. Bouton « Partager » sur téléphone (partage natif avec l'image), « Enregistrer l'image », « Copier le lien du défi » et « Copier le texte » prêt à coller.
- Défi entre amis : le lien partagé ouvre le jeu sur une carte « Défi d'un ami ». L'ami repart du même joueur et de la même graine, sans avantage de boutique ni mémoire des carrières passées, et tente de battre le score. Le défi a son propre emplacement de sauvegarde : il n'efface jamais la carrière en cours. En fin de partie, le résultat est affiché (défi relevé, égalité ou raté). Un lien abîmé est signalé ; un défi reçu mais pas encore lancé est gardé si la page est rechargée.
- Défi du jour : la carte se partage aussi, avec un lien vers le jeu (tout le monde a déjà le même départ).

### Technique

- Adresse publique du jeu : `https://hardwood-destiny.matheo-fauvel.fr` (`apps/web/src/share/duelLink.ts`).
- Lien de défi sans serveur : joueur, graine et score encodés dans le paramètre `?defi=` (base64url, validé à la lecture).

## [2.1.0] « Ranfan » — 2026-10-06

L'Europe vivante : la carrière européenne devient aussi riche en temps forts que la NBA. All-Star Game de Betclic ÉLITE, soirée des trophées, statistiques et MVP en coupe d'Europe, sponsors, prêts de jeunes, et moyenne scolaire sur 20 pour un joueur français.

### Ajouté

- All-Star Game de Betclic ÉLITE : à mi-saison, les meilleurs joueurs du championnat sont sélectionnés (environ 24 sur 200). Un joueur retenu vit son week-end des étoiles (concours de dunks, de tirs à 3 points, titre de MVP du match ou simple fête avec les fans). La sélection figure dans le bilan de saison, le palmarès et les points de carrière.
- Soirée des trophées : un joueur récompensé en fin de saison européenne (MVP, cinq majeur, meilleur jeune, meilleur défenseur) est invité au gala de la ligue et choisit son discours.
- Statistiques individuelles en coupe d'Europe : matchs joués selon le parcours (34 matchs de saison régulière en EuroLeague, phases plus courtes ailleurs, séries et Final Four), production un peu moindre face à une opposition plus relevée. Elles apparaissent dans le bilan de saison et dans le tableau de carrière.
- Sponsors en Europe : un joueur d'équipe première d'un club pro européen attire désormais les marques, qui lui font une offre en cours de saison (au plus une fois toutes les deux saisons). Popularité propre à l'Europe (rôle, distinctions, championnat, EuroLeague), contrats en euros bien plus modestes qu'en NBA (de quelques milliers d'euros à environ 130 000 € par an pour une star d'EuroLeague), sans modèle signature ; certaines marques restent réservées au marché américain. Un contrat signé en Europe continue d'être versé, converti en dollars, après un départ en NBA.
- Prêts : un jeune de 21 ans ou moins peu utilisé en Betclic ÉLITE peut être prêté une saison à un club d'ÉLITE 2 ou de NM1 où il sera titulaire (plus de temps de jeu, encadrement plus modeste), ou rester se battre pour sa place. Le club prêteur garde son contrat, vient le voir jouer, puis le récupère (« Retour de prêt »). Le profil indique « Prêté par ».
- Prêts de stagiaires : un stagiaire de 20 ans ou moins qui joue en Espoirs peut aussi être prêté une saison, d'abord en NM1 (ou en ÉLITE 2 s'il en a le niveau), pour découvrir le basket senior. Il revient ensuite en Espoirs dans son club formateur, toujours sous convention. Le prêt n'est proposé que si un club où le joueur serait titulaire existe vraiment.
- MVP du Final Four : un joueur qui remporte une coupe d'Europe peut être élu MVP de la phase finale (Final Four de l'EuroLeague ou de la BCL, finales de l'EuroCup ou de la FIBA Europe Cup). Ses chances dépendent de son rôle et de sa production en coupe. Le trophée figure au bilan de saison, au palmarès et dans les points de carrière.
- Moyenne scolaire sur 20 pour un joueur scolarisé en France (profil, jauge, résultats des choix) ; le GPA reste affiché aux États-Unis (prep school, université).

### Technique

- Un événement peut appartenir à plusieurs phases (`phase: [nba, euro_pro]`).
- Équilibre : `france.allStarMargin`, `economy.euroSponsorAppeal`, `economy.euroSponsorFactor` ; marchés des marques (`markets`).
- Simulation des nations : nouveaux jalons « All-Star du championnat », « Lauréat de la soirée des trophées », « Prêt proposé », « Prêté une saison », « MVP du Final Four » et « Contrat de sponsoring signé en Europe ». Fréquences validées : All-Star du championnat dans environ 46 % des carrières, prêts environ 14 % (bon joueur), sponsors en Europe environ 75 %, MVP du Final Four environ 10 % ; équilibre France / États-Unis inchangé.
- Nouvel événement dynamique `loan_offers` ; nouvelle sorte de proposition `loan`.
- Comprend les corrections des versions 2.0.2 à 2.0.4. Les concours et le titre de MVP de l'All-Star Game de Betclic ÉLITE sont inscrits au palmarès ; les prêts et retours de prêt ont leur annonce de changement d'équipe.

## [2.0.4] « Kaio » — 2026-10-05

Les grands moments d'une carrière mieux mis en scène : changements d'équipe, distinctions de l'All-Star Weekend et parcours en sélection nationale.

### Ajouté

- Annonce des changements d'équipe : un écran dédié s'affiche à chaque changement d'équipe. Il montre le logo et le nom de la nouvelle équipe, l'équipe quittée et le rôle attendu.
  - Situations couvertes : transfert, nouveau contrat NBA, arrivée en NBA (draft, appel, retour d'Europe), G League, départ pour l'Europe, nouveau club, université, nouveau lycée.
  - Pour un transfert : la raison (manque de minutes, prétendant au titre, reconstruction, masse salariale) et le joueur envoyé dans l'autre sens.
  - Pour une signature : le contrat (salaire annuel et durée).
  - Le résultat du tour garde ensuite une ligne avec le logo de la nouvelle équipe.
- Carrière internationale dans le profil : chaque compétition disputée avec la sélection, chez les jeunes puis en équipe A, avec la médaille, le rôle et les statistiques, et un bilan (compétitions, médailles).
- Palmarès : nouvelle section « Équipe nationale » (médailles, sélections, première sélection en équipe A), séparée des titres de club.
- Tableau de carrière : les compétitions internationales ont leurs lignes et leur total « Sélections ».
- Grandes compétitions mises en scène : bandeau de convocation (« Convocation · 🇫🇷 Équipe de France · EuroBasket 2035 »), écran du tournoi avec la sélection, le rôle et le match décisif (finale ou match pour le bronze) mis en avant, puis la célébration de la médaille.
- All-Star Weekend : nouvelle option « Jouer le match à fond pour le titre de MVP », qui peut rapporter le trophée de MVP du All-Star Game.

### Corrigé

- Concours de l'All-Star Weekend : une victoire au concours à 3 points ou au concours de dunks ne rapportait que de la réputation et une prime. Elle est maintenant inscrite comme distinction (bilan de saison, palmarès, points de carrière) et annoncée dans le résultat. Les victoires des parties en cours sont retrouvées dans l'historique et apparaissent elles aussi au palmarès.
- Leaders Cup (Betclic ÉLITE) : le trophée gagné n'était noté nulle part ; il figure désormais dans les titres du palmarès.
- Revue des autres distinctions : sélections All-Star, récompenses de fin de saison (NBA et Europe), titres, coupes d'Europe et médailles étaient bien enregistrés. Le jeu n'a pas de Skills Challenge : l'idée est notée dans la ROADMAP.

## [2.0.3] « Kaio » — 2026-10-05

Le jeu devient vraiment confortable sur téléphone. Écrans testés : petit et grand smartphone (320 à 375 px de large), téléphone en paysage, tablette en portrait et en paysage.

### Corrigé

- Lisibilité sur téléphone : le parquet décoratif reste fixé en bas de l'écran. Sur un téléphone, presque tout le contenu passait dessus en défilant, avec des pastilles dorées et des textes clairs sur du bois clair. Sur les écrans de moins de 760 px, la salle reste maintenant dans la nuit ; l'ordinateur garde le parquet.
- Choix hors de l'écran : sur un petit téléphone, la barre d'état et la scène occupaient tout l'écran, et les options commençaient sous la ligne de flottaison (à 751 px pour un écran de 568). La scène suit désormais la hauteur de l'écran (130 px en paysage, jusqu'à 240 px sur ordinateur) et la barre d'état tient sur deux colonnes alignées.
- « Valider ce choix » et « Continuer » restent collés en bas de l'écran sur téléphone, à portée de pouce : plus besoin de défiler jusqu'en bas après avoir choisi.
- Zones tactiles d'au moins 44 px sur écran tactile : onglets Jouer / Profil, bouton Menu, « Nouvelle carrière », étapes et dés de la création, boutons de la boutique, « Re-tirer cette quête » (16 px de haut auparavant).
- Tableau de carrière : sur téléphone, seules la saison et l'équipe étaient visibles, sans indice que les statistiques se trouvaient à droite. Une indication invite à faire glisser le tableau, et la colonne Saison reste en place pendant le glissement.
- Fiches du profil : un libellé long (« Image auprès des marques ») réduisait la valeur à une colonne étroite, coupée sur plusieurs lignes. Les colonnes sont rééquilibrées et la silhouette de l'en-tête se fait plus étroite.
- Bilan de saison : les huit statistiques tiennent sur deux lignes au lieu de quatre.
- Écrans à encoche (iPhone récents) : le contenu et le bouton collant évitent l'encoche et la barre d'accueil.

### Ajouté

- `pnpm dev:mobile` : lance le jeu accessible depuis un téléphone ou une tablette du même réseau Wi-Fi ; la marche à suivre est dans le README.

## [2.0.2] « Kaio » — 2026-10-05

Corrections après les retours d'un testeur : argent lisible et cohérent, revue complète des effets, défilement de la page, et dossiers des logos.

### Corrigé

- Argent : après un choix, seul le solde net du tour était affiché. Un kiné payé le même tour que l'argent de poche ou le salaire donnait donc l'impression de faire gagner de l'argent. Chaque résultat détaille maintenant tous les mouvements du tour (argent de poche, salaire, sponsors, kiné, préparateur, achats, gains…) avec leur montant, puis le solde du tour.
- Achats : une vingtaine de dépenses (« Acheter une maison à tes parents », « Partir au soleil », « Offrir un beau cadeau à ta mère »…) n'étaient ni affichées ni exigées. On pouvait les choisir sans avoir l'argent et finir avec un solde négatif. Leur prix est désormais affiché sur l'option, exigé pour la choisir et débité une seule fois.
- Pertes : une perte aléatoire (investissement raté, amende) ne peut plus faire passer le solde sous zéro.
- Historique des opérations : chaque ligne donne sa raison, avec le titre de l'événement pour un achat ou un gain (« Achat · Le train de vie »). Les sponsors, royalties, train de vie et indemnités de rupture ne s'affichent plus sous leur nom technique.
- Frais de scolarité payés par la famille : le montant s'affichait avec un « $ » en double (et en dollars même en euros).
- Défilement : après « Continuer » ou un choix, la page restait en bas. Le bouton « Continuer » prenait le focus automatiquement et le navigateur faisait défiler jusqu'à lui. La page revient maintenant en haut à chaque nouvel écran, et Entrée valide toujours.

### Vérifié

- Revue complète des effets du jeu (attributs, moral, fatigue, réputation, relations, argent, image, blessures, soins, transferts, prolongations, sélections, moments de match) : chacun s'applique, dans le bon sens et dans des phases où il peut agir. Aucun « +6 points » sur un tour sans match, aucun effet réservé à la NBA ailleurs. Un nouveau test vérifie tout le contenu à chaque modification.

### Modifié

- Logos : un dossier par équipe, classé par compétition (`europe/`, `nba/`, `g-league/`, `ncaa/`), au nom lisible (`nba/nba.bos (Boston Celtics)/`). Il suffit d'y déposer le logo, au nom de fichier libre. La liste des logos manquants est générée dans `MANQUANTS.md` par `pnpm logos`, à relancer après chaque dépôt. L'ancien format à plat reste accepté.
- ROADMAP : état clair (terminé, en cours, à faire) et idées des testeurs (partage de carrière, mode Flash, dépenses en carrière, mode 3x3).

## [2.0.1] « Kaio » — 2026-10-05

Corrections et améliorations après les premiers tests avec un joueur français : titres célébrés, logos, suivi du recrutement américain et choix qui s'adaptent à la situation.

### Corrigé

- G League : il était impossible de rejoindre la NBA. L'option « signer en NBA » apparaissait dès un simple appel de 10 jours, mais le passage en NBA exigeait ensuite un niveau minimum : le joueur restait en G League sans explication. Le niveau est désormais vérifié au moment de l'offre, et un contrat NBA accepté mène toujours en NBA.
- Libellés des titres : un titre européen s'affichait « Champion d'État ! ». Chaque titre porte maintenant son intitulé exact selon le pays et le niveau (« Champion de France Espoirs », « Champion de France U18 Élite », « Champion de France (Betclic ÉLITE) », « Champion · Liga ACB »…), dans les bilans de saison comme dans le palmarès ; le bilan d'une saison européenne est titré par sa compétition (« Bilan de saison Espoirs Élite »).
- Statistiques plus crédibles : en Europe, un joueur très au-dessus de son championnat porte son équipe sans la rendre invincible (fini les 30 victoires sans défaite) ; les lancers francs tiennent compte de l'adresse générale et restent nettement au-dessus du tir à 3 points, lui-même moins dopé face aux défenses faibles.
- Le personnage « coach AAU » devient « Ton éducateur » pour un joueur français ; l'événement des recruteurs universitaires américains montre un entraîneur.

### Modifié

- Équilibre préservé malgré ces changements (simulation de 800 carrières par profil et par nation) : le poids moyen des choix passe de 2 à 2,15 pour compenser l'effet de la forme, et les seuils des distinctions européennes sont un peu assouplis. Bon joueur français : NBA 68 %, All-Star 31 %, sélection A 41 %, médaille 34 %, carrière marquante 57 % ; bon joueur américain : NBA 96 %, All-Star 33 %.

### Ajouté

- Célébration des titres : un écran dédié, avec trophée et confettis, annonce l'intitulé exact de chaque titre gagné (championnat, coupe d'Europe, NBA, NCAA, médaille internationale) et les distinctions obtenues en même temps.
- Logos des équipes partout : propositions de contrat et de transfert, offres de clubs et d'universités, récapitulatif des matchs, bilans de saison, profil et tableau de carrière. Les vrais logos se déposent à part, dans `packages/data/packs/real/logos/` (un fichier par équipe) ; sans fichier, un écusson aux couleurs de l'équipe, avec ses initiales, les remplace.
- Suivi du recrutement américain pour un jeune joueur européen (profil) : les universités qui le suivent, avec nom et logo quand leur intérêt est connu, et un point d'interrogation quand il n'est que pressenti ; elles se dévoilent au fil des progrès.
- Départ à l'université américaine depuis la France : la bourse de l'université intéressée figure désormais toujours parmi les propositions de l'été (elle pouvait disparaître derrière les offres des clubs), chaque année jusqu'à 20 ans tant qu'aucun contrat pro n'est signé.
- Des choix qui s'adaptent : la réussite d'une option dépend de la relation avec le personnage de la scène (coach, coéquipiers, famille, éducateur), du rôle dans l'équipe pendant la saison et d'une forme du jour cachée, en plus du moral et de la fatigue ; les progressions varient selon la forme (un joueur épuisé ou démoralisé progresse nettement moins) ; forcer quand on est épuisé expose à une blessure, signalé sur l'option.

## [2.0.0] « Kaio » — 2026-10-04

La France, deuxième nation jouable : de la saison des 14 ans au club de sa ville jusqu'à l'EuroLeague, la NBA et l'équipe de France, avec des chances de grande carrière comparables à celles d'un Américain.

### Ajouté

- Socle multi-nations du moteur : chaque nation a sa filière de départ (lycée américain ou filière française des jeunes), et les lycées et universités restent ceux des États-Unis pour un joueur étranger qui y part.
- Nouvelles phases de carrière : filière française des jeunes (U15 à U18 : club amateur, Pôle Espoirs, centre de formation, INSEP) et carrière européenne (Espoirs, championnats français, clubs étrangers), avec leurs calendriers.
- Monde du basket européen simulé saison après saison à partir de la base réelle 2026-27 : Betclic ÉLITE (16 clubs), ÉLITE 2, NM1 (dont le Pôle France), 18 clubs étrangers d'EuroLeague ; montées et descentes, évolution de la force des clubs, attribution des coupes d'Europe (EuroLeague, EuroCup, BCL, FIBA Europe Cup).
- Euros : l'argent est en euros en Europe et converti au changement de continent ; les gains de carrière restent additionnés en dollars (taux réglable dans le fichier d'équilibre).
- Données françaises : 18 régions (Outre-mer compris) et 137 villes pondérées par la population (INSEE), viviers du basket surpondérés ; noms et prénoms reflétant la diversité du pays ; contrats aspirant, stagiaire et pro.
- Conditions d'événements : nation, filière, niveau joué en Europe, ligue, coupe d'Europe, saisons pros en Europe.
- Saison des 14 ans en France : choix du club (club de sa ville, grand club de la région, Pôle Espoirs, U15 Élite d'un club pro proche, ces deux derniers selon le niveau), championnat contre les clubs des villes de la région, détections (sélection départementale, Tournoi Inter-Comités), internat du Pôle, coach bénévole, city stade, matchs NBA la nuit, brevet… 16 événements.
- Carrefour des 15 ans : Pôle France (INSEP), centres de formation avec convention aspirant (les meilleurs sont les plus sélectifs, la détection aide), bourse d'une prep school américaine (la carrière continue alors au lycée aux États-Unis), essais pour qui n'a pas d'offre, ou rester dans son club.
- Création d'un joueur français : régions françaises, éducateur de quartier au lieu du coach AAU ; noms des clubs amateurs générés à partir de la ville.
- Réglages de la filière française dans le fichier d'équilibre (Pôle Espoirs, U15 Élite, centres de formation, INSEP, prep school).

- Saisons des 15 à 17 ans selon la filière : lycée, INSEP en NM1 contre des adultes, entraînement avec les pros et premières minutes en équipe première pour les jeunes des centres, tournoi Next Generation, NM3 dès 17 ans pour les bons amateurs, derby, agents, recruteurs universitaires américains, mal du pays, mixtape, bac, conseil de classe, tournois de 3x3, camps d'été… 21 événements.
- L'été des contrats (à 18 ans, puis à chaque fin de contrat) : premier contrat pro (le club formateur passe en premier), convention stagiaire en Espoirs, bourse d'une université américaine (sans contrat pro signé : la carrière continue en NCAA), seniors amateurs (NM2, NM3) ou rester en Espoirs. Les clubs recrutent un joueur capable de tenir un rôle dans leur effectif, misent sur les plus jeunes, et ne vont chercher dans la division inférieure que les titulaires.
- Espoirs, seniors amateurs et premières saisons pros : arrivée en Espoirs, convocations dans le groupe pro, entretien avec le coach, Trophée du Futur, études, boulot à côté en Nationale, recruteurs dans la salle, premier salaire, médias, coups durs, tensions de vestiaire, playoffs, été… 21 événements.
- Salaires européens versés en euros (convention, contrat pro), petits boulots possibles en seniors amateurs.
- Forces des clubs européens recalées sur l'échelle NBA (Betclic ÉLITE environ 62-71, grands clubs d'EuroLeague jusqu'à 73) ; nouveaux réglages de contrats dans le fichier d'équilibre (effectifs, marge, bonus des jeunes, bourse universitaire).

- Saisons pros en Europe : classement de la saison régulière (le club du joueur garde son vrai bilan face aux autres clubs simulés), playoffs pour les huit premiers en séries (quarts au meilleur des 3, demies et finale au meilleur des 5), parcours en coupe d'Europe (EuroLeague, EuroCup, BCL, FIBA Europe Cup) jusqu'au Final Four et au titre.
- Distinctions des ligues européennes : MVP, cinq majeur, meilleur jeune, meilleur défenseur, aux seuils de la NBA décalés selon le niveau de la ligue ; titres et trophées au palmarès (« Champion · Betclic ÉLITE », « Vainqueur de l'EuroLeague »…).
- Transferts : les grands clubs étrangers d'EuroLeague entrent dans le marché, une star d'un club hors EuroLeague (ou un joueur qui demande à partir) est sollicitée en cours de contrat, prolongations anticipées, choix de prendre sa retraite à partir de 32 ans.
- 20 événements de la carrière pro : présentation à la presse, bureau du coach, derby, soirées d'EuroLeague et de coupe d'Europe, coéquipier américain, brassard de capitaine, supporters, Leaders Cup, Coupe de France, vie à l'étranger, prolongation, course au MVP, blessure, appel de l'EuroLeague, salaires en retard, transmission aux jeunes, corps qui vieillit, maintien, course au titre.
- Vraies personnes : les entraîneurs confirmés pour 2026-27 (ASVEL, JL Bourg, Paris, Saint-Quentin) dans un fichier séparé, noms dans le pack ; les autres clubs ont des entraîneurs générés, qui changent au fil des saisons. Salles des clubs de Betclic ÉLITE. Nouvelles variables de texte {{coach}} et {{arena}}.
- Profil : panneau « Carrière en Europe » (club, ligue, coupe d'Europe, contrat en euros) ; bilan de saison européen (rang, playoffs, coupe d'Europe).

- Draft NBA depuis l'Europe : inscription possible de 18 à 22 ans selon la projection, séances d'essai et entretiens (sans la combine), retrait avant la date limite pour rentrer au club, cote liée au niveau du club (EuroLeague) et au tournoi Next Generation.
- Après la draft : partir tout de suite en NBA, rester en Europe en gardant ses droits (draft-and-stash), contrat two-way, G League, ou retour au club si non drafté. L'équipe qui détient les droits revient à la charge quand le joueur a le niveau.
- Contrats NBA pour les joueurs d'Europe : l'équipe qui détient les droits, ou une équipe qui recrute un joueur jamais drafté devenu star d'une grande ligue ou joueur d'EuroLeague ; le club européen touche sa clause de sortie.
- Après la NBA ou la G League, partir à l'étranger ne termine plus la carrière : elle continue dans un club européen (retour dans son club s'il est encore sous contrat), pour les Français comme pour les Américains, jusqu'à la retraite.
- 8 événements : séances d'essai NBA, draft vue de loin, drafté au premier ou au second tour, non drafté, retour au club, inscription à la draft, retour en Europe.

- Équipe de France : EuroBasket U16, U18 et U20, Coupes du monde U17 et U19 (les meilleurs jeunes de chaque génération, la détection, l'INSEP et le tournoi Next Generation aidant), puis l'équipe A pour l'EuroBasket, la Coupe du monde FIBA et les Jeux olympiques, en NBA comme en Europe. Adversaires européens à l'EuroBasket, mondiaux (Team USA compris) ailleurs ; une France forte, mais pas imbattable.
- Fenêtres internationales : pendant la saison, les meilleurs joueurs évoluant en Europe sont appelés pour les matchs de qualification (première sélection au palmarès, et un atout pour les grands rendez-vous).
- 8 événements : convocations des Bleuets (en France, en Europe, au lycée ou à l'université aux États-Unis) et des Bleus (en Europe, en NBA, en G League), fenêtre internationale.
- Réglages de l'Équipe de France dans le fichier d'équilibre.

### Modifié

- Palmarès : les sélections sont désormais nommées « Sélection nationale » (Team USA ou équipe de France selon le joueur).
- Quêtes, badges, score de carrière et défi du jour valables pour les deux nations (un titre chez les jeunes, une sélection nationale, l'INSEP… comptent comme leurs équivalents américains) ; six badges du parcours européen (Pôle France, Champion de France, Roi d'Europe, MVP européen, Champion d'Europe, Le grand saut), proposés seulement quand la France est jouable.
- Héritage de fin de carrière : légende européenne, star en Europe, pro reconnu en Europe ; la plus marquante des carrières (NBA ou Europe) l'emporte.
- Recalibrage du parcours européen selon les cibles validées le 2026-10-04 (un bon joueur européen a désormais des chances comparables à un Américain de vivre une grande carrière) : les clubs européens font jouer leurs jeunes talents jusqu'à 23 ans, une star pèse davantage sur les résultats de son club, les grands espoirs européens sont mieux cotés à la draft et la NBA recrute plus volontiers les stars d'Europe, l'équipe de France convoque plus largement, distinctions et légendes européennes sont un peu plus rares, et l'or international (Team USA comprise) est plus difficile à aller chercher.
- Simulation comparée des nations (`BALANCE_FILE=packages/content/balance/nations.sim.ts pnpm balance`), avec les cibles dans le fichier d'équilibre.

- La France est proposée à la création (étape « Nationalité ») ; le défi du jour peut tomber sur un joueur français (drapeau sur la carte du défi).
- Salaires européens cohérents : à niveau égal, un club de Betclic ÉLITE paie davantage qu'un club d'ÉLITE 2, et un grand club étranger encore plus.

### Corrigé

- L'événement des recruteurs universitaires américains montre bien un entraîneur.
- Un joueur sous contrat en Europe recevait les offres NBA seulement en fin de contrat : l'équipe qui détient ses droits, ou qui le recrute, se manifeste désormais dès qu'il a le niveau.
- Le recrutement universitaire américain n'apparaît plus dans le profil d'un joueur français resté en Europe.
- Un joueur venu d'Europe qui rejoint une université américaine de second niveau s'installe dans une région des États-Unis (il n'avait plus d'adversaires).
- Une suite d'événement programmée ne peut plus prendre la place d'une décision de calendrier (draft, choix du lycée, carrefour des 15 ans…) : elle attend le tour suivant.

## [1.3.0] « Jackie Chun » — 2026-10-03

Quêtes, séries et boutique : des objectifs chaque jour, et des jetons pour personnaliser ses carrières.

### Ajouté

- Quêtes du jour, identiques pour tous : une facile, une moyenne, une difficile, validées en terminant une carrière ; re-tirage possible contre des jetons. 28 quêtes, calibrées par simulation (une facile réussie environ une carrière sur deux, une difficile environ une sur dix pour un bon joueur).
- Défi de la semaine (un exploit à cumuler sur plusieurs carrières) et défi légendaire (MVP, Hall of Fame, premier choix de draft, dynastie, cinq All-Star), renouvelés chaque lundi.
- Série de jours joués : paliers récompensés (3, 7, 14 et 30 jours), un joker gagné tous les 7 jours qui pardonne un jour manqué. Aucune pénalité ni rappel : ne pas jouer ne fait rien perdre d'autre que la série.
- Boutique : avantages de carrière (Déjà repéré, Cuillère d'argent, Talent précoce, Pépite, Corps d'acier, Leader né, Bourreau de travail), 2 équipés au plus, appliqués aux carrières libres et jamais au Défi du jour ; maillots à collectionner, portés dans toutes les scènes ; jokers de série.
- Écrans Quêtes et Boutique, série et jetons sur l'accueil, quêtes validées sur l'écran de fin de carrière.
- Prix de la boutique et force des avantages réglables dans le fichier d'équilibre ; simulation de la fréquence des quêtes.

## [1.2.1] « Nam » — 2026-10-03

Recalibrage complet : les moments forts deviennent accessibles à qui fait de bons choix, tout en restant mérités.

### Ajouté

- Fichier de réglages d'équilibre \`packages/data/balance/balance.json\`, commenté et vérifié au chargement : progression, recrutement, draft, rôles, NBA, distinctions, Hall of Fame, G League, sélections nationales, et les cibles validées. Guide : \`docs/BALANCE.md\`.
- Simulation d'équilibre \`pnpm balance\` : des milliers de carrières avec deux profils (au hasard, et « bon joueur »), comparées aux cibles pour chaque grand jalon.
- Le potentiel se construit : chaque progression obtenue par un choix relève un peu le potentiel caché du joueur.
- Courbe de progression selon l'âge réglable (les joueurs progressent désormais jusque vers 29 ans).

### Modifié

- Équilibre recalibré selon les cibles validées (1 500 carrières par profil) :

| Jalon                              | Joueur au hasard  | Bon joueur        |
| ---------------------------------- | ----------------- | ----------------- |
| Recrue 5 étoiles                   | 5,5 % (cible 6)   | 11,7 % (cible 15) |
| Université d'une grande conférence | 16,7 % (cible 25) | 58,5 % (cible 55) |
| Drafté                             | 21,7 % (cible 22) | 64,9 % (cible 55) |
| Premier tour de draft              | 8,2 % (cible 10)  | 42,9 % (cible 35) |
| Loterie (top 14)                   | 3,1 % (cible 5)   | 27,5 % (cible 20) |
| Premier choix de la draft          | 0,3 % (cible 0,5) | 7,3 % (cible 5)   |
| Joue en NBA                        | 18,3 % (cible 28) | 88,9 % (cible 80) |
| Titulaire en NBA                   | 15,9 % (cible 18) | 76,1 % (cible 60) |
| Star de son équipe NBA             | 9,4 % (cible 9)   | 49,9 % (cible 40) |
| All-Star                           | 6,9 % (cible 5)   | 32,5 % (cible 33) |
| All-NBA                            | 4,3 % (cible 2,5) | 22,9 % (cible 20) |
| Rookie de l'année                  | 1,3 % (cible 1,5) | 8,6 % (cible 10)  |
| Défenseur de l'année               | 1,7 % (cible 1)   | 8,0 % (cible 8)   |
| MVP                                | 1,2 % (cible 0,5) | 6,3 % (cible 5)   |
| Titre NBA                          | 4,9 % (cible 7)   | 27,7 % (cible 30) |
| Hall of Fame                       | 2,1 % (cible 1)   | 13,4 % (cible 10) |
| Sélection jeunes (U17 / U19)       | 12,5 % (cible 12) | 30,3 % (cible 30) |
| Titulaire en sélection senior      | 4,7 % (cible 4)   | 26,5 % (cible 33) |
| Or avec la sélection senior        | 4,3 % (cible 3)   | 24,9 % (cible 20) |

- Les choix pèsent deux fois plus sur les attributs, et la qualité d'encadrement d'un programme compte davantage.
- Un contrat NBA depuis la G League demande désormais un niveau minimum : l'intérêt d'une équipe ne suffit plus.
- Seuils relevés pour la draft, le rôle de star, le MVP, le Défenseur de l'année et le Hall of Fame ; adversaires de playoffs un peu plus forts.

## [1.2.0] « Nam » — 2026-10-03

Les compétitions internationales : porter le maillot de Team USA, des jeunes aux Jeux olympiques.

### Ajouté

- Sélections nationales Team USA, l'été : Coupe du monde U17 (années paires) et U19 (années impaires) pour les meilleurs lycéens et universitaires, Coupe du monde FIBA (2027, 2031…) et Jeux olympiques (2028, 2032…) pour l'élite de la NBA.
- Convocation : choisir son rôle (leader, scoreur, soldat) ou décliner pour se reposer ; le rôle influence la force de l'équipe et la place du joueur dans la rotation.
- Tournois simulés : trois matchs de poule, quart de finale, demi-finale, puis finale ou match pour la 3e place, face aux grandes nations (France, Serbie, Espagne, Australie, Canada…) ; médaille, réputation et moral à la clé. Team USA reste favorite : environ deux fois sur trois en or chez les seniors.
- Panneau du tournoi dans les résultats (tours, scores, statistiques, médaille).
- Médailles au palmarès, nouvelle catégorie de badges « Sélection nationale » (Le maillot du pays, Or junior, Champion du monde, Or olympique, et un badge secret), points de carrière Team USA, or olympique et titre mondial dans l'héritage.

### Modifié

- Les deux anciens événements « Team USA » isolés (NBA et université) sont remplacés par ces vraies sélections.

## [1.1.1] « Lunch » — 2026-10-03

Correctif complet : plus de variété, plus de rythme, rien d'injouable à l'écran, et une nouvelle carrière à tout moment.

### Ajouté

- Nouvelle carrière à tout moment depuis l'accueil, même avec une partie en cours, après une confirmation explicite (la carrière en cours n'est écrasée qu'au lancement de la nouvelle ; Échap ou Annuler la conservent). Les abandons passent aussi par cette fenêtre de confirmation.
- 51 nouveaux événements selon le contexte : 239 au total. Lycée : séries de victoires et de défaites, meneur, shooteur en panne, pivot en difficulté de fautes, étincelle du banc, prise à deux, JV, derby, senior night, bizutage, exposé, relation, entraîner les petits, cheville, journal local, vidéo virale, test physique, élection du capitaine, changement de poste, clubs, match amical, ligue d'été, vacances, moniteur de camp, banquet. Université : départ en trombe, passage à vide, meneur, shooteur, bataille dans la raquette, temps de jeu, top 10, professeur exigeant. G League : séries, duel d'intérieurs, show des arrières. NBA : prétendant au titre, saison perdue, main chaude, creux de la vague, chef d'orchestre, gardien du cercle, duel sur l'aile, rôle du vétéran, deuxième saison, arrivée d'une star, bataille pour la rotation, stages à l'étranger, matchs de l'été.
- Conditions de contexte pour les événements : pourcentage de victoires de la saison et forme récente (5 derniers matchs).
- Textes propres à chaque année pour les choix annuels de priorité (lycée et université).

### Modifié

- Anti-répétition renforcé : un événement narratif est bien plus pénalisé à chaque apparition et quand il est récent ; une mémoire du profil réduit les événements vécus dans les carrières précédentes (mémoire qui s'estompe d'une carrière à l'autre ; le Défi du jour n'en tient pas compte, pour rester identique pour tous). Mesuré par simulation : recouvrement d'une carrière à l'autre ramené de 52 % à 32 %, répétitions en saison régulière (par rapport à la 0.13) de 16 % à 4 % au lycée, de 24 % à 11 % en université, de 29 % à 24 % en G League et de 58 % à 41 % en NBA.
- Saison NBA plus rythmée : 4 semaines de jeu au lieu de 5 (82 matchs, environ 20 par semaine) ; salaires, sponsors et frais restent annuels, répartis sur les tours réels de chaque phase (les joueurs de G League touchent désormais tout leur salaire).
- Rien d'injouable n'est affiché : plus de modes « Bientôt » sur l'accueil, plus de nations grisées (l'étape Nationalité disparaît tant qu'une seule nation est jouable), plus de textes annonçant de futures versions.

### Corrigé

- La réputation gagnée en G League et en NBA dépendait encore de l'exposition du lycée du joueur.
- Le premier jour au lycée pouvait, très rarement, être devancé par un autre événement.
- Un tour sauvegardé au-delà d'une étape raccourcie passe proprement à l'étape suivante.

## [1.1.0] « Lunch » — 2026-10-03

La refonte graphique : direction « Arena Night », une salle NBA de nuit sous les projecteurs.

### Ajouté

- Planche comparative de quatre directions graphiques (Arena Night, Playground, Retro Hardwood, Broadcast) et fiche de direction artistique (`docs/design/`).
- Nouvelle palette « nuit de match » en jetons (nuits, parquet, rouge marquoir, or des trophées, lumières), rayons, ombres et surfaces de panneau.
- Fond d'arène : foule dans la brume, faisceau de projecteur, reflet et cercle central sur le parquet.
- Scènes éclairées : projecteur adapté au lieu, vignettage, ombre au sol des personnages, lumière d'ambiance selon l'humeur (dont une nouvelle ambiance « fun »).

### Modifié

- Tous les écrans redessinés : affiches de match pour les modes de l'accueil, marquoir « CHOIX », narration, options en cartes avec halo doré, bouton doré qui s'enfonce, onglets en pilule, jauges lumineuses, panneaux arrondis, pastilles de variations, fiche profil et note générale.
- Feuilles de style réorganisées : chaque zone dans sa feuille (accueil, badges, palmarès et héritage séparés des décors).

### Corrigé

- Montants et grands nombres : le séparateur de milliers s'affiche enfin (« 1 020 150 $ »).
- Pastilles neutres de l'écran de fin (gains, patrimoine, partenaires) devenues lisibles.
- Espace manquante avant les années dans le palmarès ; pistes des jauges invisibles quand elles sont vides.

## [1.0.0] « Shenron » — 2026-10-03

La sortie « carrière USA » : de 14 ans au lycée jusqu'à la retraite, une carrière complète, testée de bout en bout.

### Ajouté

- Test de robustesse permanent : 150 carrières complètes vérifiées à chaque étape (état valide, sauvegarde et rechargement identiques, valeurs numériques saines, fin de carrière atteinte, enregistrement au profil).
- Campagne de recette : 2 500 carrières simulées sans erreur ni blocage, carrières complètes jouées dans l'interface sans erreur, affichage mobile vérifié (aucun débordement).
- Préparation de la refonte graphique : jetons de design pour toutes les couleurs (`styles/tokens.css`), feuilles de style par zone, couleurs des personnages dans un thème séparé, et contrat de rendu de scène (le moteur décrit la scène, le rendu 2D la dessine ; le rendu 3D sera une autre implémentation).

### Modifié

- Le tableau de carrière affiche le bon lycée pour chaque saison, même après un transfert.
- Le titre de conférence n'est attribué que dans les vraies conférences de Division I.
- Documentation mise à jour (README, architecture : contrat moteur / interface, thème, sauvegardes et profil).

## [0.13.0] « Krillin » — 2026-10-03

Équilibrage, contenu et menu d'accueil : plus de variété, et un défi chaque jour.

### Ajouté

- Menu d'accueil par modes : Carrière (commencer ou reprendre), Défi du jour, et les modes à venir (Mode Histoire, Duel entre amis, Mode Manager) ; bouton Menu pendant la partie.
- Défi du jour : même joueur, même graine et même objectif pour tout le monde (points de carrière, palmarès, badges ou saisons NBA), trois paliers d'étoiles calibrés par simulation ; un essai par jour, sauvegarde séparée de la carrière, résultat conservé dans le profil (sans compter pour la galerie ni les badges).
- 41 nouveaux événements : 188 au total. NCAA (salle hostile, duel de pivots, nouveau système, examens, match télévisé, vestiaire, Midnight Madness, cours d'été, pro-am, équipe nationale jeunes…), G League (trajets en bus, recruteur dans la salle, vétéran, fins de mois, entraînement avec l'équipe NBA, camp de sélection, appel de l'agent, pro-am), NBA (back-to-back, provocation, prolongation, retour au pays, coach renvoyé, série noire, arbitrage, la relève, podcast, match décisif, pression des Finales, tournée internationale, coach de skills, rookie à ton poste, vacances) et un exploit en playoffs au lycée.
- Feuille de route : refonte graphique totale (visée 1.1 « Lunch ») et sa préparation.

### Modifié

- Équilibrage de la variété : répétitions en saison régulière ramenées de 47 % à 24 % en NCAA, de 67 % à 29 % en G League et de 71 % à 58 % en NBA ; l'été universitaire n'est plus dominé par un seul événement ; l'arrivée en G League n'a lieu qu'une fois.
- L'ambition des équipes en free agency est calculée par le moteur (préparation de la refonte graphique).
- Un test de simulation surveille désormais la variété du contenu universitaire et de G League.

## [0.12.0] « Mai » — 2026-10-02

Défis et legacy : chaque carrière laisse une trace, d'une partie à l'autre.

### Ajouté

- Objectifs de saison fixés par le coach (points par match, playoffs, moyenne scolaire), affichés pendant la saison ; récompense (confiance, moral, réputation, prime chez les pros) ou sanction à la fin. Cibles calibrées pour rester atteignables (difficulté maîtrisée).
- Palmarès complet, du lycée aux pros : titres (État, conférence, NCAA, G League, NBA), distinctions, sélections (McDonald's All-American, Team USA) et jalons (étoiles, draft, débuts en NBA, chaussure signature).
- Tableau de carrière façon Wikipédia : saison, équipe, niveau, statistiques, lignes de playoffs et totaux par niveau.
- Points de carrière : décompte détaillé (lycée, université, draft, NBA, distinctions, Hall of Fame…) affiché en fin de carrière.
- Profil global conservé hors sauvegarde Ironman : carrières vécues, record de points, badges ; « Nouvelle carrière » ne l'efface pas.
- 33 badges en 6 catégories (précocité, distinctions, titres, performances, parcours, argent et image), dont des badges secrets, et le Platine pour qui les obtient tous ; chaque badge indique avec quel joueur et quelle carrière il a été débloqué.
- Écrans Badges et Galerie des carrières ; compteur « carrières vécues · record · badges » sur l'accueil ; nouveaux badges et nouveau record sur l'écran de fin.
- Palmarès dans le profil et sur l'écran de fin de carrière.

### Modifié

- Après une carrière terminée, « Nouvelle carrière » ne demande plus de confirmation (la carrière est déjà enregistrée au profil).

## [0.11.0] « Shu » — 2026-10-02

Les sponsors : de vrais contrats de marques, vécus au fil de la carrière NBA.

### Ajouté

- 15 marques partenaires dans 7 catégories (chaussures, boisson, high-tech, jeu vidéo, automobile, assurance, luxe), avec prestige, style et générosité ; noms dans le pack de noms.
- Popularité auprès des marques : réputation, rôle, distinctions de la dernière saison, taille du marché de l'équipe (nouvelle donnée des 30 équipes NBA), image et style de vie.
- Offres de marques générées (jusqu'à trois, un seul contrat par catégorie) : montant, durée, obligations légères à lourdes ; possibilité de faire monter les enchères (ça passe ou ça casse).
- Modèle signature pour les joueurs les plus populaires : contrat majoré, royalties selon la popularité, lancement de la chaussure (choix du coloris).
- Image auprès des marques : les scandales la font chuter, une marque rompt son contrat sous le seuil de la clause morale ; l'image revient lentement à la normale.
- Obligations des sponsors : fatigue ajoutée chaque tour selon les contrats.
- 7 événements sponsors (offres, tournage, lancement de la chaussure signature, marque rivale, post sponsorisé, rumeurs dans la presse, gala de charité) et effets d'image sur plusieurs événements NBA : 147 événements au total.
- Interface : cartes d'offres de marques, contrat signé, rupture et indemnité dans les résultats ; panneau Sponsors dans le profil (popularité, image, contrats) ; chaussure signature et partenaires dans l'écran de fin de carrière.
- Feuille de route : méta-jeu et modes (palmarès complet, tableau de carrière, profil global, points, badges et Platine, menu par modes, Défi du jour, quêtes, boutique, Mode Histoire, duel, Mode Manager, compétitions FIBA) et principe de difficulté maîtrisée.

### Modifié

- Les revenus de sponsoring viennent des contrats signés (et non plus d'un montant automatique selon la réputation) ; ils comptent dans les gains de carrière.
- Le contrat de chaussures ponctuel de la 0.10 est remplacé par les vraies offres de marques.
- Une chaussure signature favorise une reconversion dans les affaires.
- Migration des sauvegardes 0.10 : les sponsors démarrent vierges.

## [0.10.0] « Pilaf » — 2026-10-02

La carrière NBA : une carrière complète, de 14 ans à la retraite.

### Ajouté

- Saisons NBA : présaison, 82 matchs face aux 29 autres équipes, rôle dans une rotation profonde, playoffs en séries au meilleur des 7 matchs (deux tours par semaine de jeu) jusqu'au titre.
- Récompenses : All-Star (mi-saison), MVP, All-NBA, Rookie de l'année, Défenseur de l'année, 6e homme, champion et MVP des Finales, calibrées par simulation (MVP très rare).
- Contrats après le contrat rookie : plafond salarial projeté, contrat max (25 / 30 / 35 % selon l'ancienneté, supermax après un MVP ou un All-NBA), valeur sur le marché selon le niveau et l'âge.
- Free agency : offres générées (équipe actuelle, offre la plus chère, prétendant au titre) avec ambition de chaque équipe, ou étranger et retraite quand plus personne n'appelle.
- Prolongation du contrat rookie après la 3e saison (prix du marché, rabais, coup de poker, ou pari sur soi).
- Transferts : rumeurs, demande de départ, transfert subi (jamais juste après une signature).
- Blessures : risque selon la prédisposition, la fatigue, l'âge et le kiné ; matchs manqués, séquelles physiques en cas de blessure grave, retour anticipé risqué.
- Vieillissement : déclin après 30 ans, d'abord physique, plus lent pour les gros travailleurs.
- Fin de carrière : retraite choisie, imposée à 42 ans, ou faute d'offres ; départ à l'étranger.
- Écran de fin de carrière : héritage (du rêve inachevé au Hall of Fame), totaux et moyennes NBA, palmarès, gains et patrimoine, diplôme, plan B (étranger, coach, consultant, business, fondation, préparateur, professeur, emploi stable… ou ruine).
- Argent en NBA : sponsors selon la réputation et le rôle, train de vie selon le style de vie, gains cumulés de la carrière.
- 36 événements NBA (training camp, money time, duel de stars, All-Star Weekend, blessures, gestion de la charge, presse, train de vie, famille, contrat de chaussures, playoffs, free agency, prolongation, retraite, fondation, Team USA…) : 141 au total.
- Nouveaux décors (salle NBA, salle de presse) et personnages (agent, journaliste).
- Interface : offres de free agency, contrat signé, transfert, blessure et distinctions dans les résultats ; palmarès, saisons de contrat restantes et blessure dans le profil ; récompenses et statistiques de playoffs dans les bilans.

### Modifié

- Statistiques NCAA et pros (rebonds, passes, interceptions, contres) calculées selon l'écart avec l'adversaire : fini les 18 rebonds de moyenne en NCAA ; adresse au tir relevée (≈ 42 % aux tirs en NBA) ; minutes réalistes chez les pros (35 pour une star).
- Les règles scolaires (moyenne, inéligibilité) ne s'appliquent plus chez les pros ; la moyenne n'évolue plus après l'université.
- Encadrement d'une équipe professionnelle pour la progression en G League et en NBA.

### Corrigé

- Dates des saisons : une phase commençant avant la mi-août est rattachée à la bonne année civile.
- Bilan de G League : « Champion de G League » au lieu de « Champion d'État ».
- Migration des sauvegardes 0.9 : un joueur arrivé en NBA reprend sa partie.

## [0.9.0] « Gyumao » — 2026-10-02

La draft et la G League : toutes les portes d'entrée de la NBA.

### Ajouté

- Phase de draft en 4 tours : combine (tests athlétiques, tir, matchs), entretiens et séances d'essai, soirée de draft, Summer League.
- Soirée de draft : cote du joueur (projection, combine, entretiens) sur un « big board », 60 choix en 2 tours, sélection par une vraie équipe NBA ; non drafté au-delà.
- Contrats : rookie du 1er tour (échelle salariale, 4 ans dont 2 garantis), second tour, two-way, Exhibit 10, G League, contrat de 10 jours, NBA standard.
- G League jouable : les 31 vraies équipes et leurs affiliations NBA, saisons de 34 matchs, playoffs, appels en NBA, intersaison (contrat NBA, nouvelle saison, draft pour les joueurs jamais draftés, départ à l'étranger) ; 5 saisons au plus sans contrat NBA.
- Salaires versés chaque mois, nets d'impôts et de commission d'agent.
- La voie pro sans université passe par la G League, avec une seule tentative à la draft dès 19 ans.
- 15 nouveaux événements (draft et G League) : 105 au total.
- Panneau Carrière pro dans le profil (draft, contrat, salaire, équipe), résultat de la soirée de draft, équipes NBA et G League dans les récapitulatifs, écrans de fin selon l'issue (NBA, étranger, retraite).

### Modifié

- Durée réelle des matchs : 32 minutes au lycée, 40 en NCAA, 48 chez les pros (minutes, statistiques et scores).
- Un joueur qui se présente à la draft (ou épuise son éligibilité) quitte l'université dès la fin de l'intersaison.
- Projection et « big board » de la draft recalés par simulation : ~3 % de loterie, ~6,5 % de 1er tour, ~14 % de joueurs draftés.
- L'argent de poche s'arrête à la sortie du lycée ; le petit boulot est quitté en devenant pro.
- Migration des sauvegardes 0.8 : un joueur qui attendait la draft la vit en juin de l'année de sa dernière saison.

## [0.8.0] « Chi-Chi » — 2026-10-01

L'université : du lycée jusqu'à la décision de se présenter à la draft NBA.

### Ajouté

- Base de 179 vraies universités de Division I dans 15 conférences (ACC, Big Ten, Big 12, SEC, Big East, Pac-12, Mountain West, WCC, A-10, American, MVC, Ivy, Big Sky, MEAC, Horizon), avec prestige et profil ; Division II et facs communautaires génériques.
- Les offres de lycée viennent de vraies universités (selon les étoiles et la région) ; l'engagement porte sur une université précise.
- Transition lycée → université : qualifié, redshirt académique (première année sans match), non qualifié réorienté en JUCO, année post-bac en prep school puis nouveau recrutement, ou voie pro sans université.
- Saisons NCAA : 30 matchs (conférence et hors conférence), rôle, statistiques sur 40 minutes, tournoi de conférence, invitation « at-large » et March Madness en 6 tours jusqu'au titre.
- Éligibilité NCAA : 4 saisons en 5 ans, redshirt volontaire, deux ans maximum en JUCO avant un transfert, départ à la draft après la dernière saison.
- NIL universitaire (selon la réputation et l'exposition) et partage de revenus (selon le niveau et le rôle), versés chaque mois.
- Intersaison : décision de draft avec projection (loterie, 1er tour, 2e tour, non drafté) et transfer portal (options générées selon les performances).
- 23 événements universitaires (arrivée, JUCO, redshirt, buzzer-beater, derby, March Madness, collectif NIL, agent, draft, transfer portal, départ du coach, vie de campus, essais NBA…) : 90 au total.
- Panneau Université dans le profil (éligibilité, redshirt, projection draft, revenus NIL), saisons universitaires dans les statistiques de carrière, tours de March Madness dans les récapitulatifs.

### Modifié

- Calendrier par phase de carrière : le moteur décide des transitions d'une année à l'autre.
- Les matchs de tournoi de conférence ne comptent plus dans le bilan de saison régulière.
- Les offres D2 et JUCO ne sont proposées qu'une fois chacune à l'engagement.
- Migration des sauvegardes 0.7 : une carrière qui avait terminé le lycée part directement à l'université.

## [0.7.0] « Puar » — 2026-10-01

L'argent : il ouvre ou ferme des options, et pèse sur la progression.

### Ajouté

- Finances du joueur : argent disponible, épargne de départ et argent de poche selon le milieu familial, historique des dernières opérations.
- Options payantes dans les événements : prix affiché, option grisée si le joueur ne peut pas payer.
- Services mensuels : préparateur physique (progression plus rapide), soutien scolaire (moyenne), kiné (récupération) ; résiliés automatiquement faute d'argent.
- Petits boulots (fast-food, salle de sport) : un salaire chaque mois, mais plus de fatigue et une progression ralentie.
- Frais de scolarité : la famille paie selon ses moyens, un lycée trop cher est verrouillé, une bourse est accordée aux talents que le programme veut vraiment.
- Contrats NIL locaux et travail de moniteur de camp l'été.
- Arc du « booster » : de l'argent liquide interdit par la NCAA, et un scandale qui peut éclater des mois plus tard (offres des grandes universités perdues).
- 10 nouveaux événements (services, camp élite, chaussures, petits boulots, factures familiales, NIL, booster) : 65 au total.
- Argent dans la barre d'état, variation affichée après chaque tour, panneau Finances dans le profil.

### Modifié

- Le petit boulot de l'entourage « Mère seule » devient un vrai job rémunéré.
- Migration des sauvegardes 0.6 : épargne de départ selon le milieu, lycée déjà rejoint considéré comme financé.

## [0.6.0] « Yamcha » — 2026-09-30

Le lycée complet : quatre années, de 14 à 18 ans. Premier grand jalon jouable.

### Ajouté

- Base de 68 vrais programmes de lycée (prep schools nationales, privés, publics) avec leurs notes : encadrement, exposition, niveau, concurrence ; lycées locaux générés pour chaque ville.
- Choix du lycée au premier tour (« CHOIX 01 ») : lycée du quartier, lycée catholique, grand programme de la région, prep school nationale (verrouillés si le joueur n'a pas le niveau).
- Événements dynamiques : options générées par le moteur (lycées, engagements universitaires).
- Quatre saisons : freshman, sophomore, junior, senior (10 tours chacune) ; varsity ou JV selon le niveau du programme ; les prep schools affrontent les grands lycées du pays.
- Effets du programme : encadrement (progression), exposition (réputation, recrutement), niveau (force de l'équipe, difficulté des essais).
- Scolarité : moyenne (GPA), priorité de la saison (basket / équilibre / études), règle « no pass, no play » (matchs manqués sous 2,0), vérification d'éligibilité NCAA en fin de lycée (qualifié, redshirt académique, non qualifié).
- Recrutement : étoiles (1 à 5, ~3 % de 5 étoiles), offres par niveau d'université, visite officielle, engagement ; un dossier scolaire faible fait fuir les universités de Division I.
- Transferts de lycée (invitation d'une prep school).
- 25 nouveaux événements (scolarité, recrutement, vie de lycéen, dont 8 récurrents) : 55 au total.
- Panneau « Scolarité et recrutement » dans le profil, moyenne dans la barre d'état, étoiles et nouvelles offres affichées après chaque tour.
- Note de recherche appliquée : docs/research/US_PATHWAY.md.

### Modifié

- La présaison dure 3 tours (choix du lycée, premier jour, essais en freshman).
- Si aucun événement n'est disponible, le moteur relâche les délais de réapparition plutôt que de bloquer la carrière.
- Migration des sauvegardes 0.5 : la carrière continue dans le lycée public du quartier ; une saison freshman terminée enchaîne sur l'année sophomore.

## [0.5.0] « Oolong » — 2026-09-30

Les saisons et les matchs : une première saison de lycée complète.

### Ajouté

- Vrai calendrier de saison : présaison, saison régulière (25 matchs), playoffs, été ; chaque tour a sa date.
- Simulation des matchs : feuille de stats complète (minutes, points, tirs à 2 et 3 points, lancers, rebonds, passes, interceptions, contres, balles perdues) selon les attributs, le rôle, la fatigue et l'adversaire ; score et résultat de chaque match.
- Équipe varsity ou JV selon les essais, avec montée possible en varsity en cours de saison.
- Rôle dans l'équipe (remplaçant, rotation, titulaire, star) selon le niveau face à l'effectif et la confiance du coach, recalculé chaque semaine.
- Moments décisifs : dernière possession, lancers francs de la gagne, stop défensif, remontée, chance du remplaçant, prolongation en playoffs ; ils décident du match phare de la semaine.
- Playoffs à élimination directe (4 tours, titre d'État), qualification selon le bilan.
- Récapitulatif de chaque semaine de matchs et bilan de fin de saison façon vidéo de référence.
- Progression des attributs à chaque tour (âge, potentiel, éthique de travail, temps de jeu, fatigue) et croissance physique au fil des dates.
- Statistiques de carrière dans le profil.
- Ligne de contexte façon vidéo : « FRESHMAN · VARSITY · ROTATION · 15 ANS ».
- 11 nouveaux événements (moments décisifs, playoffs, été) : 30 au total.
- Simulation de 2 000 saisons dans les tests (bilans, statistiques, fréquence des moments, progression).

### Modifié

- Les essais suivent toujours le premier jour de lycée.
- Récupération naturelle de la fatigue à chaque tour ; une semaine de matchs pèse sur le moral, la réputation et la fatigue.
- Migration des sauvegardes 0.4 : une carrière avancée reprend au début de la saison régulière, avec ses choix intacts.

## [0.4.0] « Kame-Sennin » — 2026-09-30

Le moteur d'événements : le jeu se joue enfin, choix après choix.

### Ajouté

- Moteur d'événements : conditions d'apparition, tests de réussite (attributs, moral, fatigue), effets (attributs, jauges, relations, drapeaux), événements uniques, délais de réapparition, rareté, suites programmées (arcs narratifs, conséquences différées).
- Écran « CHOIX n » façon vidéo de référence : bandeau, ligne de contexte (« FRESHMAN · 2026-27 · 14 ANS »), scène 2D avec le joueur et un personnage, narration, options A-D, validation du choix.
- Écran de résultat : réussite / échec, texte, variations animées (« COÉQUIPIERS +6 »).
- Indication du risque des options à test : Favorable / Incertain / Risqué (sans pourcentage).
- Jauges Moral, Fatigue, Réputation ; relations avec le coach, la famille, les coéquipiers, les profs et le mentor.
- Onglets Jouer / Profil pendant la partie ; raccourcis clavier (A-D puis Entrée).
- 19 événements pour les premières semaines de lycée, dont un par style de vie, un par entourage et un arc « rival » en deux épisodes.
- Ironman complet : le tour suivant et le résultat sont sauvegardés avant l'affichage ; recharger la page ne change rien.
- Migration des sauvegardes 0.3 : les carrières créées en 0.3 continuent en 0.4.
- Guide d'écriture des événements (docs/CONTENT_GUIDE.md) et simulation automatique de 2 000 carrières dans les tests.
- Espaces insécables français automatiques dans les textes.

### Modifié

- L'écran de carrière provisoire est remplacé par l'écran de jeu.
- La vérification GitHub tourne aussi sur la branche `develop`.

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
