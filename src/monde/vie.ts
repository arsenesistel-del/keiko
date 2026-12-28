// Ce qui vit dans le paysage : le vent, ce qui tombe, les nuages, les fumées, les bêtes, les
// passants, et tout ce qui répond quand le renard ou un doigt y touche.

import { hache } from '../srs';
import { cleJour } from '../temps';
import { sonMonde } from '../sons';
import { ESPECES, imageDe, type Geste } from './betes';
import { css, graine, hex, mix, type Rvb } from './lumiere';
import { bruit, halo, poserImage, toile, trame, type Ctx } from './moteur';
import { bonhomme } from './objets';
import { HABITANTS } from './rues';
import type { Promeneur } from './promeneur';
import type { Acteur, Monde, Objet } from './monde';

const auHasard = <T>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)];

interface Grain {
  X: number;
  f: number;
  alt: number;
  vX: number;
  vA: number;
  poids: number;
  ne: number;
  max: number;
  c: string;
  t: number;
  /** Rond qui s'étale sur l'eau, bouffée de fumée, ou simple pixel. */
  genre?: 'rond' | 'fumee' | 'note' | 'plus';
}

/** Une bête : où elle est, ce qu'elle fait, et comment elle en change. */
export interface Bete {
  espece: string;
  X: number;
  f: number;
  alt: number;
  dir: 1 | -1;
  geste: Geste;
  phase: number;
  t?: number;
  vit(b: Bete, dt: number, v: Vie): void;
  /** On la touche, ou le renard l'approche. */
  surprise?(b: Bete, v: Vie): void;
  partie?: boolean;
  /** Mémoire libre du comportement. */
  k: number;
  n: number;
}

/** Ce qu'on a touché. */
export type Touche = { genre: 'objet' | 'bete' | 'sol' | 'ciel' | 'eau'; id?: string; X: number; f: number; bete?: Bete };

const CLE = 'keiko.monde';
/** La neige se roule visite après visite : 0 rien, 1 à 5 les étapes du bonhomme. */
export const bonhommeEnCours = (): { n: number; t: number } => {
  try {
    const m = JSON.parse(localStorage.getItem(CLE) ?? '{}');
    // Quatre jours debout, puis il fond : on recommence.
    return m.n && !(m.n >= 5 && Date.now() - m.t > 4 * 86400_000) ? m : { n: 0, t: 0 };
  } catch {
    return { n: 0, t: 0 };
  }
};

export class Vie {
  private grains: Grain[] = [];
  private flocons: { x: number; y: number; f: number; p: number; v: number }[] = [];
  private nuages: { c: HTMLCanvasElement; x: number; y: number; v: number }[] = [];
  private etoiles: { x: number; y: number; p: number }[] = [];
  private filante: { x: number; y: number; t: number } | null = null;
  private fusees: { x: number; y: number; cy: number; t: number; c: Rvb; c2: Rvb }[] = [];
  private ondesCloche = -1e9;
  private cendre = 0;
  betes: Bete[] = [];
  /** Les renards de passage : le familier, une ancienne forme. */
  hotes: Acteur[] = [];
  /** L'ancienne forme qui vit au loin. */
  ancien: Promeneur | null = null;
  /** Une rafale en cours : son début. */
  private rafale = 4000;
  private temps = 0;
  /** Leçon faite : quelques feux d'artifice, le soir. */
  fete = false;
  private feteT = 5000;
  /** Où est le renard, pour les bêtes qui s'en méfient. */
  renard: { X: number; f: number } | null = null;

  constructor(
    readonly m: Monde,
    /** Au fond d'une leçon : presque rien ne bouge. */
    readonly lent = false,
  ) {
    const { a, k } = m;
    const r = graine(hache(`vie ${cleJour(m.date)} ${m.etape}`));
    const n = Math.round((k.w * k.h * (lent ? 0.35 : 1) * a.meteo.chute) / (a.meteo.pluie ? 420 : a.hiver ? 620 : 2400));
    if (a.s !== 'ete' || a.meteo.pluie || a.nuit)
      for (let i = 0; i < Math.min(240, n); i++)
        this.flocons.push({
          x: Math.random() * k.w,
          y: Math.random() * k.h,
          f: 0.25 + Math.random() ** 1.6 * 0.95,
          p: Math.random() * 6.3,
          v: 0.7 + Math.random() * 0.6,
        });
    const nb = a.meteo.brume > 0.8 ? 5 : a.meteo.chute > 0.5 ? 4 : 2 + Math.floor(r() * 2);
    for (let i = 0; i < nb; i++)
      this.nuages.push({ c: this.nuage(r), x: r() * k.w * 1.4 - k.w * 0.2, y: k.horizon * (0.08 + r() * 0.42), v: 0.0011 + r() * 0.0016 });
    if (a.nuit) for (let i = 0; i < 16; i++) this.etoiles.push({ x: r() * k.w, y: r() * k.horizon * 0.6, p: r() * 6.3 });
    if (!lent && !m.dedans) this.peupler(r);
    this.habiter();
    if (a.hiver && !lent && !m.dedans) {
      const b = bonhommeEnCours();
      if (b.n) this.dresser(b.n);
    }
    m.derriere = (c) => this.peindreCiel(c);
    m.surLeSol = (c) => this.peindreSol(c);
    m.devant = (c) => this.peindreDevant(c);
    m.flamme = (c, o, x, y, e) => this.peindreFlamme(c, o, x, y, e);
    m.acteurs = [];
  }

