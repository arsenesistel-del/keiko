// 箱庭 Le ciel au-dessus du plateau : nuages, pluie, neige, lune, étoiles, arc-en-ciel, foudre, feux
// d'artifice. Et tout ce qui vole : pétales, étincelles, vapeur, cœurs. Un seul dessin pour tous les grains.

import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  DoubleSide,
  Group,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NormalBlending,
  Points,
  RingGeometry,
  ShaderMaterial,
  Sprite,
  SpriteMaterial,
  SphereGeometry,
  SRGBColorSpace,
  Vector3,
} from 'three';
import { ronde } from './decor';
import { caillou } from './matiere';
import { des } from './nature';

export type Grain = 'rond' | 'petale' | 'coeur' | 'etoile' | 'note' | 'feuille' | 'eclat' | 'fumee';
const FORMES: Grain[] = ['rond', 'petale', 'coeur', 'etoile', 'note', 'feuille', 'eclat', 'fumee'];

/** Les huit formes de grains, dessinées une fois, en blanc. */
function planche(): CanvasTexture {
  const T = 64;
  const c = document.createElement('canvas');
  c.width = T * 8;
  c.height = T;
  const g = c.getContext('2d')!;
  g.fillStyle = g.strokeStyle = '#fff';
  const dans = (i: number, f: () => void) => {
    g.save();
    g.translate(i * T + T / 2, T / 2);
    f();
    g.restore();
  };
  dans(0, () => (g.beginPath(), g.arc(0, 0, 26, 0, 7), g.fill()));
  dans(1, () => {
    g.beginPath();
    g.moveTo(0, 26);
    g.bezierCurveTo(-28, 6, -18, -24, -5, -26);
    g.lineTo(0, -18);
    g.lineTo(5, -26);
    g.bezierCurveTo(18, -24, 28, 6, 0, 26);
    g.fill();
  });
  dans(2, () => {
    g.beginPath();
    g.moveTo(0, 24);
    g.bezierCurveTo(-40, -4, -20, -34, 0, -12);
    g.bezierCurveTo(20, -34, 40, -4, 0, 24);
    g.fill();
  });
  dans(3, () => {
    g.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 ? 7 : 28;
      g.lineTo(Math.cos((i * Math.PI) / 4) * r, Math.sin((i * Math.PI) / 4) * r);
    }
    g.fill();
  });
  dans(4, () => {
    g.lineWidth = 5;
    g.beginPath();
    g.ellipse(-8, 16, 10, 7.5, -0.4, 0, 7);
    g.fill();
    g.beginPath();
    g.moveTo(0, 14);
    g.lineTo(0, -22);
    g.quadraticCurveTo(16, -16, 14, -2);
    g.stroke();
  });
  dans(5, () => {
    g.beginPath();
    g.moveTo(0, -26);
    g.quadraticCurveTo(22, -4, 0, 26);
    g.quadraticCurveTo(-22, -4, 0, -26);
    g.fill();
  });
  for (const i of [6, 7])
    dans(i, () => {
      const d = g.createRadialGradient(0, 0, 0, 0, 0, 31);
      d.addColorStop(0, 'rgba(255,255,255,1)');
      d.addColorStop(i === 6 ? 0.22 : 0.5, i === 6 ? 'rgba(255,255,255,.62)' : 'rgba(255,255,255,.4)');
      d.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = d;
      g.fillRect(-32, -32, 64, 64);
    });
  return new CanvasTexture(c);
}

interface Poussiere {
  p: Vector3;
  v: Vector3;
  c: Color;
  taille: number;
  forme: number;
  age: number;
  vie: number;
  /** Chute, frottement de l'air, prise au vent. */
  g: number;
  air: number;
  vent: number;
  tourne: number;
  brille: boolean;
  grossit: number;
  /** Laisse des étincelles derrière lui : combien de temps avant la prochaine. */
  traine: number;
  actif: boolean;
}
export interface Lancer {
  forme?: Grain;
  couleur?: string | Color;
  taille?: number;
  vie?: number;
  v?: [number, number, number];
  g?: number;
  air?: number;
  vent?: number;
  tourne?: number;
  /** Lumière qui s'ajoute, pour ce qui brille la nuit. */
  brille?: boolean;
  /** Grandit (ou rétrécit) en vieillissant. */
  grossit?: number;
  traine?: boolean;
}

const a0 = (q: Poussiere) => q.age / q.vie;

