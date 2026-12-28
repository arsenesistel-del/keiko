// Le monde : il assemble le ciel, les lointains, le sol et les objets, et tient ce qui y vit.

import { hache } from '../srs';
import { cleJour, type Ambiance } from '../temps';
import { LIEUX, type Lieu, type Place } from './lieux';
import { css, graine, hex, lumiere, meteoDu, mix, phaseLune, saisonDu, type Rvb } from './lumiere';
import {
  halo,
  peindreCiel,
  peindreSol,
  Pose,
  poserImage,
  poserSol,
  type Ambiance3d,
  type Cadre,
  type Ctx,
  type Lointain,
  type Regard,
  type Sol,
} from './moteur';

/** Quelque chose qui se dessine à sa profondeur, entre les objets. */
export interface Acteur {
  f: number;
  peint(c: Ctx, m: Monde): void;
}

export interface Objet extends Place {
  pose: Pose;
  /** Le vent qu'il a reçu en plus (on l'a secoué), en unités. */
  secoue: number;
  cache?: boolean;
  /** Une flamme de renard y brûle : depuis quand. */
  feu?: number;
}

/** La hauteur des yeux une fois dedans (unités) : sous le linteau du portail, parmi les gens. */
export const OEIL_DEDANS = 74;
/** Où tombe l'horizon une fois dedans : on lève un peu la tête, les maisons montent. */
export const HORIZON_DEDANS = 0.64;

/** Les travaux de peinture, faits par petites tranches pour ne jamais figer l'écran. */
const file: { f: () => void; qui: object; des: number }[] = [];
let veille = 0;
function travailler() {
  veille = 0;
  const t = performance.now();
  while (performance.now() - t < 7) {
    const i = file.findIndex((x) => x.des <= t);
    if (i < 0) break;
    file.splice(i, 1)[0].f();
  }
  if (file.length) veille = requestAnimationFrame(travailler);
}
const plusTard = (qui: object, f: () => void, dans = 0) => {
  file.push({ qui, f, des: performance.now() + dans });
  if (!veille) veille = requestAnimationFrame(travailler);
};

export class Monde {
  readonly lieu: Lieu;
  readonly k: Cadre;
  readonly a: Ambiance3d;
  readonly date: Date;
  objets: Objet[] = [];
  acteurs: Acteur[] = [];
  /** Le regard : où il est, où il va (unités). */
  cam = 0;
  /** Vent du moment, de -1 à 1 environ. */
  vent = 0;
  /** Pendant qu'on entre : d'où l'on regarde. */
  regard: Regard | null = null;
  t = 0;
  /** Combien du lieu est déjà peint (0 à 1), pour qu'il se lève comme un livre animé. */
  pret = 0;
  private ciel!: HTMLCanvasElement;
  private lointains: Lointain[] = [];
  private sol: Sol | null = null;
  /** Où l'eau commence, vu d'ici. */
  private rive?: number;
  private naissance = new WeakMap<Objet, number>();

  /** De l'autre côté du portail. */
  readonly dedans: boolean;