  // ——— Les bêtes du lieu ———
  private peupler(r: () => number) {
    const { a, etape } = this.m;
    const jour = !a.nuit;
    const tot = this.m.lieu.promenade;
    const f = (k: number) => tot[0] + (tot[1] - tot[0]) * k;
    if (etape === 1) {
      this.betes.push(chat(-262 + r() * 60, f(0.35)));
      if (jour) for (let i = 0; i < 5; i++) this.betes.push(oiseau(16 + (i - 2) * 16, 0.541, 129 + Math.abs(i - 2) * 2));
      this.betes.push(passant(r() < 0.5 ? 'passant' : 'passante', 0.42, -1));
      if (r() < 0.5) this.betes.push(lapin(190, f(0.2)));
    } else if (etape === 2) {
      this.betes.push(cerf(118, 0.4), hibou(-148, 0.561, 118));
      if (r() < 0.6) this.betes.push(cerf(-104, 0.36));
      this.betes.push(lapin(-120, f(0.5)));
      if (jour) for (let i = 0; i < 3; i++) this.betes.push(oiseau(30 + i * 16, f(0.7), 0));
    } else if (etape === 3) {
      if (jour) for (let i = 0; i < 5; i++) this.betes.push(grue(i));
      this.betes.push(lapin(140, f(0.3)), lapin(0, f(0.1)));
      if (!jour) this.betes.push(cerf(20, 0.42));
    } else if (etape === 4) {
      if (jour) for (let i = 0; i < 4; i++) this.betes.push(mouette(i));
      if (!a.hiver) this.betes.push(crabe(60, f(0.55)), crabe(-60, f(0.8)));
      for (let i = 0; i < 3; i++) this.betes.push(poisson(i));
    } else {
      this.betes.push(
        passant('passant', 0.5, 1),
        passant('passante', 0.46, -1),
        passant(r() < 0.5 ? 'passante' : 'passant', 0.56, r() < 0.5 ? 1 : -1),
      );
      this.betes.push(chat(290, f(0.3)));
      if (jour) for (let i = 0; i < 6; i++) this.betes.push(oiseau(-10 + i * 15, f(0.5) + (i % 3) * 0.02, 0));
    }
  }

  /** Ceux de la rue, derrière le portail : on les aperçoit de l'accueil, on les retrouve dedans. */
  private habiter() {
    const { m } = this;
    const { X, d } = m.lieu.entree;
    if (this.lent && !m.dedans) return;
    for (const [espece, x, z, dir] of HABITANTS[m.etape - 1])
      this.betes.push(flaneur(espece, m.dedans ? x : x + X, m.dedans ? 1 / z : 1 / (z + d), dir, m.dedans ? 0 : X));
  }

  // ——— Le temps qui passe ———
  vivre(dt: number) {
    const { m } = this;
    const { a, k } = m;
    this.temps += dt;
    m.t += dt;
    // Le vent vient par rafales.
    if (this.temps > this.rafale + 3600) this.rafale = this.temps + (5000 + Math.random() * 9000) / (0.4 + a.meteo.vent);
    const q = (this.temps - this.rafale) / 3600;
    m.vent = q > 0 && q < 1 ? Math.sin(q * Math.PI) ** 2 * (0.5 + a.meteo.vent * 0.7) : 0;
    for (const o of m.objets) if (o.secoue) o.secoue = o.secoue < 0.15 ? 0 : o.secoue * Math.pow(0.996, dt);
    const derive = 0.004 + m.vent * 0.05;
    for (const p of this.flocons) {
      const e = p.f * k.u;
      const v = a.meteo.pluie ? 0.34 : a.s === 'hiver' ? 0.017 : a.s === 'ete' ? 0.001 : 0.022;
      p.y += v * p.v * e * dt * (a.s === 'ete' && !a.meteo.pluie ? Math.sin(this.temps / 900 + p.p) * 5 : 1);
      p.x += (derive * e + Math.sin(this.temps / 1100 + p.p) * 0.006 * e) * dt * (a.meteo.pluie ? 0.6 : 1);
      if (p.y > k.h) p.y = -3;
      if (p.y < -4) p.y = k.h;
      if (p.x > k.w + 4) p.x = -4;
    }
    for (const n of this.nuages) {
      n.x += (n.v + m.vent * 0.004) * dt;
      if (n.x > k.w + 30) n.x = -n.c.width - 20;
    }
    if (!this.lent || m.dedans) {
      this.cendre += dt;
      if (this.cendre > 130) {
        this.cendre = 0;
        for (const o of m.objets) {
          if ((o.id === 'maison' || o.id === 'maison2') && Math.random() < 0.34)
            this.grains.push({
              X: o.X - 26,
              f: o.f,
              alt: (o.perchoir?.[0] ?? 100) + 4,
              vX: 0.004,
              vA: 0.017,
              poids: 0,
              ne: m.t,
              max: 4600,
              c: a.nuit ? '#8f97c0' : '#ffffff',
              t: 2,
              genre: 'fumee',
            });
          if (o.id === 'etal' && Math.random() < 0.5)
            this.grains.push({
              X: o.X - 18 + Math.random() * 8,
              f: o.f + 0.004,
              alt: 50,
              vX: 0.002,
              vA: 0.014,
              poids: 0,
              ne: m.t,
              max: 1700,
              c: '#ffffff',
              t: 1,
              genre: 'fumee',
            });
          if (o.id === 'feu')
            this.grains.push({
              X: o.X + (Math.random() - 0.5) * 12,
              f: o.f + 0.002,
              alt: 14,
              vX: (Math.random() - 0.5) * 0.012,
              vA: 0.03 + Math.random() * 0.03,
              poids: 0,
              ne: m.t,
              max: 900,
              c: '#ffb84e',
              t: 1,
            });
        }
      }
      for (const b of this.betes) {
        b.vit(b, dt, this);
        // Le renard passe tout près : elles le remarquent.
        if (
          this.renard &&
          b.surprise &&
          Math.abs(b.f - this.renard.f) < 0.09 &&
          Math.abs(b.X - this.renard.X) < 34 &&
          b.alt < 20 &&
          b.espece !== 'chat'
        )
          b.surprise(b, this);
      }
      this.betes = this.betes.filter((b) => !b.partie);
      if (this.fete && a.nuit && this.temps > this.feteT) {
        this.feteT = this.temps + 1500 + Math.random() * 4200;
        if (this.fusees.length < 3) this.feu();
      }
      if (a.nuit && !this.filante && Math.random() < dt / 42_000) this.etoileFilante();
    }
    for (const g of this.grains) {
      g.vA -= g.poids * dt;
      g.X += (g.vX + (g.genre === 'fumee' ? m.vent * 0.03 : 0)) * dt;
      g.alt += g.vA * dt;
      if (g.alt < 0 && g.poids) {
        g.alt = 0;
        g.vX = g.vA = 0;
      }
    }
    this.grains = this.grains.filter((g) => m.t - g.ne < g.max);
    if (this.grains.length > 260) this.grains.splice(0, this.grains.length - 260);
    if (this.filante && (this.filante.t += dt) > 1000) this.filante = null;
    for (const f of this.fusees) f.t += dt;
    this.fusees = this.fusees.filter((f) => f.t < 2300);
  }

