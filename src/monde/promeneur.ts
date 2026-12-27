// Un renard dans le paysage : il marche en profondeur (il rapetisse en s'éloignant), saute sur les
// toits, et joue des petites scènes avec ce qu'il trouve. Le familier s'en sert pour ses sorties, et
// une ancienne forme pour vivre sa vie au loin.

import type { Yeux } from '../familier/corps';
import { DUREES, FOULEE, type Mouvement } from '../familier/squelette';
import type { Emote } from '../familier/effets';
import type { Objet } from './monde';
import { bonhommeEnCours, type Vie } from './vie';

/** Une chose à faire, et la suite quand elle est finie. */
export type Pas =
  | { va: [number, number]; court?: boolean }
  | { m: Mouvement; ms?: number; yeux?: Yeux; dir?: 1 | -1; f?: () => void }
  | { saute: [number, number, number]; arc?: number; ms?: number; plonge?: boolean; f?: () => void };
export type Scene = Generator<Pas, void, void>;

/** Ce que la promenade demande à celui qui se promène. */
export interface Voix {
  emote(e: Emote, ms?: number): void;
  dit(cle: string, proba?: number): void;
}
const MUET: Voix = { emote: () => {}, dit: () => {} };
const PROF = 170;
/** Un peu plus grand que nature à côté des maisons : c'est lui qu'on regarde. */
export const GRAND = 1.4;
const auHasard = <T>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)];

export class Promeneur {
  X = 0;
  f = 0.8;
  alt = 0;
  dir: 1 | -1 = 1;
  mouvement: Mouvement = 'debout';
  yeux: Yeux = 'ouverts';
  foulee = 0;
  elan = 0;
  /** Il est caché dans un tas de neige ou de feuilles. */
  enfoui = 0;
  /** Son déplacement pendant la dernière image, en unités (ses queues traînent). */
  dx = 0;
  dy = 0;
  scene: Scene | null = null;
  private pas: Pas | null = null;
  private t = 0;
  private de: [number, number, number] = [0, 0, 0];
  private duree = 0;
  private vitesse = 0;
  /** Le nom de la scène en cours, et les dernières, pour ne pas se répéter. */
  nom = '';
  private vues: string[] = [];

  constructor(
    public vie: Vie,
    public voix: Voix = MUET,
    /** Entre quelles profondeurs il se promène. */
    public zone: [number, number] = vie.m.lieu.promenade,
  ) {}

  jouer(nom: string, s: Scene) {
    this.nom = nom;
    this.vues = [...this.vues.slice(-4), nom];
    this.scene = this.enchainer(s);
    // En l'air, il finit d'abord son saut.
    if (!this.enLair) this.pas = null;
  }
  /** Avant de partir ailleurs, il descend de son perchoir ou sort de son tas. */
  private *enchainer(s: Scene): Scene {
    this.enfoui = 0;
    if (this.perche) yield { saute: [this.X - this.dir * 40, Math.min(0.92, this.f + 0.16), 0], arc: 26 };
    yield* s;
  }
  arreter() {
    this.scene = null;
    this.pas = null;
    this.vitesse = 0;
    this.enfoui = 0;
  }
  get occupe() {
    return !!this.pas || !!this.scene;
  }
  get enLair() {
    return !!this.pas && 'saute' in this.pas;
  }
  /** Perché quelque part, au-dessus du sol. */
  get perche() {
    return this.alt > 8;
  }

  private suivant() {
    const r = this.scene?.next();
    if (!r || r.done) {
      this.scene = null;
      this.pas = null;
      return;
    }
    const p = (this.pas = r.value);
    this.t = 0;
    this.de = [this.X, this.f, this.alt];
    if ('m' in p) {
      this.duree = p.ms ?? DUREES[p.m] ?? 1500;
      if (p.dir) this.dir = p.dir;
      p.f?.();
    } else if ('saute' in p) {
      const [X, f, alt] = p.saute;
      const loin = Math.hypot((X - this.X) * f, (alt - this.alt) * f, (1 / f - 1 / this.f) * 60);
      this.duree = p.ms ?? 430 + loin * 2.2;
      if (Math.abs(X - this.X) > 3) this.dir = X > this.X ? 1 : -1;
    }
  }

