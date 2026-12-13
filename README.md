# Justice Arena

Jeu de cartes de fan (non commercial) inspiré de Marvel Snap et Hearthstone, avec des héros DC Comics.
Une seule page HTML, sans serveur. Installable sur téléphone (PWA).

## Jouer
- En ligne : publiez le dossier avec GitHub Pages (Settings > Pages > branche `main`, dossier racine), puis ouvrez l'adresse en https.
- Sur Android : ouvrez la page dans Chrome, menu ⋮ > « Installer l'application ».

## Règles
- 20 cartes, chacune avec un coût, des **dégâts** et de la **vie**. Pas de pouvoirs pour l'instant.
- Deck de 12 cartes **uniques**.
- 3 lieux, 6 tours, énergie = numéro du tour. Tous les lieux valent **1 dégât aux tours 1-2, 2 aux tours 3-4, 3 aux tours 5-6**.
- Jusqu'à 4 cartes par camp et par lieu, sur la case de votre choix.
- Fin de chaque tour : les cartes face à face se frappent. Ensuite, dans chaque lieu,
  le camp qui a le moins de vie totale perd cette valeur en PV.
- Les héros ont **16 PV**. À 0, la partie s'arrête (KO). Après 6 tours, le héros qui a le plus de PV gagne
  (départage : le plus de lieux menés).
- Chaque héros a une **Ultime** gratuite, utilisable une fois par partie, dès qu'il a perdu 5 PV :
  - Superman, Sunlight : régénère 4 PV.
  - Green Lantern, Constructions : Mur 0/6 ou Masse 4/2 dans un lieu, ou Bouclier (+2 vie à toutes vos cartes).
  - Batman, Batarang : 2 dégâts à la carte adverse la plus dangereuse de chaque lieu.
  - Martian Manhunter, Métamorphose : copie une carte adverse au hasard d'un lieu, avec 2 vie de moins.

## Photos des cartes
Les photos importées dans l'Atelier sur claude.ai restent sur claude.ai.
Pour les retrouver dans cette version : Atelier > **Exporter** sur claude.ai, puis Atelier > **Importer** ici.
Les images que vous importez sont sous votre responsabilité (droits d'auteur), surtout dans un dépôt public.

## Modifier le code
Les sources sont dans `src/`. Reconstruire : `python3 build.py` (Node requis pour la minification).
`python3 build.py --debug` produit une page lisible.

## Mises à jour
À chaque nouvelle version, `build.py` écrit un numéro dans `version.json`.
L'application installée vérifie ce fichier au démarrage, au retour sur l'application et toutes les 10 minutes.
Quand le numéro change, un bouton « Mise à jour disponible » apparaît en haut de l'écran : un toucher suffit pour charger la nouvelle version.