  /** `doux` : peint à l'avance, une chose de temps en temps, pour que l'écran d'où l'on vient reste fluide. */
  constructor(
    readonly etape: number,
    date: Date,
    ambiance: Ambiance,
    w: number,
    h: number,
    o: { fixe?: boolean; meteo?: string | null; dedans?: boolean; doux?: boolean } = {},
  ) {
    this.lieu = LIEUX[etape - 1];
    this.date = date;
    const u = Math.max(0.34, Math.min(1.15, h / 285));
    this.dedans = !!o.dedans;
    const horizon = h * (o.dedans ? HORIZON_DEDANS : 0.575);
    this.k = { w, h, u, horizon, sol: o.dedans ? horizon + OEIL_DEDANS * u : h * 0.93, course: o.fixe ? 0 : o.dedans ? 40 : 210 };
    const heure = date.getHours() + date.getMinutes() / 60;
    const s = saisonDu(date);
    const l = lumiere(ambiance, heure);
    this.a = { l, s, meteo: meteoDu(date, o.meteo), nuit: l.nuit, hiver: s === 'hiver' };
    const r = graine(etape * 7919 + 11);
    const large = w / 2 / u + this.k.course;
    // Dedans : le même lieu, vu de l'autre côté du portail. Tout est plus près, le reste est derrière nous.
    const { X: X0, d } = this.lieu.entree;
    const rue = this.lieu.rue(this.a, graine(etape * 977 + 3));
    const places = o.dedans
      ? [
          ...this.lieu
            .places(this.a, r, large)
            .filter((p) => 1 / p.f - d > 0.7)
            .map((p) => ({ ...p, X: p.X - X0, f: 1 / (1 / p.f - d) })),
          ...rue.map(({ z, ...p }) => ({ ...p, f: 1 / z })),
        ]
      : [...this.lieu.places(this.a, r, large), ...rue.map(({ z, ...p }) => ({ ...p, id: undefined, X: p.X + X0, f: 1 / (z + d) }))];
    const terrain = this.lieu.terrain(this.a);
    // Dedans, l'eau reste derrière nous ou sur les côtés : elle ne bouge plus.
    this.rive = o.dedans ? undefined : this.lieu.rive;
    this.objets = places
      .sort((x, y) => x.f - y.f)
      .map((p, i) => ({ ...p, pose: new Pose(p.m, p.X, p.f, i * 31 + etape, p.alt ?? 0, p.cap ?? p.m.cap ?? 0, p.t ?? 1), secoue: 0 }));
    const peindreFond = () => {
      const q = graine(hache(`${etape} ${cleJour(date)}`));
      this.ciel = peindreCiel(this.k, this.a, q);
      this.astre(this.ciel.getContext('2d')!, heure);
    };
    const lointains = () => (this.lointains = this.lieu.lointains(this.k, this.a, graine(etape * 131 + 5)));
    const sol = () =>
      (this.sol = peindreSol(
        this.k,
        this.a,
        o.dedans ? (X, _f, prof) => terrain(X + X0, 1 / (prof + d), prof + d) : terrain,
        this.objets.filter((x) => x.ombre !== 0).map((x) => ({ X: x.X, f: x.f, l: (x.ombre ?? x.m.l * 0.5) * (x.t ?? 1), h: x.m.h })),
        this.a.nuit ? this.objets.filter((x) => x.lampe).map((x) => ({ X: x.X, f: x.f * 1.06, r: x.lampe![0], c: hex(x.lampe![1]) })) : [],
      ));
    const visibles = this.objets.filter((x) => Math.abs(x.X * x.f * u) < w / 2 + this.k.course * x.f * u + x.m.l * x.f * u);
    this.objets = visibles;
    peindreFond();
    if (o.fixe) {
      lointains();
      sol();
      for (const x of visibles) x.pose.preparer(0, u, this.a);
      this.pret = 1;
    } else {
      const pas = o.doux ? 110 : 0;
      plusTard(this, lointains);
      plusTard(this, sol, pas);
      visibles.forEach((x, i) =>
        plusTard(
          this,
          () => {
            x.pose.preparer(this.cam, u, this.a);
            this.naissance.set(x, this.t);
            this.pret = (i + 1) / visibles.length;
          },
          (i + 2) * pas,
        ),
      );
    }
  }
  /** On n'attend plus : ce qui restait à peindre l'est maintenant, dans la limite de ce temps (ms). */
  achever(ms = Infinity) {
    const t = performance.now();
    for (let i = 0; i < file.length && performance.now() - t < ms; i++)
      if (file[i].qui === this) {
        const [x] = file.splice(i--, 1);
        x.f();
      }
    this.naissance = new WeakMap();
  }
  /** Plus personne ne le regarde : ce qui restait à peindre est oublié. */
  oublier() {
    for (let i = file.length - 1; i >= 0; i--) if (file[i].qui === this) file.splice(i, 1);
  }

