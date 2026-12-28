// La capsule dans les mains : on la touche, elle tremble, parfois elle change de couleur (昇格 !),
// puis elle s'ouvre et le renard porte déjà ce qu'il y avait dedans.

import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { accessoireDe, particuleDe, tenueDe, type Choix } from '../familier/garde-robe';
import { avec, porter, retirer } from '../familier/habits';
import { glyphe } from '../familier/effets';
import { Decor, DecorDevant, preparerDecor } from '../familier/decor';
import { Vignette } from '../familier/vignette';
import { Vitrine } from '../familier/vitrine';
import { hache } from '../srs';
import { bruitGacha, preparerBruits } from '../familier/bruits';
import { preparer } from '../familier/planches';
import { annoncer, nommer, prechauffer, taire } from './annonceur';
import { capsule } from './capsule';
import { course, DUREE_COURSE } from './course';
import { Plein } from './plein';
import { DUREE_SOMMET, NOM_KIWAMI, sommet } from './sommet';
import { ECLATS, lotDe, NOM_GENRE, RARETES, type Genre, type Lot, type Rarete, type Tirage } from './tirage';

export interface Sorti {
  t: Tirage;
  /** Déjà à lui : il laisse des éclats. */
  double: boolean;
}

/** Les couleurs par où passe la capsule avant la vraie : une belle se cache parfois dans une simple. */
export function montee(t: Tirage): Rarete[] {
  const h = hache(t.id) % 100;
  if (t.r === 4) return h < 30 ? [1, 3, 4] : h < 62 ? [2, 4] : h < 84 ? [3, 4] : [4];
  if (t.r === 3) return h < 22 ? [1, 3] : h < 44 ? [2, 3] : [3];
  if (t.r === 2) return h < 18 ? [1, 2] : [2];
  return [1];
}

/** La toile de la capsule, et son rayon. */
const C = 188;
const RAYON = 33;
const CY = 88;
interface Eclat {
  x: number;
  y: number;
  vx: number;
  vy: number;
  c: string;
  vie: number;
  max: number;
  g: number;
  t: number;
}
/** Un caractère tamponné, avec son ombre. */
const tampon = (x: CanvasRenderingContext2D, texte: string, cx: number, cy: number, e: number, c: string, ombre: string, a: number) => {
  x.globalAlpha = a;
  [...texte].forEach((ch, k) =>
    glyphe(ch, 16).forEach((l, j) => {
      for (let i = 0; i < l.length; i++) {
        if (l[i] !== 'X') continue;
        const [X, Y] = [cx + (k - texte.length / 2) * 17 * e + i * e, cy + (j - 8) * e];
        x.fillStyle = ombre;
        x.fillRect(Math.round(X + 2), Math.round(Y + 2), Math.ceil(e), Math.ceil(e));
        x.fillStyle = c;
        x.fillRect(Math.round(X), Math.round(Y), Math.ceil(e), Math.ceil(e));
      }
    }),
  );
  x.globalAlpha = 1;
};

