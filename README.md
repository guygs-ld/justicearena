# Justice Arena

Jeu de cartes à collectionner sur le thème des super-héros, qui mélange Marvel Snap et Hearthstone. C'est une seule page web, sans serveur ni dépendance à installer.

- **Héros :** Superman, Green Lantern, Martian Manhunter et Batman, chacun avec une compétence et une carte exclusive.
- **Cartes :** 60 cartes. Les boosters donnent 5 cartes au hasard, et les doublons peuvent être fabriqués ou démontés.
- **Collection :** une page Héros pour créer des decks de 12 cartes, et un onglet Toutes les cartes.
- **Duel :** 3 lieux et 6 tours, contre une IA à 3 niveaux. Les cartes se glissent sur le terrain, avec une mise et une retraite.
- **Missions et succès :** missions du jour, succès et rangs.
- **Atelier :** modifier les héros et les cartes (photo, nom, coût, puissance, capacités, citation).

## Jouer

Ouvrez `index.html` dans un navigateur, ou publiez le dépôt avec GitHub Pages (Settings → Pages → branche `main`, dossier `/`).

## Structure

```
index.html      page complète, générée (c'est elle qu'on publie)
build.py        assemble src/ en index.html
src/
  data.js       cartes, héros, lieux, textes des capacités, économie
  engine.js     moteur de duel et IA (sans DOM)
  art.js        illustrations générées en SVG
  app1.js       sauvegarde, sons, rendu des cartes, onglets, missions
  app2.js       boosters, collection, fiche carte, fabrication
  app3.js       missions, page Héros, decks
  app4.js       interface du duel, glisser-déposer
  app5.js       partage (communauté, échanges)
  app6.js       Atelier
  style.css     styles
  body.html     structure de la page
```

Après une modification dans `src/`, regénérez la page :

```
python3 build.py
```

## Fonctions limitées hors de claude.ai

Certaines fonctions reposent sur la base de données et le stockage d'images de claude.ai (`window.claude.use("db")`, `"assets"`, `"user"`) :

- les collections des autres joueurs ;
- les échanges ;
- l'Atelier partagé entre tous les joueurs.

Ailleurs, sur GitHub Pages ou en local, le jeu se joue normalement : collection, decks, duels et missions sont enregistrés dans le navigateur (localStorage). L'Atelier enregistre alors les modifications et les photos dans ce même navigateur. L'onglet Communauté indique que le partage n'est pas disponible.

## Droits

Les noms de personnages et de lieux appartiennent à DC Comics. Ce projet est un jeu de fan non commercial. Les illustrations fournies sont des silhouettes génériques générées par le code. Si vous ajoutez des images dans l'Atelier, vérifiez que vous avez le droit de les utiliser, surtout avant de publier le dépôt.