/** Tous les grains du jardin, en deux dessins : ceux qui couvrent, ceux qui brillent. */
class Grains {
  readonly tout = new Group();
  private xs: Poussiere[];
  private prochain = 0;
  private lots: { brille: boolean; pts: Points; pos: Float32Array; col: Float32Array; inf: Float32Array }[];
  readonly echelle = { value: 400 };
  constructor(private max: number) {
    this.xs = Array.from({ length: max }, () => ({
      p: new Vector3(),
      v: new Vector3(),
      c: new Color(),
      taille: 0,
      forme: 0,
      age: 0,
      vie: 0,
      g: 0,
      air: 0,
      vent: 0,
      tourne: 0,
      brille: false,
      grossit: 0,
      traine: 0,
      actif: false,
    }));
    const carte = { value: planche() };
    this.lots = [false, true].map((brille) => {
      const geo = new BufferGeometry();
      const pos = new Float32Array(max * 3);
      const col = new Float32Array(max * 4);
      const inf = new Float32Array(max * 3);
      geo.setAttribute('position', new BufferAttribute(pos, 3));
      geo.setAttribute('aCol', new BufferAttribute(col, 4));
      geo.setAttribute('aInf', new BufferAttribute(inf, 3));
      const m = new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: brille ? AdditiveBlending : NormalBlending,
        uniforms: { uCarte: carte, uEchelle: this.echelle },
        vertexShader: `attribute vec4 aCol; attribute vec3 aInf; varying vec4 vC; varying vec2 vI; uniform float uEchelle;
          void main(){ vC = aCol; vI = aInf.yz; vec4 q = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * q; gl_PointSize = aInf.x * uEchelle / -q.z; }`,
        fragmentShader: `uniform sampler2D uCarte; varying vec4 vC; varying vec2 vI;
          void main(){ vec2 u = gl_PointCoord - .5; float c = cos(vI.y), s = sin(vI.y); u = mat2(c, -s, s, c) * u;
            if (max(abs(u.x), abs(u.y)) > .49) discard;
            float a = texture2D(uCarte, vec2((u.x + .5 + vI.x) / 8., .5 - u.y)).a * vC.a; if (a < .01) discard;
            gl_FragColor = vec4(vC.rgb, a);
            #include <colorspace_fragment>
          }`,
      });
      const pts = new Points(geo, m);
      pts.frustumCulled = false;
      pts.renderOrder = brille ? 6 : 5;
      this.tout.add(pts);
      return { brille, pts, pos, col, inf };
    });
  }
  jeter(x: number, y: number, z: number, o: Lancer) {
    const q = this.xs[this.prochain];
    this.prochain = (this.prochain + 1) % this.max;
    q.p.set(x, y, z);
    q.v.set(...(o.v ?? [0, 0, 0]));
    q.c.set(o.couleur ?? '#ffffff');
    q.taille = o.taille ?? 0.12;
    q.forme = FORMES.indexOf(o.forme ?? 'rond');
    q.age = 0;
    q.vie = o.vie ?? 1;
    q.g = o.g ?? 0;
    q.air = o.air ?? 0;
    q.vent = o.vent ?? 0;
    q.tourne = o.tourne ?? 0;
    q.brille = !!o.brille;
    q.grossit = o.grossit ?? 0;
    q.traine = o.traine ? 0.08 + Math.random() * 0.05 : 0;
    q.actif = true;
  }
  maj(dt: number, vent: number, t: number) {
    const n = [0, 0];
    for (const [i, q] of this.xs.entries()) {
      if (!q.actif) continue;
      q.age += dt;
      if (q.age >= q.vie || q.p.y < -0.9) {
        q.actif = false;
        continue;
      }
      const f = Math.exp(-q.air * dt);
      q.v.multiplyScalar(f);
      q.v.y -= q.g * dt;
      q.v.x += q.vent * (vent * 5 + 0.35 * Math.sin(t * 1.7 + i)) * dt;
      q.p.addScaledVector(q.v, dt);
      if (q.traine && (q.traine -= dt) <= 0) {
        q.traine = 0.075;
        if (a0(q) < 0.75)
          this.jeter(q.p.x, q.p.y, q.p.z, { forme: 'eclat', couleur: q.c, taille: q.taille * 0.62, vie: 0.42, g: 0.25, brille: true });
      }
      const l = this.lots[+q.brille];
      const k = n[+q.brille]++;
      const a = q.age / q.vie;
      l.pos.set([q.p.x, q.p.y, q.p.z], k * 3);
      l.col.set([q.c.r, q.c.g, q.c.b, Math.min(1, a * 9) * (1 - a ** 2.2) * (q.forme === 7 ? 0.42 : 1)], k * 4);
      l.inf.set([q.taille * (1 + q.grossit * a), q.forme, q.tourne * (q.age + i)], k * 3);
    }
    this.lots.forEach((l, i) => {
      l.pts.visible = n[i] > 0;
      l.pts.geometry.setDrawRange(0, n[i]);
      for (const a of Object.values(l.pts.geometry.attributes)) (a as BufferAttribute).needsUpdate = true;
    });
  }
}