  /** Où tombe un point du monde sur la toile, et à quelle échelle. */
  projette(X: number, f: number, alt = 0) {
    const { w, u, horizon, sol } = this.k;
    return { x: w / 2 + (X - this.cam) * f * u, y: horizon + (sol - horizon) * f - alt * f * u, e: f * u };
  }
  /** Le X du monde sous un point de la toile, à cette profondeur. */
  versX(x: number, f: number) {
    return (x - this.k.w / 2) / (f * this.k.u) + this.cam;
  }
  versF(y: number) {
    return (y - this.k.horizon) / (this.k.sol - this.k.horizon);
  }
  objet(id: string) {
    return this.objets.find((o) => o.id === id);
  }
  /** Pose une chose de plus (le bonhomme de neige), ou la remplace. */
  poser(p: Place & { id: string }) {
    const o: Objet = { ...p, pose: new Pose(p.m, p.X, p.f, 7, p.alt ?? 0, p.cap ?? p.m.cap ?? 0, p.t ?? 1), secoue: 0 };
    o.pose.preparer(this.cam, this.k.u, this.a);
    this.objets = [...this.objets.filter((x) => x.id !== p.id), o].sort((x, y) => x.f - y.f);
    return o;
  }

  peindre(c: Ctx) {
    const { k, a, cam, regard } = this;
    // En levant la tête, tout le ciel descend d'un bloc.
    const H = regard?.horizon ?? k.horizon;
    if (H === k.horizon) c.drawImage(this.ciel, 0, 0);
    else c.drawImage(this.ciel, 0, 0, k.w, H + 12);
    this.derriere?.(c);
    for (const l of this.lointains) c.drawImage(l.c, Math.round(k.w / 2 - l.c.width / 2 - cam * l.f * k.u), Math.round(l.y + H - k.horizon));
    c.fillStyle = css(a.l.brume);
    if (!this.sol) c.fillRect(0, H, k.w, k.h - H);
    else
      poserSol(c, k, this.sol, cam, this.rive ? (f) => (f < this.rive! ? Math.sin(this.t / 420 + f * 90) * (0.4 + f * 3.4) : 0) : undefined, regard);
    if (!regard) this.surLeSol?.(c);
    this.peindreChoses(c);
    this.devant?.(c);
  }
  /** Le sol seul : ce qu'on a sous les pieds en passant le portail. */
  peindreSolSeul(c: Ctx) {
    if (this.sol) poserSol(c, this.k, this.sol, this.cam, undefined, this.regard);
  }
  /** Du plus loin au plus près, choses et bêtes mêlées ; `depuis` : seulement ce qui est au moins aussi près. */
  peindreChoses(c: Ctx, depuis = 0) {
    const vifs = this.acteurs.filter((v) => v.f >= depuis).sort((x, y) => x.f - y.f);
    let j = 0;
    const jusqua = (f: number) => {
      for (; j < vifs.length && vifs[j].f <= f; j++) this.approcher(c, vifs[j].f, () => vifs[j].peint(c, this));
    };
    this.aPreparer = this.pret === 1 && !this.regard ? 2 : 0;
    for (const o of this.objets) {
      if (o.f < depuis) continue;
      jusqua(o.f);
      if (!o.cache) this.approcher(c, o.f, () => this.peindreObjet(c, o));
    }
    jusqua(99);
  }
  private aPreparer = 0;
  /**
   * En entrant, tout ce qui est à cette profondeur grandit d'un bloc et suit la hauteur des yeux ;
   * ce qui arrive sur nous s'efface, puis passe derrière.
   */
  private approcher(c: Ctx, f: number, peindre: () => void) {
    const { regard, k } = this;
    if (!regard) return peindre();
    const reste = 1 / f - regard.avance;
    if (reste < 0.2) return;
    const e = 1 / f / reste;
    c.save();
    c.globalAlpha *= Math.min(1, (reste - 0.2) / 0.16);
    c.translate(k.w / 2, regard.horizon + (regard.oeil * k.u) / reste);
    c.scale(e, e);
    c.translate(-k.w / 2, -(k.horizon + (k.sol - k.horizon) * f));
    peindre();
    c.restore();
  }
  private peindreObjet(c: Ctx, o: Objet) {
    const { k, a, cam } = this;
    const p = this.projette(o.X, o.f, o.alt ?? 0);
    if (!o.pose.pret(cam) && this.aPreparer-- > 0) o.pose.preparer(cam, k.u, a);
    const i = o.pose.vue(cam);
    if (!i) return;
    // Il se dresse, comme dans un livre animé.
    const ne = this.naissance.get(o);
    let y = p.y;
    if (ne !== undefined) {
      const q = Math.min(1, (this.t - ne) / 420);
      if (q >= 1) this.naissance.delete(o);
      y += (1 - (1 + 2.2 * (q - 1) ** 3 + 1.2 * (q - 1) ** 2)) * i.oy;
      c.save();
      c.beginPath();
      c.rect(0, 0, k.w, p.y + 4);
      c.clip();
      poserImage(c, i, p.x, y);
      c.restore();
      return;
    }
    const lueur = o.foyer && hex(o.lampe?.[1] ?? '#ffb050');
    const plie = o.m.souple ? o.m.souple * p.e * (this.vent * 9 + Math.sin(this.t / 620 + o.X) * 2.2 * (0.4 + a.meteo.vent)) : 0;
    poserImage(c, i, p.x, y, plie + (o.secoue ? Math.sin(this.t / 38) * o.secoue * p.e : 0));
    if (o.feu) this.flamme?.(c, o, p.x + (o.foyer?.[0] ?? 0) * p.e, p.y - (o.foyer?.[1] ?? o.m.h * 0.6) * p.e, p.e);
    else if (o.foyer && lueur && a.nuit)
      halo(c, p.x + o.foyer[0] * p.e, p.y - o.foyer[1] * p.e, o.foyer[2] * p.e * (1 + Math.sin(this.t / 170 + o.X) * 0.05), lueur, 0.75);
  }
  flamme?: (c: Ctx, o: Objet, x: number, y: number, e: number) => void;
  /** Les couches vivantes : dans le ciel, au ras du sol, devant tout. */
  derriere?: (c: Ctx) => void;
  surLeSol?: (c: Ctx) => void;
  devant?: (c: Ctx) => void;