  // ——— Ce qu'on peut y faire ———
  /** Une gerbe de ce qu'il y a par terre : neige, pétales, feuilles, sable. */
  gerbe(X: number, f: number, n: number, force = 1, alt = 4, couleurs?: string[]) {
    const { a } = this.m;
    const cs =
      couleurs ??
      (a.hiver
        ? ['#ffffff', '#dfe8fa', '#c3d2f0']
        : a.s === 'printemps'
          ? ['#f6b6c6', '#ffd3dc', '#ec92ab']
          : a.s === 'automne'
            ? ['#d8552e', '#eb8a3a', '#e8b04a']
            : ['#78a962', '#9cc77a', '#5f8f52']);
    for (let i = 0; i < n; i++) {
      const an = Math.random() * Math.PI;
      const v = (0.05 + Math.random() * 0.13) * force;
      this.grains.push({
        X: X + (Math.random() - 0.5) * 18,
        f: f + 0.003,
        alt: alt + Math.random() * 6,
        vX: Math.cos(an) * v * 0.8,
        vA: Math.sin(an) * v,
        poids: 0.00019,
        ne: this.m.t,
        max: 700 + Math.random() * 900,
        c: auHasard(cs),
        t: Math.random() < 0.4 ? 3 : 2,
      });
    }
  }
  /** Des étincelles qui montent : une lanterne s'allume, un vœu part. */
  etincelles(X: number, f: number, alt: number, cs: string[], n = 14) {
    for (let i = 0; i < n; i++)
      this.grains.push({
        X: X + (Math.random() - 0.5) * 14,
        f: f + 0.004,
        alt: alt + (Math.random() - 0.5) * 12,
        vX: (Math.random() - 0.5) * 0.05,
        vA: 0.01 + Math.random() * 0.05,
        poids: 0,
        ne: this.m.t,
        max: 600 + Math.random() * 800,
        c: auHasard(cs),
        t: 2,
        genre: Math.random() < 0.3 ? 'plus' : undefined,
      });
  }
  rond(X: number, f: number) {
    for (const d of [0, 260, 520])
      this.grains.push({ X, f, alt: 0, vX: 0, vA: 0, poids: 0, ne: this.m.t + d, max: 1100, c: '#ffffff', t: 1, genre: 'rond' });
  }
  etoileFilante(x = this.m.k.w * (0.1 + Math.random() * 0.5), y = this.m.k.horizon * (0.08 + Math.random() * 0.25)) {
    this.filante = { x, y, t: 0 };
  }
  /** Une fusée de feu d'artifice : elle monte, puis s'ouvre. */
  feu(x = this.m.k.w * (0.12 + Math.random() * 0.76)) {
    const [c, c2] = auHasard([
      ['#ff8a5a', '#ffd98a'],
      ['#7fc4ff', '#e0f2ff'],
      ['#ff9fc0', '#ffe3ec'],
      ['#a8e08a', '#f2ffd8'],
      ['#ffd36a', '#fff4cf'],
    ]);
    this.fusees.push({ x, y: this.m.k.horizon, cy: this.m.k.horizon * (0.16 + Math.random() * 0.3), t: 0, c: hex(c), c2: hex(c2) });
  }
  /** Tout ce qui est perché s'envole. */
  envol(X?: number) {
    let n = 0;
    for (const b of this.betes)
      if (b.espece === 'oiseau' && b.geste !== 'vole' && (X === undefined || Math.abs(b.X - X) < 130)) {
        b.surprise?.(b, this);
        n++;
      }
    if (n) sonMonde('envol');
  }
  /** Le bonhomme de neige, à cette étape. */
  dresser(n: number) {
    const { lieu } = this.m;
    const f = lieu.promenade[0] + (lieu.promenade[1] - lieu.promenade[0]) * 0.72;
    return this.m.poser({ m: bonhomme(n - 1), X: this.placeNeige, f, id: 'bonhomme', cap: 0.2 });
  }
  get placeNeige() {
    return [16, 118, -28, 40, -196][this.m.etape - 1];
  }
  /** Il roule la neige : une étape de plus. */
  rouler() {
    const { n } = bonhommeEnCours();
    if (n >= 5) return n;
    localStorage.setItem(CLE, JSON.stringify({ n: n + 1, t: Date.now() }));
    const o = this.dresser(n + 1);
    this.gerbe(o.X, o.f, 18);
    sonMonde('pouf');
    return n + 1;
  }

  /** Le renard ou un doigt joue avec une chose. */
  jouer(o: Objet) {
    const { m } = this;
    const { a } = m;
    const id = o.id ?? '';
    const bleu = ['#8fd8ff', '#ffffff', '#5fa8ff'];
    if (id === 'lanterne' || id.startsWith('pierre')) {
      o.feu = o.feu === undefined ? m.t : undefined;
      if (o.feu !== undefined) sonMonde('flamme');
      this.etincelles(o.X + (o.foyer?.[0] ?? 0), o.f, o.foyer?.[1] ?? 60, bleu);
      if (id === 'lanterne') o.secoue = 1.4;
    } else if (id === 'tas') {
      this.gerbe(o.X, o.f, 46, 1.35, 16);
      o.secoue = 2.4;
      sonMonde('pouf');
    } else if (id === 'torii' || id === 'toriimer') {
      sonMonde('grelot');
      this.etincelles(o.X, o.f, o.m.h * 0.55, ['#ffe9a8', '#ffd36a', '#ffffff'], 26);
      if (id === 'toriimer') this.rond(o.X, o.f + 0.02);
      this.envol(o.X);
    } else if (id === 'autel') {
      sonMonde('grelot');
      this.etincelles(o.X, o.f, 60, ['#ffd36a', '#fff4cf'], 18);
    } else if (id === 'maison' || id === 'maison2') {
      sonMonde('bois');
      if (a.hiver) this.gerbe(o.X, o.f, 26, 0.5, o.perchoir?.[0] ?? 90);
      for (let i = 0; i < 8; i++)
        this.grains.push({
          X: o.X - 26 + Math.random() * 8,
          f: o.f,
          alt: (o.perchoir?.[0] ?? 100) + i * 3,
          vX: 0.004,
          vA: 0.02,
          poids: 0,
          ne: m.t + i * 60,
          max: 2600,
          c: a.nuit ? '#8f97c0' : '#ffffff',
          t: 2,
          genre: 'fumee',
        });
    } else if (id === 'arbre' || id === 'pin' || id === 'hibou') {
      o.secoue = 3;
      sonMonde('pouf');
      for (let i = 0; i < 4; i++) this.gerbe(o.X + (i - 1.5) * 26, o.f, 9, 0.45, o.m.h * (0.45 + Math.random() * 0.35));
      this.envol();
      for (const b of this.betes) if (id === 'hibou' && b.espece === 'hibou') b.surprise?.(b, this);
    } else if (id === 'jizo') {
      sonMonde('bois');
      this.etincelles(o.X, o.f, 58, ['#ffe9a8', '#ffb7c5'], 12);
    } else if (id === 'feu') {
      sonMonde('flamme');
      this.etincelles(o.X, o.f, 20, ['#ffb84e', '#ff7a3a', '#ffe9a8'], 34);
    } else if (id === 'cloche') {
      sonMonde('cloche');
      this.ondesCloche = m.t;
      o.secoue = 0.8;
      this.envol();
    } else if (id === 'pagode') {
      sonMonde('fusee');
      if (a.nuit) for (let i = 0; i < 3; i++) setTimeout(() => this.feu(), i * 420);
      else this.envol();
    } else if (id === 'etal') {
      sonMonde('bois');
      for (let i = 0; i < 7; i++)
        this.grains.push({
          X: o.X - 18,
          f: o.f + 0.004,
          alt: 50 + i * 4,
          vX: 0.003,
          vA: 0.02,
          poids: 0,
          ne: m.t + i * 40,
          max: 1900,
          c: '#ffffff',
          t: 2,
          genre: 'fumee',
        });
    } else if (id === 'bonhomme') {
      o.secoue = 1.4;
      this.gerbe(o.X, o.f, 10, 0.7, 40);
      sonMonde('pouf');
    } else if (id.startsWith('voile') || id === 'barque') {
      this.rond(o.X, o.f + 0.015);
      o.secoue = 1.2;
      sonMonde('plouf');
    } else if (id === 'echo') {
      this.envol();
      this.gerbe(o.X, o.f, 8, 0.5, 30);
    } else o.secoue = 1;
  }