/** La capsule en grand : l'énergie y entre, elle se fend, parfois elle change de couleur ; ouverte, `onOuverte`. */
function Capsule({ t, onOuverte }: { t: Tirage; onOuverte: () => void }) {
  const toile = useRef<HTMLCanvasElement>(null);
  const suite = useRef(montee(t));
  const geste = useRef<() => void>(() => {});
  const fini = useRef(false);
  useEffect(() => {
    const x = toile.current!.getContext('2d')!;
    const immobile = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let id = 0;
    let avant = performance.now();
    let [temps, k, choc, ouvre, elan, promue] = [0, 0, 0, -1, 0, -1e9];
    let eclats: Eclat[] = [];
    let ondes: { ne: number; c: string }[] = [];
    const attentes: ReturnType<typeof setTimeout>[] = [];
    const [cx, cy] = [C / 2, CY];
    const gerbe = (n: number, cs: string[], f: number) => {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const v = (0.3 + Math.random()) * f;
        eclats.push({
          x: cx,
          y: cy,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v - f * 0.25,
          c: cs[i % cs.length],
          vie: 0,
          max: 420 + Math.random() * 800,
          g: 0.0011,
          t: Math.random() < 0.3 ? 3 : 2,
        });
      }
    };
    geste.current = () => {
      if (ouvre >= 0 || fini.current) return;
      const s = suite.current;
      if (immobile) {
        fini.current = true;
        bruitGacha('ouvre', t.r);
        return onOuverte();
      }
      choc = 1;
      if (k < s.length - 1) {
        // 昇格 : elle vaut mieux que sa couleur.
        k++;
        elan = 1;
        promue = temps;
        const r = RARETES[s[k]];
        ondes.push({ ne: temps, c: '#ffffff' }, { ne: temps + 90, c: r.clair }, { ne: temps + 200, c: r.couleur });
        gerbe(80, [r.couleur, r.clair, '#ffffff'], 0.1);
        bruitGacha('monte');
        annoncer('shoukaku');
        return;
      }
      ouvre = 0;
      fini.current = true;
      const r = RARETES[t.r];
      bruitGacha('ouvre', t.r);
      attentes.push(
        setTimeout(() => {
          gerbe(50 + t.r * 44, [r.couleur, r.clair, '#ffffff', '#ffd23e'], 0.08 + t.r * 0.024);
          ondes.push({ ne: temps, c: '#ffffff' }, { ne: temps + 80, c: r.clair });
        }, 260),
      );
      attentes.push(setTimeout(onOuverte, 680 + (t.r === 4 ? 120 : 0)));
    };
    const rond = (r: number, y: number, c: string, a: number, ry = r) => {
      if (a <= 0.01 || r < 1) return;
      x.globalAlpha = Math.min(1, a);
      x.fillStyle = c;
      for (let j = -Math.floor(ry); j <= ry; j++) {
        const l = Math.floor(r * Math.sqrt(Math.max(0, 1 - (j / ry) ** 2)));
        x.fillRect(cx - l, Math.round(y + j), l * 2, 1);
      }
      x.globalAlpha = 1;
    };
    const cercle = (r: number, ry: number, y: number, c: string, a: number, e = 2, tirets = 0) => {
      if (a <= 0.01) return;
      x.globalAlpha = Math.min(1, a);
      x.fillStyle = c;
      const n = Math.ceil(r * 5);
      for (let i = 0; i < n; i++) {
        const b = (i / n) * Math.PI * 2;
        if (tirets && Math.sin(b * tirets + temps / 500) < -0.2) continue;
        x.fillRect(Math.round(cx + Math.cos(b) * r), Math.round(y + Math.sin(b) * ry), e, Math.max(1, e - 1));
      }
      x.globalAlpha = 1;
    };
    /** La lumière qui file par les fentes : une étoile à branches inégales. */
    const rais = (n: number, L: number, c: string, a: number) => {
      x.globalAlpha = a;
      x.fillStyle = c;
      for (let i = 0; i < n; i++) {
        const b = (i / n) * Math.PI * 2 + temps / 2600 + Math.sin(i * 7) * 0.3;
        const R = Math.min(87, L) * (0.6 + 0.4 * Math.sin(temps / 210 + i * 2.4));
        const w = 0.045 + 0.03 * Math.sin(i * 3.1);
        x.beginPath();
        x.moveTo(cx, cy);
        x.lineTo(cx + Math.cos(b - w) * R, cy + Math.sin(b - w) * R);
        x.lineTo(cx + Math.cos(b + w) * R, cy + Math.sin(b + w) * R);
        x.fill();
      }
      x.globalAlpha = 1;
    };
    const pas = (m: number) => {
      if (!immobile) id = requestAnimationFrame(pas);
      const dt = Math.min(40, m - avant);
      avant = m;
      temps += dt;
      choc = Math.max(0, choc - dt / 380);
      elan = Math.max(0, elan - dt / 620);
      x.clearRect(0, 0, C, C);
      const rar = suite.current[k];
      const r = RARETES[rar];
      const rare = rar >= 3;
      const force = rar / 4;
      // Le cercle au sol, qui tourne sous elle.
      const sol = cy + RAYON + 26;
      rond(56, sol, r.couleur, 0.16 + elan * 0.3, 13);
      cercle(58, 14, sol, r.clair, 0.75, 2);
      cercle(47, 11, sol, r.couleur, 0.9, 2, 6 + rar * 2);
      if (rare) cercle(70, 17, sol, r.clair, 0.4 + 0.3 * Math.sin(temps / 160), 2, 14);
      // Derrière elle : les rais, puis le halo en couronnes.
      if (ouvre < 0) rais(6 + rar * 3, 58 + rar * 8 + elan * 30, r.clair, 0.07 + force * 0.16 + elan * 0.25);
      for (let i = 0; i < 4; i++)
        rond(RAYON + 7 + i * 7 + elan * 16, cy, r.clair, (rare ? 0.12 : 0.06) * (0.7 + 0.3 * Math.sin(temps / 240 + i)) + elan * 0.06);
      // L'énergie arrive de partout et y entre en spirale.
      if (ouvre < 0 && !immobile)
        for (let i = 0; i < 16 + rar * 9; i++) {
          const v = (temps / (1500 - rar * 170) + Math.abs(Math.sin(i * 12.9898) * 43758.5)) % 1;
          const a = i * 2.4 + v * 2.2;
          const q = RAYON * 0.7 + (1 - v) * 62;
          x.globalAlpha = Math.sin(v * Math.PI) * 0.9;
          x.fillStyle = i % 3 ? r.clair : '#ffffff';
          const e = 1 + Math.round(v * 1.4);
          x.fillRect(Math.round(cx + Math.cos(a) * q), Math.round(cy + Math.sin(a) * q * 0.94), e, e);
        }
      x.globalAlpha = 1;
      // Elle flotte, sursaute de temps en temps, et s'écarte en deux.
      const battement = temps % 1500 < 320 ? Math.sin(temps / 24) * 0.14 : 0;
      const angle = Math.sin(temps / 420) * 0.08 + battement + Math.sin(temps / 18) * choc * 0.42;
      const saute = Math.sin(temps / 460) * 3 + (battement ? 2 : 0);
      const im = (part: 'bas' | 'haut', dx: number, dy: number, a: number) => {
        const c = capsule(RAYON, 0, r.couleur, r.clair, part);
        x.save();
        x.translate(cx + dx, cy + dy - saute);
        x.rotate(a);
        x.scale(1 + elan * 0.14, 1 + elan * 0.14);
        x.drawImage(c, -RAYON - 1, -RAYON - 1);
        x.restore();
      };
      /** Les fentes, de plus en plus longues ; la même à chaque image. */
      const fentes = (n: number, a: number) => {
        x.save();
        x.translate(cx, cy - saute);
        x.rotate(angle);
        x.globalAlpha = a;
        for (let i = 0; i < n; i++) {
          let [px, py] = [(i - (n - 1) / 2) * 13, 0];
          for (let j = 0; j < 9; j++) {
            x.fillStyle = j % 3 ? '#ffffff' : r.clair;
            x.fillRect(Math.round(px), Math.round(py), 2, 3);
            px += Math.sin(i * 5.3 + j * 2.1) * 2.6;
            py += i % 2 ? 2.4 : -2.4;
            if (Math.hypot(px, py) > RAYON - 3) break;
          }
        }
        x.restore();
      };
      x.imageSmoothingEnabled = false;
      if (ouvre >= 0) {
        ouvre += dt;
        const u = Math.max(0, (ouvre - 240) / 480);
        const p = Math.min(1, ouvre / 240);
        x.globalAlpha = Math.max(0, 1 - u * 0.9);
        const vib = Math.sin(ouvre / 13) * 2.4 * (1 - p);
        im('bas', vib - u * 14, u * u * 70 + p * 3, angle - u * 0.7);
        im('haut', vib + u * 34, -u * 96 + u * u * 30 - p * 4, angle + u * 1.6);
        if (u <= 0) fentes(5, p);
        // La lumière jaillit de la fente : un trait, puis une colonne.
        rais(12 + rar * 3, 40 + p * 70 + u * 60, '#ffffff', 0.5 * p * Math.max(0, 1 - u * 0.6));
        x.globalAlpha = p * Math.max(0, 1 - u * 0.4);
        x.fillStyle = '#ffffff';
        x.fillRect(cx - RAYON * p - u * 60, cy - 1 - u * 3, (RAYON * p + u * 60) * 2, 2 + u * 6);
        x.globalAlpha = 1;
        rond(Math.min(96, Math.max(0, ouvre - 190) * 0.22), cy, '#ffffff', Math.min(1, (ouvre - 190) / 160) * Math.max(0, 1 - u * 0.5));
      } else {
        im('bas', 0, 0, angle);
        im('haut', 0, 0, angle);
        // Une promotion à venir se trahit : elle se fend un peu.
        if (k < suite.current.length - 1) fentes(2, 0.3 + 0.35 * Math.sin(temps / 150));
        if (elan > 0) rond(RAYON * (1 + elan * 0.14), cy - saute, '#ffffff', elan * elan);
      }
      if (rare && Math.random() < dt / 70) {
        const a = Math.random() * 6.3;
        eclats.push({ x: cx + Math.cos(a) * 46, y: cy + Math.sin(a) * 46, vx: 0, vy: -0.014, c: r.clair, vie: 0, max: 800, g: 0, t: 1 });
      }
      ondes = ondes.filter((o) => temps - o.ne < 620);
      for (const o of ondes) {
        const u = (temps - o.ne) / 620;
        if (u > 0) cercle(RAYON + u * 60, RAYON + u * 60, cy, o.c, 1 - u, u < 0.4 ? 3 : 2);
      }
      eclats = eclats.filter((e) => (e.vie += dt) < e.max);
      for (const e of eclats) {
        e.vy += e.g * 0.06 * dt;
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        x.globalAlpha = 1 - e.vie / e.max;
        x.fillStyle = e.c;
        x.fillRect(Math.round(e.x), Math.round(e.y), e.t, e.t);
      }
      x.globalAlpha = 1;
      const q = (temps - promue) / 1150;
      if (q < 1 && ouvre < 0) {
        const e = 1.5 + Math.max(0, 1 - q * 9) * 2.4;
        tampon(x, '昇格', cx, 22, e, '#ffffff', r.couleur, Math.min(1, q * 12) * Math.min(1, (1 - q) * 4));
      }
    };
    if (immobile) pas(performance.now());
    else id = requestAnimationFrame(pas);
    return () => {
      cancelAnimationFrame(id);
      attentes.forEach(clearTimeout);
    };
  }, []);
  return (
    <button class="gacha-capsule" onClick={() => geste.current()} aria-label="Ouvrir la capsule" ref={(b) => b?.focus({ preventScroll: true })}>
      <canvas ref={toile} width={C} height={C} />
      <span>Touche pour ouvrir</span>
    </button>
  );
}