  avancer(dt: number) {
    const [X0, f0, A0] = [this.X, this.f, this.alt];
    if (!this.pas && this.scene) this.suivant();
    this.t += dt;
    this.yeux = 'ouverts';
    this.elan = 0;
    const p = this.pas;
    if (!p) this.mouvement = 'debout';
    else if ('va' in p) {
      const [X, f] = p.va;
      const [dX, dZ] = [X - this.X, (1 / f - 1 / this.f) * PROF];
      const d = Math.hypot(dX, dZ);
      const vmax = p.court ? 0.165 : 0.048;
      this.vitesse += (Math.min(vmax, Math.max(0.014, d * 0.007)) - this.vitesse) * (1 - Math.exp(-dt / 90));
      const n = Math.min(d, this.vitesse * dt);
      if (d < 1.2) this.pas = null;
      else {
        this.X += (dX / d) * n;
        this.f = 1 / (1 / this.f + ((dZ / d) * n) / PROF);
        if (Math.abs(dX) > 2) this.dir = dX > 0 ? 1 : -1;
      }
      const galope = this.vitesse > 0.07;
      this.mouvement = galope ? 'galop' : 'marche';
      this.foulee += n / GRAND / (galope ? FOULEE.galop : FOULEE.marche);
      if (galope && this.vie.m.a.hiver && Math.random() < dt / 160) this.vie.gerbe(this.X - this.dir * 10, this.f, 2, 0.35, 0);
    } else if ('m' in p) {
      this.mouvement = p.m;
      this.yeux = p.m === 'dort' ? 'fermes' : (p.yeux ?? 'ouverts');
      if (this.t >= this.duree) this.pas = null;
    } else {
      const [X, f, alt] = p.saute;
      const k = Math.min(1, this.t / this.duree);
      const arc = p.arc ?? 26 + Math.abs(alt - this.de[2]) * 0.3;
      this.X = this.de[0] + (X - this.de[0]) * k;
      this.f = 1 / (1 / this.de[1] + (1 / f - 1 / this.de[1]) * k);
      this.alt = this.de[2] + (alt - this.de[2]) * k + Math.sin(k * Math.PI) * arc;
      this.elan = Math.cos(k * Math.PI);
      this.mouvement = p.plonge && k > 0.45 ? 'plonge' : 'saut';
      this.yeux = 'heureux';
      if (k >= 1) {
        this.alt = alt;
        this.pas = null;
        p.f?.();
        if (alt < 1 && !p.plonge) this.vie.gerbe(X, f, 5, 0.4, 0);
      }
    }
    if (!('va' in (p ?? {}))) this.vitesse = 0;
    this.dx = this.X - X0;
    this.dy = this.alt - A0 + (this.f - f0) * 40;
    this.f = Math.min(1, Math.max(0.12, this.f));
  }

