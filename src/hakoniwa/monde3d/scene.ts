// 箱庭 La scène : elle pose un monde, puis joue ce qui arrive, geste après geste. Elle ne sait rien
// du japonais : elle reçoit des évènements (monde.ts) et dit où placer les bulles.

import {
  AmbientLight,
  Color,
  DirectionalLight,
  HemisphereLight,
  PCFShadowMap,
  PerspectiveCamera,
  Raycaster,
  Scene,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import type { Bruit } from '../bruits';
import { NOM, type Id, type Lieu } from '../lexique';
import { lieuDe, type Ev, type Monde } from '../monde';
import type { Pousse } from '../pousses';
import { ABRITE, AUTOUR, chemin, CHOSES, PAS_CHOSE, PAS_ETRE, PIED, PORTE_DEHORS, SAUT, surLEau } from './chemins';
import { Ciel } from './ciel';
import { fabriquer, socle, type Figurine, type Humeur, type Pelage } from './creatures';
import { construire, MAISON, PLACES, SOURCE, type Decor } from './decor';
import { AIR, liberer, viderMatieres } from './matiere';
import { asseoir, coucher, neuve, remettre, tenir, vivre, type Vie } from './vie';

/** Le rembobinage coupe tout ce qui bouge : les animations en cours s'arrêtent par cette erreur. */
class Coupe extends Error {}

const doux = (k: number) => k * k * (3 - 2 * k);
const elan = (k: number) => 1 - (1 - k) ** 3;
const ressort = (k: number) => 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2;
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const tourDe = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const cote = (i: number) => (i ? 1 : -1);

/** Ce que la scène demande d'afficher par-dessus : notes de musique, zzz… `fort` : il le crie. */
export type Signe = { sur: Id; texte: string; fort?: boolean };

/** Comment chacun se déplace : pas par seconde, hauteur du bond, longueur d'une foulée. */
const ALLURES: Partial<Record<Id, { v: number; saut: number; pas: number; roule: number }>> = {
  kitsune: { v: 3.4, saut: 0.1, pas: 0.55, roule: 0.06 },
  neko: { v: 3.5, saut: 0.07, pas: 0.5, roule: 0.04 },
  inu: { v: 3.9, saut: 0.13, pas: 0.6, roule: 0.07 },
  tanuki: { v: 2.9, saut: 0.07, pas: 0.46, roule: 0.15 },
  tori: { v: 2.8, saut: 0.16, pas: 0.36, roule: 0.03 },
  usagi: { v: 3.6, saut: 0.36, pas: 0.85, roule: 0 },
  kame: { v: 1.9, saut: 0.03, pas: 0.36, roule: 0.11 },
};
const PAR_DEFAUT = { v: 3.2, saut: 0.2, pas: 0.6, roule: 0.08 };
const MIETTES: Partial<Record<Id, string>> = { sakana: '#e8866b', ringo: '#fbf0cf', onigiri: '#ffffff', boru: '#d9533f', ocha: '#9fc27a' };

interface Options {
  soir: boolean;
  renard: Pelage;
  /** Moins de mouvement : tout va vite et rien ne se balance. */
  calme?: boolean;
  date?: Date;
  /** Ce qui a déjà poussé dans son jardin. */
  pousses?: ReadonlySet<Pousse>;
  onSigne?: (s: Signe) => void;
  onBruit?: (b: Bruit, force?: number) => void;
  /** La nuit et le gris du ciel, de 0 à 1, pour teinter la page derrière. */
  onCiel?: (nuit: number, gris: number) => void;
  /** Appelé à chaque image, pour que les bulles suivent. */
  onImage?: () => void;
}

const teintes = (soir: boolean) => ({
  jour: new Color(soir ? '#ffd9ae' : '#fff1d8'),
  gris: new Color('#cfd9e2'),
  lune: new Color('#7f9be0'),
  haut: new Color(soir ? '#f7e9d8' : '#fdf7ec'),
  hautNuit: new Color('#33456f'),
  bas: new Color('#a59c78'),
  basNuit: new Color('#1b2036'),
  eau: new Color('#dcecea'),
  eauNuit: new Color('#2a3c6b'),
  eauGris: new Color('#aebcc4'),
});

export class Jardin {
  private rendu: WebGLRenderer;
  private scene = new Scene();
  private camera = new PerspectiveCamera(22, 1, 1, 60);
  private decor: Decor;
  private figs = new Map<Id, Figurine>();
  private vies = new Map<Id, Vie>();
  /** Les vraies figures de ceux qui se sont transformés. */
  private vraies = new Map<Id, Figurine>();
  private monde: Monde | null = null;
  private secret = false;
  private soleil = new DirectionalLight('#fff3dc', 2.6);
  private dome = new HemisphereLight('#fdf6ea', '#a8a07c', 1.5);
  private ambiante = new AmbientLight('#ffffff', 0.35);
  private ciel: Ciel;
  private rangs = new Map<Id, { l: Lieu; n: number }>();
  private anims = new Set<{ t: number; duree: number; f: (k: number) => void; ok: () => void; ko: (e: Error) => void }>();
  private boucle = 0;
  private avant = 0;
  private temps = 0;
  private visible = true;
  private forces = { pluie: 0, neige: 0, vent: 0, nuit: 0, fleurs: 0, porte: 1, boite: 1, lampe: 0, toit: 0, lune: 0, etoiles: 0, arc: 0 };
  private cibles = { ...this.forces };
  /** La neige tombe vite mais s'installe, et fond, lentement. */
  private blanc = 0;
  private mouille = 0;
  private regard = new Vector3(0, 0.55, 0.15);
  private vise = new Vector3(0, 0.55, 0.15);
  private zoom = 1;
  private viseZoom = 1;
  private distance = 20;
  private tour = 0;
  private viseTour = 0;
  /** Pour regarder le ciel, la caméra descend toute seule. */
  private plonge = 0;
  private paire = false;
  private visePlonge = 0;
  private leve = 0;
  private viseLeve = 0;
  private loupe = 1;
  private viseLoupe = 1;
  private secousse = 0;
  private attention: Vector3 | null = null;
  /** Celui que les autres suivent des yeux pendant qu'il marche. */
  private suivi: Id | null = null;
  private teintes: ReturnType<typeof teintes>;
  private dernierCiel = [-1, -1];
  private battement = 0;
  private lent = { somme: 0, n: 0, cran: 0 };
  private obs: ResizeObserver;
  private vue: IntersectionObserver;

  constructor(
    private toile: HTMLCanvasElement,
    private o: Options,
  ) {
    this.teintes = teintes(o.soir);
    this.rendu = new WebGLRenderer({ canvas: toile, antialias: true, alpha: true, powerPreference: 'low-power' });
    this.rendu.outputColorSpace = SRGBColorSpace;
    this.rendu.shadowMap.enabled = true;
    this.rendu.shadowMap.type = PCFShadowMap;
    this.decor = construire({ soir: o.soir, date: o.date ?? new Date(), pousses: o.pousses ?? new Set() });
    this.ciel = new Ciel(
      {
        soir: o.soir,
        petales: this.decor.petales,
        calme: !!o.calme,
        halos: this.decor.halos,
        cascade: this.decor.tout.userData.cascade as Vector3 | undefined,
        source: SOURCE,
      },
      (x, z) => surLEau(x, z),
    );
    this.scene.add(this.decor.tout, this.ciel.tout, this.dome, this.ambiante, this.soleil, this.soleil.target);
    this.soleil.position.set(-6, 12, 7);
    this.soleil.castShadow = true;
    const s = this.soleil.shadow;
    s.mapSize.set(1536, 1536);
    s.radius = 3.5;
    s.bias = -0.0006;
    s.normalBias = 0.03;
    Object.assign(s.camera, { left: -7.5, right: 7.5, top: 7, bottom: -7, near: 2, far: 28 });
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

  // ——— Le cadre ———

  private cadrer() {
    const p = this.toile.parentElement ?? this.toile;
    const l = Math.max(1, p.clientWidth);
    const h = Math.max(1, p.clientHeight);
    const net = Math.min([2, 1.5, 1.15][this.lent.cran], devicePixelRatio || 1);
    this.rendu.setPixelRatio(net);
    this.rendu.setSize(l, h, false);
    this.camera.aspect = l / h;
    // Le plateau un peu bas dans l'image : le ciel, les bulles et les nuages ont besoin de place.
    this.camera.setViewOffset(l, h, 0, -h * 0.055, l, h);
    // Tout le plateau tient dans l'image, en large comme en haut.
    const demi = Math.tan((this.camera.fov * Math.PI) / 360);
    this.distance = Math.max(5.6 / (demi * this.camera.aspect) + 3.2, 4.35 / demi);
    this.ciel.cadrer(h * net, demi);
    this.camera.updateProjectionMatrix();
    this.dessiner(0);
  }

  // ——— La boucle ———

  private lancer() {
    if (this.boucle || !this.visible) return;
    this.avant = performance.now();
    const tic = (t: number) => {
      this.boucle = this.visible ? requestAnimationFrame(tic) : 0;
      const ecart = t - this.avant;
      // Au dernier cran, trente images régulières valent mieux que quarante qui sautent.
      if (this.lent.cran >= 2 && ecart < 24) return;
      const dt = Math.min(60, ecart);
      this.mesurer(ecart);
      this.avant = t;
      this.dessiner(dt);
    };
    this.boucle = requestAnimationFrame(tic);
  }
  /** Un téléphone qui peine reçoit moins de points par pouce, puis des ombres un peu moins fines. */
  private mesurer(ms: number) {
    if (ms > 250 || this.lent.cran >= 2) return;
    this.lent.somme += ms;
    if (++this.lent.n < 50) return;
    const moyenne = this.lent.somme / this.lent.n;
    this.lent.somme = this.lent.n = 0;
    if (moyenne < 24) return;
    this.lent.cran++;
    this.rendu.shadowMap.autoUpdate = false;
    if (this.lent.cran === 2) {
      this.soleil.shadow.mapSize.set(1024, 1024);
      this.soleil.shadow.map?.dispose();
      this.soleil.shadow.map = null;
    }
    this.cadrer();
  }

  /** Avance le monde de dt millisecondes et dessine. */
  dessiner(dt: number) {
    this.temps += dt;
    const t = this.temps / 1000;
    const s = dt / 1000;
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
    const lentement = 1 - Math.exp(-dt / 900);
    const f = this.forces;
    for (const k of Object.keys(f) as (keyof typeof f)[]) {
      const v = k === 'lune' || k === 'arc' || k === 'etoiles' ? lentement : pas;
      f[k] = Math.abs(this.cibles[k] - f[k]) < 0.002 ? this.cibles[k] : mix(f[k], this.cibles[k], v);
    }
    this.blanc = mix(this.blanc, this.cibles.neige, 1 - Math.exp(-dt / 1100));
    this.mouille = mix(this.mouille, this.cibles.pluie, 1 - Math.exp(-dt / 1500));
    this.eclairer(t, s);
    const bruit = this.ciel.maj(s, t, f);
    if (bruit) this.o.onBruit?.(bruit === 'monte' ? 'fusee' : 'bouquet');
    this.habiter(t, s);
    this.filmer(t, dt);
    // Dès que le téléphone peine, l'ombre ne se redessine qu'une image sur deux.
    if (this.lent.cran > 0) this.rendu.shadowMap.needsUpdate = this.paire = !this.paire;
    this.rendu.render(this.scene, this.camera);
    this.o.onImage?.();
  }

  private filmer(t: number, dt: number) {
    const pc = 1 - Math.exp(-dt / 420);
    const vif = 1 - Math.exp(-dt / 110);
    this.regard.lerp(this.vise, pc);
    this.zoom = mix(this.zoom, this.viseZoom, pc);
    this.tour = mix(this.tour, this.viseTour, vif);
    this.leve = mix(this.leve, this.viseLeve, vif);
    this.plonge = mix(this.plonge, this.visePlonge, pc);
    this.loupe = mix(this.loupe, this.viseLoupe, vif);
    const d = this.distance / (this.zoom * this.loupe);
    const angle = 0.72 + this.leve + this.plonge;
    const tour = this.tour + (this.o.calme ? 0 : 0.018 * Math.sin(t * 0.21));
    this.secousse *= Math.exp(-dt / 160);
    const tremble = this.secousse > 0.002 ? this.secousse : 0;
    this.camera.position.set(
      this.regard.x + Math.sin(tour) * d * Math.cos(angle) + tremble * Math.sin(t * 71),
      this.regard.y + d * Math.sin(angle) + tremble * Math.sin(t * 57),
      this.regard.z + Math.cos(tour) * d * Math.cos(angle),
    );
    this.camera.lookAt(this.regard);
  }

  private eclairer(t: number, dt: number) {
    const { nuit, pluie, neige, lampe, toit, porte, boite, fleurs, vent } = this.forces;
    const gris = Math.max(pluie, neige * 0.6);
    const { flash, teinteFlash } = this.ciel;
    const c = this.teintes;
    this.soleil.color
      .copy(c.jour)
      .lerp(c.gris, gris * 0.8)
      .lerp(c.lune, nuit)
      .lerp(teinteFlash, Math.min(0.8, flash));
    this.soleil.intensity = mix(mix(2.7, 1.5, gris), 0.95 + 0.4 * this.forces.lune, nuit) + flash * 1.6;
    this.dome.color
      .copy(c.haut)
      .lerp(c.hautNuit, nuit)
      .lerp(teinteFlash, Math.min(0.5, flash * 0.6));
    this.dome.groundColor.copy(c.bas).lerp(c.basNuit, nuit);
    this.dome.intensity = mix(1.45, 1.2, nuit) + flash * 0.7;
    this.ambiante.intensity = mix(0.35, 0.3, nuit);
    AIR.uTemps.value = this.o.calme ? 0 : t;
    AIR.uVent.value = this.o.calme ? 0 : 0.12 + 0.88 * vent;
    AIR.uNeige.value = this.blanc;
    AIR.uPluie.value = this.mouille;
    AIR.uNuit.value = nuit;
    const { decor } = this;
    decor.eau.ciel
      .copy(c.eau)
      .lerp(c.eauGris, gris)
      .lerp(c.eauNuit, nuit)
      .lerp(teinteFlash, Math.min(0.7, flash * 0.8));
    // Une flamme n'est jamais tout à fait égale.
    const flamme = this.o.calme ? 1 : 0.94 + 0.06 * Math.sin(t * 9.1) * Math.sin(t * 5.3);
    const eclat = lampe * mix(0.55, 1, nuit) * flamme;
    decor.papier.emissiveIntensity = eclat * 0.85;
    decor.papier.opacity = mix(1, 0.42, toit);
    for (const m of decor.feux) m.emissiveIntensity = eclat * 1.6;
    for (const l of decor.lumieres) l.intensity = eclat * 9;
    decor.portes.forEach((p, i) => (p.position.x = (i ? 1 : -1) * mix(MAISON.l / 8, (MAISON.l * 3) / 8 - 0.02, porte)));
    decor.couvercle.rotation.x = -2.2 * boite;
    decor.toit.position.y = 1.62 + 1.75 * toit;
    decor.toit.position.z = -0.9 * toit;
    decor.toit.rotation.x = -0.32 * toit;
    decor.fleurs.ouvrir(fleurs);
    if (!this.o.calme) {
      for (const b of decor.balance) {
        b.rotation.z = -0.05 * vent - (0.008 + 0.05 * vent) * Math.sin(t * (1.1 + vent * 3));
        b.rotation.x = 0.02 * vent * Math.sin(t * 2.3);
      }
      for (const v of decor.vivants) v(t, vent, dt);
    }
    if (Math.abs(this.dernierCiel[0] - nuit) > 0.01 || Math.abs(this.dernierCiel[1] - gris) > 0.01) {
      this.dernierCiel = [nuit, gris];
      this.o.onCiel?.(nuit, gris);
    }
  }

  /** Une image de la vie de chacun, et du tambour qui n'en finit pas. */
  private habiter(t: number, dt: number) {
    const m = this.monde;
    if (!m) return;
    if (this.suivi) this.attention = this.tete(this.suivi);
    const { pluie, neige, vent, nuit } = this.forces;
    for (const f of this.figs.values()) {
      if (!f.racine.parent) continue;
      const v = this.vie(f);
      const l = lieuDe(m, f.id);
      vivre(f, v, {
        t,
        dt,
        calme: !!this.o.calme,
        pluie,
        neige,
        vent,
        nuit,
        attention: this.attention,
        camera: this.camera.position,
        mouille: pluie > 0.4 && !!l && !ABRITE.has(l) && m.abri !== f.id,
      });
      if (v.occupe) continue;
      if (v.etat === 'nage' || v.etat === 'bain') {
        const y = PLACES[v.etat === 'nage' ? 'ike' : 'onsen'][1];
        f.racine.position.y = y + (this.o.calme ? 0 : 0.04 * Math.sin(t * 2.2 + v.graine * 2));
        if (v.etat === 'nage') {
          f.bras.forEach((b, i) => (b.rotation.x = v.porte ? b.rotation.x : -0.5 + 0.5 * Math.sin(t * 3 + i * 3.1)));
          if (t > v.dernier) {
            v.dernier = t + 1.3;
            this.ciel.onde(f.racine.position.x, f.racine.position.z, 0.75);
          }
        }
      } else if (v.etat === 'dort' && t > v.dernier && !this.o.calme) {
        if (v.dernier) this.signe(f.id, 'ｚ');
        v.dernier = t + 3.4;
      } else if (v.etat === 'tambour') {
        const temps = (t * 2.4) % 4;
        const frappe = Math.abs(Math.sin((t * 2.4 + 0.5) * Math.PI));
        f.bras.forEach((b, i) => {
          const moi = Math.floor(temps) % 2 === i;
          b.rotation.set(-1.5 - (moi ? 0.9 * frappe : 0.3), 0, cote(i) * 0.15);
        });
        f.corps.position.y = 0.05 * frappe;
        const n = Math.floor(t * 2.4 + 0.5);
        if (n !== this.battement) {
          this.battement = n;
          this.o.onBruit?.('tambour', n % 4 ? 0.6 : 1);
          this.battre(n % 4 === 0);
          if (n % 4 === 0) this.signe(f.id, 'ドン');
        }
      }
      // Dans le froid, on voit son souffle.
      if (neige > 0.6 && v.etat === 'debout' && Math.random() < dt * 0.22 && NOM.get(f.id)?.genre === 'etre') {
        const p = f.mains.getWorldPosition(new Vector3());
        this.ciel.grains.jeter(p.x, p.y + 0.35, p.z, {
          forme: 'fumee',
          couleur: '#ffffff',
          taille: 0.22,
          vie: 1.1,
          v: [0.05, 0.12, 0.25],
          air: 1.5,
          grossit: 1.3,
        });
      }
    }
  }
  /** La peau du tambour qui résonne. */
  private battre(fort: boolean) {
    const d = this.figs.get('taiko');
    if (!d) return;
    void this.anim(180, (k) => d.corps.scale.set(1 + (fort ? 0.12 : 0.07) * Math.sin(Math.PI * k), 1 - 0.08 * Math.sin(Math.PI * k), 1)).catch(
      () => {},
    );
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
    this.suivi = null;
    this.ciel.calmer();
  }

  // ——— Poser un monde ———

  private vie(f: Figurine): Vie {
    let v = this.vies.get(f.id);
    if (!v) this.vies.set(f.id, (v = neuve(f, this.vies.size)));
    return v;
  }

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
    const pas = etre ? (AUTOUR[l] ?? PAS_ETRE) : (CHOSES[l] ?? PAS_CHOSE);
    const [dx, dz, h] = pas[this.rangs.get(id)!.n % pas.length];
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
  /** 化ける : la même personne, sous une autre peau. `null` : la sienne. */
  private deguiser(id: Id, en: Id | null) {
    const avant = this.figs.get(id);
    if (!avant) return;
    const vraie = this.vraies.get(id) ?? avant;
    let f: Figurine = vraie;
    if (en) {
      const autre = fabriquer(en, this.o.renard);
      if (!autre) return;
      autre.racine.add(socle(0.36));
      f = { ...autre, id };
      this.vraies.set(id, vraie);
    } else this.vraies.delete(id);
    if (f === avant) return;
    const { parent } = avant.racine;
    f.racine.position.copy(avant.racine.position);
    f.racine.rotation.copy(avant.racine.rotation);
    f.racine.scale.setScalar(this.taille(en ?? id));
    for (const x of [...avant.mains.children]) f.mains.add(x);
    avant.racine.removeFromParent();
    if (avant !== vraie) liberer(avant.racine);
    parent?.add(f.racine);
    const etat = this.vie(avant);
    this.figs.set(id, f);
    this.vies.set(id, { ...neuve(f, etat.graine), etat: etat.etat, porte: etat.porte, occupe: etat.occupe });
    remettre(f, this.vie(f));
  }

  /** Remet tout en place d'un coup. `secret` : ce qui est caché le reste (はず). */
  poser(m: Monde, secret = false) {
    this.couper();
    this.monde = structuredClone(m);
    this.secret = secret;
    this.attention = null;
    for (const f of this.figs.values()) f.racine.removeFromParent();
    for (const id of [...this.vraies.keys()]) if (m.forme?.[id] === undefined) this.deguiser(id, null);
    this.rangs.clear();
    for (const id of Object.keys(m.la) as Id[]) {
      let f = this.figure(id);
      if (!f) continue;
      const en = m.forme?.[id];
      if (en && !this.vraies.has(id)) {
        this.deguiser(id, en);
        f = this.figs.get(id)!;
      }
      const v = this.vie(f);
      Object.assign(v, { etat: 'debout', porte: false, occupe: false, passage: null, manie: null, humeur: 'calme', dernier: 0 });
      v.avant.set(NaN, 0, 0);
      f.racine.rotation.set(0, this.face(id, m), 0);
      f.racine.scale.setScalar(this.taille(en ?? id));
      remettre(f, v);
    }
    for (const id of Object.keys(m.la) as Id[]) {
      const f = this.figs.get(id);
      if (!f) continue;
      const v = this.vie(f);
      this.attacher(id, m);
      const l = m.la[id];
      if (m.dort.includes(id)) {
        v.etat = 'dort';
        coucher(f, v, 1);
      } else if (l === 'ike') v.etat = 'nage';
      else if (l === 'onsen') v.etat = 'bain';
      else if (m.tambour === id) this.auTambour(f, v);
      else if (m.cache?.includes(id)) {
        v.etat = 'cache';
        f.corps.position.y = l === 'hako' ? -0.34 : -0.11;
      }
    }
    this.ouvrirParapluie(m.abri);
    this.regler(m);
    this.viser(null);
  }
  /** Le monde a changé pendant la scène : on garde tout en place, et on ne repose que si l'écran s'est trompé. */
  accorder(m: Monde) {
    const net = (x: Monde | null) => JSON.stringify([Object.entries(x?.la ?? {}).sort(), [...(x?.dort ?? [])].sort(), x?.forme, x?.tambour]);
    if (net(this.monde) !== net(m)) return this.poser(m);
    this.monde = structuredClone(m);
    this.ouvrirParapluie(m.abri);
    this.regler(m);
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
      const k = id === 'kasa';
      const lit = id === 'hon';
      f.racine.position.set(k ? 0.3 : 0, k ? -0.25 : id === 'taiko' ? -0.3 : -0.12, k ? -0.2 : 0.02);
      f.racine.rotation.set(k ? -0.5 : lit ? 0.35 : 0, 0, k ? -0.12 : 0);
      f.racine.scale.setScalar(k ? 1.25 : 0.78);
      this.porter(h, true);
    } else if (p) {
      this.scene.add(f.racine);
      f.racine.position.copy(this.point(id, p, m));
    }
  }
  private porter(h: Figurine, oui: boolean) {
    const v = this.vie(h);
    v.porte = oui;
    tenir(h, v);
  }
  private auTambour(f: Figurine, v: Vie) {
    const d = this.figs.get('taiko');
    v.etat = 'tambour';
    if (!d) return;
    // Derrière son tambour, face à nous.
    const p = d.racine.getWorldPosition(new Vector3());
    f.racine.position.set(p.x, p.y, p.z - 0.62);
    f.racine.rotation.y = 0;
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
    const surLeToit = Object.values(m.la).includes('toit');
    this.cibles = {
      pluie: +m.pluie,
      neige: +m.neige,
      vent: +m.vent,
      nuit: +m.nuit,
      fleurs: +m.fleurs,
      porte: +m.porte,
      boite: +m.boite,
      lampe: +m.lampe,
      toit: +(dedans && !surLeToit),
      lune: +!!m.tsuki,
      etoiles: +!!m.hoshi,
      arc: +!!m.niji,
    };
    if (this.temps < 50) {
      Object.assign(this.forces, this.cibles);
      this.blanc = this.cibles.neige;
      this.mouille = this.cibles.pluie;
    }
    // Derrière un toit fermé, on ne laisse pas voir qui est là.
    for (const id of Object.keys(m.la) as Id[]) {
      const f = this.figs.get(id);
      const l = lieuDe(m, id);
      if (f && typeof m.la[id] === 'string') f.racine.visible = !(this.secret && (l === 'ie' || l === 'hako'));
    }
  }
  /** La caméra se penche vers ce qui se passe. */
  private viser(p: Vector3 | null, zoom = 1.12, part = 0.32) {
    if (this.o.calme) return;
    this.vise.set(0, 0.55, 0.15);
    this.viseZoom = 1;
    this.visePlonge = 0;
    if (p) {
      this.vise.lerp(new Vector3(p.x, 0.6 + p.y * 0.3, p.z), part);
      this.viseZoom = zoom;
    }
  }
  /** Vers le ciel : on recule et on lève les yeux. */
  private viserCiel() {
    if (this.o.calme) return;
    this.vise.set(0, 1.75, -0.4);
    this.viseZoom = 0.86;
    this.visePlonge = -0.24;
  }
  /** Fait tourner doucement le plateau, au doigt ; le deuxième angle le bascule. */
  tourner(angle: number, leve = this.viseLeve) {
    this.viseTour = Math.max(-0.9, Math.min(0.9, angle));
    this.viseLeve = Math.max(-0.3, Math.min(0.32, leve));
  }
  zoomer(k: number) {
    this.viseLoupe = Math.max(1, Math.min(2.1, k));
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
      this.attention = null;
      return true;
    } catch (x) {
      this.attention = null;
      if (x instanceof Coupe) return false;
      throw x;
    }
  }
  /** La scène est réussie : des pétales, et tout le monde saute de joie. */
  async feter() {
    this.ciel.fete([this.decor.petales, '#ffffff', '#f3a9bd']);
    this.o.onBruit?.('fete');
    const la = [...this.figs.values()].filter((f) => f.racine.parent === this.scene && NOM.get(f.id)?.genre === 'etre');
    await Promise.all(
      la.map(async (f, i) => {
        const v = this.vie(f);
        if (v.occupe || v.etat !== 'debout') return;
        await this.pause(60 + i * 90);
        if (v.occupe) return;
        this.passer(f, 'joie', 1.8);
        v.occupe = true;
        if (!v.porte) f.bras.forEach((b, j) => (b.rotation.z = cote(j) * 2.2));
        await this.bond(f, 0.3, 2, 300);
        tenir(f, v);
        v.occupe = false;
      }),
    ).catch(() => {});
  }

  private pos(id: Id): Vector3 {
    return this.figs.get(id)?.racine.getWorldPosition(new Vector3()) ?? new Vector3();
  }
  private tete(id: Id): Vector3 {
    const p = this.pos(id);
    p.y += (this.figs.get(id)?.haut ?? 1) * 0.8;
    return p;
  }
  private passer(f: Figurine, h: Humeur, secondes = 1.4) {
    this.vie(f).passage = { h, fin: this.temps / 1000 + secondes };
  }
  private async tournerVers(f: Figurine, p: Vector3, duree = 160) {
    const d = p.clone().sub(f.racine.position);
    if (Math.hypot(d.x, d.z) < 0.05) return;
    await this.virer(f, Math.atan2(d.x, d.z), duree);
  }
  private virer(f: Figurine, vers: number, duree = 160) {
    const a = f.racine.rotation.y;
    const e = tourDe(vers - a);
    if (Math.abs(e) < 0.03) return Promise.resolve();
    return this.anim(duree, (k) => (f.racine.rotation.y = a + e * doux(k)));
  }

  /** Marcher d'un point à l'autre sans s'arrêter aux tournants, chacun à sa façon. */
  private async marcher(f: Figurine, pts: Vector3[], vite = false) {
    const a = ALLURES[this.forme(f.id)] ?? PAR_DEFAUT;
    const de = f.racine.position.clone();
    const tout = [de, ...pts].filter((p, i, xs) => !i || p.distanceTo(xs[i - 1]) > 0.02);
    const cumul = [0];
    for (let i = 1; i < tout.length; i++) cumul.push(cumul[i - 1] + tout[i].distanceTo(tout[i - 1]));
    const long = cumul[cumul.length - 1];
    if (long < 0.03) return;
    const pas = a.pas * (vite ? 1.55 : 1);
    const n = Math.max(1, Math.round(long / pas));
    const duree = Math.max(200, (long / (a.v * (vite ? 1.9 : 1))) * 1000 + 160);
    const haut = a.saut * (vite ? 1.5 : 1);
    const v = this.vie(f);
    const ampleur = vite ? 1.05 : 0.7;
    let lacet = f.racine.rotation.y;
    let kAvant = 0;
    let foulee = 0;
    await this.anim(duree, (k) => {
      // Un démarrage et une arrivée amortis, une allure égale entre les deux.
      const e = k < 0.12 ? (k * k) / 0.24 : k > 0.88 ? 0.88 - ((1 - k) * (1 - k)) / 0.24 + 0.0 : k - 0.06;
      const s = Math.min(1, Math.max(0, e / 0.88)) * long;
      let i = 1;
      while (i < cumul.length - 1 && s > cumul[i]) i++;
      const q = (s - cumul[i - 1]) / (cumul[i] - cumul[i - 1]);
      f.racine.position.lerpVectors(tout[i - 1], tout[i], Math.min(1, q));
      const d = tout[i].clone().sub(tout[i - 1]);
      if (Math.hypot(d.x, d.z) > 0.03) lacet += tourDe(Math.atan2(d.x, d.z) - lacet) * (1 - Math.exp((-(k - kAvant) * duree) / 85));
      kAvant = k;
      f.racine.rotation.y = lacet;
      const phase = (s / long) * n;
      const b = Math.sin(Math.PI * (phase % 1));
      if (this.o.calme) return;
      f.corps.position.y = haut * b;
      const ec = Math.min(0.12, 0.05 + haut * 0.2);
      f.corps.scale.set(1 - ec * (b - 0.5), 1 + ec * 1.4 * (b - 0.5), 1 - ec * (b - 0.5));
      f.corps.rotation.x = vite ? 0.24 : 0.07;
      f.corps.rotation.z = a.roule * Math.sin(phase * Math.PI);
      f.tete.rotation.x = -(vite ? 0.16 : 0.05) + 0.05 * Math.sin(phase * Math.PI * 2);
      const j = Math.sin(phase * Math.PI);
      const ensemble = this.forme(f.id) === 'usagi';
      f.pieds.forEach((p, x) => (p.rotation.x = ensemble ? -0.9 * b + 0.2 : ampleur * j * cote(x)));
      if (!v.porte && f.id !== 'tori') f.bras.forEach((x, y) => (x.rotation.x = ensemble ? -0.8 * b : -ampleur * 0.9 * j * cote(y)));
      if (Math.floor(phase) !== foulee) {
        foulee = Math.floor(phase);
        const { x, y, z } = f.racine.position;
        this.o.onBruit?.('pas', vite ? 1 : 0.6);
        if (y < 0.1 && (vite || haut > 0.3)) this.ciel.poussiere(x, y, z, vite ? 3 : 2, 0.15);
      }
    });
    this.redresser(f);
  }
  private redresser(f: Figurine) {
    f.corps.position.y = 0;
    f.corps.rotation.set(0, 0, 0);
    f.corps.scale.setScalar(1);
    f.pieds.forEach((p) => p.rotation.set(0, 0, 0));
    tenir(f, this.vie(f));
  }
  private forme = (id: Id): Id => this.monde?.forme?.[id] ?? id;

  /** Un vrai saut : il se ramasse, bondit, s'écrase un peu à l'arrivée. */
  private async sauter(f: Figurine, but: Vector3) {
    const de = f.racine.position.clone();
    const d = but.clone().sub(de);
    if (Math.hypot(d.x, d.z) > 0.05) await this.virer(f, Math.atan2(d.x, d.z), 110);
    await this.anim(130, (k) => {
      f.corps.scale.set(1 + 0.1 * k, 1 - 0.2 * k, 1 + 0.1 * k);
      f.bras.forEach((b) => (b.rotation.x = 0.7 * k));
    });
    this.o.onBruit?.('saut');
    if (de.y < 0.1 && de.y > -0.05) this.ciel.poussiere(de.x, de.y, de.z, 5, 0.2);
    const haut = Math.abs(d.y);
    const arc = 0.6 + haut * 0.28;
    const v = this.vie(f);
    await this.anim(400 + haut * 120 + d.length() * 45, (k) => {
      f.racine.position.lerpVectors(de, but, k);
      f.racine.position.y = mix(de.y, but.y, d.y > 0 ? elan(k) : k * k) + arc * Math.sin(Math.PI * k) * (d.y > 0 ? 1 - k * 0.4 : 1);
      const s = Math.sin(Math.PI * k);
      f.corps.scale.set(1 - 0.09 * s, 1 + 0.14 * s, 1 - 0.09 * s);
      f.corps.rotation.x = 0.3 * Math.cos(Math.PI * k);
      f.pieds.forEach((p) => (p.rotation.x = -0.9 * s));
      if (!v.porte) f.bras.forEach((b, i) => b.rotation.set(-0.6 * s, 0, cote(i) * (0.5 + 1.5 * s)));
    });
    if (but.y >= 0) this.ciel.poussiere(but.x, but.y, but.z, 4, 0.17);
    await this.anim(190, (k) => {
      const s = Math.sin(Math.PI * k) * (1 - k * 0.4);
      f.corps.scale.set(1 + 0.12 * s, 1 - 0.18 * s, 1 + 0.12 * s);
    });
    this.redresser(f);
  }
  /** Grimper : les bras tirent l'un après l'autre, puis un petit bond en haut. */
  private async grimper(f: Figurine, but: Vector3, vers: Lieu) {
    const mur = vers === 'toit' ? new Vector3(MAISON.x + MAISON.l / 2, 0, -1.4) : new Vector3(2.62, 0, -2.05);
    await this.tournerVers(f, mur, 130);
    const de = f.racine.position.clone();
    const haut = de
      .clone()
      .lerp(mur, 0.42)
      .setY(but.y - 0.35);
    const v = this.vie(f);
    let bruit = 0;
    await this.anim(420 + but.y * 330, (k) => {
      const m = doux(k);
      f.racine.position.lerpVectors(de, haut, m);
      f.racine.position.y = mix(de.y, haut.y, k);
      const j = Math.sin(k * Math.PI * 9);
      f.corps.rotation.x = -0.32;
      f.corps.rotation.z = 0.11 * j;
      if (!v.porte) f.bras.forEach((b, i) => b.rotation.set(-2.2 - 0.6 * j * cote(i), 0, cote(i) * 0.25));
      f.pieds.forEach((p, i) => (p.rotation.x = -0.6 + 0.6 * j * cote(i)));
      if (Math.floor(k * 9) !== bruit) {
        bruit = Math.floor(k * 9);
        this.o.onBruit?.('pas', 0.8);
        if (vers === 'ki-haut') this.ciel.feuilles(f.racine.position, 1, ['#8fae62', this.decor.petales]);
      }
    });
    this.redresser(f);
    await this.sauter(f, but);
  }
  private async voler(f: Figurine, but: Vector3) {
    const de = f.racine.position.clone();
    const d = but.clone().sub(de);
    await this.virer(f, Math.atan2(d.x, d.z), 140);
    const dist = d.length();
    const h = 0.9 + dist * 0.12;
    this.o.onBruit?.('ailes');
    await this.anim(150, (k) => f.corps.scale.set(1 + 0.08 * k, 1 - 0.18 * k, 1 + 0.08 * k));
    f.corps.scale.setScalar(1);
    this.ciel.feuilles(de, 3, ['#7fb0d8', '#dbe9f4'], 'feuille');
    const cap = f.racine.rotation.y;
    await this.anim(Math.max(700, dist * 235), (k) => {
      const m = doux(k);
      f.racine.position.lerpVectors(de, but, m);
      f.racine.position.y += Math.sin(Math.PI * k) * h;
      // Il s'incline dans le virage, plane au sommet, freine en se cabrant.
      const plane = k > 0.45 && k < 0.65;
      f.racine.rotation.y = cap + 0.35 * Math.sin(Math.PI * 2 * k);
      f.corps.rotation.z = -0.35 * Math.sin(Math.PI * 2 * k);
      f.corps.rotation.x = 0.5 * Math.sin(Math.PI * k) - (k > 0.85 ? (k - 0.85) * 5 : 0);
      f.bras.forEach(
        (b, i) => (b.rotation.z = cote(i) * (plane ? 1.5 + 0.08 * Math.sin(k * 60) : 1.15 + 1.0 * Math.sin(k * Math.max(30, dist * 9)))),
      );
      f.pieds.forEach((p) => (p.rotation.x = 1.1 * Math.sin(Math.PI * k)));
    });
    this.redresser(f);
  }
  /** Un petit bond de joie, ou de surprise. */
  private bond(f: Figurine, h = 0.3, n = 1, duree = 300) {
    const y = f.corps.position.y;
    return this.anim(duree * n, (k) => {
      const s = Math.abs(Math.sin(Math.PI * k * n));
      f.corps.position.y = y + h * s;
      f.corps.scale.set(1 - 0.08 * (s - 0.4), 1 + 0.12 * (s - 0.4), 1 - 0.08 * (s - 0.4));
      f.pieds.forEach((p) => (p.rotation.x = -0.5 * s));
    }).then(() => {
      f.corps.position.y = y;
      f.corps.scale.setScalar(1);
      f.pieds.forEach((p) => (p.rotation.x = 0));
    });
  }
  /** Lancer un objet d'un point à l'autre, en cloche. */
  private async jeter(o: Figurine, but: Vector3, h: number, duree: number, echelle: number) {
    const de = o.racine.getWorldPosition(new Vector3());
    const e0 = o.racine.getWorldScale(new Vector3()).x;
    this.scene.add(o.racine);
    o.racine.rotation.set(0, 0, 0);
    let trace = 0;
    await this.anim(duree, (k) => {
      o.racine.position.lerpVectors(de, but, k);
      o.racine.position.y += Math.sin(Math.PI * k) * h;
      o.racine.scale.setScalar(mix(e0, echelle, k));
      o.corps.rotation.y = k * Math.PI * 2;
      if (h > 0.55) o.corps.rotation.z = Math.sin(Math.PI * 2 * k) * 0.5;
      if (h > 1 && k * 14 > trace) {
        trace++;
        const { x, y, z } = o.racine.position;
        this.ciel.grains.jeter(x, y + 0.2, z, { forme: 'etoile', couleur: '#ffe28a', taille: 0.12, vie: 0.5 });
      }
    });
    o.corps.rotation.set(0, 0, 0);
  }
  private signe(sur: Id, texte: string, fort = false) {
    this.o.onSigne?.({ sur, texte, ...(fort ? { fort } : {}) });
  }

  private async unEv(e: Ev): Promise<void> {
    const m = this.monde!;
    switch (e.t) {
      case 'regle':
        this.o.onBruit?.('magie');
        return this.pause(500);
      case 'epreuve':
        return this.pause(450);
      case 'ciel':
        return this.changerLeCiel(e.quoi, e.oui);
      case 'feux':
        return this.feux(e.qui);
      case 'foudre':
        return this.foudre();
      case 'porte':
      case 'boite':
      case 'lampe': {
        const qui = e.qui && this.figs.get(e.qui);
        if (qui) {
          const v = this.vie(qui);
          v.occupe = true;
          await this.tournerVers(qui, e.t === 'boite' ? new Vector3(...PLACES.hako) : new Vector3(MAISON.x, 0, MAISON.z));
          this.passer(qui, 'effort', 0.7);
          await this.anim(320, (k) => {
            const s = Math.sin(Math.PI * k);
            qui.bras.forEach((b) => (b.rotation.x = -1.7 * s));
            qui.corps.rotation.x = 0.16 * s;
          });
          this.redresser(qui);
          v.occupe = false;
        } else this.viser(new Vector3(...PLACES[e.t === 'boite' ? 'hako' : 'ie']));
        m[e.t] = e.oui;
        this.o.onBruit?.(e.t === 'lampe' ? 'clic' : e.t === 'porte' ? 'porte' : 'boite');
        this.regler(m);
        return this.pause(700);
      }
      case 'abri': {
        m.abri = e.qui;
        this.ouvrirParapluie(e.qui);
        const k = this.figs.get('kasa');
        this.o.onBruit?.('ailes');
        if (k) await this.anim(360, (x) => k.racine.getObjectByName('ouvert')!.scale.set(ressort(x), 0.6 + 0.4 * ressort(x), ressort(x)));
        return this.pause(400);
      }
      case 'arrive':
        return this.arriver(e.qui);
      case 'cree':
        return this.creer(e.qui, e.quoi);
      case 'forme':
        return this.transformer(e.qui, e.en);
      case 'cesse': {
        m.tambour = null;
        const f = this.figs.get(e.qui);
        if (!f) return;
        const v = this.vie(f);
        v.etat = 'debout';
        this.redresser(f);
        this.passer(f, 'surpris', 0.8);
        return this.pause(350);
      }
    }
    const f = this.figs.get(e.qui);
    if (!f) return;
    const v = this.vie(f);
    v.occupe = true;
    this.attention = this.tete(e.qui);
    if (v.etat === 'assis' || v.etat === 'cache' || v.etat === 'tambour') {
      v.etat = 'debout';
      remettre(f, v);
    }
    switch (e.t) {
      case 'va':
        await this.aller(f, e.vers, e.allure);
        break;
      case 'prend': {
        const o = this.figs.get(e.quoi);
        if (!o) break;
        await this.tournerVers(f, this.pos(e.quoi), 140);
        o.racine.visible = true;
        if (typeof m.la[e.quoi] === 'object') {
          const avant = this.figs.get((m.la[e.quoi] as { tenu: Id }).tenu);
          if (avant && avant !== f) this.porter(avant, false);
        } else
          await this.anim(200, (k) => {
            f.corps.rotation.x = 0.4 * Math.sin((Math.PI / 2) * k);
            f.bras.forEach((b) => (b.rotation.x = -1.1 * k));
          });
        m.la[e.quoi] = { tenu: e.qui };
        this.o.onBruit?.('prend');
        void this.anim(300, (k) => (f.corps.rotation.x = 0.4 * (1 - k))).catch(() => {});
        await this.jeter(o, f.mains.getWorldPosition(new Vector3()), 0.45, 330, 0.78);
        this.attacher(e.quoi, m);
        await this.virer(f, this.face(e.qui, m), 140);
        break;
      }
      case 'donne': {
        const o = this.figs.get(e.quoi);
        const a = this.figs.get(e.a);
        if (!o || !a) break;
        this.vie(a).occupe = true;
        await Promise.all([this.tournerVers(f, a.racine.position, 160), this.tournerVers(a, f.racine.position, 160)]);
        a.bras.forEach((b) => (b.rotation.x = -1.2));
        this.passer(f, 'joie', 1.2);
        await this.jeter(o, a.mains.getWorldPosition(new Vector3()), 0.6, 480, 0.78);
        this.porter(f, false);
        m.la[e.quoi] = { tenu: e.a };
        this.attacher(e.quoi, m);
        this.o.onBruit?.('prend');
        this.ciel.monter(this.tete(e.a), 'coeur', ['#f0738a', '#ff9fb0'], 5);
        this.passer(a, 'joie', 1.8);
        await this.bond(a, 0.26, 2, 240);
        await this.virer(a, this.face(e.a, m), 140);
        this.vie(a).occupe = false;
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
        if (e.t === 'lance') {
          this.viser(but);
          this.passer(f, 'effort', 0.8);
          // Il arme son geste avant de lâcher.
          await this.anim(260, (k) => {
            f.corps.rotation.x = -0.25 * doux(k);
            f.bras.forEach((b) => (b.rotation.x = -1.15 - 1.3 * k));
          });
          this.o.onBruit?.('saut');
        }
        this.porter(f, false);
        f.corps.rotation.x = e.t === 'lance' ? 0.3 : 0.12;
        await this.jeter(o, but, e.t === 'lance' ? 1.5 : 0.35 + loin * 0.14, e.t === 'lance' ? 760 : 380 + loin * 70, this.taille(e.quoi));
        f.corps.rotation.x = 0;
        if (e.ou === 'ike' || e.ou === 'onsen') {
          this.ciel.gerbe(but.x, but.z, 0.7);
          this.o.onBruit?.('plouf', 0.6);
        } else {
          this.o.onBruit?.('prend');
          this.ciel.poussiere(but.x, but.y, but.z, 3, 0.14);
        }
        this.attacher(e.quoi, m);
        await this.virer(f, this.face(e.qui, m), 140);
        break;
      }
      case 'mange':
        await this.manger(f, e.quoi);
        break;
      case 'essai':
        await this.essayer(f, e);
        break;
      case 'geste':
        await this.geste(f, e.g, e.sur);
    }
    v.occupe = false;
  }

  private async aller(f: Figurine, vers: Lieu, comment: Extract<Ev, { t: 'va' }>['allure']) {
    const m = this.monde!;
    const v = this.vie(f);
    const de = lieuDe(m, f.id);
    if (typeof m.la[f.id] === 'object') {
      const h = this.figs.get((m.la[f.id] as { tenu: Id }).tenu);
      this.scene.attach(f.racine);
      if (h) this.porter(h, false);
    }
    const nageait = v.etat === 'nage' || v.etat === 'bain';
    v.etat = 'debout';
    remettre(f, v);
    m.la[f.id] = vers;
    f.racine.visible = true;
    const but = this.point(f.id, vers, m);
    this.viser(but);
    if (vers === 'ie') this.regler(m);
    if (comment === 'vole') {
      const pts = chemin(de, vers, f.racine.position.clone(), but);
      if (vers === 'ie' || de === 'ie') await this.marcher(f, pts, true);
      else await this.voler(f, but);
    } else {
      const pts = chemin(de, vers, f.racine.position.clone(), but);
      const arrive = SAUT.has(vers) && but.y !== 0;
      if (de && SAUT.has(de) && Math.abs(f.racine.position.y) > 0.05) {
        if (nageait) {
          const { x, z } = f.racine.position;
          this.ciel.gerbe(x, z, 0.6);
          this.o.onBruit?.('plouf', 0.5);
        }
        await this.sauter(f, pts.shift()!.clone().setY(0));
        if (nageait) await this.ebrouer(f);
      }
      const fin = arrive ? pts.pop() : undefined;
      if (pts.length) {
        this.suivi = f.id;
        await this.marcher(f, pts, comment === 'court');
        this.suivi = null;
      }
      if (fin) {
        if (comment === 'grimpe' || vers === 'ki-haut' || vers === 'toit') await this.grimper(f, fin, vers);
        else await this.sauter(f, fin);
      }
    }
    if (vers === 'ike' || vers === 'onsen') {
      this.ciel.gerbe(but.x, but.z, vers === 'ike' ? 1.3 : 0.9, vers === 'ike' ? -0.08 : 0.06);
      this.o.onBruit?.('plouf');
      v.etat = but.y < 0 ? (vers === 'ike' ? 'nage' : 'bain') : 'debout';
      if (vers === 'onsen') this.signe(f.id, 'はあ～');
    }
    this.regler(m);
    await this.virer(f, this.face(f.id, m), 180);
  }
  /** Sorti de l'eau : il se secoue. */
  private async ebrouer(f: Figurine) {
    const p = this.tete(f.id);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * 6.28;
      this.ciel.grains.jeter(p.x, p.y - 0.4, p.z, {
        couleur: '#d8f0f2',
        taille: 0.05,
        vie: 0.6,
        v: [Math.cos(a) * 1.7, 1.2, Math.sin(a) * 1.7],
        g: 6,
      });
    }
    await this.anim(420, (k) => {
      f.corps.rotation.y = 0.35 * Math.sin(k * Math.PI * 10) * (1 - k);
      f.tete.rotation.z = 0.3 * Math.sin(k * Math.PI * 10 + 1) * (1 - k);
    });
    this.redresser(f);
  }

  private async manger(f: Figurine, quoi: Id) {
    const m = this.monde!;
    const o = this.figs.get(quoi);
    if (!o) return;
    const bete = NOM.get(quoi)?.genre === 'etre' || NOM.get(f.id)?.genre !== 'etre';
    const t0 = f.racine.scale.x;
    this.viser(this.pos(f.id), 1.2, 0.45);
    if (bete) {
      // Le monde à l'envers : celui qui mange grandit d'un coup.
      this.signe(quoi, '！？');
      const proie = this.vie(o);
      proie.occupe = true;
      this.passer(o, 'surpris', 4);
      this.o.onBruit?.('magie');
      const o0 = o.racine.scale.x;
      await this.anim(620, (k) => {
        const g = mix(1, 2.5, ressort(k));
        f.racine.scale.setScalar(t0 * g);
        // La proie, elle, garde sa taille.
        o.racine.scale.setScalar(o0 / g);
      });
      this.secousse = 0.09;
      await this.pause(260);
    }
    const oy = o.racine.position.clone();
    const s0 = o.racine.scale.x;
    const bouche = new Vector3(0, bete ? 0.1 : 0.27, bete ? -0.12 : -0.02);
    for (let i = 1; i <= 3; i++) {
      await this.anim(bete ? 230 : 290, (k) => {
        const s = Math.sin(Math.PI * k);
        o.racine.position.lerpVectors(oy, bouche, Math.min(1, (i - 1 + k) / 1.6));
        o.racine.scale.setScalar(Math.max(0.001, s0 * (1 - (i - 1 + k) / 3)));
        f.bouche(s);
        f.tete.rotation.x = 0.16 * s;
        f.corps.scale.y = 1 + 0.06 * s;
      });
      this.o.onBruit?.('croque');
      const p = f.mains.getWorldPosition(new Vector3());
      const c = MIETTES[quoi] ?? '#ffffff';
      for (let j = 0; j < 7; j++)
        this.ciel.grains.jeter(p.x, p.y + 0.28 * f.racine.scale.x, p.z, {
          couleur: c,
          taille: 0.05 + Math.random() * 0.04,
          vie: 0.6,
          v: [(Math.random() - 0.5) * 1.6, 1 + Math.random(), 0.3 + Math.random() * 0.6],
          g: 6,
        });
    }
    f.bouche(0);
    o.racine.removeFromParent();
    this.vie(o).occupe = false;
    delete m.la[quoi];
    this.porter(f, false);
    this.passer(f, 'joie', 2);
    // Il mâche, les joues pleines.
    await this.anim(520, (k) => {
      const s = Math.abs(Math.sin(k * Math.PI * 4));
      f.tete.scale.set(1 + 0.07 * s, 1 - 0.05 * s, 1 + 0.03 * s);
    });
    f.tete.scale.setScalar(1);
    this.signe(f.id, bete ? 'げっぷ' : 'おいしい！');
    if (bete) {
      await this.pause(500);
      await this.anim(420, (k) => f.racine.scale.setScalar(t0 * mix(2.5, 1.25, doux(k))));
    } else await this.bond(f, 0.16, 2, 220);
  }

  private async geste(f: Figurine, g: Extract<Ev, { t: 'geste' }>['g'], sur?: Id) {
    const m = this.monde!;
    const v = this.vie(f);
    this.viser(this.pos(f.id), 1.2, 0.42);
    this.attention = this.tete(f.id);
    const libre = !v.porte;
    const bras = (h: (i: number) => [number, number]) =>
      libre &&
      f.bras.forEach((x, i) => {
        const [rx, rz] = h(i);
        x.rotation.set(rx, 0, cote(i) * rz);
      });
    switch (g) {
      case 'danse': {
        this.passer(f, 'joie', 2.8);
        this.o.onBruit?.('danse');
        const a = f.racine.rotation.y;
        const x0 = f.racine.position.x;
        let note = 0;
        await this.anim(2500, (k) => {
          const b = k * 10 * Math.PI;
          const s = Math.abs(Math.sin(b / 2));
          f.corps.position.y = 0.17 * s;
          f.corps.scale.set(1 - 0.05 * (s - 0.5), 1 + 0.08 * (s - 0.5), 1);
          f.corps.rotation.z = 0.2 * Math.sin(b / 2);
          f.racine.position.x = x0 + 0.16 * Math.sin(b / 4) * Math.sin(Math.PI * k);
          f.racine.rotation.y = a + (k > 0.55 ? Math.PI * 4 * doux((k - 0.55) / 0.45) : 0);
          f.pieds.forEach((p, i) => (p.rotation.x = -0.8 * Math.max(0, Math.sin(b / 2 + i * Math.PI))));
          bras((i) => (k > 0.55 ? [0, 1.7] : [-0.3, 1.75 + 0.6 * Math.sin(b / 2 + i * Math.PI)]));
          if (k * 5 > note) {
            note++;
            this.ciel.monter(this.tete(f.id), 'note', ['#d9533f', '#3f8f95', '#e2a93f'], 2);
          }
        });
        f.racine.rotation.y = a;
        f.racine.position.x = x0;
        break;
      }
      case 'chante': {
        this.o.onBruit?.('chant');
        let note = 0;
        await this.anim(2300, (k) => {
          const voix = Math.abs(Math.sin(k * 5 * Math.PI));
          f.bouche(0.25 + 0.75 * voix);
          f.tete.rotation.x = -0.32 * Math.sin(Math.PI * k);
          f.corps.rotation.z = 0.1 * Math.sin(k * 5 * Math.PI);
          f.corps.scale.set(1 + 0.03 * voix, 1 + 0.03 * voix, 1 + 0.03 * voix);
          bras(() => [-0.5 * Math.sin(Math.PI * k), 0.5 + 0.9 * Math.sin(Math.PI * k)]);
          if (k * 6 > note) {
            note++;
            this.ciel.monter(this.tete(f.id), 'note', ['#d9533f', '#e2a93f', '#7a62b3'], 1);
          }
        });
        f.bouche(0);
        this.passer(f, 'joie', 1);
        break;
      }
      case 'rit':
        this.passer(f, 'joie', 2);
        this.signe(f.id, 'あはは');
        this.o.onBruit?.('rire');
        await this.anim(1700, (k) => {
          const s = Math.abs(Math.sin(k * 9 * Math.PI));
          f.bouche(0.4 + 0.6 * s);
          f.corps.position.y = 0.05 * s;
          f.corps.scale.set(1 + 0.05 * s, 1 - 0.06 * s, 1 + 0.05 * s);
          f.tete.rotation.x = -0.2;
          bras(() => [-1.0, -0.05]);
        });
        f.bouche(0);
        break;
      case 'attend':
        this.signe(f.id, '…');
        await this.anim(2000, (k) => {
          f.tete.rotation.y = 0.55 * Math.sin(k * 2 * Math.PI);
          // Le pied tape.
          if (f.pieds[1]) f.pieds[1].rotation.x = -0.35 * Math.abs(Math.sin(k * 8 * Math.PI));
          bras(() => [-0.8, -0.25]);
        });
        break;
      case 'joue': {
        this.passer(f, 'joie', 2.2);
        const eau = v.etat === 'nage';
        this.signe(f.id, eau ? 'ぱしゃぱしゃ' : 'わーい');
        this.o.onBruit?.(eau ? 'plouf' : 'rire', 0.6);
        const { x, z } = f.racine.position;
        const a = f.racine.rotation.y;
        let coup = 0;
        await this.anim(2000, (k) => {
          f.corps.rotation.z = 0.2 * Math.sin(k * 6 * Math.PI);
          f.corps.position.y = (eau ? 0.06 : 0.18) * Math.abs(Math.sin(k * 6 * Math.PI));
          bras((i) => [eau ? -1.2 : 0, 1.2 + 0.8 * Math.sin(k * 10 * Math.PI + i * 3)]);
          if (eau) {
            // Un petit tour de nage.
            const c = k * Math.PI * 2;
            f.racine.position.x = x + 0.3 * Math.sin(c);
            f.racine.position.z = z + 0.22 * (Math.cos(c) - 1);
            f.racine.rotation.y = a + 0.9 * Math.sin(c);
            if (k * 7 > coup) {
              coup++;
              this.ciel.gerbe(f.racine.position.x, f.racine.position.z, 0.35);
            }
          }
        });
        f.racine.position.x = x;
        f.racine.position.z = z;
        f.racine.rotation.y = a;
        break;
      }
      case 'assis':
        await this.anim(420, (k) => {
          asseoir(f, doux(k));
          f.corps.position.y += 0.16 * Math.sin(Math.PI * k);
        });
        v.etat = 'assis';
        await this.pause(600);
        return;
      case 'dort':
        // Il bâille, puis se couche.
        await this.anim(700, (k) => {
          f.bouche(Math.sin(Math.PI * k));
          f.tete.rotation.x = -0.2 * Math.sin(Math.PI * k);
        });
        f.bouche(0);
        this.passer(f, 'dort', 1);
        await this.anim(620, (k) => coucher(f, v, doux(k)));
        v.etat = 'dort';
        v.dernier = this.temps / 1000 + 0.4;
        m.dort.push(f.id);
        this.signe(f.id, 'ｚｚｚ');
        await this.pause(900);
        return;
      case 'reveille':
        m.dort = m.dort.filter((x) => x !== f.id);
        v.etat = 'debout';
        if (sur) {
          const r = this.figs.get(sur);
          if (r) {
            await this.tournerVers(r, f.racine.position, 120);
            await this.anim(360, (k) => r.bras.forEach((b) => (b.rotation.x = -1.4 * Math.abs(Math.sin(k * 2 * Math.PI)))));
            tenir(r, this.vie(r));
          }
        }
        this.passer(f, 'surpris', 0.7);
        this.o.onBruit?.('saut');
        await this.anim(260, (k) => coucher(f, v, 1 - k));
        remettre(f, v);
        this.signe(f.id, '！');
        await this.bond(f, 0.3, 1, 340);
        // Il s'étire.
        this.passer(f, 'joie', 0.9);
        await this.anim(700, (k) => {
          const s = Math.sin(Math.PI * k);
          f.corps.scale.y = 1 + 0.08 * s;
          bras(() => [0, 0.5 + 1.9 * s]);
        });
        break;
      case 'appelle':
        if (sur) await this.tournerVers(f, this.pos(sur), 150);
        this.signe(f.id, 'おーい');
        this.o.onBruit?.('appel');
        await this.anim(1000, (k) => {
          f.bouche(Math.sin(Math.PI * Math.min(1, k * 1.4)));
          if (libre && f.bras.length) {
            f.bras[0].rotation.set(-1.9, 0, 0.35);
            f.bras[1].rotation.z = 2.3 + 0.45 * Math.sin(k * 7 * Math.PI);
          }
        });
        f.bouche(0);
        break;
      case 'cache': {
        const fond = lieuDe(m, f.id) === 'hako' ? -0.62 : -0.2;
        this.signe(f.id, 'しーっ');
        await this.anim(420, (k) => (f.corps.position.y = fond * doux(k)));
        await this.pause(600);
        await this.anim(360, (k) => (f.corps.position.y = fond * (1 - 0.45 * doux(k))));
        await this.anim(600, (k) => (f.tete.rotation.y = 0.5 * Math.sin(k * 2 * Math.PI)));
        v.etat = 'cache';
        return;
      }
      case 'envole':
        await this.bond(f, 0.7, 2, 420);
        break;
      case 'non':
        this.signe(f.id, 'だめ？');
        this.passer(f, 'triste', 1.6);
        await this.anim(1000, (k) => (f.tete.rotation.y = 0.5 * Math.sin(k * 5 * Math.PI) * (1 - k)));
        break;
      case 'boit': {
        const o = sur && this.figs.get(sur);
        const de = o ? o.racine.position.clone() : new Vector3();
        await this.anim(1500, (k) => {
          const s = Math.min(1, Math.sin(Math.PI * k) * 1.6);
          if (o) {
            o.racine.position.set(de.x, de.y + 0.2 * s, de.z - 0.06 * s);
            o.racine.rotation.x = -0.75 * s;
          }
          f.tete.rotation.x = -0.24 * s;
        });
        if (o) {
          o.racine.position.copy(de);
          o.racine.rotation.x = 0;
        }
        this.o.onBruit?.('gorgee');
        this.passer(f, 'joie', 1.6);
        this.signe(f.id, 'ほっ');
        const p = f.mains.getWorldPosition(new Vector3());
        for (let i = 0; i < 5; i++)
          this.ciel.grains.jeter(p.x, p.y + 0.1, p.z, {
            forme: 'fumee',
            couleur: '#ffffff',
            taille: 0.24,
            vie: 1.4,
            v: [0, 0.35 + i * 0.06, 0],
            grossit: 1,
          });
        break;
      }
      case 'lit': {
        const o = sur && this.figs.get(sur);
        for (let i = 0; i < 3; i++) {
          this.o.onBruit?.('page');
          await this.anim(640, (k) => {
            f.tete.rotation.set(0.32, 0.22 * Math.sin(k * 2 * Math.PI), 0);
            if (o) o.corps.rotation.z = 0.05 * Math.sin(k * 2 * Math.PI);
          });
        }
        this.signe(f.id, 'なるほど');
        this.passer(f, 'joie', 1.2);
        break;
      }
      case 'tape': {
        const d = this.figs.get('taiko');
        if (d && d.racine.parent !== this.scene) this.attacher('taiko', m);
        this.auTambour(f, v);
        this.passer(f, 'effort', 2.4);
        m.tambour = f.id;
        v.occupe = false;
        this.battement = -1;
        await this.pause(2600);
        return;
      }
      case 'regarde': {
        const ciel = sur && NOM.get(sur)?.genre === 'nature' && !this.figs.has(sur);
        const p = ciel ? new Vector3(sur === 'tsuki' ? 2.2 : 0.4, 4.6, -5) : sur ? this.tete(sur) : new Vector3(0, 3, -4);
        await this.tournerVers(f, p, 200);
        this.attention = p;
        if (ciel) this.viserCiel();
        else this.viser(p, 1.15, 0.4);
        this.passer(f, 'surpris', 0.7);
        const leve = ciel ? -0.5 : 0.1;
        await this.anim(500, (k) => (f.tete.rotation.x = leve * doux(k)));
        this.signe(f.id, ciel ? 'きれい……' : 'じーっ');
        if (sur === 'hoshi') this.ciel.filante();
        this.passer(f, 'joie', 1.7);
        await this.pause(1500);
        break;
      }
      case 'pleure':
        if (this.forme(f.id) === 'tori') return this.crier(f);
        this.passer(f, 'triste', 2.4);
        this.signe(f.id, 'うえーん');
        this.o.onBruit?.('triste');
        await this.anim(2100, (k) => {
          f.tete.rotation.x = 0.25;
          f.corps.position.y = 0.02 * Math.sin(k * 26 * Math.PI);
          bras(() => [-2.1, -0.35]);
          if (Math.random() < 0.35) {
            const p = f.mains.getWorldPosition(new Vector3());
            const s = Math.random() < 0.5 ? -1 : 1;
            this.ciel.grains.jeter(p.x + s * 0.12, p.y + 0.42, p.z, {
              couleur: '#9fd6f2',
              taille: 0.075,
              vie: 0.7,
              v: [s * (0.5 + Math.random() * 0.4), 1.1, 0.4],
              g: 6,
            });
          }
        });
        break;
    }
    remettre(f, v);
  }
  private async crier(f: Figurine) {
    this.signe(f.id, 'チュンチュン');
    this.o.onBruit?.('chant', 0.7);
    await this.anim(1300, (k) => {
      f.bouche(Math.abs(Math.sin(k * 6 * Math.PI)));
      f.corps.position.y = 0.06 * Math.abs(Math.sin(k * 6 * Math.PI));
    });
    remettre(f, this.vie(f));
  }

  /** Il essaie pour de vrai : il y arrive et s'en réjouit, ou il n'y arrive pas et revient. */
  private async essayer(f: Figurine, e: Extract<Ev, { t: 'essai' }>) {
    const v = this.vie(f);
    if (e.ok) {
      this.signe(f.id, e.dit, true);
      this.o.onBruit?.('reussi');
      this.ciel.monter(this.tete(f.id), 'etoile', ['#ffd45e', '#fff0b8'], 7);
      this.passer(f, 'joie', 1.8);
      if (v.etat === 'debout') {
        if (!v.porte) f.bras.forEach((b, i) => (b.rotation.z = cote(i) * 2.3));
        await this.bond(f, 0.3, 2, 300);
        tenir(f, v);
      }
      return this.pause(700);
    }
    const de = f.racine.position.clone();
    const face = f.racine.rotation.y;
    const rate = async () => {
      this.passer(f, 'triste', 2);
      this.o.onBruit?.('rate');
      this.signe(f.id, e.dit, true);
      await this.anim(900, (k) => {
        f.tete.rotation.y = 0.42 * Math.sin(k * 4 * Math.PI) * (1 - k * 0.5);
        f.tete.rotation.x = 0.16;
      });
      f.tete.rotation.set(0, 0, 0);
    };
    this.viser(de, 1.18, 0.4);
    const debout = v.etat === 'debout';
    const aller = async (but: Vector3) => {
      if (!debout) return;
      const l = lieuDe(this.monde!, f.id);
      if (l && SAUT.has(l) && de.y > 0.05) await this.sauter(f, but.clone().lerp(de, 0.35).setY(0));
      const pts = chemin(l === 'ie' || l === 'hashi' ? l : null, 'niwa', f.racine.position.clone(), but);
      await this.marcher(f, pts);
    };
    const goutte = () => {
      const p = this.tete(f.id);
      this.ciel.grains.jeter(p.x + 0.35, p.y, p.z, { couleur: '#9fd6f2', taille: 0.11, vie: 0.9, v: [0.3, 0.5, 0], g: 1.2 });
    };
    if (e.v === 'tobu') {
      // Il court, bat des bras, y croit… et retombe.
      this.passer(f, 'effort', 2);
      await this.anim(1100, (k) => {
        f.bras.forEach((b, i) => (b.rotation.z = cote(i) * (1.3 + 0.9 * Math.sin(k * 40))));
        f.corps.position.y = 0.05 + 0.05 * Math.sin(k * 40);
      });
      this.o.onBruit?.('saut');
      await this.anim(620, (k) => {
        f.corps.position.y = 1.05 * Math.sin(Math.PI * k);
        f.bras.forEach((b, i) => (b.rotation.z = cote(i) * (1.3 + 0.9 * Math.sin(k * 40))));
      });
      this.secousse = 0.05;
      this.ciel.poussiere(de.x, de.y, de.z, 9, 0.28);
      this.o.onBruit?.('tombe');
      await this.anim(420, (k) =>
        f.corps.scale.set(1 + 0.3 * Math.sin(Math.PI * k), 1 - 0.42 * Math.sin(Math.PI * k), 1 + 0.3 * Math.sin(Math.PI * k)),
      );
      this.redresser(f);
      this.ciel.monter(this.tete(f.id), 'etoile', ['#ffd45e'], 4);
      await rate();
    } else if (e.v === 'noboru' || e.vers === 'ki-haut' || e.vers === 'toit') {
      const pied = PIED[e.vers === 'toit' ? 'toit' : 'ki-haut']!;
      await aller(pied);
      this.viser(pied, 1.18, 0.4);
      await this.tournerVers(f, e.vers === 'toit' ? new Vector3(-2.75, 0, -1.4) : new Vector3(2.62, 0, -2.05), 130);
      this.passer(f, 'effort', 2.6);
      const y0 = f.racine.position.y;
      for (const h of [0.55, 0.8]) {
        // Il monte un peu, patine, et glisse jusqu'en bas.
        await this.anim(420, (k) => {
          f.racine.position.y = y0 + h * elan(k);
          f.corps.rotation.x = -0.3;
          f.bras.forEach((b, i) => b.rotation.set(-2.2 - 0.7 * Math.sin(k * 6 * Math.PI) * cote(i), 0, cote(i) * 0.2));
        });
        goutte();
        await this.anim(330, (k) => (f.racine.position.y = y0 + h * (1 - k * k)));
        this.ciel.poussiere(f.racine.position.x, y0, f.racine.position.z, 4, 0.18);
        this.o.onBruit?.('tombe', 0.6);
      }
      this.redresser(f);
      await this.virer(f, 0.1, 160);
      await rate();
    } else if (e.v === 'oyogu' || e.vers === 'ike') {
      const bord = new Vector3(0.72, 0, 2.3);
      await aller(bord);
      this.viser(bord, 1.2, 0.42);
      await this.tournerVers(f, new Vector3(2.6, 0, 1.7), 150);
      // Une patte dans l'eau, un frisson, un bond en arrière.
      await this.anim(700, (k) => {
        if (f.pieds[1]) f.pieds[1].rotation.x = -1.1 * Math.sin(Math.PI * k);
        f.corps.rotation.x = 0.16 * Math.sin(Math.PI * k);
      });
      this.ciel.onde(1.0, 2.2, 0.5);
      this.o.onBruit?.('plouf', 0.3);
      this.passer(f, 'surpris', 1);
      await this.anim(520, (k) => (f.corps.rotation.z = 0.06 * Math.sin(k * 24 * Math.PI)));
      await this.sauter(f, new Vector3(0.1, 0, 1.9));
      await this.virer(f, 0.15, 150);
      await rate();
    } else if (e.vers === 'ie' || (e.vers && lieuDe(this.monde!, f.id) === 'ie')) {
      const dedans = lieuDe(this.monde!, f.id) === 'ie';
      const porte = dedans ? new Vector3(MAISON.x, 0.24, -1.35) : PORTE_DEHORS.clone();
      if (dedans) await this.marcher(f, [porte]);
      else await aller(porte);
      await this.tournerVers(f, new Vector3(MAISON.x, 0, dedans ? 2 : MAISON.z), 140);
      this.passer(f, 'effort', 1.6);
      for (let i = 0; i < 2; i++) {
        await this.anim(260, (k) => {
          f.corps.rotation.x = 0.42 * Math.sin(Math.PI * k);
          f.bras.forEach((b) => (b.rotation.x = -1.6 * Math.sin(Math.PI * k)));
        });
        this.o.onBruit?.('toc');
        this.decor.portes.forEach((p) => (p.position.x += 0.02 * cote(i)));
        await this.pause(120);
      }
      this.redresser(f);
      goutte();
      await this.virer(f, dedans ? 0 : 0.2, 150);
      await rate();
    } else if (e.v === 'hashiru') {
      this.passer(f, 'effort', 2.6);
      await this.marcher(f, [de.clone().add(new Vector3(de.x > 0 ? -0.8 : 0.8, 0, 0.1))]);
      goutte();
      await this.anim(700, (k) => {
        f.bouche(0.5 + 0.5 * Math.sin(k * 8 * Math.PI));
        f.corps.scale.y = 1 + 0.05 * Math.sin(k * 8 * Math.PI);
      });
      f.bouche(0);
      await rate();
    } else if (e.v === 'yomu' || e.v === 'miru') {
      const o = e.sur && this.figs.get(e.sur);
      const enMain = e.v === 'yomu' && o && debout;
      if (enMain) {
        await aller(
          this.pos(e.sur!)
            .add(new Vector3(-0.45, 0, 0.2))
            .setY(0),
        );
        await this.jeter(o, f.mains.getWorldPosition(new Vector3()), 0.4, 300, 0.78);
        f.mains.attach(o.racine);
        o.racine.position.set(0, -0.12, 0.02);
        this.porter(f, true);
      }
      await this.anim(1300, (k) => {
        f.tete.rotation.set(0.3 + 0.12 * Math.sin(k * 3 * Math.PI), 0.2 * Math.sin(k * 5 * Math.PI), 0);
        if (enMain) o.racine.position.z = 0.02 - 0.12 * Math.sin(Math.PI * k);
      });
      f.tete.rotation.set(0, 0, 0);
      await rate();
      if (enMain) {
        this.porter(f, false);
        this.scene.attach(o.racine);
        this.attacher(e.sur!, this.monde!);
        o.racine.rotation.set(0, 0, 0);
        o.racine.scale.setScalar(this.taille(e.sur!));
      }
    } else {
      this.passer(f, 'effort', 1.2);
      await this.anim(900, (k) => {
        f.corps.rotation.z = 0.06 * Math.sin(k * 14 * Math.PI);
        f.bras.forEach((b) => (b.rotation.x = -0.9 * Math.sin(Math.PI * k)));
      });
      goutte();
      await rate();
    }
    await this.pause(500);
    if (!debout) return;
    remettre(f, v);
    // Il n'a pas bougé pour de bon : il retourne d'où il vient.
    if (f.racine.position.distanceTo(de) > 0.05) {
      if (de.y > 0.05 && Math.abs(f.racine.position.y - de.y) > 0.1) {
        await this.marcher(f, [de.clone().setY(0).lerp(f.racine.position, 0.25)]);
        await this.sauter(f, de);
      } else await this.marcher(f, chemin(null, 'niwa', f.racine.position.clone(), de));
      await this.virer(f, face, 160);
    }
  }

  // ——— Ce qui vient du ciel, ou de nulle part ———

  private async changerLeCiel(quoi: Extract<Ev, { t: 'ciel' }>['quoi'], oui: boolean) {
    const m = this.monde!;
    m[quoi] = oui;
    if (quoi === 'nuit') Object.assign(m, oui ? { niji: false } : { tsuki: false, hoshi: false });
    if (quoi === 'fleurs' || quoi === 'neige') this.viser(null);
    else this.viserCiel();
    this.attention = new Vector3(0.6, 5, -4);
    this.regler(m);
    if (oui && quoi !== 'fleurs' && quoi !== 'nuit') this.tousSurpris(0.6);
    const son: Partial<Record<typeof quoi, Bruit>> = {
      pluie: 'pluie',
      vent: 'souffle',
      neige: 'neige',
      niji: 'magie',
      tsuki: 'magie',
      hoshi: 'magie',
      fleurs: 'magie',
      nuit: 'neige',
    };
    if (oui || quoi === 'nuit') this.o.onBruit?.(son[quoi]!);
    if (quoi === 'hoshi' && oui) {
      await this.pause(700);
      this.ciel.filante();
    }
    await this.pause(quoi === 'fleurs' ? 1100 : ['niji', 'tsuki', 'hoshi'].includes(quoi) ? 1900 : 1300);
    this.attention = null;
    this.viser(null);
  }
  private tousSurpris(secondes: number, bond = 0) {
    for (const f of this.figs.values()) {
      const v = this.vie(f);
      if (f.racine.parent !== this.scene || v.etat === 'dort' || v.occupe) continue;
      this.passer(f, 'surpris', secondes);
      if (bond && v.etat === 'debout') void this.bond(f, bond, 1, 260).catch(() => {});
    }
  }
  private async feux(qui?: Id) {
    const m = this.monde!;
    const f = qui && this.figs.get(qui);
    if (f) {
      this.vie(f).occupe = true;
      this.passer(f, 'joie', 1.5);
      await this.anim(420, (k) => f.bras.forEach((b) => (b.rotation.x = -2.6 * Math.sin(Math.PI * Math.min(1, k * 1.2)))));
      this.redresser(f);
      this.vie(f).occupe = false;
    }
    m.hanabi = true;
    this.viserCiel();
    this.attention = new Vector3(0, 5.5, -4);
    this.ciel.hanabi(9);
    await this.pause(900);
    this.tousSurpris(1);
    await this.pause(1300);
    for (const x of this.figs.values()) if (this.vie(x).etat !== 'dort') this.passer(x, 'joie', 4);
    const premier = [...this.figs.values()].find((x) => x.racine.parent && NOM.get(x.id)?.genre === 'etre' && this.vie(x).etat !== 'dort');
    if (premier) this.signe(premier.id, 'たまや～', true);
    await this.pause(3300);
    this.attention = null;
  }
  private async foudre() {
    this.viserCiel();
    await this.pause(450);
    this.ciel.foudre();
    await this.pause(240);
    this.o.onBruit?.('tonnerre');
    this.secousse = 0.16;
    this.tousSurpris(1.3, 0.35);
    const x = [...this.figs.values()].find((f) => f.racine.parent === this.scene && NOM.get(f.id)?.genre === 'etre' && this.vie(f).etat === 'debout');
    if (x) this.signe(x.id, 'わっ！', true);
    await this.pause(700);
    this.ciel.foudre(new Vector3(-2.2, 1.2, -4.4));
    await this.pause(900);
    this.viser(null);
  }
  private async arriver(id: Id) {
    const m = this.monde!;
    m.la[id] = 'torii';
    const f = this.figure(id);
    if (!f) return;
    const v = this.vie(f);
    this.scene.add(f.racine);
    remettre(f, v);
    v.occupe = true;
    const but = this.point(id, 'torii', m);
    f.racine.position.set(PLACES.torii[0], 0, -3.75);
    f.racine.rotation.y = 0;
    f.racine.scale.setScalar(0.01);
    this.viser(but, 1.2, 0.5);
    this.attention = but.clone().setY(1);
    this.ciel.fumee(new Vector3(PLACES.torii[0], 0.1, -3.7));
    this.o.onBruit?.('magie');
    await this.anim(420, (k) => f.racine.scale.setScalar(this.taille(id) * Math.max(0.01, ressort(k))));
    await this.marcher(f, [but]);
    this.signe(id, id === 'kame' ? 'お待たせ' : 'こんにちは！', true);
    this.passer(f, 'joie', 1.6);
    await this.bond(f, 0.24, 2, 260);
    v.occupe = false;
  }
  private async creer(qui: Id, quoi: Id) {
    const m = this.monde!;
    const f = this.figs.get(qui);
    const o = this.figure(quoi);
    if (!f || !o) return;
    const v = this.vie(f);
    v.occupe = true;
    remettre(o, this.vie(o));
    o.racine.rotation.set(0, 0, 0);
    this.passer(f, 'effort', 1.8);
    const neige = quoi === 'yukidaruma';
    m.la[quoi] = neige ? 'niwa' : { tenu: qui };
    const but = neige ? this.point(quoi, 'niwa', m) : f.mains.getWorldPosition(new Vector3());
    if (neige) await this.tournerVers(f, but, 150);
    this.viser(but, 1.25, 0.45);
    let j = 0;
    await this.anim(1300, (k) => {
      f.bras.forEach((b, i) => (b.rotation.x = -1.2 + 0.5 * Math.sin(k * 9 * Math.PI + i * Math.PI)));
      f.corps.rotation.x = 0.16;
      if (k * 16 > j) {
        j++;
        if (j % 4 === 1) this.o.onBruit?.('pas');
        this.ciel.grains.jeter(but.x + (Math.random() - 0.5) * 0.5, but.y + 0.15 + Math.random() * 0.3, but.z + (Math.random() - 0.5) * 0.3, {
          forme: neige ? 'fumee' : 'etoile',
          couleur: neige ? '#ffffff' : '#ffe28a',
          taille: neige ? 0.4 : 0.14,
          vie: 0.6,
          v: [0, 0.7, 0],
        });
      }
    });
    this.redresser(f);
    this.o.onBruit?.('magie');
    o.racine.visible = true;
    this.attacher(quoi, m);
    const t = o.racine.scale.x;
    await this.anim(460, (k) => o.racine.scale.setScalar(t * Math.max(0.01, ressort(k))));
    this.passer(f, 'joie', 1.6);
    this.signe(qui, 'できた！', true);
    await this.bond(f, 0.22, 2, 240);
    v.occupe = false;
  }
  private async transformer(qui: Id, en: Id | null) {
    const m = this.monde!;
    const f = this.figs.get(qui);
    if (!f) return;
    this.vie(f).occupe = true;
    this.viser(this.pos(qui), 1.25, 0.45);
    this.attention = this.tete(qui);
    this.passer(f, 'effort', 1.2);
    const a = f.racine.rotation.y;
    // Les mains jointes, un tour sur soi, et どろん.
    await this.anim(620, (k) => {
      f.bras.forEach((b, i) => b.rotation.set(-1.3, 0, cote(i) * -0.35));
      f.corps.position.y = 0.03 * Math.sin(k * 20 * Math.PI);
    });
    await this.anim(340, (k) => {
      f.racine.rotation.y = a + Math.PI * 4 * k * k;
      f.corps.scale.set(1 - 0.4 * k, 1 + 0.25 * k, 1 - 0.4 * k);
    });
    const p = this.pos(qui);
    this.ciel.fumee(p);
    this.o.onBruit?.('doron');
    this.signe(qui, 'どろん！', true);
    this.tousSurpris(1);
    f.racine.rotation.y = a;
    this.redresser(f);
    if (en) m.forme[qui] = en;
    else delete m.forme[qui];
    this.deguiser(qui, en);
    const g = this.figs.get(qui)!;
    const t = g.racine.scale.x;
    await this.anim(420, (k) => g.racine.scale.setScalar(t * Math.max(0.05, ressort(k))));
    this.passer(g, 'joie', 1.4);
    await this.bond(g, 0.2, 2, 240);
    this.vie(g).occupe = false;
    await this.pause(400);
  }

  // ——— Ce que l'écran demande ———

  /** Où se trouve la tête de quelqu'un, en pixels dans la toile. */
  ancre(id: Id | null): { x: number; y: number } | null {
    const l = this.toile.clientWidth;
    const h = this.toile.clientHeight;
    const f = id && this.figs.get(id);
    const v = f && f.racine.parent && f.racine.visible ? f.racine.getWorldPosition(new Vector3()) : new Vector3(-0.3, 1.4, 0.3);
    if (f) v.y += f.haut * f.racine.getWorldScale(new Vector3()).y * (this.vie(f).etat === 'dort' ? 0.55 : 1);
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
  /** Il répond quand on le touche : un bond, un cœur ; l'objet, lui, rebondit. */
  sursaut(id: Id) {
    const f = this.figs.get(id);
    if (!f || this.vie(f).occupe) return;
    const v = this.vie(f);
    this.o.onBruit?.('saut', 0.7);
    if (v.etat === 'dort') return this.signe(id, 'むにゃ……');
    if (NOM.get(id)?.genre === 'etre') {
      this.passer(f, 'joie', 1.2);
      this.ciel.monter(this.tete(id), 'coeur', ['#f0738a'], 2);
    }
    if (v.etat !== 'debout') return;
    v.occupe = true;
    this.bond(f, 0.24, 1, 340).then(
      () => (v.occupe = false),
      () => {},
    );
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
    for (const f of [...this.figs.values(), ...this.vraies.values()]) liberer(f.racine);
    liberer(this.scene);
    viderMatieres();
    this.rendu.dispose();
  }
}
