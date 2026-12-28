# Atelier des décors et des planches

Tout ce qui est en volume dans le gacha sort d'ici. Rien de ce dossier ne part dans l'appli.

Installer : `python3 -m venv v && v/bin/pip install bpy pillow numpy scipy` dans `/tmp/b`, y copier ces fichiers ; le dépôt est attendu dans `/home/user/keiko`.

- `k.py` : la boîte à outils (matières, arbres, toits, lumière, rendu en trois plans). `s1.py` à `s4.py` : les vingt-trois scènes.
- `go.py <échelle> <échantillons> <id>…` rend un décor ; `voirs.sh` fait des essais rapides ; `final.sh <id>…` rend en haute qualité (environ deux minutes et demie par décor).
- `webp.py <id>…` allège les plans, les pose dans `public/decors` et met `decors.json` à jour. Les effets vivants sont dans `src/familier/decor-vie.ts`.
- `p.py` et `pl.py <nom>…` : planches sculptées (dragons, phénix, Raijin, cent démons, cerisier, lune).
- `vague.py`, `fuji.py`, `feu.py`, `air.py` : planches calculées. `py.py` : anneau de feu. `voirp.py` : les regarder côte à côte.