/** Ce qu'on fait d'un lot, selon son genre ; sinon on le porte. */
export const POSER: Partial<Record<Genre, string>> = { w: 'La lui apprendre', d: 'L’installer' };

/** Où ses pattes tombent dans le portrait. */
const PIED = 222;

/** Le portrait d'un lot sur lui, en grand, avec son entrée. */
export function Portrait({ l, base, etape, essai }: { l: Lot; base: Choix; etape: number; essai: number }) {
  const vu = avec(base, l.genre, l.id);
  const sans = useMemo(
    // Ce qu'il portait déjà de pareil s'efface, pour que l'objet se voie arriver.
    () =>
      l.genre === 'p'
        ? { ...base, pelage: base.pelage === l.id ? (l.id === 'sumi' ? 'yuki' : 'sumi') : base.pelage }
        : l.genre === 'w'
          ? base
          : l.genre === 'a'
            ? avec(base, 'a', null, accessoireDe(l.id)?.place)
            : retirer(base, l),
    [l.lot],
  );
  // Une technique a besoin d'air : le cadre prend du champ, et plus encore pour un 極.
  const geant = l.genre === 'w' && l.r === 4;
  // Un décor se regarde en grand, le renard plus petit dedans ; une traînée se voit mieux chez lui.
  const decor = l.genre === 'd' ? 0.58 : l.genre === 't' ? 0.66 : 0;
  return (
    <div class={`gacha-portrait genre-${l.genre}`}>
      {decor && <Decor id={vu.decor} zoom={decor} pied={PIED} class="gacha-decor" key={essai} />}
      <Vitrine
        pelage={vu.pelage}
        tenue={tenueDe(vu)}
        particule={particuleDe(vu)}
        etape={Math.max(1, etape)}
        echelle={geant ? 3 : l.genre === 'w' || l.genre === 'd' ? 4 : 6}
        largeur={geant ? 120 : l.genre === 'w' || l.genre === 'd' ? 90 : 60}
        hauteur={geant ? 84 : l.genre === 'w' || l.genre === 'd' ? 63 : 42}
        soir
        essai={essai}
        technique={l.genre === 'w' ? l.id : null}
        entree={{ genre: l.genre, sans: { pelage: sans.pelage, tenue: tenueDe(sans) } }}
        couleurs={[RARETES[l.r].couleur, RARETES[l.r].clair]}
        tournable
      />
      {decor && <DecorDevant id={vu.decor} zoom={decor} pied={PIED} class="gacha-devant" />}
    </div>
  );
}

