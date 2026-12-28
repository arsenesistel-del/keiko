// La capsule dans les mains : on la touche, elle tremble, parfois elle change de couleur (昇格 !),
// puis elle s'ouvre et le renard porte déjà ce qu'il y avait dedans.

import { useEffect, useRef, useState } from 'preact/hooks';
import { particuleDe, tenueDe, type Choix } from '../familier/garde-robe';
import { avec, porter } from '../familier/habits';
import { Decor } from '../familier/decor';
import { Vignette } from '../familier/vignette';
import { Vitrine } from '../familier/vitrine';
import { hache } from '../srs';
import { dire, sonActif, sonGacha } from '../sons';
import { capsule } from './capsule';
import { ECLATS, lotDe, NOM_GENRE, RARETES, type Rarete, type Tirage } from './tirage';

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

const C = 132;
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

/** La capsule en grand. `etape` : la couleur en cours ; quand elle s'ouvre, `onOuverte`. */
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
    let [temps, k, choc, ouvre, elan] = [0, 0, 0, -1, 0];
    let eclats: Eclat[] = [];
    const attentes: ReturnType<typeof setTimeout>[] = [];
    const gerbe = (n: number, cs: string[], f: number) => {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const v = (0.3 + Math.random()) * f;
        eclats.push({
          x: C / 2,
          y: C / 2,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v - f * 0.25,
          c: cs[i % cs.length],
          vie: 0,
          max: 420 + Math.random() * 700,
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
        sonGacha('ouvre', t.r);
        return onOuverte();
      }
      choc = 1;
      if (k < s.length - 1) {
        // 昇格 : elle vaut mieux que sa couleur.
        k++;
        elan = 1;
        const r = RARETES[s[k]];
        gerbe(46, [r.couleur, r.clair, '#ffffff'], 0.075);
        sonGacha('monte');
        return;
      }
      ouvre = 0;
      fini.current = true;
      const r = RARETES[t.r];
      sonGacha('ouvre', t.r);
      attentes.push(setTimeout(() => gerbe(40 + t.r * 38, [r.couleur, r.clair, '#ffffff', '#ffd23e'], 0.07 + t.r * 0.02), 190));
      attentes.push(setTimeout(onOuverte, 560 + (t.r === 4 ? 260 : 0)));
    };
    const pas = (m: number) => {
      if (!immobile) id = requestAnimationFrame(pas);
      const dt = Math.min(40, m - avant);
      avant = m;
      temps += dt;
      choc = Math.max(0, choc - dt / 380);
      elan = Math.max(0, elan - dt / 500);
      x.clearRect(0, 0, C, C);
      const r = RARETES[suite.current[k]];
      const rare = suite.current[k] >= 3;
      // Un halo en couronnes, plus fort pour les belles.
      for (let i = 0; i < 4; i++) {
        x.globalAlpha = (rare ? 0.11 : 0.05) * (0.7 + 0.3 * Math.sin(temps / 240 + i));
        x.fillStyle = r.clair;
        const q = 36 + i * 7 + elan * 14;
        for (let j = -q; j <= q; j += 3) {
          const l = Math.floor(Math.sqrt(q * q - j * j) / 3) * 3;
          x.fillRect(C / 2 - l, C / 2 + j, l * 2, 3);
        }
      }
      x.globalAlpha = 1;
      // Elle se balance, sursaute de temps en temps, et s'écarte en deux.
      const battement = temps % 1500 < 320 ? Math.sin(temps / 24) * 0.16 : 0;
      const angle = Math.sin(temps / 420) * 0.08 + battement + Math.sin(temps / 18) * choc * 0.5;
      const saute = Math.abs(Math.sin(temps / 460)) * 3 + (battement ? 2 : 0);
      const im = (part: 'bas' | 'haut', dx: number, dy: number, a: number) => {
        const c = capsule(27, 0, r.couleur, r.clair, part);
        x.save();
        x.translate(C / 2 + dx, C / 2 + dy - saute);
        x.rotate(a);
        x.scale(1 + elan * 0.12, 1 + elan * 0.12);
        x.drawImage(c, -28, -28);
        x.restore();
      };
      x.imageSmoothingEnabled = false;
      if (ouvre >= 0) {
        ouvre += dt;
        const u = Math.max(0, (ouvre - 170) / 480);
        const p = Math.min(1, ouvre / 170);
        x.globalAlpha = Math.max(0, 1 - u * 0.9);
        im('bas', Math.sin(ouvre / 14) * 2 * (1 - p) - u * 10, u * u * 60 + p * 2, angle - u * 0.7);
        im('haut', Math.sin(ouvre / 14) * 2 * (1 - p) + u * 26, -u * 74 + u * u * 24 - p * 3, angle + u * 1.6);
        x.globalAlpha = Math.min(1, Math.max(0, (ouvre - 130) / 160)) * Math.max(0, 1 - u * 0.5);
        x.fillStyle = '#ffffff';
        const q = Math.min(70, (ouvre - 130) * 0.16);
        for (let j = -q; j <= q; j += 2) {
          const l = Math.sqrt(Math.max(0, q * q - j * j));
          x.fillRect(Math.round(C / 2 - l), Math.round(C / 2 + j), Math.round(l * 2), 2);
        }
        x.globalAlpha = 1;
      } else {
        im('bas', 0, 0, angle);
        im('haut', 0, 0, angle);
      }
      if (rare && Math.random() < dt / 90) {
        const a = Math.random() * 6.3;
        eclats.push({ x: C / 2 + Math.cos(a) * 40, y: C / 2 + Math.sin(a) * 40, vx: 0, vy: -0.012, c: r.clair, vie: 0, max: 700, g: 0, t: 1 });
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
  const [phase, setPhase] = useState<'capsule' | 'montre' | 'bilan'>('capsule');
  const [porte, setPorte] = useState<Set<string>>(new Set());
  const [base, setBase] = useState(c);
  const s = sortis[i];
  const l = lotDe(s.t.lot)!;
  const r = RARETES[s.t.r];
  const plusieurs = sortis.length > 1;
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
  useEffect(() => {
    if (phase === 'montre' && sonActif()) {
      const id = setTimeout(() => void dire(l.lu, 0.9), s.t.r >= 3 ? 900 : 420);
      return () => clearTimeout(id);
    }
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

  const vu = avec(base, l.genre, l.id);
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
        <Capsule key={s.t.id} t={s.t} onOuverte={() => setPhase('montre')} />
      ) : (
        <div class="gacha-montre" key={`m${s.t.id}`}>
          <div class="gacha-rayons" aria-hidden="true" />
          <p class="gacha-rarete">
            <b lang="ja">{r.ja}</b> {r.nom}
          </p>
          <div class="gacha-portrait">
            {(l.genre === 'd' || l.genre === 't') && <Decor id={vu.decor} echelle={6} class="gacha-decor" />}
            <Vitrine
              pelage={vu.pelage}
              tenue={tenueDe(vu)}
              particule={particuleDe(vu)}
              etape={Math.max(1, etape)}
              echelle={6}
              largeur={60}
              hauteur={42}
              soir
              essai={1}
            />
          </div>
          <button class="gacha-nom" onClick={() => void dire(l.lu, 0.85)} aria-label={`Écouter ${l.nom}`}>
            {l.lu !== l.ja && <small lang="ja">{l.lu}</small>}
            <span lang="ja">{l.ja}</span>
          </button>
          <p class="gacha-fr">
            {l.nom} <small>{NOM_GENRE[l.genre].nom}</small>
          </p>
          <p class="gacha-dit">{s.double ? `Il l’avait déjà : tu gagnes ${ECLATS[s.t.r]} éclats à échanger.` : l.dit}</p>
          <div class="gacha-suite">
            <button class="gacha-bouton" onClick={() => (mettreLe(s), suivante())}>
              Le porter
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
