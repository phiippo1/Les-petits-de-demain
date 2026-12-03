# Guide d'intégration graphique — pour ChatGPT (direction artistique)

Principe : **tout le design vit dans 4 endroits. Le code (`js/`) n'a jamais besoin d'être modifié.**
Chaque emplacement a un rendu par défaut (emoji, couleurs neutres) : l'application fonctionne avant, pendant et après l'arrivée de vos visuels.

| Je veux changer… | Je modifie | Format |
|---|---|---|
| Couleurs, polices, arrondis, durées d'animation, fond de la carte | `css/theme.css` (variables `--c-…`, `--font-…`, `--map-bg`) | CSS |
| Pièce, tirelire, étoile, cadenas, badge, dos des cartes mémoire, icône carte | `theme/theme.json` → `slots` + fichiers dans `theme/images/` | PNG/SVG/WebP transparent |
| Illustrations des pages, fond de carte, icônes de chapitre, décors des objets cachés, images des jeux | dossier du livre `content/books/<livre>/assets/` + références dans `book.json` | JPG/PNG/WebP |
| Sons (pièce, réussite, erreur, fanfare…) | `theme/theme.json` → `sounds.files` + fichiers dans `theme/sounds/` | MP3/OGG/WAV |

## 1. Remplacer un emplacement du thème (pièce, tirelire, étoile…)
Dans `theme/theme.json`, remplacer `"img": null` par un chemin **relatif à `theme/`** :
```json
"coin": { "emoji": "🪙", "img": "images/coin.svg" }
```
L'image remplace l'emoji partout (jeux, carte, écran de fin). Garder l'emoji comme repli. Les emplacements : `coin, bill, piggybank, star, starEmpty, lock, check, badge, map, cardBack, sparkle`.
Taille recommandée : carrée, 256×256 px, fond transparent. L'image s'adapte à la taille du texte (`1.6em`) ; les grandes zones (tirelire, badge de fin) l'agrandissent automatiquement.

## 2. Changer l'apparence générale — `css/theme.css`
Toutes les couleurs et formes sont des variables CSS (`--c-primary`, `--radius-m`, `--font-title`…). Pour une police : déposer le fichier dans `theme/fonts/`, décommenter le `@font-face` en bas du fichier et mettre `--font-title: "MaPolice", cursive;`.
Pour un fond de carte illustré : `--map-bg: url("../theme/images/map.jpg") center/cover;`.
Ne pas modifier `css/app.css` (mise en page et comportements) sauf besoin de structure ; si c'est le cas, voir la section 7.

## 3. Illustrations d'un livre
Dans `content/books/<livre>/book.json` :
```json
"illustrations": { "ill-0": "assets/ill-0.jpg" }   // clé → fichier
"pages": [ { "id": "p1", "illustration": "ill-0", ... } ]
```
* Remplacer un fichier en gardant le même nom suffit. Nouvelle illustration : ajouter une clé + le fichier, puis la référencer dans la page.
* Le **texte alternatif** (accessibilité) de chaque illustration est dans `strings/fr.json` et `strings/en.json`, section `alts`. Il faut un texte par langue.
* Format conseillé : 1200 px de large max, JPG qualité 80–85 (le site doit rester léger sur téléphone).

## 4. Carte des missions
Dans `book.json` :
```json
"map": { "background": "assets/map.jpg" },               // fond de carte (ou null = fond du thème)
"chapters": [ { "id":"ch1", "pages":["p1","p2","p3"],
                "icon":"🪙",                              // emoji par défaut
                "iconImg":"assets/ch1-icon.png",         // optionnel : remplace l'emoji
                "map": { "x":16, "y":72 } } ]            // position du point en % (0–100) du fond de carte
```
Les points sont reliés automatiquement par un chemin pointillé (couleur `--map-path`). Ajuster `x`/`y` pour suivre le dessin de la carte. Format de fond conseillé : 1600×1000 (ordinateur) ; sur téléphone la carte est en 3:4 — prévoir une zone centrale sûre.

## 5. Objets cachés
```json
{ "type":"hidden-objects",
  "scene": { "img":"assets/parc.jpg" },                  // décor ; absent = dégradé du thème
  "objects":[ { "id":"coin","x":22,"y":72,"size":1.1,"img":"assets/obj-coin.png" } ],  // à trouver
  "decoys":[ { "x":12,"y":30,"emoji":"🌳","size":2 } ] }  // éléments décoratifs non cliquables
```
`x`/`y` = position du **centre** de l'objet en % du décor ; `size` = multiplicateur. Choisir la position directement sur la nouvelle illustration. Toute image d'objet peut être `img` (chemin relatif au dossier du livre), `emoji`, ou `slot` (un emplacement du thème, ex. `"slot":"coin"`).

## 6. Images dans les autres jeux
Les éléments de jeux (`piggybank.coins`, `dragdrop.items`, `picture-choice.options`, `memory.pairs`, `matching.pairs[].left/right`, `shop.items`) acceptent tous la même description visuelle :
```json
{ "id":"bike", "emoji":"🚲" }                  // par défaut
{ "id":"bike", "img":"assets/velo.png" }       // image du livre
{ "id":"bike", "slot":"coin" }                 // emplacement du thème
```
Les libellés visibles (et lus aux lecteurs d'écran) restent dans `strings/<langue>.json`. **Ne jamais mettre de texte dans les images** (il ne serait pas traduit).

## 7. Animations
Durées : `--t-fast`, `--t-page` (changement de page), `--t-pop` (retournement des cartes, apparition des étoiles) dans `theme.css`. Confettis : couleurs et nombre dans `theme/theme.json` → `confetti`. L'application respecte automatiquement « réduire les animations » du système.
Les animations de pièces (vol vers la tirelire) utilisent l'image de la pièce ; fournir une pièce de face, fond transparent.

## 8. Ajouter une nouvelle apparence sans casser le code
* Ne **pas** renommer les `id` HTML ni les noms de classes de `app.css` (le code s'y appuie).
* Ajouter des classes/styles dans `theme.css` plutôt que modifier `app.css` ; `theme.css` se charge d'abord, donc `app.css` peut le supplanter : en cas de conflit, ajouter un sélecteur plus précis dans `theme.css` (ex. `body .node-icon { … }`).
* Après toute modification : `python3 tools/validate.py` (vérifie fichiers et traductions), puis ouvrir la page en local (`python3 -m http.server 8000`) et tester téléphone + ordinateur.

## 9. Ce qu'il faut livrer à Claude pour fusion
Un ZIP ou dossier contenant seulement les fichiers modifiés : `css/theme.css`, `theme/` (json, images, sons, polices), et pour chaque livre `content/books/<livre>/assets/` + `book.json` si des positions/références changent. Les noms de fichiers : lettres, chiffres, `-`, `_` (pas d'espace ni d'accent). Aucune fusion de code n'est nécessaire.
