# Rapport de livraison — V5 (branche feature/games-progression)

**Base** : la v3 modulaire (FR/EN, narration, bilingue). Toutes ses fonctions sont conservées : détection de langue, choix manuel, voix régionale, mode bilingue, audio prégénéré, reprise de lecture, plein écran, clavier, accessibilité, interactions existantes (pièce, somme de pièces, choix). Le contenu de l'histoire n'est pas modifié.

## Fait
1. **Moteur de mini-jeux** (`js/games/`, 7 nouveaux + 3 existants) : tirelire interactive, glisser-déposer, choix illustrés, objets cachés, achats avec budget, mémoire, association. Chaque jeu se place sur n'importe quelle page de n'importe quel livre par un bloc JSON (`docs/GAMES.md`).
2. **Progression** : 4 missions (chapitres) sur une carte interactive, déblocage séquentiel, étoiles (1 à 3) par mission selon les erreurs, badge de fin, sauvegarde automatique, missions rejouables (meilleur score conservé). La progression v3 est migrée.
3. **Narration** : inchangée et complétée (voir v3) ; l'audio professionnel s'intègre via `book.json` → `audio`.
4. **Animations et sons** : transitions de page, pièces qui volent vers la tirelire, confettis de fin de mission, cartes qui se retournent, sons synthétisés (aucun fichier) désactivables, tactile iPhone/iPad (événements pointer, pas de glisser HTML5, déblocage audio iOS, zones de toucher ≥ 44 px, `prefers-reduced-motion`).
5. **Séparation design/code** : `css/theme.css` + `theme/theme.json` + images des livres = design ; `js/` + `css/app.css` = code. Guide : `docs/INTEGRATION_CHATGPT.md`.
6. **Contenu de démonstration** (FR/EN) : jeux ajoutés aux pages 2, 4 et 7, et un chapitre « Défis bonus » de 4 pages (marché, mémoire, association, choix illustré), pour que chaque jeu soit jouable.

## Tests (Chromium, mobile 430 px tactile, voix simulées)
Parcours complet des 4 missions et des 10 types de jeux, y compris erreurs (dépassement du budget, mauvaise zone), glisser à la souris et toucher-puis-toucher, étoiles, déblocage, fin d'aventure, persistance après rechargement, migration v3, interface anglaise, bouton de sons. Aucune erreur console. `python3 tools/validate.py` : OK. Script rejouable : `tests/e2e.py`.

## Non testé / limites
* Appareils réels (iPhone, iPad, Android) et Safari : à vérifier, surtout le son (iOS) et le glisser au doigt.
* Les emojis servent de visuels provisoires et varient selon l'appareil ; ils disparaissent dès que ChatGPT fournit les images.
* Les textes et jeux ajoutés (chapitre bonus, objets cachés du parc) sont de Claude : à relire, notamment l'anglais. Les positions des objets cachés sont provisoires (décor par défaut) et sont à recaler sur la nouvelle illustration.
* Les sons synthétisés sont simples ; des fichiers professionnels peuvent les remplacer (`theme.json`).
* Le bouton « Recommencer » de la couverture relance la première mission sans effacer la progression.

## Besoin de ChatGPT / du propriétaire
* Illustrations, fond de carte, icônes de missions, pièce/tirelire/étoiles/badge (guide §1–6), nouvelle charte dans `theme.css`.
* Validation des textes ajoutés et des positions d'objets cachés après les nouveaux décors.

## Prochaine étape suggérée
Déposer sur la branche `feature/games-progression`, tester sur un lien de prévisualisation Netlify (pas sur le site publié) avec un iPhone et un iPad, puis ChatGPT livre `theme/` et les illustrations selon le guide.