  private astre(c: Ctx, heure: number) {
    const { w, h, horizon: H, u } = this.k;
    const { l } = this.a;
    // En plein écran sur un téléphone, le haut du ciel porte du texte : l'astre se tient plus bas.
    const haut = h > w * 1.4;
    // En plein écran sur un ordinateur, le texte est au milieu : l'astre passe à droite.
    const large = w > 560 && h > 320;
    const disque = (x: number, y: number, r: number, peau: (dx: number, dy: number) => Rvb | null) => {
      for (let j = -Math.ceil(r); j <= r; j++)
        for (let i = -Math.ceil(r); i <= r; i++) {
          if (i * i + j * j > r * r) continue;
          const p = peau(i / r, j / r);
          if (!p) continue;
          c.fillStyle = css(p);
          c.fillRect(Math.round(x) + i, Math.round(y) + j, 1, 1);
        }
    };
    if (l.nuit) {
      const p = phaseLune(this.date);
      const R = 14 * u;
      const [x, y] = haut ? [w * 0.8, H * 0.7] : large ? [w * 0.88, H * 0.42] : [w * 0.68, H * 0.46];
      halo(c, x, y, R * 3, [255, 224, 170], 0.26);
      const k = Math.cos(p * Math.PI * 2);
      disque(x, y, R, (dx, dy) => {
        const bord = Math.sqrt(1 - dy * dy) * k;
        const clair = p < 0.5 ? dx > bord : dx < -bord;
        const mer = Math.hypot(dx + 0.3, dy + 0.2) < 0.26 || Math.hypot(dx - 0.25, dy - 0.35) < 0.2 || Math.hypot(dx - 0.2, dy + 0.45) < 0.14;
        return clair ? (mer ? mix(l.astre, l.ciel[2], 0.24) : l.astre) : mix(l.ciel[1], l.astre, 0.07);
      });
      return;
    }
    // Le soleil d'estampe, un disque plein : il se lève à gauche, se couche à droite.
    const k = Math.max(0, Math.min(1, (heure - 7) / 12));
    const R = 19 * u;
    const [x, y] = [w * (large ? 0.86 + k * 0.06 : 0.6 + k * 0.22), H * ((haut ? 0.8 : 0.68) - Math.sin(k * Math.PI) * (haut ? 0.1 : 0.18))];
    halo(c, x, y, R * 2.4, mix(l.astre, [255, 220, 160], 0.5), 0.35);
    disque(x, y, R, (_dx, dy) => (dy > 0.35 && Math.floor(dy * R) % 4 === 0 ? null : mix(l.astre, l.ciel[3], Math.max(0, dy) * 0.3)));
  }
}
