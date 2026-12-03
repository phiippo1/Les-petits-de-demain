# Architecture — Les Petits de Demain (v3 modulaire)

Principe : **le moteur ne contient aucune histoire**. Un livre = un dossier de données.

```
index.html            coque de l'application
css/theme.css         DESIGN : variables de couleurs, polices, formes, durées  ← ChatGPT
css/app.css           mise en page et comportements (ne dépend que des variables du thème)
theme/theme.json      DESIGN : emplacements d'art (pièce, tirelire, étoile…), sons, confettis  ← ChatGPT
theme/images|sounds|fonts   fichiers de design
js/app.js             routage, bibliothèque, carte, lecteur, fin de mission, réglages
js/progress.js        chapitres, étoiles, sauvegarde automatique, migration v3
js/games/             moteur de mini-jeux : index.js (registre + contexte) + un fichier par jeu
js/theme.js           accès aux éléments de design (image ou emoji de repli)
js/sfx.js             effets sonores synthétisés (WebAudio), remplaçables par des fichiers
js/fx.js              pièces qui volent, confettis, secousses (respecte « réduire les animations »)
js/i18n.js            détection de langue, textes d'interface, formats ($/€)
js/narrator.js        narration : audio prégénéré > voix du navigateur, choix de voix
js/store.js           réglages + progression (localStorage, aucune donnée envoyée)
config/languages.json langues actives, variantes régionales, sens d'écriture (rtl)
locales/ui/<l>.json   textes de l'interface
content/library.json  liste des livres
content/books/<id>/
   book.json          structure : chapitres, carte, pages, illustrations, jeux, audio
   strings/<l>.json   tous les textes d'une langue (chapitres, pages, jeux, retours, alt)
   assets/            images
   audio/<l>/pN.mp3   (optionnel) narration prégénérée
tools/validate.py     contrôle de complétude du contenu
tools/audio_script.py exporte les textes à narrer pour ElevenLabs
tests/e2e.py         test navigateur complet (Playwright)
docs/GAMES.md        référence des mini-jeux · docs/INTEGRATION_CHATGPT.md  guide design
_original/index.html  copie intacte de la v2 (ne pas déployer)
```

## Ajouter un livre
1. Copier `content/books/dollar-voyageur/` sous un nouvel id et remplacer images, `book.json`, `strings/*.json`.
2. L'ajouter dans `content/library.json`.
3. `python3 tools/validate.py` doit afficher « OK ».

## Ajouter une langue
1. Mettre `"enabled": true` dans `config/languages.json` (la langue y est déjà prévue).
2. Créer `locales/ui/<base>.json` (copie de `fr.json`) et `strings/<base>.json` pour chaque livre, puis ajouter la langue dans `languages` de chaque `book.json` et `library.json`.
3. Arabe : `dir: rtl` est déjà géré au niveau du document; le CSS devra être vérifié avec le vrai contenu.
Un livre non traduit dans la langue choisie s'affiche dans sa langue par défaut (jamais de page vide).

## Narration (correction de « français avec accent anglais »)
La voix est choisie par score : la langue de base doit correspondre (jamais de repli vers une voix d'une autre langue), puis variante exacte (fr-CA > fr-FR), puis voix « enhanced/natural ». Si aucune voix n'existe, un message clair explique quoi activer. Avec de l'audio prégénéré déclaré dans `book.json`, il est lu en priorité (qualité identique sur tous les appareils) et la voix du navigateur sert de secours.

## Mode bilingue
Réglages → Mode bilingue : on lit dans la langue de l'interface et on écoute dans une autre. La surbrillance de phrase est désactivée quand les deux langues diffèrent.

## Sécurité / vie privée
Aucune clé d'API dans le code, aucun traceur, aucune requête externe. Seuls la langue, les réglages et la page courante sont gardés localement.

## Séparation programmation / design (V5)
* **Code** : `js/`, `index.html`, `css/app.css`, `tools/`. **Design** : `css/theme.css`, `theme/`, images des livres.
* Le code ne contient aucune couleur, police, image ni son : tout passe par les variables de `theme.css` et les emplacements de `theme.json`. Les deux contributions se fusionnent donc par simple copie de fichiers (voir INTEGRATION_CHATGPT.md §9).

## Progression
Un livre est découpé en **chapitres** (= missions) dans `book.json`. La carte affiche les chapitres reliés par un chemin ; un chapitre se débloque quand le précédent est terminé. Sauvegarde automatique à chaque page et à chaque jeu (`localStorage`, aucune donnée envoyée). Une progression v3 existante est migrée automatiquement.

## Effets sonores
Synthétisés par le navigateur (aucun fichier, gratuit, hors-ligne). Désactivables (bouton 🔊 de l'en-tête ou Réglages). Compatible iPhone/iPad : l'audio est débloqué au premier toucher.