const calme = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function Ouverture({
  sortis,
  c,
  etape,
  jetons,
  onRejouer,
  onHabiller,
  onFin,
}: {
  sortis: Sorti[];
  /** Ce qu'il portait en arrivant. */
  c: Choix;
  etape: number;
  jetons: number;
  onRejouer: (n: number) => void;
  onHabiller: () => void;
  onFin: () => void;
}) {
  const [i, setI] = useState(0);
  const [phase, setPhase] = useState<'course' | 'capsule' | 'sommet' | 'montre' | 'bilan'>(() => (calme() ? 'capsule' : 'course'));
  const [porte, setPorte] = useState<Set<string>>(new Set());
  const [base, setBase] = useState(c);
  const s = sortis[i];
  const l = lotDe(s.t.lot)!;
  const r = RARETES[s.t.r];
  const plusieurs = sortis.length > 1;
  /** Une scène plein écran, montée une seule fois même si l'écran se redessine. */
  const scenes = useRef(new Map<string, ReturnType<typeof course>>());
  const scene = (cle: string, f: () => ReturnType<typeof course>) => {
    if (!scenes.current.has(cle)) scenes.current.set(cle, f());
    return scenes.current.get(cle)!;
  };
  const suivante = () => {
    if (i + 1 < sortis.length) {
      setI(i + 1);
      setPhase('capsule');
    } else if (plusieurs) setPhase('bilan');
    else onFin();
  };
  const mettreLe = (x: Sorti) => {
    const o = lotDe(x.t.lot)!;
    setBase(porter(o.genre, o.id));
    setPorte(new Set([...porte, x.t.lot]));
  };
  // 声 L'annonceur : il sent venir la belle, crie la rareté, puis le nom.
  /** Le lot dont le nom a déjà été crié dans sa grande scène. */
  const crie = useRef('');
  useEffect(() => {
    // Leurs images et leurs bruits, pendant qu'il court encore.
    for (const x of sortis) {
      const o = lotDe(x.t.lot)!;
      (void preparer(x.t.lot), preparerBruits(o.id));
      if (o.genre === 'd') void preparerDecor(o.id);
    }
    prechauffer(
      sortis.map((x) => lotDe(x.t.lot)!),
      ['shoukaku', 'jou', 'tokujou', 'kiwami', 'mata', 'kekka', 'migoto'],
    );
    return taire;
  }, []);
  useEffect(() => {
    const attentes: ReturnType<typeof setTimeout>[] = [];
    const dans = (ms: number, f: () => void) => attentes.push(setTimeout(f, ms));
    if (phase === 'course') {
      const annonce = Math.max(...sortis.map((x) => montee(x.t)[0]));
      if (annonce > 1) dans(700, () => annoncer(annonce === 4 ? 'unmei' : annonce === 3 ? 'masaka' : 'kuruzo'));
    } else if (phase === 'sommet') {
      dans(s.t.r === 4 ? 420 : 380, () => annoncer(s.t.r === 4 ? 'kiwami' : 'tokujou'));
      if (s.t.r === 4) dans(NOM_KIWAMI, () => ((crie.current = s.t.id), void nommer(l)));
    } else if (phase === 'montre') {
      const deja = crie.current === s.t.id;
      // Seule, une 上 a droit à son annonce ; dans une série, le nom suffit.
      const seule = !plusieurs && s.t.r === 2;
      if (seule) dans(120, () => annoncer('jou'));
      if (!deja) dans(seule ? 860 : s.t.r >= 3 ? 620 : 320, () => void nommer(l));
      if (s.double) dans(deja ? 1400 : 2100, () => annoncer('mata'));
    } else if (phase === 'bilan') {
      dans(260, () => annoncer('kekka'));
      if (sortis.some((x) => x.t.r === 4)) dans(2000, () => annoncer('migoto'));
    }
    return () => attentes.forEach(clearTimeout);
  }, [phase, i]);

  if (phase === 'bilan') {
    const eclats = sortis.reduce((n, x) => n + (x.double ? ECLATS[x.t.r] : 0), 0);
    const meilleurs = [...sortis].sort((a, b) => b.t.r - a.t.r);
    return (
      <div class="gacha-voile bilan" role="dialog" aria-modal="true" aria-label="Ce qui est sorti">
        <p class="gacha-bilan-titre" lang="ja">
          十連の結果
        </p>
        <ul class="gacha-bilan">
          {meilleurs.map((x, k) => {
            const o = lotDe(x.t.lot)!;
            return (
              <li
                key={x.t.id}
                style={{ '--rar': RARETES[x.t.r].couleur, '--rar-c': RARETES[x.t.r].clair, animationDelay: `${k * 45}ms` }}
                data-r={x.t.r}
              >
                <button onClick={() => mettreLe(x)} aria-label={`Porter ${o.nom}`}>
                  <Vignette genre={o.genre} id={o.id} c={c} etape={etape} soir />
                  <b lang="ja">{RARETES[x.t.r].ja}</b>
                  <span>{o.nom}</span>
                  <small>{porte.has(x.t.lot) ? 'Porté ✓' : x.double ? `déjà à lui · +${ECLATS[x.t.r]}` : 'nouveau'}</small>
                </button>
              </li>
            );
          })}
        </ul>
        <p class="gacha-bilan-dit">
          {eclats > 0 ? (
            <>
              Les doubles laissent <b>{eclats} éclats</b> : ils s’échangent contre l’objet de ton choix, dans l’album.
            </>
          ) : (
            'Rien que du neuf. Touche un objet pour le porter.'
          )}
        </p>
        <div class="gacha-suite">
          <button class="gacha-bouton" onClick={onHabiller}>
            Habiller le renard
          </button>
          {jetons >= 10 && (
            <button class="gacha-bouton discret" onClick={() => onRejouer(10)}>
              Encore dix
            </button>
          )}
          <button class="gacha-bouton discret" onClick={onFin}>
            Fermer
          </button>
        </div>
      </div>
    );
  }

  if (phase === 'course') {
    // Les lanternes annoncent la première couleur de la plus belle : une promotion reste une surprise.
    const annonce = Math.max(...sortis.map((x) => montee(x.t)[0])) as Rarete;
    return (
      <Plein
        key="course"
        duree={DUREE_COURSE}
        dessin={scene('course', () => course(c, Math.max(1, etape), annonce))}
        onFin={() => setPhase('capsule')}
        dit="Passer la course"
      />
    );
  }
  if (phase === 'sommet') {
    const rr = s.t.r as 3 | 4;
    return (
      <Plein
        key={`s${s.t.id}`}
        duree={DUREE_SOMMET[rr]}
        dessin={scene(s.t.id, () => sommet(rr, base, avec(base, l.genre, l.id), etape, l))}
        onFin={() => setPhase('montre')}
        dit="Passer"
      />
    );
  }

  return (
    <div
      class={`gacha-voile ${phase}`}
      data-r={phase === 'montre' ? s.t.r : montee(s.t)[0]}
      style={{ '--rar': r.couleur, '--rar-c': r.clair }}
      role="dialog"
      aria-modal="true"
      aria-label="Une capsule"
    >
      {plusieurs && (
        <div class="gacha-fil">
          <span>
            {i + 1} / {sortis.length}
          </span>
          <button onClick={() => setPhase('bilan')}>Tout ouvrir</button>
        </div>
      )}
      {phase === 'capsule' ? (
        <Capsule key={s.t.id} t={s.t} onOuverte={() => setPhase(s.t.r >= 3 && !calme() ? 'sommet' : 'montre')} />
      ) : (
        <div class="gacha-montre" key={`m${s.t.id}`}>
          <div class="gacha-rayons" aria-hidden="true" />
          <p class="gacha-rarete">
            <b lang="ja">{r.ja}</b> {r.nom}
          </p>
          <Portrait l={l} base={base} etape={etape} essai={1} />
          <button class="gacha-nom" onClick={() => void nommer(l)} aria-label={`Écouter ${l.nom}`}>
            {l.lu !== l.ja && <small lang="ja">{l.lu}</small>}
            <span lang="ja">{l.ja}</span>
          </button>
          <p class="gacha-fr">
            {l.nom} <small>{NOM_GENRE[l.genre].nom}</small>
          </p>
          <p class="gacha-dit">{s.double ? `Il l’avait déjà : tu gagnes ${ECLATS[s.t.r]} éclats à échanger.` : l.dit}</p>
          <div class="gacha-suite">
            <button class="gacha-bouton" onClick={() => (mettreLe(s), suivante())}>
              {POSER[l.genre] ?? 'Le porter'}
            </button>
            <button class="gacha-bouton discret" onClick={suivante}>
              {i + 1 < sortis.length ? 'Suivante' : plusieurs ? 'Voir les dix' : 'Garder pour plus tard'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