  /** Ce qu'il y a sous le doigt, du plus près au plus loin. */
  sous(x: number, y: number): Touche {
    const { m } = this;
    const { k } = m;
    const dans = (px: number, py: number, l: number, h: number) => x > px - l - 5 && x < px + l + 5 && y < py + 5 && y > py - h - 5;
    const betes = this.betes.filter((b) => {
      const p = m.projette(b.X, b.f, b.alt);
      const e = ESPECES[b.espece];
      return e && dans(p.x, p.y, e.l * p.e * 0.8, e.h * p.e);
    });
    const objets = m.objets.filter((o) => {
      if (!o.id) return false;
      const p = m.projette(o.X, o.f, o.alt ?? 0);
      return dans(p.x, p.y, o.m.l * p.e * 0.8 * (o.t ?? 1), o.m.h * p.e * 0.95 * (o.t ?? 1));
    });
    const b = betes.sort((p, q) => q.f - p.f)[0];
    const o = objets.sort((p, q) => q.f - p.f)[0];
    if (b && (!o || b.f >= o.f - 0.02 || b.alt > 20)) return { genre: 'bete', bete: b, id: b.espece, X: b.X, f: b.f };
    if (o) return { genre: 'objet', id: o.id, X: o.X, f: o.f };
    if (y < k.horizon) return { genre: 'ciel', X: 0, f: 0 };
    const f = Math.min(0.98, Math.max(0.05, m.versF(y)));
    return { genre: m.lieu.rive && f < m.lieu.rive ? 'eau' : 'sol', X: m.versX(x, f), f };
  }
  /** Un doigt s'est posé là. */
  toucher(x: number, y: number): Touche {
    const q = this.sous(x, y);
    if (q.genre === 'objet') this.jouer(this.m.objet(q.id!)!);
    else if (q.genre === 'bete') q.bete!.surprise?.(q.bete!, this);
    else if (q.genre === 'ciel') {
      if (this.m.a.nuit) this.etoileFilante(x - 30, y);
      else this.betes.push(volee(this.m, x));
    } else if (q.genre === 'eau') {
      this.rond(q.X, q.f);
      sonMonde('plouf');
    } else this.gerbe(q.X, q.f, 9, 0.5, 1);
    return q;
  }