/** Un halo doux, posé sur ce qui éclaire. */
function halo(texture: CanvasTexture, couleur: string, r: number) {
  const s = new Sprite(
    new SpriteMaterial({ map: texture, color: couleur, blending: AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 }),
  );
  s.scale.setScalar(r * 2);
  s.renderOrder = 4;
  s.visible = false;
  return s;
}
function texteHalo(): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const d = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  d.addColorStop(0, 'rgba(255,255,255,.8)');
  d.addColorStop(0.25, 'rgba(255,255,255,.32)');
  d.addColorStop(0.6, 'rgba(255,255,255,.08)');
  d.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = d;
  g.fillRect(0, 0, 128, 128);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

export interface Forces {
  pluie: number;
  neige: number;
  vent: number;
  nuit: number;
  fleurs: number;
  lune: number;
  etoiles: number;
  arc: number;
  lampe: number;
}
const L = 10.2;
const P = 8;

const TEINTES_FEU = [
  ['#ff5a4a', '#ffd27a'],
  ['#ffcf4a', '#fff3c4'],
  ['#6fc3ff', '#d6f1ff'],
  ['#ff8fc0', '#ffe0ee'],
  ['#8fe07a', '#f2ffd0'],
  ['#c49bff', '#ffe9ff'],
];

export class Ciel {
  readonly tout = new Group();
  readonly grains = new Grains(2600);
  private pluie: LineSegments;
  private flocons: Points;
  private nuages = new Group();
  private nuageMat = new MeshStandardMaterial({ color: '#ffffff', roughness: 1, transparent: true, opacity: 0 });
  private lune = new Group();
  private luneMat = new MeshBasicMaterial({ color: '#fff6d8', transparent: true, opacity: 0 });
  private etoiles: Points;
  private arc: Mesh;
  private eclair: LineSegments;
  private flashT = 9;
  private ondes: { m: Mesh; t: number }[] = [];
  private halos: { s: Sprite; p: Vector3 }[];
  private haloLune: Sprite;
  private lucioles: { s: Sprite; k: number }[];
  private rien = 0;
  /** La lumière d'un éclair ou d'un feu d'artifice, ajoutée à la scène. */
  flash = 0;
  teinteFlash = new Color('#ffffff');