  // ——— Les scènes ———
  /** Une place au hasard, à peu près au milieu de ce qu'on regarde. */
  private place(): [number, number] {
    const [a, b] = this.zone;
    const f = a + Math.random() * (b - a);
    const large = (this.vie.m.k.w / 2 / (f * this.vie.m.k.u)) * 0.72;
    return [this.vie.m.cam + (Math.random() * 2 - 1) * Math.min(230, large), f];
  }
  private objets() {
    const m = this.vie.m;
    return m.objets.filter((o) => {
      if (!o.id || o.f < this.zone[0] - 0.12 || o.f > this.zone[1] + 0.06) return false;
      return Math.abs(m.projette(o.X, o.f).x - m.k.w / 2) < m.k.w * 0.62;
    });
  }
  /** Rien ne presse : il choisit une scène parmi ce qu'il y a autour. */
  choisir(): [string, Scene] {
    const { vie } = this;
    const possibles: [string, () => Scene, number][] = [
      ['promenade', () => this.flaner(), 2],
      ['course', () => this.course(), 1],
      ['assis', () => this.contempler(), 1.2],
    ];
    for (const o of this.objets()) {
      const s = this.sceneAvec(o);
      if (s) possibles.push([o.id!, s, o.id === 'maison' || o.id === 'tas' || o.id === 'feu' ? 1.8 : 1.3]);
    }
    if (vie.m.a.hiver) possibles.push(['bonhomme', () => this.bonhomme(), bonhommeEnCours().n < 5 ? 1.6 : 0.6]);
    const b = vie.betes.find((x) => (x.espece === 'chat' || x.espece === 'lapin') && Math.abs(x.X - vie.m.cam) < 240);
    if (b) possibles.push(['ami', () => this.ami(b), 1.2]);
    if (vie.ancien && vie.ancien !== this && Math.abs(vie.ancien.X - vie.m.cam) < 200)
      possibles.push(['ancien', () => this.retrouvailles(vie.ancien!), 1.5]);
    if (vie.m.lieu.rive) possibles.push(['rive', () => this.rive(), 1.6]);
    const neufs = possibles.filter(([n]) => !this.vues.includes(n));
    const liste = neufs.length ? neufs : possibles;
    let r = Math.random() * liste.reduce((n, x) => n + x[2], 0);
    for (const [n, s, k] of liste) if ((r -= k) <= 0) return [n, s()];
    return ['promenade', this.flaner()];
  }
  sceneAvec(o: Objet): (() => Scene) | null {
    const id = o.id ?? '';
    if (id === 'maison' || id === 'maison2') return () => this.toit(o);
    if (id === 'torii') return () => this.torii(o);
    if (id === 'tas') return () => this.tas(o);
    if (id === 'lanterne' || id.startsWith('pierre')) return () => this.lanterne(o);
    if (id === 'autel' || id === 'jizo') return () => this.saluer(o);
    if (id === 'arbre' || id === 'pin' || id === 'hibou') return () => this.arbre(o);
    if (id === 'feu') return () => this.auChaud(o);
    if (id === 'cloche') return () => this.cloche(o);
    if (id === 'etal') return () => this.etal(o);
    if (id === 'echo') return () => this.echo(o);
    if (id === 'bonhomme') return () => this.bonhomme();
    return null;
  }

