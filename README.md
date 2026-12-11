# Justice Arena

Jeu de cartes de fan (non commercial) inspiré de Marvel Snap et Hearthstone, avec des héros DC Comics.
Une seule page HTML, sans serveur. Installable sur téléphone (PWA).

## Jouer
- En ligne : publiez le dossier avec GitHub Pages (Settings > Pages > branche `main`, dossier racine), puis ouvrez l'adresse en https.
- Sur Android : ouvrez la page dans Chrome, menu ⋮ > « Installer l'application ».

## Règles
- 10 cartes, chacune avec un coût, des **dégâts** et de la **vie**. Pas de pouvoirs pour l'instant.
- Deck de 12 cartes, 2 exemplaires maximum.
- 3 lieux, 6 tours, énergie = numéro du tour. Jusqu'à 4 cartes par camp et par lieu.
- Fin de chaque tour : les cartes face à face s'infligent leurs dégâts ; une carte à 0 vie est détruite.
- Après 6 tours, chaque lieu revient au camp qui a le plus de vie restante. 2 lieux sur 3 = victoire.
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
