# 稽古 Keiko

Appli de japonais sur mesure : la production (orale et écrite) et l'écoute, en petit quotidien autour d'Anki. Conception complète dans [DESIGN.md](DESIGN.md).

En ligne : https://arsenesistel-del.github.io/keiko/ (installable sur Android depuis Chrome : « Ajouter à l'écran d'accueil »).

## Commandes

- `npm run dev` : serveur local.
- `npm test` : tests (Vitest).
- `npm run build` : vérification TypeScript et construction dans `dist/`.
- `npm run check:ui` : ouvre l'appli construite dans Chrome sans écran, téléphone (390 px) et PC, jour et soir, et enregistre des captures dans `captures/`. Avec un Chrome du système : `CHROME=/chemin/vers/chrome npm run check:ui`.
- `npm run icons` : régénère les icônes PNG à partir de `public/icon.svg`.

`?ambiance=jour` ou `?ambiance=soir` dans l'adresse force l'ambiance.

## Mise en ligne

Chaque push sur `main` lance les tests, construit et publie sur GitHub Pages (`.github/workflows/`).

## Données

Aucune donnée personnelle dans ce dépôt : l'export Anki, les textes et les enregistrements restent sur l'appareil (et plus tard dans la base du serveur).