  *flaner(): Scene {
    for (let i = 0; i < 2 + Math.random() * 2; i++) {
      yield { va: this.place() };
      yield auHasard<Pas>([
        { m: 'renifle', ms: 1500 },
        { m: 'assis', ms: 2400 },
        { m: 'regarde', ms: 1800 },
        { m: 'ebroue' },
        { m: 'toilette' },
        { m: 'etire' },
        { m: 'gratte' },
        this.vie.m.a.hiver ? { m: 'flocon', f: () => this.voix.dit('flocon', 0.4) } : { m: 'dos', yeux: 'heureux' },
      ]);
    }
  }
  *course(): Scene {
    this.voix.emote('note', 900);
    const [a, b] = this.zone;
    const { cam } = this.vie.m;
    // Un grand rond, du fond jusque devant.
    for (const [x, k] of [
      [120, 0.6],
      [30, 0.05],
      [-110, 0.35],
      [10, 0.95],
    ])
      yield { va: [cam + x * (this.dir as number), a + (b - a) * k], court: true };
    yield { m: 'dos', yeux: 'heureux', f: () => this.voix.emote('coeur', 1200) };
    yield { m: 'ebroue', f: () => this.vie.gerbe(this.X, this.f, 8, 0.6, 16) };
  }
  *contempler(): Scene {
    yield { va: this.place() };
    yield { m: 'assis', ms: 1500 };
    yield { m: 'regarde', ms: 2600, f: () => this.vie.m.a.nuit && (this.vie.etoileFilante(), this.voix.dit('filante', 0.4)) };
    if (this.vie.m.a.nuit) yield { m: 'kon', f: () => this.voix.dit('kon', 0.6) };
    yield { m: 'assis', ms: 2400 };
  }
  /** Jusqu'au pied d'une chose, un peu devant elle. */
  private devant(o: Objet, cote = 0, prof = 0.03): [number, number] {
    return [o.X + cote, Math.min(0.95, o.f + prof)];
  }
  /** Il monte sur le toit, regarde le paysage, s'y roule en boule. */
  *toit(o: Objet): Scene {
    const [alt, l] = o.perchoir ?? [100, 30];
    const s = this.X > o.X ? 1 : -1;
    yield { va: this.devant(o, s * l * 1.1), court: true };
    yield { m: 'guette', ms: 650, yeux: 'malins', dir: -s as 1 | -1 };
    yield { saute: [o.X + s * l * 0.8, o.f + 0.002, alt - 6], arc: 40, f: () => this.vie.m.a.hiver && this.vie.gerbe(this.X, o.f, 10, 0.5, alt) };
    // Le faîte est droit : il y marche d'un bout à l'autre.
    yield { va: [o.X - s * l * 0.5, o.f + 0.002] };
    yield { m: 'assis', ms: 1500 };
    yield { m: 'regarde', ms: 2000 };
    this.voix.dit('toit', 0.7);
    if (Math.random() < 0.6) {
      yield { m: 'etire' };
      yield { m: 'dort', ms: 9000 + Math.random() * 6000 };
      yield { m: 'baille' };
    } else {
      yield { va: [o.X + s * l * 0.4, o.f + 0.002] };
      yield { m: 'kon', f: () => this.voix.dit('kon', 0.5) };
    }
    yield { saute: [o.X - s * l * 1.2, Math.min(0.94, o.f + 0.14), 0], arc: 30 };
    yield { m: 'atterrit', ms: 240 };
  }
  /** Il passe dessous en courant, tourne autour d'un pilier, et finit perché dessus. */
  *torii(o: Objet): Scene {
    yield { va: [o.X, Math.min(0.92, o.f + 0.16)] };
    yield { m: 'salue', f: () => this.voix.dit('torii', 0.6) };
    yield { va: [o.X, o.f - 0.05], court: true };
    this.vie.jouer(o);
    yield { va: [o.X + 86, o.f - 0.03], court: true };
    yield { va: [o.X + 84, o.f + 0.05], court: true };
    yield { m: 'guette', ms: 520, yeux: 'malins', dir: -1 };
    const alt = o.perchoir?.[0] ?? 150;
    yield { saute: [o.X + 30, o.f + 0.002, alt], arc: 34, f: () => this.vie.envol(o.X) };
    yield { va: [o.X, o.f + 0.002] };
    yield { m: 'fier', ms: 1800, yeux: 'heureux' };
    yield { m: 'kon' };
    yield { m: 'assis', ms: 3200 };
    yield { saute: [o.X - 40, Math.min(0.92, o.f + 0.2), 0], arc: 24 };
    yield { m: 'atterrit', ms: 240 };
  }
  /** Il guette, plonge la tête la première, disparaît dans le tas, et ressort en s'ébrouant. */
  *tas(o: Objet): Scene {
    const s = this.X > o.X ? 1 : -1;
    yield { va: this.devant(o, s * 62, 0), court: true };
    yield { m: 'guette', ms: 900, yeux: 'malins', dir: -s as 1 | -1 };
    yield {
      saute: [o.X, o.f + 0.002, 0],
      arc: 62,
      plonge: true,
      f: () => {
        this.vie.jouer(o);
        this.enfoui = 1;
      },
    };
    yield { m: 'epie', ms: 1500 };
    o.secoue = 2;
    this.vie.gerbe(o.X, o.f, 8, 0.6, 22);
    yield { m: 'epie', ms: 700 };
    this.enfoui = 0;
    this.vie.gerbe(o.X, o.f, 26, 1.1, 14);
    this.voix.emote('etoile', 1200);
    yield { saute: [o.X - s * 58, Math.min(0.95, o.f + 0.03), 0], arc: 44 };
    yield { m: 'ebroue', f: () => this.vie.gerbe(this.X, this.f, 12, 0.7, 18) };
    this.voix.dit('tas', 0.6);
    yield { m: 'joue', ms: 900, yeux: 'heureux' };
  }
  /** 狐火 : il souffle une flamme bleue dans la lanterne. */
  *lanterne(o: Objet): Scene {
    const s = this.X > o.X ? 1 : -1;
    yield { va: this.devant(o, s * 34, 0.02) };
    yield { m: 'leve', ms: 900, dir: -s as 1 | -1, yeux: 'etoiles' };
    this.vie.jouer(o);
    this.voix.dit('lanterne', o.feu !== undefined ? 0.6 : 0);
    yield { m: 'fier', ms: 1400, yeux: 'heureux' };
    yield { m: 'assis', ms: 1800 };
  }
  *saluer(o: Objet): Scene {
    yield { va: this.devant(o, o.id === 'jizo' ? -26 : 0, 0.05) };
    yield { m: 'salue' };
    yield { m: 'salue', f: () => this.vie.jouer(o) };
    this.voix.dit('jizo', 0.6);
    yield { m: 'assis', ms: 1600, yeux: 'fermes' };
  }
  *arbre(o: Objet): Scene {
    const s = this.X > o.X ? 1 : -1;
    yield { va: this.devant(o, s * 20, 0.015), court: true };
    yield { m: 'accroche', ms: 800, dir: -s as 1 | -1 };
    this.vie.jouer(o);
    yield { m: 'regarde', ms: 900, yeux: 'ronds' };
    // Tout lui retombe dessus.
    this.vie.gerbe(this.X, this.f, 16, 0.4, 46);
    this.voix.emote('exclam', 800);
    yield { m: 'ebroue' };
    this.voix.dit('arbre', 0.5);
  }
  /** Près du feu : il s'assoit, bâille, et s'endort au chaud. */
  *auChaud(o: Objet, long = 0): Scene {
    const s = this.X > o.X ? 1 : -1;
    yield { va: this.devant(o, s * 44, 0.012) };
    yield { m: 'assis', ms: 2200, dir: -s as 1 | -1, yeux: 'heureux' };
    this.voix.dit('feu-camp', 0.7);
    yield { m: 'baille' };
    yield { m: 'dort', ms: 9000 + Math.random() * 7000 + long };
    yield { m: 'etire' };
    this.vie.jouer(o);
  }
  *cloche(o: Objet): Scene {
    yield { va: this.devant(o, 74, 0.05), court: true };
    yield { m: 'guette', ms: 700, dir: -1, yeux: 'malins' };
    yield { saute: [o.X + 52, o.f + 0.02, 0], arc: 46 };
    this.vie.jouer(o);
    yield { m: 'vertige', ms: 1700, yeux: 'spirale' };
    this.voix.dit('cloche', 0.7);
    yield { m: 'ebroue' };
  }
  *etal(o: Objet): Scene {
    yield { va: this.devant(o, -10, 0.045) };
    yield { m: 'renifle', ms: 1300 };
    yield { m: 'patte', ms: 1500, yeux: 'etoiles', f: () => this.voix.dit('etal', 0.8) };
    this.vie.jouer(o);
    this.voix.emote('coeurs', 1800);
    yield { m: 'assis', ms: 2200, yeux: 'heureux' };
    yield { m: 'toilette' };
  }
  *echo(o: Objet): Scene {
    yield { va: this.devant(o, -58, 0.01) };
    yield { saute: [o.X, o.f + 0.002, o.perchoir?.[0] ?? 36], arc: 24 };
    yield { m: 'kon', f: () => this.vie.jouer(o) };
    yield { m: 'ecoute', ms: 1500 };
    this.voix.dit('echo');
    yield { m: 'acquiesce' };
    yield { m: 'assis', ms: 2600 };
    yield { saute: [o.X + 64, o.f, 0], arc: 20 };
  }
  /** Il pousse une boule de neige : le bonhomme avance d'une étape. */
  *bonhomme(): Scene {
    const v = this.vie;
    const { n } = bonhommeEnCours();
    const X = v.placeNeige;
    const f = v.m.lieu.promenade[0] + (v.m.lieu.promenade[1] - v.m.lieu.promenade[0]) * 0.72;
    if (n >= 5) {
      yield { va: [X - 44, f + 0.01] };
      yield { m: 'salue', dir: 1 };
      const o = v.m.objet('bonhomme');
      if (o) v.jouer(o);
      yield { m: 'joue', ms: 1100, yeux: 'heureux' };
      return;
    }
    yield { va: [X - 96, f] };
    yield { m: 'creuse', ms: 1100, dir: 1, f: () => v.gerbe(this.X + 10, f, 14, 0.7) };
    for (let i = 0; i < 3; i++) {
      yield { m: 'pousse', dir: 1, f: () => v.gerbe(this.X + 16, f, 5, 0.4) };
      yield { va: [X - 96 + (i + 1) * 18, f] };
    }
    const fait = v.rouler();
    this.voix.emote(fait >= 5 ? 'etoile' : 'note', 1400);
    this.voix.dit(fait >= 5 ? 'bonhomme' : 'boule', 0.9);
    yield { m: 'fier', ms: 1600, yeux: 'heureux' };
  }
  *ami(b: { X: number; f: number; alt: number; espece: string; surprise?: (b: never, v: Vie) => void }): Scene {
    yield { va: [b.X - 70, Math.min(this.zone[1], Math.max(this.zone[0], b.f + 0.01))], court: true };
    yield { m: 'joue', ms: 1000, dir: b.X > this.X ? 1 : -1, yeux: 'heureux' };
    b.surprise?.(b as never, this.vie);
    this.voix.emote('coeur', 1200);
    yield { va: [b.X + 46, Math.min(this.zone[1], Math.max(this.zone[0], b.f + 0.015))], court: true };
    yield { m: 'patte', ms: 1300, dir: -1, yeux: 'heureux' };
    this.voix.dit(b.espece === 'chat' ? 'chat' : 'lapin', 0.6);
    yield { m: 'assis', ms: 1800 };
  }
  /** Il retrouve celui qu'il était : ils se saluent, puis jouent. */
  *retrouvailles(a: Promeneur): Scene {
    const s = this.X > a.X ? 1 : -1;
    if (!a.enLair) a.jouer('ancien', attendre(s));
    yield { va: [a.X + s * 62, a.f + 0.012], court: true };
    a.jouer('ancien', saluerAvec(s));
    yield { m: 'salue', dir: -s as 1 | -1, f: () => this.voix.dit('ancien', 0.7) };
    this.voix.emote('coeurs', 1600);
    yield { m: 'joue', ms: 1200, yeux: 'heureux' };
    yield { va: [a.X - s * 90, Math.min(this.zone[1], a.f + 0.08)], court: true };
    yield { m: 'patte', ms: 1300, dir: s as 1 | -1, yeux: 'heureux' };
  }
  /** Au bord de l'eau : il guette un poisson, et se mouille les pattes. */
  *rive(): Scene {
    const f = (this.vie.m.lieu.rive ?? 0.5) + 0.07;
    const X = this.vie.m.cam - 70 + Math.random() * 120;
    yield { va: [X, f] };
    yield { m: 'guette', ms: 1700, yeux: 'malins' };
    yield {
      saute: [X + this.dir * 30, f - 0.05, 0],
      arc: 34,
      plonge: true,
      f: () => (this.vie.rond(this.X, this.f), this.vie.gerbe(this.X, this.f, 20, 0.9, 2, ['#dff2ff', '#9ed0f0', '#ffffff'])),
    };
    this.voix.emote('goutte', 1200);
    yield { saute: [X, f + 0.06, 0], arc: 26 };
    yield { m: 'ebroue', f: () => this.vie.gerbe(this.X, this.f, 14, 0.7, 20, ['#dff2ff', '#9ed0f0', '#ffffff']) };
    this.voix.dit('eau', 0.7);
    yield { m: 'assis', ms: 2400 };
  }
  /** On l'a appelé là : il y va, et il regarde ce qu'il y a. */
  *accourir(X: number, f: number): Scene {
    yield { va: [X, Math.min(this.zone[1], Math.max(this.zone[0], f))], court: true };
    yield auHasard<Pas>([
      { m: 'renifle', ms: 1200 },
      { m: 'joue', ms: 1000, yeux: 'heureux' },
      { m: 'creuse', ms: 1100, f: () => this.vie.gerbe(this.X + this.dir * 8, this.f, 12, 0.6) },
      { m: 'leve', ms: 1000, yeux: 'heureux' },
    ]);
  }
}

function* attendre(dir: number): Scene {
  yield { m: 'regarde', ms: 5200, dir: dir as 1 | -1 };
}
function* saluerAvec(dir: number): Scene {
  yield { m: 'salue', dir: dir as 1 | -1 };
  yield { m: 'joue', ms: 1600, yeux: 'heureux' };
  yield { m: 'danse', ms: 1800, yeux: 'heureux' };
}