  // ——— Le dessin ———
  private peindreCiel(c: Ctx) {
    const { m } = this;
    const { a, k } = m;
    for (const e of this.etoiles) {
      const b = Math.sin(this.temps / 520 + e.p);
      if (b < 0.3) continue;
      c.fillStyle = `rgba(255,250,230,${b * 0.9})`;
      const [x, y] = [Math.round(e.x), Math.round(e.y)];
      c.fillRect(x, y, 1, 1);
      if (b > 0.86) (c.fillRect(x - 1, y, 3, 1), c.fillRect(x, y - 1, 1, 3));
    }
    if (this.filante) {
      const q = this.filante.t / 1000;
      for (let i = 0; i < 16; i++) {
        c.fillStyle = `rgba(255,248,220,${(1 - i / 16) * Math.sin(q * Math.PI)})`;
        c.fillRect(Math.round(this.filante.x + q * 70 - i * 1.6), Math.round(this.filante.y + q * 26 - i * 0.6), i < 3 ? 2 : 1, 1);
      }
    }
    for (const f of this.fusees) this.peindreFusee(c, f);
    for (const n of this.nuages) c.drawImage(n.c, Math.round(n.x - m.cam * 0.012 * k.u), Math.round(n.y));
    // Un reflet de fête sur tout le ciel, au moment où ça s'ouvre.
    const e = this.fusees.find((f) => f.t > 620 && f.t < 800);
    if (e && a.nuit) {
      c.fillStyle = css(e.c, 0.07);
      c.fillRect(0, 0, k.w, k.horizon);
    }
  }
  private peindreFusee(c: Ctx, f: { x: number; y: number; cy: number; t: number; c: Rvb; c2: Rvb }) {
    const x = f.x - this.m.cam * 0.03 * this.m.k.u;
    if (f.t < 640) {
      const q = 1 - (1 - f.t / 640) ** 2;
      const y = f.y + (f.cy - f.y) * q;
      for (let i = 0; i < 9; i++) {
        c.fillStyle = `rgba(255,220,150,${1 - i / 9})`;
        c.fillRect(Math.round(x + Math.sin((f.t - i * 20) / 60)), Math.round(y + i * 2), 1, 2);
      }
      return;
    }
    const q = (f.t - 640) / 1660;
    const R = 46 * this.m.k.u * (1 - (1 - Math.min(1, q * 1.5)) ** 3);
    for (let i = 0; i < 44; i++) {
      const an = (i / 22) * Math.PI * 2 + (i > 21 ? 0.14 : 0);
      const rr = R * (i > 21 ? 0.55 : 1);
      for (let j = 0; j < 3; j++) {
        const v = 1 - q * 1.05 - j * 0.18;
        if (v <= 0 || (q > 0.55 && (i * 7 + j + Math.floor(f.t / 90)) % 3 === 0)) continue;
        c.fillStyle = css(j ? f.c : f.c2, Math.min(1, v * 1.5));
        const d = rr * (1 - j * 0.09);
        c.fillRect(Math.round(x + Math.cos(an) * d), Math.round(f.cy + Math.sin(an) * d * 0.96 + q * q * 20), 1, 1);
      }
    }
  }
  private peindreSol(c: Ctx) {
    const { m } = this;
    for (const g of this.grains) {
      if (g.genre !== 'rond' || m.t < g.ne) continue;
      const q = (m.t - g.ne) / g.max;
      const p = m.projette(g.X, g.f);
      const r = (4 + q * 26) * p.e;
      c.fillStyle = `rgba(235,244,255,${0.75 * (1 - q)})`;
      for (let i = 0; i < 40; i++)
        c.fillRect(Math.round(p.x + Math.cos((i / 40) * 6.283) * r), Math.round(p.y + Math.sin((i / 40) * 6.283) * r * 0.3), 1, 1);
    }
    // Les reflets de lune sur l'eau.
    if (m.lieu.rive && m.a.nuit) {
      const x = m.k.w * 0.68;
      for (let i = 0; i < 26; i++) {
        const f = 0.03 + (i / 26) * 0.5;
        const y = m.projette(0, f).y;
        const l = (3 + f * 26) * (0.35 + Math.abs(Math.sin(this.temps / 640 + i * 1.7)));
        c.fillStyle = `rgba(255,238,190,${0.42 - f * 0.4})`;
        c.fillRect(Math.round(x - l / 2 + Math.sin(this.temps / 800 + i) * f * 6), Math.round(y), Math.round(l), 1);
      }
    }
  }
  private peindreDevant(c: Ctx) {
    const { m } = this;
    const { a, k } = m;
    for (const g of this.grains) {
      const age = m.t - g.ne;
      if (g.genre === 'rond' || age < 0) continue;
      const p = m.projette(g.X, g.f, g.alt);
      const q = age / g.max;
      const [x, y] = [Math.round(p.x), Math.round(p.y)];
      if (g.genre === 'fumee') {
        // Une bouffée ronde, qui s'éclaircit par la trame.
        const r = (g.t * 1.4 + q * 6) * p.e;
        c.fillStyle = css(hex(g.c), 0.62);
        const s = q * 1.1 - 0.12;
        for (let j = -Math.ceil(r); j <= r; j++)
          for (let i = -Math.ceil(r); i <= r; i++) if (i * i + j * j <= r * r && trame(x + i, y + j) > s) c.fillRect(x + i, y + j, 1, 1);
        continue;
      }
      c.globalAlpha = Math.min(1, (1 - q) * 2.4);
      c.fillStyle = g.c;
      const t = Math.max(1, Math.round((g.t * p.e) / 1.1));
      c.fillRect(x, y, t, t);
      if (g.genre === 'plus') (c.fillRect(x - 1, y, 3, 1), c.fillRect(x, y - 1, 1, 3));
      c.globalAlpha = 1;
    }
    if (m.t - this.ondesCloche < 2600) {
      const o = m.objet('cloche');
      if (o) {
        const p = m.projette(o.X, o.f, 56);
        for (let n = 0; n < 4; n++) {
          const q = (m.t - this.ondesCloche - n * 340) / 1500;
          if (q <= 0 || q >= 1) continue;
          c.fillStyle = `rgba(255,236,190,${0.6 * (1 - q)})`;
          const r = (18 + q * 130) * p.e;
          for (let i = 0; i < 110; i++)
            if ((i + n) % 4) c.fillRect(Math.round(p.x + Math.cos((i / 110) * 6.283) * r), Math.round(p.y + Math.sin((i / 110) * 6.283) * r), 1, 1);
        }
      }
    }
    // La brume qui passe au ras du sol.
    if (a.meteo.brume > 0.3)
      for (let i = 0; i < 3; i++) {
        const y0 = Math.round(k.horizon + (k.sol - k.horizon) * (0.12 + i * 0.22));
        const b = css(mix(a.l.brume, [255, 255, 255], 0.16), 0.5 * a.meteo.brume);
        c.fillStyle = b;
        for (let j = -5; j < 6; j++)
          for (let x = (j & 1) + 0; x < k.w; x += 2)
            if (bruit((x + this.temps * 0.006 * (i % 2 ? 1 : -1) + m.cam * (0.3 + i * 0.2)) / 34, i * 5 + j / 9, 9) - Math.abs(j) * 0.07 > 0.46)
              c.fillRect(x, y0 + j, 1, 1);
      }
    // Ce qui tombe, plus gros et plus vite devant.
    const blanc = a.nuit ? '#e6ecff' : '#ffffff';
    for (const p of this.flocons) {
      const x = Math.round((((p.x - m.cam * p.f * k.u * 0.5) % (k.w + 8)) + k.w + 8) % (k.w + 8)) - 4;
      const y = Math.round(p.y);
      if (a.meteo.pluie) {
        c.fillStyle = a.nuit ? 'rgba(170,190,240,.5)' : 'rgba(110,130,165,.55)';
        c.fillRect(x, y, 1, Math.round(3 + p.f * 5));
      } else if (a.s === 'ete') {
        const b = Math.sin(this.temps / 700 + p.p * 3);
        if (b < 0 || y < k.horizon) continue;
        c.fillStyle = `rgba(214,255,140,${b})`;
        c.fillRect(x, y, p.f > 0.7 ? 2 : 1, p.f > 0.7 ? 2 : 1);
        if (b > 0.7) halo(c, x, y, 5, [190, 240, 110], 0.7);
      } else if (a.hiver) {
        // Sur fond clair, la neige se voit par son ombre.
        const t = p.f > 0.85 ? 2 : 1;
        if (!a.nuit) {
          c.fillStyle = 'rgba(120,140,180,.35)';
          c.fillRect(x, y + 1, t, t);
        }
        c.fillStyle = blanc;
        c.globalAlpha = 0.45 + p.f * 0.5;
        c.fillRect(x, y, t, t);
        c.globalAlpha = 1;
      } else {
        const v = Math.floor(this.temps / 160 + p.p * 4) % 4;
        const cs = a.s === 'printemps' ? ['#f6b6c6', '#ec92ab'] : ['#eb8a3a', '#c8492c'];
        c.fillStyle = cs[Math.floor(p.p * 9) % 2];
        const g = p.f > 0.7 ? 1 : 0;
        c.fillRect(x, y, (v === 1 ? 1 : 2) + g, (v === 3 ? 1 : 2) + (v === 1 ? g : 0));
      }
    }
  }
  private peindreFlamme(c: Ctx, o: Objet, x: number, y: number, e: number) {
    const b = 1 + Math.sin(this.temps / 110) * 0.08;
    halo(c, x, y, 34 * e * b, [90, 160, 255], 1.1);
    this.langue(c, x, y + 6 * e, e * Math.min(1, (this.m.t - (o.feu ?? 0)) / 300), ['#3f7bff', '#7fc4ff', '#ffffff'], o.X);
  }
  /** Une flamme en pixels, trois langues qui dansent. */
  langue(c: Ctx, x: number, y: number, e: number, cs: string[], n = 0) {
    [1, 0.66, 0.34].forEach((k, i) => {
      c.fillStyle = cs[i];
      const h = Math.max(2, 17 * e * k * (1 + Math.sin(this.temps / 90 + n + i) * 0.16));
      const l = 6.4 * e * k;
      for (let j = 0; j < h; j++) {
        const q = j / h;
        const w = Math.max(0.5, l * Math.sin(Math.PI * Math.min(1, 0.32 + q * 0.68)) * (1 - q * 0.35));
        const s = Math.sin(this.temps / 120 + q * 4 + n) * q * 2.6 * e;
        c.fillRect(Math.round(x + s - w), Math.round(y - j), Math.max(1, Math.round(w * 2)), 1);
      }
    });
  }
  /** Les bêtes et le feu, à glisser entre les objets selon leur profondeur. */
  acteurs() {
    const { m } = this;
    const l = this.betes
      .filter((b) => b.alt >= 0)
      .map((b) => ({
        f: b.f,
        peint: (c: Ctx) => {
          const p = m.projette(b.X, b.f, b.alt);
          if (p.x < -50 || p.x > m.k.w + 50) return;
          const e = p.e * (b.t ?? 1);
          if (b.alt < 1 && b.espece !== 'poisson') {
            c.fillStyle = 'rgba(30,34,70,.26)';
            const w = ESPECES[b.espece].l * 0.55 * e;
            c.fillRect(Math.round(p.x - w), Math.round(p.y) - 1, Math.round(w * 2), Math.max(1, Math.round(2.4 * e)));
          }
          poserImage(c, imageDe(b.espece, b.geste, b.phase, b.dir, e, b.f, m.a, `${m.a.l.nuit}${m.a.s}${m.a.l.brume.join()}`), p.x, p.y);
          if (/^(passant|marchand)/.test(b.espece) && m.a.nuit) halo(c, p.x + b.dir * 20 * e, p.y - 28 * e, 26 * e, [255, 170, 90], 0.8);
        },
      }));
    const feu = m.objet('feu');
    if (feu)
      l.push({
        f: feu.f + 0.001,
        peint: (c: Ctx) => {
          const p = m.projette(feu.X, feu.f);
          halo(c, p.x, p.y - 12 * p.e, 46 * p.e * (1 + Math.sin(this.temps / 130) * 0.05), [255, 140, 60], m.a.nuit ? 1 : 0.4);
          for (const s of [-6, 6, 0]) this.langue(c, p.x + s * p.e, p.y - 5 * p.e, p.e * (s ? 1 : 1.6), ['#e8532a', '#ff9a3c', '#ffe48a'], s);
        },
      });
    return l;
  }

