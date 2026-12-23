// 箱庭 La scène : elle pose un monde, puis joue ce qui arrive, geste après geste. Elle ne sait rien
// du japonais : elle reçoit des évènements (monde.ts) et dit où placer les bulles.

import {
  AmbientLight,
  BufferAttribute,
  BufferGeometry,
  Color,
  DirectionalLight,
  HemisphereLight,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  Points,
  PointsMaterial,
  Raycaster,
  Scene,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { NOM, type Id, type Lieu } from '../lexique';
import { lieuDe, type Ev, type Monde } from '../monde';
import { fabriquer, socle, type Figurine, type Pelage } from './creatures';
import { construire, ETANG, MAISON, PLACES, ronde, type Decor } from './decor';
import { liberer, viderMatieres } from './matiere';

/** Le rembobinage coupe tout ce qui bouge : les animations en cours s'arrêtent par cette erreur. */
class Coupe extends Error {}

const doux = (k: number) => k * k * (3 - 2 * k);
const elan = (k: number) => 1 - (1 - k) ** 3;
const ressort = (k: number) => 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2;
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** Ce que la scène demande d'afficher par-dessus : notes de musique, zzz, cœurs… */
export type Signe = { sur: Id; texte: string };

/** Un pas à côté du voisin ; le troisième nombre, quand il est là, est la hauteur. */
type Pas = [number, number, number?][];
const PAS_ETRE: Pas = [
  [0, 0],
  [0.95, 0.15],
  [-0.95, 0.1],
  [0.45, -0.75],
  [-0.5, -0.7],
];
const PAS_CHOSE: Pas = [
  [0.62, 0.62],
  [-0.62, 0.66],
  [0.05, 0.95],
  [1.15, 0.45],
];
/** Sur le rocher ou la boîte, il n'y a qu'une place : les autres restent au pied. */
const AUTOUR: Partial<Record<Lieu, Pas>> = {
  iwa: [
    [0, 0],
    [1.3, 0.35, 0],
    [0.7, 1.15, 0],
    [0.5, -1.05, 0],
  ],
  'hako-haut': [
    [0, 0],
    [1.05, 0.2, 0],
    [-1.05, 0.3, 0],
  ],
  hako: [
    [0, 0],
    [0.32, 0.05],
    [-0.32, 0.05],
  ],
  'ki-haut': [
    [0, 0],
    [0.75, -0.35, 2.55],
    [-0.5, 0.35, 2.05],
  ],
  hashi: [
    [0, 0],
    [-0.85, 0, 0.5],
    [0.85, 0, 0.5],
  ],
  ike: [
    [0, 0],
    [-0.8, 0.1],
    [0.75, 0.05],
  ],
  toit: [
    [0, 0],
    [1, 0],
    [-1, 0],
  ],
};
const CHOSES: Partial<Record<Lieu, Pas>> = {
  ie: [
    [-0.95, 0.15],
    [0.9, 0.55],
    [1.05, -0.4],
    [0.2, 0.85],
  ],
  hako: [
    [0, 0],
    [0.3, 0.1],
    [-0.3, 0.1],
  ],
  'hako-haut': [
    [0, 0],
    [0.35, 0.1],
    [-0.35, 0.1],
  ],
  iwa: [
    [0.35, 0.3],
    [-0.4, 0.3],
    [0, 0.45],
  ],
  hashi: [
    [0.55, 0.1],
    [-0.55, 0.1],
    [1.1, 0.1, 0.4],
  ],
  'ki-haut': [
    [-0.35, 0.35],
    [0.2, 0.4],
  ],
  ike: [
    [-0.5, 0.3],
    [0.5, 0.35],
    [0, -0.4],
  ],
};

interface Options {
  soir: boolean;
  renard: Pelage;
  /** Moins de mouvement : tout va vite et rien ne se balance. */
  calme?: boolean;
  onSigne?: (s: Signe) => void;
  /** Appelé à chaque image, pour que les bulles suivent. */
  onImage?: () => void;
}

export class Jardin {
  private rendu: WebGLRenderer;
  private scene = new Scene();
  private camera = new PerspectiveCamera(22, 1, 1, 60);
  private decor: Decor;
  private figs = new Map<Id, Figurine>();
  private monde: Monde | null = null;
  private secret = false;
  private soleil = new DirectionalLight('#fff3dc', 2.6);
  private ciel = new HemisphereLight('#fdf6ea', '#a8a07c', 1.5);
  private ambiante = new AmbientLight('#ffffff', 0.35);
  private pluie: LineSegments;
  private neige: Points;
  private feuilles: Points;
  private lucioles: Points;
  private ondes: { m: Mesh; t: number }[] = [];
  private rangs = new Map<Id, { l: Lieu; n: number }>();
  private anims = new Set<{ t: number; duree: number; f: (k: number) => void; ok: () => void; ko: (e: Error) => void }>();
  private boucle = 0;
  private avant = 0;
  private temps = 0;
  private visible = true;
  private forces = { pluie: 0, neige: 0, vent: 0, nuit: 0, fleurs: 0, porte: 1, boite: 1, lampe: 0, toit: 0 };
  private cibles = { ...this.forces };
  private poses = new Map<Id, 'dort' | 'assis' | null>();
  private regard = new Vector3(0, 0.55, 0.15);
  private vise = new Vector3(0, 0.55, 0.15);
  private zoom = 1;
  private viseZoom = 1;
  private distance = 20;
  private tour = 0;
  private viseTour = 0;
  private obs: ResizeObserver;
  private vue: IntersectionObserver;

  constructor(
    private toile: HTMLCanvasElement,
    private o: Options,
  ) {
    this.rendu = new WebGLRenderer({ canvas: toile, antialias: true, alpha: true, powerPreference: 'low-power' });
    this.rendu.outputColorSpace = SRGBColorSpace;
    this.rendu.shadowMap.enabled = true;
    this.rendu.shadowMap.type = PCFShadowMap;
    this.decor = construire(o.soir);
    this.scene.add(this.decor.tout, this.ciel, this.ambiante, this.soleil, this.soleil.target);
    this.soleil.position.set(-6, 12, 7);
    this.soleil.castShadow = true;
    const s = this.soleil.shadow;
    s.mapSize.set(1536, 1536);
    s.radius = 3.5;
    s.bias = -0.0006;
    s.normalBias = 0.03;
    Object.assign(s.camera, { left: -7.5, right: 7.5, top: 7, bottom: -7, near: 2, far: 28 });
    this.pluie = this.averse();
    this.neige = this.semis(260, 0.085, '#ffffff', 0.95);
    this.feuilles = this.semis(46, 0.13, '#8fae62', 0.95);
    this.lucioles = this.semis(16, 0.12, '#e8f58a', 0);
    this.scene.add(this.pluie, this.neige, this.feuilles, this.lucioles);
    this.obs = new ResizeObserver(() => this.cadrer());
    this.obs.observe(toile.parentElement ?? toile);
    this.vue = new IntersectionObserver(([e]) => {
      this.visible = e.isIntersecting;
      if (this.visible) this.lancer();
    });
    this.vue.observe(toile);
    this.cadrer();
    this.lancer();
  }

  // ——— Le ciel ———

  private averse() {
    const n = 340;
    const p = new Float32Array(n * 6);
    for (let i = 0; i < n; i++) {
      const x = (Math.random() - 0.5) * 10.4;
      const z = (Math.random() - 0.5) * 8.2;
      const y = Math.random() * 7;
      p.set([x, y, z, x - 0.03, y - 0.34, z], i * 6);
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(p, 3));
    const l = new LineSegments(g, new LineBasicMaterial({ color: this.o.soir ? '#a9c6e6' : '#6f93ad', transparent: true, opacity: 0 }));
    l.frustumCulled = false;
    l.visible = false;
    return l;
  }
  private semis(n: number, taille: number, couleur: string, opacite: number) {
    const p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) p.set([(Math.random() - 0.5) * 10.4, Math.random() * 6.5, (Math.random() - 0.5) * 8.2], i * 3);
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(p, 3));
    // Un rond doux, dessiné une fois.
    const m = new PointsMaterial({ color: couleur, size: taille, transparent: true, opacity: opacite, depthWrite: false });
    m.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace(
        '#include <clipping_planes_fragment>',
        'if (length(gl_PointCoord - 0.5) > 0.48) discard;\n#include <clipping_planes_fragment>',
      );
    };
    const x = new Points(g, m);
    x.frustumCulled = false;
    x.visible = false;
    return x;
  }

  // ——— Le cadre ———

  private cadrer() {
    const p = this.toile.parentElement ?? this.toile;
    const l = Math.max(1, p.clientWidth);
    const h = Math.max(1, p.clientHeight);
    this.rendu.setPixelRatio(Math.min(2, devicePixelRatio || 1));
    this.rendu.setSize(l, h, false);
    this.camera.aspect = l / h;
    // Tout le plateau tient dans l'image, en large comme en haut.
    const demi = Math.tan((this.camera.fov * Math.PI) / 360);
    this.distance = Math.max(5.6 / (demi * this.camera.aspect) + 3.2, 4.35 / demi);
    this.camera.updateProjectionMatrix();
    this.dessiner(0);
  }

  // ——— La boucle ———

  private lancer() {
    if (this.boucle || !this.visible) return;
    this.avant = performance.now();
    const tic = (t: number) => {
      this.boucle = this.visible ? requestAnimationFrame(tic) : 0;
      const dt = Math.min(60, t - this.avant);
      this.avant = t;
      this.dessiner(dt);
    };
    this.boucle = requestAnimationFrame(tic);
  }

  /** Avance le monde de dt millisecondes et dessine. */
  dessiner(dt: number) {
    this.temps += dt;
    const t = this.temps / 1000;
    for (const a of [...this.anims]) {
      a.t += dt;
      const k = Math.min(1, a.t / a.duree);
      a.f(k);
      if (k >= 1) {
        this.anims.delete(a);
        a.ok();
      }
    }
    const pas = 1 - Math.exp(-dt / 260);
    const f = this.forces;
    for (const k of Object.keys(f) as (keyof typeof f)[])
      f[k] = Math.abs(this.cibles[k] - f[k]) < 0.002 ? this.cibles[k] : mix(f[k], this.cibles[k], pas);
    this.eclairer();
    this.meteo(dt / 1000, t);
    this.vivre(t);
    const pc = 1 - Math.exp(-dt / 420);
    this.regard.lerp(this.vise, pc);
    this.zoom = mix(this.zoom, this.viseZoom, pc);
    this.tour = mix(this.tour, this.viseTour, pc);
    const d = this.distance / this.zoom;
    const angle = 0.72;
    this.camera.position.set(
      this.regard.x + Math.sin(this.tour) * d * Math.cos(angle),
      this.regard.y + d * Math.sin(angle),
      this.regard.z + Math.cos(this.tour) * d * Math.cos(angle),
    );
    this.camera.lookAt(this.regard);
    this.rendu.render(this.scene, this.camera);
    this.o.onImage?.();
  }

  private eclairer() {
    const { nuit, pluie, neige, lampe, toit, porte, boite, fleurs } = this.forces;
    const gris = Math.max(pluie, neige * 0.6);
    const jour = new Color(this.o.soir ? '#ffd9ae' : '#fff1d8').lerp(new Color('#cfd9e2'), gris * 0.8);
    this.soleil.color.copy(jour).lerp(new Color('#7f9be0'), nuit);
    this.soleil.intensity = mix(mix(2.7, 1.5, gris), 0.75, nuit);
    this.ciel.color.set(this.o.soir ? '#f7e9d8' : '#fdf7ec').lerp(new Color('#33456f'), nuit);
    this.ciel.groundColor.set('#a59c78').lerp(new Color('#1b2036'), nuit);
    this.ciel.intensity = mix(1.45, 0.95, nuit);
    this.ambiante.intensity = mix(0.35, 0.22, nuit);
    const { decor } = this;
    const eclat = lampe * mix(0.55, 1, nuit);
    decor.papier.emissiveIntensity = eclat * 0.85;
    decor.papier.opacity = mix(1, 0.42, toit);
    decor.lanterne.emissiveIntensity = eclat * 1.6;
    decor.lumieres[0].intensity = eclat * 9;
    decor.lumieres[1].intensity = eclat * 9;
    const blanc = decor.neige.userData.matiere;
    blanc.opacity = neige * 0.86;
    decor.neige.visible = blanc.visible = neige > 0.01;
    decor.portes.forEach((p, i) => (p.position.x = (i ? 1 : -1) * mix(MAISON.l / 8, (MAISON.l * 3) / 8 - 0.02, porte)));
    decor.couvercle.rotation.x = -2.2 * boite;
    decor.toit.position.y = 1.62 + 1.75 * toit;
    decor.toit.position.z = -0.9 * toit;
    decor.toit.rotation.x = -0.32 * toit;
    decor.fleurs.forEach((g, i) => {
      const tete = g.getObjectByName('tete')!;
      const k = Math.min(1, Math.max(0, fleurs * 1.6 - (i % 5) * 0.12));
      tete.scale.setScalar(mix(0.28, 1.55, k));
      tete.rotation.x = mix(1.1, 0.45, k);
    });
  }

  private meteo(dt: number, t: number) {
    const { pluie, neige, vent, nuit } = this.forces;
    const souffle = vent * 3.2;
    const tomber = (o: Points | LineSegments, v: number, pasDe: number, force: number, derive: (i: number) => number) => {
      o.visible = force > 0.02;
      if (!o.visible) return;
      const p = o.geometry.getAttribute('position') as BufferAttribute;
      const a = p.array as Float32Array;
      const n = pasDe * 3;
      for (let i = 0; i < a.length; i += n) {
        let dy = -v * dt;
        let dx = (souffle * 0.5 + derive(i / n)) * dt;
        if (a[i + 1] + dy < 0) dy += 6.8;
        if (a[i] + dx > 5.2) dx -= 10.4;
        for (let k = 0; k < n; k += 3) {
          a[i + k] += dx;
          a[i + k + 1] += dy;
        }
      }
      p.needsUpdate = true;
    };
    tomber(this.pluie, 9.5, 2, pluie, () => 0);
    (this.pluie.material as LineBasicMaterial).opacity = pluie * 0.62;
    tomber(this.neige, 0.95, 1, neige, (i) => Math.sin(t * 1.3 + i) * 0.35);
    (this.neige.material as PointsMaterial).opacity = neige;
    tomber(this.feuilles, 0.75, 1, vent, (i) => 2.4 + Math.sin(t * 3 + i) * 1.2);
    (this.feuilles.material as PointsMaterial).opacity = vent;
    // Les lucioles, quand la nuit est claire.
    const l = nuit * (1 - pluie) * (1 - neige) * (1 - vent);
    this.lucioles.visible = l > 0.03;
    if (this.lucioles.visible) {
      const p = this.lucioles.geometry.getAttribute('position') as BufferAttribute;
      for (let i = 0; i < p.count; i++)
        p.setXYZ(i, Math.sin(t * 0.23 + i * 2.1) * 4.6, 0.6 + 0.5 * Math.sin(t * 0.7 + i) + (i % 3) * 0.35, Math.cos(t * 0.19 + i * 1.7) * 3.4);
      p.needsUpdate = true;
      (this.lucioles.material as PointsMaterial).opacity = l * (0.65 + 0.35 * Math.sin(t * 2.6));
    }
    if (!this.o.calme) {
      this.decor.feuillage.rotation.z = -0.05 * vent - (0.008 + 0.05 * vent) * Math.sin(t * (1.1 + vent * 3));
      this.decor.feuillage.position.x = 0.1 * vent * Math.sin(t * 4);
    }
    if (pluie > 0.3 && Math.random() < dt * 9 * pluie) {
      const a = Math.random() * 6.28;
      const r = Math.sqrt(Math.random()) * 0.8;
      this.onde(ETANG.x + Math.cos(a) * r * ETANG.rx, ETANG.z + Math.sin(a) * r * ETANG.rz, 0.35);
    }
    for (const o of [...this.ondes]) {
      o.t += dt;
      const k = o.t / 1.5;
      o.m.scale.setScalar(o.m.userData.r * (0.35 + 2.1 * elan(Math.min(1, k))));
      (o.m.material as MeshBasicMaterial).opacity = 0.6 * (1 - k);
      if (k >= 1) {
        this.scene.remove(o.m);
        o.m.geometry.dispose();
        (o.m.material as MeshBasicMaterial).dispose();
        this.ondes.splice(this.ondes.indexOf(o), 1);
      }
    }
  }
  private onde(x: number, z: number, r = 1) {
    if (this.ondes.length > 24) return;
    const m = ronde();
    m.position.x = x;
    m.position.z = z;
    m.userData.r = r;
    this.scene.add(m);
    this.ondes.push({ m, t: 0 });
  }

  /** Respirer, cligner, remuer la queue : personne n'est jamais tout à fait immobile. */
  private vivre(t: number) {
    let i = 0;
    for (const f of this.figs.values()) {
      const g = i++ * 1.7;
      const pose = this.poses.get(f.id);
      const c = this.o.calme ? 0 : 1;
      const r = f.racine.userData;
      if (!r.occupe) {
        const s = pose === 'dort' ? 0.035 * Math.sin(t * 1.5 + g) : 0.014 * Math.sin(t * 2.3 + g);
        f.corps.scale.set(1 - s * c * 0.5, 1 + s * c, 1 - s * c * 0.5);
        if (f.bras.length && NOM.get(f.id)?.genre === 'etre' && pose !== 'dort') {
          f.tete.rotation.z = 0.05 * c * Math.sin(t * 0.8 + g);
          f.tete.rotation.y = 0.16 * c * Math.sin(t * 0.43 + g * 2);
        }
      }
      if (f.queue) f.queue.rotation.y = (pose === 'dort' ? 0.05 : 0.3) * c * Math.sin(t * (pose === 'dort' ? 0.8 : 2.7) + g);
      const cligne = pose !== 'dort' && (t + g * 1.3) % 4.1 < 0.12;
      f.yeux.visible = pose !== 'dort' && !cligne && !r.rit;
      f.clos.visible = !f.yeux.visible;
      if (r.nage) f.racine.position.y = PLACES.ike[1] + 0.05 * c * Math.sin(t * 2.6 + g);
    }
  }

  // ——— Animer ———

  private anim(duree: number, f: (k: number) => void): Promise<void> {
    const d = Math.max(1, this.o.calme ? duree * 0.45 : duree);
    return new Promise((ok, ko) => this.anims.add({ t: 0, duree: d, f, ok, ko }));
  }
  private pause = (ms: number) => this.anim(ms, () => {});

  /** Arrête net tout ce qui se joue. */
  couper() {
    const a = [...this.anims];
    this.anims.clear();
    for (const x of a) x.ko(new Coupe());
  }

  // ——— Poser un monde ———

  /** Les places prises : chacun un pas à côté du voisin. */
  private point(id: Id, l: Lieu, m: Monde): Vector3 {
    const [x, y, z] = PLACES[l];
    const etre = NOM.get(id)?.genre === 'etre';
    // La première place libre ; celui qui était là ne bouge pas.
    const moi = this.rangs.get(id);
    if (moi?.l !== l) {
      const pris = new Set(
        [...this.rangs].filter(([k, r]) => k !== id && r.l === l && m.la[k] === l && (NOM.get(k)?.genre === 'etre') === etre).map(([, r]) => r.n),
      );
      let n = 0;
      while (pris.has(n)) n++;
      this.rangs.set(id, { l, n });
    }
    const n = this.rangs.get(id)!.n;
    const [dx, dz, h] = (etre ? (AUTOUR[l] ?? PAS_ETRE) : (CHOSES[l] ?? PAS_CHOSE))[
      n % (etre ? (AUTOUR[l] ?? PAS_ETRE) : (CHOSES[l] ?? PAS_CHOSE)).length
    ];
    return new Vector3(x + dx, h ?? y, z + dz);
  }

  private figure(id: Id): Figurine | null {
    let f = this.figs.get(id) ?? null;
    if (!f) {
      f = fabriquer(id, this.o.renard);
      if (!f) return null;
      if (NOM.get(id)?.genre === 'etre') f.racine.add(socle(0.36));
      this.figs.set(id, f);
    }
    return f;
  }

  /** Remet tout en place d'un coup. `secret` : ce qui est caché le reste (はず). */
  poser(m: Monde, secret = false) {
    this.couper();
    this.monde = structuredClone(m);
    this.secret = secret;
    for (const f of this.figs.values()) f.racine.removeFromParent();
    this.poses.clear();
    this.rangs.clear();
    for (const id of Object.keys(m.la) as Id[]) {
      const f = this.figure(id);
      if (!f) continue;
      f.racine.userData = {};
      f.racine.rotation.set(0, this.face(id, m), 0);
      f.racine.scale.setScalar(this.taille(id));
      f.corps.position.set(0, 0, 0);
      f.corps.rotation.set(0, 0, 0);
      f.corps.scale.setScalar(1);
      f.tete.rotation.set(0, 0, 0);
      f.bras.forEach((b, i) => b.rotation.set(0, 0, (i ? 1 : -1) * (id === 'tori' ? 0.25 : 0.5)));
      this.attacher(id, m);
      if (m.dort.includes(id)) this.coucher(f, 1);
      if (lieuDe(m, id) === 'ike' && typeof m.la[id] === 'string') f.racine.userData.nage = true;
    }
    this.ouvrirParapluie(m.abri);
    this.regler(m);
    this.viser(null);
  }
  private taille = (id: Id) => (NOM.get(id)?.genre === 'etre' ? (id === 'tori' ? 0.95 : 0.98) : 1.02);
  private face(id: Id, m: Monde) {
    const l = lieuDe(m, id);
    if (!l) return 0;
    // Tout le monde regarde un peu vers le milieu, et surtout vers nous.
    return Math.max(-0.6, Math.min(0.6, -PLACES[l][0] * 0.14));
  }
  private attacher(id: Id, m: Monde) {
    const f = this.figs.get(id)!;
    const p = m.la[id];
    if (p && typeof p === 'object') {
      const h = this.figs.get(p.tenu) ?? this.figure(p.tenu);
      if (!h) return;
      h.mains.add(f.racine);
      f.racine.position.set(id === 'kasa' ? 0.3 : 0, id === 'kasa' ? -0.25 : -0.12, id === 'kasa' ? -0.2 : 0.02);
      f.racine.rotation.set(id === 'kasa' ? -0.5 : 0, 0, id === 'kasa' ? -0.12 : 0);
      f.racine.scale.setScalar(id === 'kasa' ? 1.25 : 0.78);
      this.tenir(h, true);
    } else if (p) {
      this.scene.add(f.racine);
      f.racine.position.copy(this.point(id, p, m));
    }
  }
  private tenir(h: Figurine, oui: boolean) {
    h.bras.forEach((b, i) => {
      const s = i ? 1 : -1;
      if (h.id === 'tori') return;
      b.rotation.set(oui ? -1.15 : 0, 0, s * (oui ? -0.12 : 0.5));
    });
  }
  private ouvrirParapluie(qui: Id | null) {
    const k = this.figs.get('kasa');
    if (!k) return;
    k.racine.getObjectByName('ouvert')!.visible = !!qui;
    k.racine.getObjectByName('ferme')!.visible = !qui;
  }
  /** Le toit se lève quand il y a quelqu'un dessous, sauf quand c'est justement la question. */
  private regler(m: Monde) {
    const dedans = !this.secret && (Object.keys(m.la) as Id[]).some((id) => lieuDe(m, id) === 'ie' && NOM.get(id)?.genre === 'etre');
    this.cibles = {
      pluie: +m.pluie,
      neige: +m.neige,
      vent: +m.vent,
      nuit: +m.nuit,
      fleurs: +m.fleurs,
      porte: +m.porte,
      boite: +m.boite,
      lampe: +m.lampe,
      toit: +dedans,
    };
    if (this.temps < 50) Object.assign(this.forces, this.cibles);
    // Derrière un toit fermé, on ne laisse pas voir qui est là.
    for (const id of Object.keys(m.la) as Id[]) {
      const f = this.figs.get(id);
      const l = lieuDe(m, id);
      if (f && typeof m.la[id] === 'string') f.racine.visible = !(this.secret && (l === 'ie' || l === 'hako'));
    }
  }
  private viser(p: Vector3 | null, zoom = 1.08) {
    if (this.o.calme) return;
    this.vise.set(0, 0.55, 0.15);
    this.viseZoom = 1;
    if (p) {
      this.vise.lerp(new Vector3(p.x, 0.6, p.z), 0.18);
      this.viseZoom = zoom;
    }
  }
  /** Fait tourner doucement le plateau, au doigt. */
  tourner(angle: number) {
    this.viseTour = Math.max(-0.7, Math.min(0.7, angle));
  }

  // ——— Jouer ———

  /** Joue la suite d'évènements. Rend faux si on l'a coupée avant la fin. */
  async jouer(evs: Ev[], onEv?: (e: Ev) => void | Promise<void>): Promise<boolean> {
    try {
      this.secret = false;
      for (const e of evs) {
        const p = onEv?.(e);
        await this.unEv(e);
        if (p) await p;
      }
      await this.pause(350);
      this.viser(null);
      return true;
    } catch (x) {
      if (x instanceof Coupe) return false;
      throw x;
    }
  }

  private pos(id: Id): Vector3 {
    return this.figs.get(id)?.racine.getWorldPosition(new Vector3()) ?? new Vector3();
  }
  private async tournerVers(f: Figurine, p: Vector3, duree = 160) {
    const d = p.clone().sub(f.racine.position);
    if (Math.hypot(d.x, d.z) < 0.05) return;
    await this.virer(f, Math.atan2(d.x, d.z), duree);
  }
  private virer(f: Figurine, vers: number, duree = 160) {
    const a = f.racine.rotation.y;
    let e = vers - a;
    e = Math.atan2(Math.sin(e), Math.cos(e));
    return this.anim(duree, (k) => (f.racine.rotation.y = a + e * doux(k)));
  }

  /** Le trajet : par la porte, par le pont, en évitant l'eau et les murs. */
  private chemin(de: Lieu | null, vers: Lieu, a: Vector3, b: Vector3): Vector3[] {
    const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
    const porteDehors = v(MAISON.x, 0, -0.62);
    const porteDedans = v(MAISON.x, 0.24, MAISON.z + MAISON.p / 2 - 0.15);
    const pts: Vector3[] = [];
    if (de === 'ie') pts.push(porteDedans, porteDehors);
    if (de === 'hashi') pts.push(b.x > 2 && b.z < 0.5 ? v(4.55, 0.05, 0.95) : v(0.45, 0.05, 0.95));
    if (de === 'ike') pts.push(v(0.55, 0, 2.2));
    const fin: Vector3[] = [];
    if (vers === 'ie') fin.push(porteDehors, porteDedans);
    if (vers === 'hashi') fin.push(a.x > 2 && a.z < 0.6 ? v(4.55, 0.05, 0.95) : v(0.5, 0.05, 0.95));
    if (vers === 'ki-haut') fin.push(v(2.35, 0, -1.3));
    if (vers === 'toit') fin.push(v(-0.75, 0, -1.4));
    if (vers === 'ike') fin.push(v(0.6, 0, 2.1));
    const p1 = pts[pts.length - 1] ?? a;
    const p2 = fin[0] ?? b;
    const mouille = (k: number) => {
      const x = mix(p1.x, p2.x, k);
      const z = mix(p1.z, p2.z, k);
      return (
        ((x - ETANG.x) / (ETANG.rx + 0.15)) ** 2 + ((z - ETANG.z) / (ETANG.rz + 0.15)) ** 2 < 1 || (x > -4.6 && x < -0.95 && z < -1.0 && z > -3.7)
      );
    };
    if ([0.2, 0.35, 0.5, 0.65, 0.8].some(mouille)) pts.push(v(-0.1, 0, 0.1));
    return [...pts, ...fin, b];
  }

  private async marcher(f: Figurine, but: Vector3, vite: boolean, saute = false) {
    const de = f.racine.position.clone();
    const dist = Math.hypot(but.x - de.x, but.z - de.z);
    const haut = Math.abs(but.y - de.y);
    if (dist < 0.02 && haut < 0.02) return;
    const d = but.clone().sub(de);
    const a0 = f.racine.rotation.y;
    let da = dist > 0.05 ? Math.atan2(d.x, d.z) - a0 : 0;
    da = Math.atan2(Math.sin(da), Math.cos(da));
    const vitesse = vite ? 6.6 : 3.5;
    const duree = saute ? 430 + haut * 130 : Math.max(160, (dist / vitesse) * 1000);
    const bonds = Math.max(1, Math.round(dist / (vite ? 0.95 : 0.55)));
    const arc = saute ? 0.55 + haut * 0.3 : vite ? 0.2 : 0.13;
    await this.anim(duree, (k) => {
      f.racine.rotation.y = a0 + da * Math.min(1, k * (duree / 170));
      f.racine.position.lerpVectors(de, but, k);
      const ph = saute ? k : (k * bonds) % 1;
      const s = Math.sin(Math.PI * ph);
      f.corps.position.y = this.o.calme ? 0 : arc * s;
      const e2 = saute ? 0.12 : 0.09;
      f.corps.scale.set(1 - e2 * (s - 0.5), 1 + e2 * 1.4 * (s - 0.5), 1 - e2 * (s - 0.5));
      f.corps.rotation.x = vite ? 0.22 : 0.07;
      f.corps.rotation.z = saute ? 0 : 0.075 * Math.sin(k * bonds * Math.PI);
      f.pieds.forEach((p, i) => (p.position.z = 0.07 + 0.1 * Math.sin(k * bonds * Math.PI + i * Math.PI)));
    });
    f.corps.position.y = 0;
    f.corps.rotation.set(0, 0, 0);
  }
  private async voler(f: Figurine, but: Vector3) {
    const de = f.racine.position.clone();
    const d = but.clone().sub(de);
    f.racine.rotation.y = Math.atan2(d.x, d.z);
    const dist = d.length();
    const h = 0.9 + dist * 0.12;
    await this.anim(Math.max(600, dist * 210), (k) => {
      f.racine.position.lerpVectors(de, but, doux(k));
      f.racine.position.y += Math.sin(Math.PI * k) * h;
      f.corps.rotation.x = 0.35 * Math.sin(Math.PI * k);
      f.bras.forEach((b, i) => (b.rotation.z = (i ? 1 : -1) * (0.9 + 0.9 * Math.sin(k * 44))));
    });
    f.corps.rotation.x = 0;
    f.bras.forEach((b, i) => (b.rotation.z = (i ? 1 : -1) * 0.25));
  }
  /** Un petit bond de joie, ou de surprise. */
  private bond(f: Figurine, h = 0.3, n = 1, duree = 300) {
    return this.anim(duree * n, (k) => {
      const s = Math.abs(Math.sin(Math.PI * k * n));
      f.corps.position.y = h * s;
      f.corps.scale.set(1 - 0.08 * (s - 0.4), 1 + 0.12 * (s - 0.4), 1 - 0.08 * (s - 0.4));
    }).then(() => {
      f.corps.position.y = 0;
      f.corps.scale.setScalar(1);
    });
  }
  private coucher(f: Figurine, k: number) {
    this.poses.set(f.id, k > 0.5 ? 'dort' : null);
    f.corps.rotation.x = -0.12 * k;
    f.corps.rotation.z = 1.25 * k;
    f.corps.position.y = 0.3 * k;
    f.corps.position.x = 0.35 * k;
  }
  /** Lancer un objet d'un point à l'autre, en cloche. */
  private async jeter(o: Figurine, but: Vector3, h: number, duree: number, echelle: number) {
    const de = o.racine.getWorldPosition(new Vector3());
    const e0 = o.racine.getWorldScale(new Vector3()).x;
    this.scene.add(o.racine);
    o.racine.rotation.set(0, 0, 0);
    await this.anim(duree, (k) => {
      o.racine.position.lerpVectors(de, but, k);
      o.racine.position.y += Math.sin(Math.PI * k) * h;
      o.racine.scale.setScalar(mix(e0, echelle, k));
      o.corps.rotation.y = k * Math.PI * 2;
    });
    o.corps.rotation.y = 0;
  }
  private signe(sur: Id, texte: string) {
    this.o.onSigne?.({ sur, texte });
  }
  private occuper(f: Figurine, oui: boolean) {
    f.racine.userData.occupe = oui;
  }

  private async unEv(e: Ev): Promise<void> {
    const m = this.monde!;
    if (e.t === 'regle') return this.pause(500);
    if (e.t === 'epreuve') return this.pause(450);
    if (e.t === 'ciel') {
      m[e.quoi] = e.oui;
      this.viser(null);
      this.regler(m);
      return this.pause(e.quoi === 'fleurs' ? 1100 : 1300);
    }
    if (e.t === 'porte' || e.t === 'boite' || e.t === 'lampe') {
      const qui = e.qui && this.figs.get(e.qui);
      if (qui) {
        this.occuper(qui, true);
        await this.tournerVers(qui, e.t === 'boite' ? new Vector3(...PLACES.hako) : new Vector3(MAISON.x, 0, MAISON.z));
        await this.anim(240, (k) => qui.bras.forEach((b) => (b.rotation.x = -1.7 * Math.sin(Math.PI * k))));
        this.occuper(qui, false);
      } else this.viser(new Vector3(...PLACES[e.t === 'boite' ? 'hako' : 'ie']));
      m[e.t] = e.oui;
      this.regler(m);
      return this.pause(700);
    }
    if (e.t === 'abri') {
      m.abri = e.qui;
      this.ouvrirParapluie(e.qui);
      const k = this.figs.get('kasa');
      if (k) await this.anim(320, (x) => k.racine.getObjectByName('ouvert')!.scale.set(ressort(x), 1, ressort(x)));
      return this.pause(400);
    }
    const f = this.figs.get(e.qui);
    if (!f) return;
    this.occuper(f, true);
    this.poses.set(f.id, this.poses.get(f.id) === 'dort' ? 'dort' : null);
    switch (e.t) {
      case 'va': {
        const de = lieuDe(m, e.qui);
        if (typeof m.la[e.qui] === 'object') this.scene.attach(f.racine);
        f.racine.userData.nage = false;
        if (this.poses.get(f.id) === 'dort') this.coucher(f, 0);
        m.la[e.qui] = e.vers;
        f.racine.visible = true;
        const but = this.point(e.qui, e.vers, m);
        this.viser(but);
        if (e.vers === 'ie') this.regler(m);
        if (e.allure === 'vole') {
          if (e.vers === 'ie' || de === 'ie') for (const p of this.chemin(de, e.vers, f.racine.position, but)) await this.marcher(f, p, true);
          else await this.voler(f, but);
        } else {
          const pts = this.chemin(de, e.vers, f.racine.position.clone(), but);
          for (let i = 0; i < pts.length; i++) {
            const p = pts[i];
            const dernier = i === pts.length - 1;
            const saute =
              (dernier && ['ike', 'iwa', 'hako', 'hako-haut', 'ki-haut', 'toit'].includes(e.vers)) ||
              (i === 0 && !!de && ['ike', 'iwa', 'hako', 'hako-haut', 'ki-haut', 'toit'].includes(de));
            await this.marcher(f, p, e.allure === 'court', saute);
          }
        }
        if (e.vers === 'ike') {
          this.onde(but.x, but.z, 1.3);
          this.onde(but.x, but.z, 0.8);
          f.racine.userData.nage = true;
        }
        this.regler(m);
        await this.virer(f, this.face(e.qui, m), 180);
        break;
      }
      case 'prend': {
        const o = this.figs.get(e.quoi);
        if (!o) break;
        await this.tournerVers(f, this.pos(e.quoi), 140);
        o.racine.visible = true;
        m.la[e.quoi] = { tenu: e.qui };
        const main = f.mains.getWorldPosition(new Vector3());
        await this.jeter(o, main, 0.45, 330, 0.78);
        this.attacher(e.quoi, m);
        await this.virer(f, this.face(e.qui, m), 140);
        break;
      }
      case 'donne': {
        const o = this.figs.get(e.quoi);
        const a = this.figs.get(e.a);
        if (!o || !a) break;
        await this.tournerVers(f, a.racine.position, 160);
        await this.tournerVers(a, f.racine.position, 120);
        await this.jeter(o, a.mains.getWorldPosition(new Vector3()), 0.6, 480, 0.78);
        this.tenir(f, false);
        m.la[e.quoi] = { tenu: e.a };
        this.attacher(e.quoi, m);
        this.signe(e.a, '♡');
        await this.bond(a, 0.26, 2, 240);
        await this.virer(a, this.face(e.a, m), 140);
        break;
      }
      case 'pose':
      case 'lance': {
        const o = this.figs.get(e.quoi);
        if (!o) break;
        m.la[e.quoi] = e.ou;
        const but = this.point(e.quoi, e.ou, m);
        await this.tournerVers(f, but, 150);
        const main = o.racine.getWorldPosition(new Vector3());
        const loin = main.distanceTo(but);
        if (e.t === 'lance') this.viser(but);
        await this.jeter(o, but, e.t === 'lance' ? 1.5 : 0.35 + loin * 0.14, e.t === 'lance' ? 760 : 380 + loin * 70, this.taille(e.quoi));
        this.tenir(f, false);
        if (e.ou === 'ike') this.onde(but.x, but.z, 1.1);
        this.attacher(e.quoi, m);
        await this.virer(f, this.face(e.qui, m), 140);
        break;
      }
      case 'mange': {
        const o = this.figs.get(e.quoi);
        if (!o) break;
        const bete = NOM.get(e.quoi)?.genre === 'etre' || NOM.get(e.qui)?.genre !== 'etre';
        const t0 = f.racine.scale.x;
        if (bete) {
          // Le monde à l'envers : celui qui mange grandit d'un coup.
          this.signe(e.quoi, '！？');
          const o0 = o.racine.scale.x;
          await this.anim(620, (k) => {
            const g = mix(1, 2.5, ressort(k));
            f.racine.scale.setScalar(t0 * g);
            // La proie, elle, garde sa taille.
            o.racine.scale.setScalar(o0 / g);
          });
          await this.pause(260);
        }
        const oy = o.racine.position.clone();
        const s0 = o.racine.scale.x;
        const bouche = new Vector3(0, bete ? 0.1 : 0.27, bete ? -0.12 : -0.02);
        for (let i = 1; i <= 3; i++) {
          await this.anim(bete ? 210 : 250, (k) => {
            o.racine.position.lerpVectors(oy, bouche, Math.min(1, (i - 1 + k) / 1.6));
            o.racine.scale.setScalar(Math.max(0.001, s0 * (1 - (i - 1 + k) / 3)));
            f.tete.rotation.x = 0.16 * Math.sin(Math.PI * k);
            f.corps.scale.y = 1 + 0.06 * Math.sin(Math.PI * k);
          });
        }
        o.racine.removeFromParent();
        delete m.la[e.quoi];
        this.tenir(f, false);
        this.signe(e.qui, bete ? 'げっぷ' : 'もぐもぐ');
        if (bete) {
          await this.pause(500);
          await this.anim(420, (k) => f.racine.scale.setScalar(t0 * mix(2.5, 1.25, doux(k))));
        } else await this.bond(f, 0.16, 2, 220);
        break;
      }
      case 'geste':
        await this.geste(f, e.g, e.sur);
    }
    this.occuper(f, false);
  }

  private async geste(f: Figurine, g: Extract<Ev, { t: 'geste' }>['g'], sur?: Id) {
    const m = this.monde!;
    this.viser(this.pos(f.id), 1.12);
    const cote = (i: number) => (i ? 1 : -1);
    switch (g) {
      case 'danse': {
        this.signe(f.id, '♪');
        const a = f.racine.rotation.y;
        await this.anim(2100, (k) => {
          const b = k * 8 * Math.PI;
          f.corps.position.y = 0.16 * Math.abs(Math.sin(b / 2));
          f.corps.rotation.z = 0.2 * Math.sin(b / 2);
          f.racine.rotation.y = a + (k > 0.5 ? Math.PI * 2 * doux((k - 0.5) * 2) : 0);
          f.bras.forEach((x, i) => (x.rotation.z = cote(i) * (1.75 + 0.55 * Math.sin(b / 2 + i * Math.PI))));
        });
        this.signe(f.id, '♫');
        f.racine.rotation.y = a;
        break;
      }
      case 'chante':
        this.signe(f.id, '♪');
        await this.anim(1900, (k) => {
          f.tete.rotation.x = -0.3 * Math.sin(Math.PI * k);
          f.corps.rotation.z = 0.1 * Math.sin(k * 6 * Math.PI);
          f.bras.forEach((x, i) => (x.rotation.z = cote(i) * (0.5 + 0.8 * Math.sin(Math.PI * k))));
          if (k > 0.5 && !f.racine.userData.note) {
            f.racine.userData.note = true;
            this.signe(f.id, '♫');
          }
        });
        f.racine.userData.note = false;
        break;
      case 'rit':
        f.racine.userData.rit = true;
        this.signe(f.id, 'あはは');
        await this.anim(1500, (k) => {
          const s = Math.abs(Math.sin(k * 7 * Math.PI));
          f.corps.position.y = 0.05 * s;
          f.corps.scale.set(1 + 0.05 * s, 1 - 0.06 * s, 1 + 0.05 * s);
          f.tete.rotation.x = -0.18;
        });
        f.racine.userData.rit = false;
        break;
      case 'attend':
        this.signe(f.id, '…');
        await this.anim(1500, (k) => (f.tete.rotation.y = 0.55 * Math.sin(k * 2 * Math.PI)));
        break;
      case 'joue':
        this.signe(f.id, f.racine.userData.nage ? 'ぱしゃぱしゃ' : '♪');
        await this.anim(1700, (k) => {
          f.corps.rotation.z = 0.24 * Math.sin(k * 6 * Math.PI);
          f.corps.position.y = 0.08 * Math.abs(Math.sin(k * 6 * Math.PI));
          f.bras.forEach((x, i) => (x.rotation.z = cote(i) * (1.2 + 0.7 * Math.sin(k * 10 * Math.PI + i * 3))));
        });
        if (f.racine.userData.nage) this.onde(f.racine.position.x, f.racine.position.z, 1.4);
        break;
      case 'assis':
        this.poses.set(f.id, 'assis');
        await this.anim(420, (k) => {
          f.corps.position.y = -0.1 * doux(k) + 0.16 * Math.sin(Math.PI * k);
          f.pieds.forEach((p, i) => p.position.set(cote(i) * mix(0.16, 0.2, k), mix(0.08, 0.15, k), mix(0.09, 0.27, k)));
        });
        await this.pause(600);
        return;
      case 'dort':
        await this.anim(620, (k) => this.coucher(f, doux(k)));
        this.signe(f.id, 'ｚｚｚ');
        await this.pause(700);
        return;
      case 'reveille':
        await this.anim(300, (k) => this.coucher(f, 1 - k));
        this.signe(f.id, '！');
        await this.bond(f, 0.3, 1, 340);
        break;
      case 'appelle':
        if (sur) await this.tournerVers(f, this.pos(sur), 150);
        this.signe(f.id, 'おーい');
        await this.anim(900, (k) => f.bras.forEach((x, i) => (x.rotation.z = cote(i) * (i ? 2.4 + 0.4 * Math.sin(k * 6 * Math.PI) : 0.5))));
        break;
      case 'cache':
        await this.anim(420, (k) => (f.corps.position.y = (lieuDe(m, f.id) === 'hako' ? -0.62 : -0.2) * doux(k)));
        await this.pause(500);
        await this.anim(360, (k) => (f.corps.position.y = (lieuDe(m, f.id) === 'hako' ? -0.62 : -0.2) * (1 - 0.45 * doux(k))));
        return;
      case 'envole':
        await this.bond(f, 0.7, 2, 420);
        break;
      case 'non':
        this.signe(f.id, 'だめ？');
        await this.anim(900, (k) => (f.tete.rotation.y = 0.5 * Math.sin(k * 4 * Math.PI) * (1 - k)));
        break;
    }
    f.corps.position.set(0, 0, 0);
    f.corps.rotation.set(0, 0, 0);
    f.corps.scale.setScalar(1);
    f.tete.rotation.set(0, 0, 0);
    const porte = Object.values(m.la).some((p) => typeof p === 'object' && p.tenu === f.id);
    this.tenir(f, porte);
  }

  // ——— Ce que l'écran demande ———

  /** Où se trouve la tête de quelqu'un, en pixels dans la toile. */
  ancre(id: Id | null): { x: number; y: number } | null {
    const l = this.toile.clientWidth;
    const h = this.toile.clientHeight;
    const f = id && this.figs.get(id);
    const v = f && f.racine.parent && f.racine.visible ? f.racine.getWorldPosition(new Vector3()) : new Vector3(-0.3, 1.4, 0.3);
    if (f) v.y += f.haut * f.racine.getWorldScale(new Vector3()).y;
    v.project(this.camera);
    return { x: ((v.x + 1) / 2) * l, y: ((1 - v.y) / 2) * h };
  }
  /** Qui est sous le doigt ? */
  toucher(x: number, y: number): Id | null {
    const r = new Raycaster();
    r.setFromCamera(new Vector2((x / this.toile.clientWidth) * 2 - 1, 1 - (y / this.toile.clientHeight) * 2), this.camera);
    let meilleur: Id | null = null;
    let d = Infinity;
    for (const f of this.figs.values()) {
      if (!f.racine.parent || !f.racine.visible) continue;
      const c = f.racine.getWorldPosition(new Vector3());
      c.y += f.haut / 2;
      const q = r.ray.distanceToPoint(c);
      if (q < Math.max(0.4, f.haut * 0.5) && q < d) {
        d = q;
        meilleur = f.id;
      }
    }
    return meilleur;
  }
  /** Il sursaute quand on le touche. */
  sursaut(id: Id) {
    const f = this.figs.get(id);
    if (f && !f.racine.userData.occupe && this.poses.get(id) !== 'dort') void this.bond(f, 0.22).catch(() => {});
  }
  photo(large = 480): string {
    this.dessiner(0);
    const c = document.createElement('canvas');
    c.width = large;
    c.height = Math.round((large * this.toile.height) / this.toile.width);
    c.getContext('2d')!.drawImage(this.toile, 0, 0, c.width, c.height);
    return c.toDataURL('image/webp', 0.8);
  }
  /** Pour les captures : arrête l'horloge, on avance alors à la main avec dessiner(ms). */
  figer() {
    cancelAnimationFrame(this.boucle);
    this.boucle = 0;
    this.visible = false;
    this.vue.disconnect();
  }
  detruire() {
    this.couper();
    this.figer();
    this.obs.disconnect();
    for (const f of this.figs.values()) liberer(f.racine);
    liberer(this.scene);
    viderMatieres();
    this.rendu.dispose();
  }
}
