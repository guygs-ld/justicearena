# Justice Arena

Jeu de cartes de fan (non commercial) inspiré de Marvel Snap et Hearthstone, avec des héros DC Comics.
Une seule page HTML, sans serveur. Installable sur téléphone (PWA).

## Jouer
- En ligne : publiez le dossier avec GitHub Pages (Settings > Pages > branche `main`, dossier racine), puis ouvrez l'adresse en https.
- Sur Android : ouvrez la page dans Chrome, menu ⋮ > « Installer l'application ».

## Règles
- 10 cartes, chacune avec un coût, des **dégâts** et de la **vie**. Pas de pouvoirs pour l'instant.
- Deck de 18 cartes, 2 exemplaires maximum.
- 2 lieux, 10 tours, énergie = numéro du tour. Au tour 5, les deux lieux changent (les cartes restent).
- Jusqu'à 4 cartes par camp et par lieu, sur la case de votre choix.
- Fin de chaque tour : chaque carte frappe la carte adverse en face (ou la première du lieu).
  S'il n'y a aucune carte adverse dans le lieu, elle frappe le **héros** adverse.
- Les héros commencent à 0 PV et les dégâts s'ajoutent. Après 10 tours, le héros qui a **le plus de PV perd**.
- 4 héros, chacun avec une compétence (une fois par tour).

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