  /** Un nuage d'estampe : des bourrelets, éclairés d'en haut, fondus par la trame. */
  private nuage(r: () => number) {
    const { a, k } = this.m;
    const l = Math.round((60 + r() * 70) * k.u + 20);
    const h = Math.round(l * 0.26);
    const c = toile(l, h);
    const x = c.getContext('2d')!;
    const base = a.nuit ? mix(a.l.ciel[1], [130, 140, 200], 0.34) : [255, 255, 255];
    const bas = a.nuit ? mix(a.l.ciel[2], [70, 70, 130], 0.4) : mix(a.l.ciel[1], [190, 200, 225], 0.55);
    const bosses = Array.from({ length: 6 }, (_, i) => ({
      x: l * (0.16 + (i / 5) * 0.68),
      r: h * (0.3 + r() * 0.3) * (1 - Math.abs(i - 2.5) * 0.12),
    }));
    for (let j = 0; j < h; j++)
      for (let i = 0; i < l; i++) {
        let d = 0;
        for (const b of bosses) d = Math.max(d, 1 - Math.hypot((i - b.x) / 1.7, j - h * 0.72 + b.r * 0.25) / b.r);
        if (j > h * 0.8 || d <= 0) continue;
        if (d < 0.2 && trame(i, j) > d * 5) continue;
        const q = j / h + (trame(i, j) - 0.5) * 0.3;
        x.fillStyle = css((q > 0.52 ? bas : base) as Rvb, a.nuit ? 0.6 : 0.85);
        x.fillRect(i, j, 1, 1);
      }
    return c;
  }
}

// ——— Les comportements ———

const VX = { marche: 0.02, court: 0.1 };
const avance = (b: Bete, dt: number, v: number, foulee: number) => {
  b.X += b.dir * v * dt;
  b.phase += (v * dt) / foulee;
};