  constructor(
    private o: {
      soir: boolean;
      petales: string;
      calme: boolean;
      halos: { p: Vector3; r: number; couleur: string }[];
      cascade?: Vector3;
      source: { x: number; z: number };
    },
    private surLEau: (x: number, z: number) => boolean,
  ) {
    const r = des(4);
    const n = 420;
    const p = new Float32Array(n * 6);
    for (let i = 0; i < n; i++) {
      const [x, y, z] = [(r() - 0.5) * L, r() * 4.6, (r() - 0.5) * P];
      p.set([x, y, z, x - 0.02, y - 0.3, z], i * 6);
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(p, 3));
    this.pluie = new LineSegments(g, new LineBasicMaterial({ color: o.soir ? '#b5d0ec' : '#7d9fb8', transparent: true, opacity: 0 }));
    this.pluie.frustumCulled = false;

    const f = new Float32Array(320 * 3);
    for (let i = 0; i < 320; i++) f.set([(r() - 0.5) * L, r() * 4.7, (r() - 0.5) * P], i * 3);
    const gf = new BufferGeometry();
    gf.setAttribute('position', new BufferAttribute(f, 3));
    this.flocons = new Points(gf, this.pointilles('#ffffff', 0.1));
    this.flocons.frustumCulled = false;

    // De vrais petits nuages, accrochés au-dessus du plateau.
    const boules: [number, number, number, number][] = [
      [-3.4, 0, -1.2, 1.15],
      [-2.3, 0.25, -1.5, 1.3],
      [-1.1, 0.05, -1.1, 1.2],
      [0.1, 0.3, -1.6, 1.4],
      [1.3, 0.1, -1.2, 1.25],
      [2.5, 0.28, -1.5, 1.3],
      [3.6, 0.0, -1.1, 1.05],
      [-2.8, -0.1, -0.3, 0.85],
      [-0.5, -0.12, -0.3, 0.95],
      [1.9, -0.1, -0.3, 0.9],
    ];
    boules.forEach(([x, y, z, e], i) => {
      const m = new Mesh(caillou(i * 2.3, 0.1, 3), this.nuageMat);
      m.position.set(x, y, z);
      m.scale.set(e, e * 0.46, e * 0.62);
      m.userData.x = x;
      this.nuages.add(m);
    });
    this.nuages.position.set(0, 4.75, -0.6);

    const th = texteHalo();
    const disque = new Mesh(new SphereGeometry(0.52, 28, 20), this.luneMat);
    this.lune.add(disque);
    // Le lapin de la lune, esquissé en taches.
    const tache = new MeshBasicMaterial({ color: '#e4d29c', transparent: true, opacity: 0 });
    for (const [x, y, e] of [
      [0.05, -0.08, 0.17],
      [-0.12, 0.08, 0.11],
      [-0.17, 0.24, 0.05],
      [-0.07, 0.25, 0.05],
      [0.19, -0.2, 0.09],
    ]) {
      const b = new Mesh(new SphereGeometry(e, 14, 10), tache);
      b.position.set(x, y, 0.5);
      b.scale.z = 0.12;
      this.lune.add(b);
    }
    this.lune.userData.tache = tache;
    this.haloLune = halo(th, '#ffe9b0', 1.7);
    this.lune.add(this.haloLune);

    const e = new Float32Array(110 * 3);
    for (let i = 0; i < 110; i++) e.set([(r() - 0.5) * 15, 1.8 + r() * 4.6, -4.8 - r() * 1.6], i * 3);
    const ge = new BufferGeometry();
    ge.setAttribute('position', new BufferAttribute(e, 3));
    this.etoiles = new Points(ge, this.pointilles('#fff4cf', 0.085, true));
    this.etoiles.frustumCulled = false;

    this.arc = this.arcEnCiel();
    this.eclair = new LineSegments(new BufferGeometry(), new LineBasicMaterial({ color: '#fff7cf', transparent: true, opacity: 0 }));
    this.eclair.frustumCulled = false;
    this.halos = o.halos.map(({ p: q, r: rr, couleur }) => {
      const s = halo(th, couleur, rr);
      s.position.copy(q);
      this.tout.add(s);
      return { s, p: q };
    });
    this.lucioles = Array.from({ length: o.calme ? 6 : 14 }, (_, k) => {
      const s = halo(th, '#d9f27a', 0.13);
      this.tout.add(s);
      return { s, k };
    });
    this.tout.add(this.pluie, this.flocons, this.nuages, this.lune, this.etoiles, this.arc, this.eclair, this.grains.tout);
  }

