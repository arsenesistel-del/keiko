// Le monde : il assemble le ciel, les lointains, le sol et les objets, et tient ce qui y vit.

import { hache } from '../srs';
import { cleJour, type Ambiance } from '../temps';
import { LIEUX, type Lieu, type Place } from './lieux';
import { css, graine, hex, lumiere, meteoDu, mix, phaseLune, saisonDu, type Rvb } from './lumiere';
import { halo, peindreCiel, peindreSol, Pose, poserImage, poserSol, type Ambiance3d, type Cadre, type Ctx, type Lointain, type Sol } from './moteur';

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

/** Les travaux de peinture, faits par petites tranches pour ne jamais figer l'écran. */
const file: { f: () => void; qui: object }[] = [];
let veille = 0;
function travailler() {
  veille = 0;
  const t = performance.now();
  while (file.length && performance.now() - t < 7) file.shift()!.f();
  if (file.length) veille = requestAnimationFrame(travailler);
}
const plusTard = (qui: object, f: () => void) => {
  file.push({ qui, f });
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
  t = 0;
  /** Combien du lieu est déjà peint (0 à 1), pour qu'il se lève comme un livre animé. */
  pret = 0;
  private ciel!: HTMLCanvasElement;
  private lointains: Lointain[] = [];
  private sol: Sol | null = null;
  private naissance = new WeakMap<Objet, number>();

  constructor(
    readonly etape: number,
    date: Date,
    ambiance: Ambiance,
    w: number,
    h: number,
    o: { fixe?: boolean; meteo?: string | null } = {},
  ) {
    this.lieu = LIEUX[etape - 1];
    this.date = date;
    const u = Math.max(0.34, Math.min(1.15, h / 285));
    this.k = { w, h, u, horizon: h * 0.575, sol: h * 0.93, course: o.fixe ? 0 : 210 };
    const heure = date.getHours() + date.getMinutes() / 60;
    const s = saisonDu(date);
    const l = lumiere(ambiance, heure);
    this.a = { l, s, meteo: meteoDu(date, o.meteo), nuit: l.nuit, hiver: s === 'hiver' };
    const r = graine(etape * 7919 + 11);
    const large = w / 2 / u + this.k.course;
    this.objets = this.lieu
      .places(this.a, r, large)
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
        this.lieu.terrain(this.a),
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
      plusTard(this, lointains);
      plusTard(this, sol);
      visibles.forEach((x, i) =>
        plusTard(this, () => {
          x.pose.preparer(this.cam, u, this.a);
          this.naissance.set(x, this.t);
          this.pret = (i + 1) / visibles.length;
        }),
      );
    }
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
    const { k, a, cam } = this;
    c.drawImage(this.ciel, 0, 0);
    this.derriere?.(c);
    for (const l of this.lointains) c.drawImage(l.c, Math.round(k.w / 2 - l.c.width / 2 - cam * l.f * k.u), Math.round(l.y));
    c.fillStyle = css(a.l.brume);
    if (!this.sol) c.fillRect(0, k.horizon, k.w, k.h - k.horizon);
    else
      poserSol(
        c,
        k,
        this.sol,
        cam,
        this.lieu.rive ? (f) => (f < this.lieu.rive! ? Math.sin(this.t / 420 + f * 90) * (0.4 + f * 3.4) : 0) : undefined,
      );
    this.surLeSol?.(c);
    // Du plus loin au plus près, choses et bêtes mêlées.
    const vifs = this.acteurs.slice().sort((x, y) => x.f - y.f);
    let j = 0;
    let aPreparer = 2;
    for (const o of this.objets) {
      while (j < vifs.length && vifs[j].f <= o.f) vifs[j++].peint(c, this);
      if (o.cache) continue;
      const p = this.projette(o.X, o.f, o.alt ?? 0);
      if (!o.pose.pret(cam) && this.pret === 1 && aPreparer-- > 0) o.pose.preparer(cam, k.u, a);
      const i = o.pose.vue(cam);
      if (!i) continue;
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
        continue;
      }
      const plie = o.m.souple ? o.m.souple * p.e * (this.vent * 9 + Math.sin(this.t / 620 + o.X) * 2.2 * (0.4 + a.meteo.vent)) : 0;
      poserImage(c, i, p.x, y, plie + (o.secoue ? Math.sin(this.t / 38) * o.secoue * p.e : 0));
      if (o.feu) this.flamme?.(c, o, p.x + (o.foyer?.[0] ?? 0) * p.e, p.y - (o.foyer?.[1] ?? o.m.h * 0.6) * p.e, p.e);
      else if (o.foyer && a.nuit)
        halo(
          c,
          p.x + o.foyer[0] * p.e,
          p.y - o.foyer[1] * p.e,
          o.foyer[2] * p.e * (1 + Math.sin(this.t / 170 + o.X) * 0.05),
          hex(o.lampe?.[1] ?? '#ffb050'),
          0.75,
        );
    }
    while (j < vifs.length) vifs[j++].peint(c, this);
    this.devant?.(c);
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