function chat(X: number, f: number): Bete {
  return {
    espece: 'chat',
    X,
    f,
    alt: 0,
    dir: 1,
    geste: 'dort',
    phase: 0,
    k: 9000,
    n: X,
    vit(b, dt) {
      b.k -= dt;
      if (b.geste === 'marche') avance(b, dt, 0.022, 14);
      else if (b.geste === 'court') avance(b, dt, 0.11, 30);
      else if (b.geste === 'pose') b.phase += dt / 2200;
      if (b.k > 0 && !(b.geste !== 'dort' && b.geste !== 'pose' && Math.abs(b.X - b.n) > 150 && Math.sign(b.X - b.n) === b.dir)) return;
      const r = Math.random();
      if (b.geste === 'pose' && r < 0.6) {
        b.geste = 'marche';
        b.dir = Math.abs(b.X - b.n) > 60 ? (Math.sign(b.n - b.X) as 1 | -1) : r < 0.3 ? 1 : -1;
        b.k = 2500 + r * 6000;
      } else if (b.geste === 'pose') ((b.geste = 'dort'), (b.k = 9000 + r * 9000));
      else ((b.geste = 'pose'), (b.k = 1800 + r * 3000));
    },
    surprise(b, v) {
      b.geste = b.geste === 'dort' ? 'pose' : 'court';
      if (b.geste === 'court') b.dir = b.X > b.n ? -1 : 1;
      b.k = b.geste === 'pose' ? 2600 : 1100;
      v.etincelles(b.X, b.f, 34, ['#ff8fa8', '#ffd3dc'], 5);
    },
  };
}
function cerf(X: number, f: number): Bete {
  return {
    espece: 'cerf',
    X,
    f,
    alt: 0,
    dir: X > 0 ? -1 : 1,
    geste: 'broute',
    phase: 0,
    k: 5000,
    n: X,
    vit(b, dt, v) {
      b.k -= dt;
      if (b.geste === 'broute') b.phase += dt / 900;
      else if (b.geste === 'marche') avance(b, dt, 0.02, 34);
      else if (b.geste === 'court') avance(b, dt, 0.13, 74);
      // Il lève la tête quand le renard approche.
      if (b.geste === 'broute' && v.renard && Math.abs(v.renard.X - b.X) < 130 && Math.abs(v.renard.f - b.f) < 0.2)
        ((b.geste = 'pose'), (b.k = 2600), (b.dir = v.renard.X > b.X ? 1 : -1));
      if (b.k > 0) return;
      const r = Math.random();
      if (b.geste === 'broute' && r < 0.5)
        ((b.geste = 'marche'), (b.k = 2600 + r * 3000), (b.dir = Math.abs(b.X - b.n) > 70 ? (Math.sign(b.n - b.X) as 1 | -1) : r < 0.25 ? 1 : -1));
      else if (b.geste === 'broute') ((b.geste = 'pose'), (b.k = 1500 + r * 2400));
      else ((b.geste = 'broute'), (b.k = 5000 + r * 7000));
    },
    surprise(b, v) {
      if (b.geste !== 'court') v.gerbe(b.X, b.f, 8, 0.5);
      b.dir = v.renard ? (b.X > v.renard.X ? 1 : -1) : b.X > b.n ? -1 : 1;
      b.geste = 'court';
      b.k = 1500;
    },
  };
}
function lapin(X: number, f: number): Bete {
  return {
    espece: 'lapin',
    X,
    f,
    alt: 0,
    dir: 1,
    geste: 'pose',
    phase: 0,
    k: 2500,
    n: X,
    vit(b, dt) {
      b.k -= dt;
      if (b.geste === 'court') avance(b, dt, 0.075, 26);
      if (b.k > 0) return;
      if (b.geste === 'court') ((b.geste = 'pose'), (b.k = 1200 + Math.random() * 5200));
      else
        ((b.geste = 'court'),
          (b.k = 350 * (1 + Math.floor(Math.random() * 3))),
          (b.dir = Math.abs(b.X - b.n) > 70 ? (Math.sign(b.n - b.X) as 1 | -1) : Math.random() < 0.5 ? 1 : -1));
    },
    surprise(b, v) {
      if (b.geste !== 'court') v.gerbe(b.X, b.f, 7, 0.5);
      b.dir = v.renard ? (b.X > v.renard.X ? 1 : -1) : (-b.dir as 1 | -1);
      b.geste = 'court';
      b.k = 1400;
    },
  };
}
function hibou(X: number, f: number, alt: number): Bete {
  return {
    espece: 'hibou',
    X,
    f,
    alt,
    dir: 1,
    geste: 'pose',
    phase: 0.1,
    k: 0,
    n: 0,
    vit(b, dt) {
      b.k -= dt;
      // Il tourne la tête par à-coups, cligne d'un œil.
      if (b.k <= 0) ((b.phase = Math.floor(Math.random() * 4) / 4 + 0.01), (b.k = b.phase > 0.7 ? 220 : 1400 + Math.random() * 3200));
    },
    surprise(b, v) {
      ((b.phase = 0.3), (b.k = 900));
      sonMonde('bois');
      v.etincelles(b.X, b.f, b.alt + 30, ['#ffe08a', '#ffffff'], 6);
    },
  };
}
/** Un moineau perché ou au sol : au moindre bruit il s'envole, puis il revient. */
function oiseau(X: number, f: number, alt: number): Bete {
  const [X0, A0] = [X, alt];
  return {
    espece: 'oiseau',
    X,
    f,
    alt,
    dir: Math.random() < 0.5 ? 1 : -1,
    geste: 'pose',
    phase: Math.random(),
    k: 2000 * Math.random(),
    n: 0,
    vit(b, dt) {
      if (b.geste === 'vole') {
        b.phase += dt / 190;
        b.k += dt;
        const q = Math.min(1, b.k / 9000);
        // Un grand tour dans le ciel, et retour à sa place.
        const an = q * Math.PI * 2;
        const X1 = X0 + b.n * Math.sin(an) * 210;
        b.dir = X1 >= b.X ? 1 : -1;
        b.X = X1;
        b.alt = A0 + Math.sin(q * Math.PI) ** 0.6 * (120 + Math.abs(b.n) * 40) + Math.sin(b.k / 240 + b.n * 9) * 5;
        if (q >= 1) ((b.geste = 'pose'), (b.k = 1500), (b.X = X0), (b.alt = A0));
        return;
      }
      b.k -= dt;
      if (b.geste === 'broute') b.phase += dt / 500;
      if (b.k <= 0) {
        const r = Math.random();
        if (r < 0.3) b.dir = -b.dir as 1 | -1;
        else b.geste = b.geste === 'broute' || A0 > 0 ? 'pose' : 'broute';
        b.k = 500 + r * 2600;
      }
    },
    surprise(b) {
      if (b.geste === 'vole') return;
      ((b.geste = 'vole'), (b.k = -Math.random() * 260), (b.n = (Math.random() < 0.5 ? -1 : 1) * (0.7 + Math.random() * 0.7)));
    },
  };
}
/** Le vol de grues, en V, très haut. */
function grue(i: number): Bete {
  const rang = Math.ceil(i / 2) * (i % 2 ? 1 : -1);
  return {
    espece: 'grue',
    X: -700 - Math.abs(rang) * 46,
    f: 0.2,
    alt: 330 + rang * 17,
    t: 1.25,
    dir: 1,
    geste: 'vole',
    phase: i * 0.17,
    k: 0,
    n: 0,
    vit(b, dt) {
      b.X += 0.05 * dt;
      b.phase += dt / 1150;
      if (b.X > 1500) b.X -= 3300;
    },
  };
}
function mouette(i: number): Bete {
  return {
    espece: 'oiseau',
    X: 0,
    f: 0.3 + i * 0.05,
    alt: 160,
    dir: 1,
    geste: 'vole',
    phase: i * 0.3,
    k: i * 4000,
    n: 0,
    t: 1.5,
    vit(b, dt) {
      b.k += dt;
      const an = b.k / (5200 + i * 700);
      const X = Math.sin(an) * (260 + i * 60);
      ((b.dir = X >= b.X ? 1 : -1), (b.X = X));
      b.alt = 200 + i * 26 + Math.sin(an * 2.3 + i) * 40;
      b.phase += Math.sin(b.k / 1500 + i) > 0.1 ? dt / 420 : 0;
    },
  };
}
function crabe(X: number, f: number): Bete {
  return {
    espece: 'crabe',
    X,
    f,
    alt: 0,
    dir: 1,
    geste: 'pose',
    phase: 0,
    k: 1000,
    n: X,
    vit(b, dt) {
      b.k -= dt;
      if (b.geste === 'marche') avance(b, dt, 0.028, 11);
      if (b.k > 0) return;
      if (b.geste === 'marche') ((b.geste = 'pose'), (b.k = 900 + Math.random() * 3000));
      else
        ((b.geste = 'marche'),
          (b.k = 900 + Math.random() * 1500),
          (b.dir = Math.abs(b.X - b.n) > 50 ? (Math.sign(b.n - b.X) as 1 | -1) : Math.random() < 0.5 ? 1 : -1));
    },
    surprise(b, v) {
      ((b.geste = 'marche'), (b.k = 1600));
      b.dir = v.renard ? (b.X > v.renard.X ? 1 : -1) : (-b.dir as 1 | -1);
    },
  };
}
/** Un poisson qui saute, de temps en temps. */
function poisson(i: number): Bete {
  return {
    espece: 'poisson',
    X: -100 + i * 90,
    f: 0.48,
    alt: -40,
    dir: 1,
    geste: 'vole',
    phase: 0,
    k: -3000 - i * 4200,
    n: 0,
    vit(b, dt, v) {
      const avant = b.k;
      b.k += dt;
      if (b.k < 0) return;
      if (avant < 0) {
        ((b.X = -190 + Math.random() * 380), (b.f = 0.38 + Math.random() * 0.14), (b.dir = Math.random() < 0.5 ? 1 : -1));
        v.rond(b.X, b.f);
      }
      const q = b.k / 760;
      b.alt = q < 1 ? Math.sin(q * Math.PI) * 34 : -40;
      b.X += b.dir * 0.036 * dt * (q < 1 ? 1 : 0);
      b.phase = Math.min(0.99, q);
      if (q >= 1) (v.rond(b.X, b.f), (b.k = -5000 - Math.random() * 9000));
    },
  };
}
/** Quelqu'un traverse, s'arrête parfois, et revient plus tard. */
function passant(espece: string, f: number, dir: 1 | -1): Bete {
  return {
    espece,
    X: -dir * (260 + Math.random() * 320),
    f,
    alt: 0,
    dir,
    geste: 'marche',
    phase: 0,
    k: 6000 + Math.random() * 9000,
    n: 0,
    vit(b, dt) {
      b.k -= dt;
      if (b.geste === 'marche') avance(b, dt, VX.marche, 26);
      if (b.k <= 0)
        ((b.geste = b.geste === 'marche' ? 'pose' : 'marche'),
          (b.k = b.geste === 'pose' ? 1800 + Math.random() * 2200 : 8000 + Math.random() * 9000));
      if (Math.abs(b.X) > 760 && Math.sign(b.X) === b.dir) b.dir = -b.dir as 1 | -1;
    },
    surprise(b, v) {
      if (b.geste === 'pose') return;
      ((b.geste = 'pose'), (b.k = 2400));
      v.etincelles(b.X, b.f, 84, ['#ffd36a', '#ffffff'], 7);
    },
  };
}
/** Un habitant de la rue : il la traverse, s'arrête, repart ; ou il reste devant sa boutique. */
function flaneur(espece: string, X: number, f: number, dir: -1 | 0 | 1, milieu: number): Bete {
  return {
    espece,
    X,
    f,
    alt: 0,
    dir: dir || (X > milieu ? -1 : 1),
    geste: dir ? 'marche' : 'pose',
    phase: 0,
    k: 1500 + Math.random() * 4000,
    n: 0,
    vit(b, dt) {
      if (!dir) return;
      b.k -= dt;
      if (b.geste === 'marche') avance(b, dt, VX.marche * 0.7, 26);
      if (b.k <= 0) {
        b.geste = b.geste === 'marche' ? 'pose' : 'marche';
        b.k = b.geste === 'pose' ? 2200 + Math.random() * 4200 : 2600 + Math.random() * 4000;
      }
      if (Math.abs(b.X - milieu) > 46 && Math.sign(b.X - milieu) === b.dir) b.dir = -b.dir as 1 | -1;
    },
    surprise(b, v) {
      if (b.n > v.m.t) return;
      b.n = v.m.t + 6000;
      v.etincelles(b.X, b.f, 84, ['#ffd36a', '#ffffff'], 7);
    },
  };
}
/** On touche le ciel du jour : un oiseau y passe. */
function volee(m: Monde, x: number): Bete {
  const dir = x < m.k.w / 2 ? 1 : -1;
  return {
    espece: 'grue',
    X: m.versX(dir > 0 ? -20 : m.k.w + 20, 0.24),
    f: 0.24,
    alt: 240 + Math.random() * 80,
    dir,
    geste: 'vole',
    phase: 0,
    k: 0,
    n: 0,
    vit(b, dt) {
      b.X += b.dir * 0.11 * dt;
      b.phase += dt / 900;
      b.k += dt;
      if (b.k > 24_000) b.partie = true;
    },
  };
}