  private pointilles(couleur: string, taille: number, scintille = false) {
    return new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uC: { value: new Color(couleur) }, uT: { value: taille }, uA: { value: 0 }, uEchelle: this.grains.echelle, uS: { value: 0 } },
      vertexShader: `uniform float uT, uEchelle, uS; varying float vA;
        void main(){ vec4 q = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * q;
          float k = fract(sin(dot(position.xz, vec2(12.9, 78.2))) * 437.5);
          vA = ${scintille ? '.55 + .45 * sin(uS * (1. + 2. * k) + k * 40.)' : '1.'};
          gl_PointSize = uT * (.5 + .9 * k) * uEchelle / -q.z; }`,
      fragmentShader: `uniform vec3 uC; uniform float uA; varying float vA;
        void main(){ float d = length(gl_PointCoord - .5); if (d > .5) discard; gl_FragColor = vec4(uC, uA * vA * smoothstep(.5, .22, d));
        #include <colorspace_fragment>
        }`,
    });
  }

  private arcEnCiel() {
    const g = new RingGeometry(3.3, 4.15, 64, 1, 0, Math.PI);
    const m = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      uniforms: { uA: { value: 0 } },
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec3 vP; uniform float uA;
        vec3 t(float h){ return clamp(abs(mod(h * 6. + vec3(0., 4., 2.), 6.) - 3.) - 1., 0., 1.); }
        void main(){ float r = (length(vP.xy) - 3.3) / .85; float a = atan(vP.y, vP.x) / 3.14159;
          vec3 c = mix(t((1. - r) * .78), vec3(1.), .22);
          float bord = smoothstep(0., .14, r) * smoothstep(1., .86, r);
          float pose = smoothstep(uA * 1.06, uA * 1.06 - .06, a);
          gl_FragColor = vec4(c, bord * pose * smoothstep(0., .1, a) * smoothstep(1., .9, a) * .62 * smoothstep(0., .2, uA)); }`,
    });
    const o = new Mesh(g, m);
    o.position.set(0.2, -0.2, -4.1);
    o.scale.set(1.25, 0.9, 1);
    o.renderOrder = -1;
    return o;
  }

  /** La taille des grains suit celle de l'image. */
  cadrer(hauteurPx: number, demiAngle: number) {
    this.grains.echelle.value = hauteurPx / (2 * demiAngle);
  }

  onde(x: number, z: number, r = 1) {
    if (this.ondes.length > 24) return;
    const m = ronde();
    m.position.x = x;
    m.position.z = z;
    m.userData.r = r;
    this.tout.add(m);
    this.ondes.push({ m, t: 0 });
  }
  /** Une gerbe d'eau. */
  gerbe(x: number, z: number, force = 1, y = -0.08) {
    for (let i = 0; i < 16 * force; i++) {
      const a = Math.random() * 6.28;
      const v = 0.5 + Math.random() * 1.1;
      this.grains.jeter(x + Math.cos(a) * 0.2, y, z + Math.sin(a) * 0.2, {
        couleur: i % 3 ? '#d8f0f2' : '#ffffff',
        taille: 0.05 + Math.random() * 0.06,
        vie: 0.75,
        v: [Math.cos(a) * v * 0.7, (1.6 + Math.random() * 1.7) * Math.sqrt(force), Math.sin(a) * v * 0.7],
        g: 7,
      });
    }
    this.onde(x, z, 1.2 * force);
    this.onde(x, z, 0.7 * force);
  }
  /** Un nuage de poussière sous les pas. */
  poussiere(x: number, y: number, z: number, n = 3, taille = 0.16) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28;
      this.grains.jeter(x + Math.cos(a) * 0.1, y + 0.05, z + Math.sin(a) * 0.1, {
        forme: 'fumee',
        couleur: '#efe6cf',
        taille,
        vie: 0.5 + Math.random() * 0.25,
        v: [Math.cos(a) * 0.45, 0.3 + Math.random() * 0.3, Math.sin(a) * 0.45],
        air: 3,
        grossit: 1.4,
      });
    }
  }
  /** どろん : le nuage d'une métamorphose. */
  fumee(p: Vector3) {
    for (let i = 0; i < 34; i++) {
      const a = Math.random() * 6.28;
      const r = 0.6 + Math.random() * 1.5;
      this.grains.jeter(p.x, p.y + 0.3 + Math.random() * 0.9, p.z, {
        forme: 'fumee',
        couleur: i % 3 ? '#ffffff' : '#e7dcf4',
        taille: 0.6 + Math.random() * 0.4,
        vie: 0.8 + Math.random() * 0.5,
        v: [Math.cos(a) * r, (Math.random() - 0.2) * 1.2, Math.sin(a) * r],
        air: 3.2,
        grossit: 0.7,
      });
    }
    this.feuilles(p, 6, ['#7fa84b', '#96bd5d']);
  }
  feuilles(p: Vector3, n: number, teintes: string[], forme: Grain = 'feuille') {
    for (let i = 0; i < n; i++)
      this.grains.jeter(p.x + (Math.random() - 0.5) * 0.5, p.y + 0.8 + Math.random() * 0.5, p.z + (Math.random() - 0.5) * 0.5, {
        forme,
        couleur: teintes[i % teintes.length],
        taille: 0.13,
        vie: 2.2,
        v: [(Math.random() - 0.5) * 2.2, 1.4 + Math.random(), (Math.random() - 0.5) * 2],
        g: 1.5,
        air: 1.6,
        vent: 0.6,
        tourne: 3,
      });
  }
  /** Des cœurs, des notes, des étoiles qui montent d'une tête. */
  monter(p: Vector3, forme: Grain, couleurs: string[], n = 5) {
    for (let i = 0; i < n; i++)
      this.grains.jeter(p.x + (Math.random() - 0.5) * 0.6, p.y + Math.random() * 0.2, p.z + 0.1, {
        forme,
        couleur: couleurs[i % couleurs.length],
        taille: 0.27 + Math.random() * 0.12,
        vie: 1.1 + Math.random() * 0.5,
        v: [(Math.random() - 0.5) * 0.7, 0.8 + Math.random() * 0.5, 0],
        air: 0.8,
      });
  }
  /** Une pluie de pétales : la scène est réussie. */
  fete(teintes: string[]) {
    for (let i = 0; i < 90; i++)
      this.grains.jeter((Math.random() - 0.5) * 9.5, 3 + Math.random() * 3, (Math.random() - 0.5) * 7, {
        forme: 'petale',
        couleur: teintes[i % teintes.length],
        taille: 0.13 + Math.random() * 0.08,
        vie: 2.6 + Math.random() * 1.6,
        v: [(Math.random() - 0.5) * 0.6, -0.5 - Math.random() * 0.4, 0],
        g: 0.35,
        air: 0.5,
        vent: 1.1,
        tourne: 2.2,
      });
  }

  private feuxEnAttente: { t: number; x: number; y: number; z: number; c: number; parti: boolean; genre: number }[] = [];
  /** 花火 : les fusées partent, s'ouvrent, et retombent. */
  hanabi(n = 7) {
    for (let i = 0; i < n; i++)
      this.feuxEnAttente.push({
        t: -i * 0.42 - (i > n - 3 ? 0.5 : 0),
        x: (((i * 0.618) % 1) - 0.5) * 7.4,
        y: 3.75 + ((i * 0.37) % 1) * 1.35,
        z: -3.4 - ((i * 0.23) % 1) * 1.2,
        c: i % TEINTES_FEU.length,
        parti: false,
        genre: i % 3,
      });
  }
  private jouerFeux(dt: number): string | null {
    let bruit: string | null = null;
    for (const f of [...this.feuxEnAttente]) {
      f.t += dt;
      if (f.t < 0) continue;
      const montee = 0.62;
      if (f.t < montee) {
        const k = 1 - (1 - f.t / montee) ** 2;
        for (let i = 0; i < 2; i++)
          this.grains.jeter(f.x + Math.sin(f.t * 30) * 0.03, 0.3 + (f.y - 0.3) * k - i * 0.05, f.z, {
            forme: 'eclat',
            couleur: '#ffd79a',
            taille: 0.14,
            vie: 0.4,
            v: [0, -0.4, 0],
            brille: true,
          });
        if (!f.parti) {
          f.parti = true;
          bruit = 'monte';
        }
        continue;
      }
      const [a, b] = TEINTES_FEU[f.c];
      const n = this.o.calme ? 40 : 78;
      for (let i = 0; i < n; i++) {
        // Une fleur ronde ; une sur trois est un anneau, une sur trois un saule qui pleure.
        const y = 1 - (2 * (i + 0.5)) / n;
        const an = i * 2.39996;
        const s = Math.sqrt(1 - y * y);
        const v = f.genre === 1 ? 2.5 : 2.2 * (0.85 + 0.3 * ((i * 7) % 3) * 0.33);
        const d: [number, number, number] =
          f.genre === 1
            ? [Math.cos((i / n) * 6.28) * v, Math.sin((i / n) * 6.28) * v * 0.9, Math.sin((i / n) * 6.28) * 0.5]
            : [Math.cos(an) * s * v, y * v, Math.sin(an) * s * v * 0.5];
        this.grains.jeter(f.x, f.y, f.z, {
          forme: i % 9 ? 'eclat' : 'etoile',
          couleur: i % 3 ? a : b,
          taille: 0.15 + 0.05 * (i % 3),
          traine: !this.o.calme && i % 2 === 0,
          vie: (f.genre === 2 ? 2 : 1.45) + Math.random() * 0.35,
          v: d,
          g: f.genre === 2 ? 1.3 : 0.75,
          air: 1.5,
          brille: true,
        });
      }
      this.eclairer(a, 0.75);
      bruit = 'eclate';
      this.feuxEnAttente.splice(this.feuxEnAttente.indexOf(f), 1);
    }
    return bruit;
  }
  eclairer(c: string, force: number) {
    this.teinteFlash.set(c);
    this.flash = Math.max(this.flash, force);
  }
  /** 雷 : la foudre, tracée d'un coup. */
  foudre(vers = new Vector3(0.6, 0.6, -3.3)) {
    const pts: number[] = [];
    const branche = (a: Vector3, b: Vector3, n: number, e: number) => {
      let p = a.clone();
      for (let i = 1; i <= n; i++) {
        const q = a.clone().lerp(b, i / n);
        if (i < n) q.add(new Vector3((Math.random() - 0.5) * e, 0, (Math.random() - 0.5) * e * 0.4));
        for (const d of [0, 0.02, -0.02]) pts.push(p.x + d, p.y, p.z, q.x + d, q.y, q.z);
        if (n > 5 && Math.random() < 0.35) branche(q, q.clone().add(new Vector3((Math.random() - 0.5) * 1.8, -0.9, 0)), 3, 0.3);
        p = q;
      }
    };
    branche(new Vector3(vers.x + 0.5, 4.7, vers.z), vers, 9, 0.6);
    this.eclair.geometry.dispose();
    this.eclair.geometry = new BufferGeometry();
    this.eclair.geometry.setAttribute('position', new BufferAttribute(new Float32Array(pts), 3));
    this.flashT = 0;
    this.eclairer('#dfe8ff', 1.5);
  }

  maj(dt: number, t: number, f: Forces): string | null {
    const { pluie, neige, vent, nuit } = f;
    const calme = this.o.calme;
    // ——— Les nuages arrivent avant la pluie ———
    const couvert = Math.min(1, Math.max(pluie, neige * 0.9, this.flashT < 1.2 ? 1 : 0) * 1.4);
    this.nuages.visible = couvert > 0.02;
    if (this.nuages.visible) {
      this.nuageMat.opacity = Math.min(0.94, couvert);
      this.nuageMat.color
        .set('#ffffff')
        .lerp(new Color('#77818f'), pluie * 0.75)
        .lerp(new Color('#39415c'), nuit * 0.65);
      this.nuages.children.forEach((c, i) => {
        c.position.x = c.userData.x * (1 + 0.9 * (1 - couvert)) + 0.1 * Math.sin(t * 0.3 + i);
      });
    }
    // ——— Ce qui tombe ———
    const souffle = vent * 3.2;
    const tomber = (o: Points | LineSegments, v: number, n: number, derive: (i: number) => number) => {
      const p = o.geometry.getAttribute('position') as BufferAttribute;
      const a = p.array as Float32Array;
      const s = n * 3;
      for (let i = 0; i < a.length; i += s) {
        let dy = -v * dt;
        let dx = (souffle * 0.5 + derive(i / s)) * dt;
        if (a[i + 1] + dy < 0) dy += 4.6;
        if (a[i] + dx > L / 2) dx -= L;
        for (let k = 0; k < s; k += 3) {
          a[i + k] += dx;
          a[i + k + 1] += dy;
        }
      }
      p.needsUpdate = true;
    };
    this.pluie.visible = pluie > 0.02;
    if (this.pluie.visible) {
      tomber(this.pluie, 9, 2, () => 0);
      (this.pluie.material as LineBasicMaterial).opacity = pluie * 0.6;
      // Les gouttes rebondissent par terre, et font des ronds sur l'eau.
      this.rien += dt * 46 * pluie;
      while (this.rien > 1) {
        this.rien--;
        const [x, z] = [(Math.random() - 0.5) * 9.8, (Math.random() - 0.5) * 7.6];
        if (this.surLEau(x, z)) {
          if (Math.random() < 0.35) this.onde(x, z, 0.32);
        } else if (!calme)
          for (const d of [-1, 1]) this.grains.jeter(x, 0.04, z, { couleur: '#dcebf2', taille: 0.035, vie: 0.28, v: [d * 0.4, 0.9, 0.1], g: 7 });
      }
    }
    this.flocons.visible = neige > 0.02;
    if (this.flocons.visible) {
      tomber(this.flocons, 0.85, 1, (i) => Math.sin(t * 1.3 + i) * 0.35);
      (this.flocons.material as ShaderMaterial).uniforms.uA.value = neige;
    }
    // Le vent emporte des pétales et des feuilles.
    if (vent > 0.1 && Math.random() < dt * 26 * vent)
      this.grains.jeter(-5.2, 0.4 + Math.random() * 3, (Math.random() - 0.5) * 7, {
        forme: Math.random() < 0.6 ? 'petale' : 'feuille',
        couleur: Math.random() < 0.6 ? this.o.petales : '#8fae62',
        taille: 0.14,
        vie: 3,
        v: [2.6 + Math.random() * 2, 0.3, 0],
        vent: 0.8,
        g: 0.2,
        tourne: 5,
      });
    // La vapeur de la source, et la brume de la cascade.
    if (Math.random() < dt * (calme ? 3 : 7)) {
      const s = this.o.source;
      this.grains.jeter(s.x + (Math.random() - 0.5) * 1.1, 0.12, s.z + (Math.random() - 0.5) * 0.9, {
        forme: 'fumee',
        couleur: nuit > 0.5 ? '#aebbd6' : '#ffffff',
        taille: 0.42,
        vie: 2.4,
        v: [0.05, 0.42 + Math.random() * 0.2, 0],
        vent: 0.18,
        grossit: 1.2,
      });
    }
    if (this.o.cascade && Math.random() < dt * 14) {
      const c = this.o.cascade;
      this.grains.jeter(c.x + (Math.random() - 0.5) * 0.3, c.y, c.z + (Math.random() - 0.5) * 0.3, {
        forme: 'rond',
        couleur: '#ffffff',
        taille: 0.045,
        vie: 0.45,
        v: [(Math.random() - 0.7) * 0.8, 0.8 + Math.random() * 0.6, (Math.random() - 0.5) * 0.7],
        g: 5,
      });
      if (Math.random() < 0.12) this.onde(c.x - 0.1, c.z, 0.5);
    }
    // ——— La nuit ———
    const lune = f.lune * (1 - 0.6 * couvert);
    this.lune.visible = lune > 0.01;
    this.lune.position.set(2.6 - 0.4 * lune, 1.2 + 3.55 * (1 - (1 - lune) ** 3), -5);
    this.luneMat.opacity = Math.min(1, lune * 1.5);
    (this.lune.userData.tache as MeshBasicMaterial).opacity = Math.min(1, lune * 1.5) * 0.7;
    this.haloLune.visible = this.lune.visible;
    this.haloLune.material.opacity = lune * 0.55;
    const ciel = Math.max(f.etoiles, nuit * 0.55) * (1 - couvert * 0.8);
    this.etoiles.visible = nuit > 0.05 && ciel > 0.02;
    const ue = (this.etoiles.material as ShaderMaterial).uniforms;
    ue.uA.value = ciel * nuit;
    ue.uT.value = 0.085 + 0.075 * f.etoiles;
    ue.uS.value = t;
    // Quand il parle des étoiles, une file de temps en temps.
    if (f.etoiles > 0.5 && Math.random() < dt * 0.5) this.filante();
    const claire = nuit * (1 - pluie) * (1 - neige) * (1 - vent);
    for (const { s, k } of this.lucioles) {
      s.visible = claire > 0.03;
      if (!s.visible) continue;
      s.position.set(Math.sin(t * 0.23 + k * 2.1) * 4.6, 0.55 + 0.45 * Math.sin(t * 0.7 + k) + (k % 3) * 0.35, Math.cos(t * 0.19 + k * 1.7) * 3.4);
      s.material.opacity = claire * Math.max(0, 0.35 + 0.75 * Math.sin(t * 1.9 + k * 2.4));
    }
    const feu = f.lampe * (0.35 + 0.65 * nuit);
    for (const { s, p } of this.halos) {
      s.position.copy(p);
      s.material.opacity = feu * (0.5 + 0.05 * Math.sin(t * 7 + p.x * 3));
      s.visible = feu > 0.02;
    }
    // ——— L'arc-en-ciel se déploie d'un bout à l'autre ———
    this.arc.visible = f.arc > 0.01;
    (this.arc.material as ShaderMaterial).uniforms.uA.value = f.arc;
    // ——— La foudre ———
    this.flashT += dt;
    this.eclair.visible = this.flashT < 0.42;
    (this.eclair.material as LineBasicMaterial).opacity =
      this.flashT < 0.09 || (this.flashT > 0.15 && this.flashT < 0.42) ? 1 - this.flashT * 1.8 : 0.15;
    this.flash *= Math.exp(-dt * 4.2);
    if (this.flash < 0.01) this.flash = 0;
    const bruit = this.jouerFeux(dt);
    for (const o of [...this.ondes]) {
      o.t += dt;
      const k = o.t / 1.5;
      o.m.scale.setScalar(o.m.userData.r * (0.35 + 2.1 * (1 - (1 - Math.min(1, k)) ** 3)));
      (o.m.material as MeshBasicMaterial).opacity = 0.6 * (1 - k);
      if (k >= 1) {
        this.tout.remove(o.m);
        o.m.geometry.dispose();
        (o.m.material as MeshBasicMaterial).dispose();
        this.ondes.splice(this.ondes.indexOf(o), 1);
      }
    }
    this.grains.maj(dt, vent, t);
    return bruit;
  }
  filante() {
    const [x, y] = [2 + Math.random() * 3, 5 + Math.random()];
    for (let i = 0; i < 26; i++)
      this.grains.jeter(x + i * 0.05, y + i * 0.022, -5, {
        forme: 'eclat',
        couleur: '#fff6d0',
        taille: 0.17 - i * 0.005,
        vie: 0.75,
        v: [-5.4, -2.3, 0],
        brille: true,
      });
  }
  /** Des grains qui tombent encore quand on rembobine n'ont plus de sens. */
  calmer() {
    this.feuxEnAttente.length = 0;
  }
}
