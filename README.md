# Justice Arena

Jeu de cartes à collectionner sur le thème des super-héros, qui mélange Marvel Snap et Hearthstone. C'est une seule page web, jouable sur ordinateur et sur téléphone, sans serveur.

- **Héros :** Superman, Green Lantern, Martian Manhunter et Batman, chacun avec une compétence et une carte exclusive.
- **Cartes :** 60 cartes, des boosters, et la fabrication ou le démontage des doublons.
- **Collection :** une page Héros pour créer des decks de 12 cartes, et un onglet Toutes les cartes.
- **Duel :** 3 lieux et 6 tours, cartes glissées sur le terrain, contre une IA à 3 niveaux, avec mise et retraite.
- **Missions :** missions du jour, succès et rangs.
- **Atelier :** modifier les héros et les cartes (photo, nom, coût, puissance, capacités, citation).

## Jouer

Ouvrez `index.html`, ou publiez le dépôt avec GitHub Pages (Settings → Pages → branche `main`, dossier `/`).

## Structure

```
index.html     page complète, générée et minifiée (c'est elle qu'on publie)
build.py       assemble src/ en index.html (nécessite Python 3 et Node.js)
minjs.js       minifieur JavaScript (utilise le paquet npm « typescript »)
cssparse.py    lecture et minification du CSS
src/
  data.js      cartes, héros, lieux, textes des capacités, économie
  engine.js    moteur de duel et IA (sans DOM, testable sous Node)
  art.js       illustrations générées en SVG
  app1.js      sauvegarde, sons, rendu des cartes, onglets, missions
  app2.js      boosters, collection, fiche carte, fabrication
  app3.js      missions, page Héros, decks
  app4.js      terrain de duel, glisser-déposer
  app5.js      partage (communauté, échanges)
  app6.js      Atelier
  style.css    styles (une règle par ligne)
  body.html    structure de la page
```

Après une modification dans `src/` :

```
npm install -g typescript   # une seule fois
python3 build.py            # page minifiée
python3 build.py --debug    # page lisible, sans minification (pas besoin de Node)
```

## Performances

- **Illustrations :** chaque illustration SVG est générée une seule fois puis affichée comme une image en cache. La page contient environ 1 000 éléments au lieu de 6 500.
- **Effets coûteux :** l'inclinaison des cartes et les reflets ne sont activés qu'avec une souris, et les animations en boucle sont coupées sur écran tactile.
- **Téléphone :** le duel passe en plein écran, avec des zones tactiles adaptées et la prise en compte des encoches (safe areas).

## Fonctions limitées hors de claude.ai

Certaines fonctions reposent sur la base de données et le stockage d'images de claude.ai (`window.claude.use("db")`, `"assets"`, `"user"`) :

- les collections des autres joueurs ;
- les échanges ;
- l'Atelier partagé entre tous les joueurs.

Ailleurs, le jeu fonctionne entièrement en local : tout est enregistré dans le navigateur (localStorage), y compris les modifications de l'Atelier.

## Droits

Les noms de personnages et de lieux appartiennent à DC Comics. Ce projet est un jeu de fan non commercial. Les illustrations fournies sont des silhouettes génériques générées par le code. Si vous ajoutez des images dans l'Atelier, vérifiez que vous avez le droit de les utiliser, surtout avant de publier le dépôt.
