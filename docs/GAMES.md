# Référence des mini-jeux

Un jeu = un bloc dans `book.json` (structure) + un bloc du même rang dans `strings/<langue>.json` (textes). Il s'ajoute à **n'importe quelle page** :

```json
// book.json
{ "id":"p4", "illustration":"ill-2",
  "interactions":[ { "type":"piggybank", "target":500, "currency":"CAD", "coins":[…] } ] }
// strings/fr.json  →  pages.p4.interactions[0]
{ "prompt":"Mets exactement 5 $ dans la tirelire.", "coins":{…}, "over":"…", "done":"…" }
```
Plusieurs jeux par page : plusieurs entrées dans `interactions` (même ordre dans les deux fichiers). L'ancienne forme `"interaction": {…}` (un seul jeu) fonctionne toujours. `python3 tools/validate.py` vérifie la correspondance.
Montants en **cents** (`500` = 5 $), la devise est formatée selon la langue de l'enfant.

| `type` | Principe | Champs `book.json` | Champs de textes |
|---|---|---|---|
| `reveal` | un bouton, un message | — | `button`, `feedback` |
| `choice` | choix de texte | `options:[{id, correct?}]` | `options:{id:txt}`, `correct`, `incorrect`, `feedback:{id:txt}` |
| `picture-choice` | choix illustrés | `options:[{id, emoji\|img\|slot, correct?}]` | `prompt`, `options`, `correct`, `incorrect` |
| `sum` | additionner des pièces | `target`, `currency`, `items:[{id,value}]` | `items`, `feedback:{exact,low,high}` |
| `piggybank` | tirelire : les pièces volent jusqu'au montant | `target`, `currency`, `coins:[{id,value,…visuel}]` | `prompt`, `coins`, `over`, `done` |
| `dragdrop` | glisser (souris/doigt) ou toucher-puis-toucher | `zones:[{id}]`, `items:[{id,target,…visuel}]` | `prompt`, `zones`, `items`, `correct`, `incorrect`, `done` |
| `hidden-objects` | trouver des objets dans un décor | `scene`, `objects:[{id,x,y,size?,…}]`, `decoys` | `prompt`, `objects`, `found`, `hint` |
| `shop` | acheter avec un budget | `budget`, `currency`, `saveMin?`, `items:[{id,price,need?,…}]` | `prompt`, `items`, `pay`, `over`, `missing`, `save`, `ok` |
| `memory` | paires à retrouver | `pairs:[{id,…visuel}]` | `prompt`, `pairs`, `done` |
| `matching` | relier gauche ↔ droite | `pairs:[{id,left:{…},right:{…}}]` | `prompt`, `left`, `right`, `correct`, `incorrect`, `pickFirst`, `done` |

« …visuel » = `emoji`, `img` ou `slot` (voir INTEGRATION_CHATGPT.md §6).

## Étoiles
Chaque jeu rapporte 3 étoiles (aucune erreur), 2 (une erreur) ou 1. Mémoire : selon le nombre de paires. Objets cachés : un indice utilisé = une erreur.
Étoiles d'une mission = moyenne de ses jeux (un jeu non réussi compte 0), minimum 1 une fois la mission terminée, 3 si elle n'a aucun jeu. Le meilleur résultat est conservé : on peut rejouer pour s'améliorer.

## Créer un nouveau type de jeu
1. Créer `js/games/monjeu.js` : `export default function (body, def, str, ctx) { … }`.
2. L'importer et l'inscrire dans `REGISTRY` de `js/games/index.js`, et dans `GAMES` de `tools/validate.py`.
3. API `ctx` : `ctx.say(txt)` message ; `ctx.miss(txt)` erreur (son + secousse) ; `ctx.countMiss()` erreur silencieuse ; `ctx.win({perfect?, good?})` réussite ; `ctx.vis(spec,cls)` image/emoji ; `ctx.slot(nom,cls)` élément du thème ; `ctx.sfx(nom)` son ; `ctx.money(cents,devise)` ; `ctx.t(clé)` texte d'interface ; `ctx.won` booléen.
Ne pas utiliser le glisser-déposer HTML5 natif (non supporté sur iPhone/iPad) : utiliser les événements `pointer*` comme `dragdrop.js`.
