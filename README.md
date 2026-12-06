# 稽古 Keiko

Appli de japonais sur mesure : la production (orale et écrite) et l'écoute, en petit quotidien autour d'Anki. Conception complète dans [DESIGN.md](DESIGN.md).

En ligne : https://arsenesistel-del.github.io/keiko/ (installable sur Android depuis Chrome : « Ajouter à l'écran d'accueil »).

## Commandes

- `npm run dev` : serveur local.
- `npm test` : tests (Vitest). `KEIKO_APKG=/chemin/export.apkg npm test` vérifie aussi l'import sur un vrai export (hors dépôt, n'affiche que des chiffres).
- `npm run build` : vérification TypeScript et construction dans `dist/`.
- `npm run check:ui` : ouvre l'appli construite dans Chrome sans écran, téléphone (390 px) et PC, jour et soir, importe un .apkg d'essai aux phrases inventées (`scripts/apkg-essai.mjs`), fait une séance au clavier et enregistre des captures dans `captures/`. Avec un Chrome du système : `CHROME=/chemin/vers/chrome npm run check:ui`.
- `npm run icons` : régénère les icônes PNG à partir de `public/icon.svg`.

`?ambiance=jour` ou `?ambiance=soir` dans l'adresse force l'ambiance.

## Organisation

- `src/anki/` : lecture du .apkg (zip, zstd, SQLite avec sql.js) et des notes d'Arsène ; seuil d'entrée stabilité FSRS ≥ 30 j, hors leech et suspendues.
- `src/kana.ts` : comparaison en kana (alignement phrase / ligne kana, kanji ou kana acceptés bloc par bloc).
- `src/exercice.ts` : cartes Trou et Inverse, indices progressifs, jugement.
- `src/srs.ts` : FSRS (ts-fsrs) séparé d'Anki, une carte par phrase et par canal ; un raté revient 3 à 5 cartes plus loin et ne compte qu'une fois par jour.
- `src/journal.ts`, `src/stockage.ts` : journal du jour, anneau, semaine, compteurs ; tout dans IndexedDB sur l'appareil.
- `src/ecrans/` : hub, séance, import.

## Mise en ligne

Chaque push sur `main` lance les tests, construit et publie sur GitHub Pages (`.github/workflows/`).

## Données

Aucune donnée personnelle dans ce dépôt : l'export Anki, les textes et les enregistrements restent sur l'appareil (et plus tard dans la base du serveur).
