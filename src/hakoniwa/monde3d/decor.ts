// 箱庭 Le plateau : la mousse, le sable ratissé, la maison, l'étang et son pont, le pin, la lanterne.

import {
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  IcosahedronGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PointLight,
  Shape,
  SRGBColorSpace,
  TorusGeometry,
  TubeGeometry,
  Vector3,
  type Material,
} from 'three';
import type { Lieu } from '../lexique';
import { bloc, boule, caillou, maille, mat, plaque } from './matiere';

/** Où l'on se tient, et à quelle hauteur. */
export const PLACES: Record<Lieu, [number, number, number]> = {
  niwa: [-0.55, 0, 0.55],
  ie: [-2.75, 0.24, -2.35],
  'ie-devant': [-2.7, 0, -0.5],
  toit: [-2.75, 2.42, -2.0],
  ki: [2.75, 0, -1.35],
  'ki-haut': [2.55, 2.15, -2.05],
  ike: [2.65, -0.34, 2.1],
  'ike-bord': [0.45, 0, 2.55],
  hashi: [2.6, 0.62, 0.95],
  iwa: [-3.9, 0.62, 1.35],
  hako: [-2.1, 0.12, 2.75],
  'hako-haut': [-2.1, 0.86, 2.75],
};
export const ETANG = { x: 2.6, z: 1.7, rx: 1.95, rz: 1.45 };
export const MAISON = { x: -2.75, z: -2.35, l: 3.3, p: 2.5 };

export interface Decor {
  tout: Group;
  toit: Group;
  /** Les panneaux de papier, éclairés de l'intérieur. */
  papier: MeshStandardMaterial;
  portes: [Mesh, Mesh];
  couvercle: Group;
  lanterne: MeshStandardMaterial;
  lumieres: PointLight[];
  eau: MeshStandardMaterial;
  feuillage: Group;
  fleurs: Group[];
  herbe: MeshStandardMaterial;
  sable: MeshStandardMaterial;
  neige: Group;
}

/** Le sable et ses sillons, tracés au râteau autour du rocher. */
function texteSable(): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d')!;
  g.fillStyle = '#ece1c8';
  g.fillRect(0, 0, 512, 512);
  g.lineWidth = 3.2;
  const trait = (coul: string, dy: number) => {
    g.strokeStyle = coul;
    for (let y = -20; y < 540; y += 15) {
      g.beginPath();
      for (let x = 0; x <= 512; x += 8) {
        const yy = y + dy + Math.sin(x / 74) * 7;
        if (x) g.lineTo(x, yy);
        else g.moveTo(x, yy);
      }
      g.stroke();
    }
  };
  trait('#d9cba9', 0);
  trait('#f7efdc', 4);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Une forme molle, dessinée autour d'un centre. */
function flaque(rx: number, rz: number, graine: number, creux = 0.07): Shape {
  const s = new Shape();
  for (let i = 0; i <= 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const k = 1 + creux * Math.sin(a * 3 + graine) + creux * 0.6 * Math.sin(a * 5 + graine * 2);
    const [x, y] = [Math.cos(a) * rx * k, Math.sin(a) * rz * k];
    if (i) s.lineTo(x, y);
    else s.moveTo(x, y);
  }
  return s;
}
const plat = (s: Shape, h = 0.02) => new ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 24 }).rotateX(-Math.PI / 2);

function maison() {
  const g = new Group();
  g.position.set(MAISON.x, 0, MAISON.z);
  const { l, p } = MAISON;
  const bois = mat('#7a5238');
  const boisClair = mat('#a9794f');
  const crepi = mat('#f0e6d2');
  g.add(maille(bloc(l + 0.35, 0.2, p + 0.6, 0.05), boisClair, 0, 0.02, 0.14));
  // Les lames du plancher.
  for (let i = 1; i < 7; i++) {
    const t = maille(new BoxGeometry(0.018, 0.008, p + 0.5), bois, -l / 2 + (i * l) / 7, 0.225, 0.14);
    t.castShadow = false;
    g.add(t);
  }
  const H = 1.42;
  g.add(maille(bloc(l, H, 0.1, 0.03), crepi, 0, 0.2, -p / 2));
  for (const s of [-1, 1]) {
    g.add(maille(bloc(0.1, H, p, 0.03), crepi, (s * l) / 2, 0.2, 0));
    for (const z of [-p / 2, p / 2]) g.add(maille(bloc(0.15, H + 0.08, 0.15, 0.03), bois, (s * l) / 2, 0.2, z));
  }
  // Une fenêtre ronde au fond.
  const rond = maille(new TorusGeometry(0.34, 0.04, 8, 32), bois, 0.75, 1.02, -p / 2 + 0.06);
  g.add(rond);
  const papier = new MeshStandardMaterial({
    color: '#fbf4e4',
    roughness: 0.95,
    emissive: new Color('#ffb45e'),
    emissiveIntensity: 0,
    transparent: true,
    side: DoubleSide,
  });
  const vitre = new Mesh(new CircleGeometry(0.33, 32), papier);
  vitre.position.set(0.75, 1.02, -p / 2 + 0.055);
  g.add(vitre);
  // La façade : linteau, deux panneaux fixes, deux qui coulissent.
  g.add(maille(bloc(l, 0.1, 0.12, 0.02), bois, 0, 1.55, p / 2));
  const panneau = (large: number) => {
    const m = new Mesh(new BoxGeometry(large, 1.32, 0.03), papier);
    m.castShadow = true;
    const cadre = (w: number, h: number, x: number, y: number) => m.add(maille(new BoxGeometry(w, h, 0.05), bois, x, y, 0));
    for (const s of [-1, 1]) {
      cadre(0.045, 1.32, (s * (large - 0.045)) / 2, 0);
      cadre(large, 0.045, 0, s * 0.64);
    }
    for (const y of [-0.22, 0.22]) cadre(large, 0.02, 0, y);
    cadre(0.02, 1.32, 0, 0);
    return m;
  };
  const w = l / 4;
  for (const s of [-1, 1]) {
    const f = panneau(w);
    f.position.set(s * (l / 2 - w / 2), 0.88, p / 2 - 0.01);
    g.add(f);
  }
  const portes = [-1, 1].map((s) => {
    const f = panneau(w);
    f.position.set((s * w) / 2, 0.88, p / 2 + 0.05);
    g.add(f);
    return f;
  }) as unknown as [Mesh, Mesh];
  // Une table basse et un coussin, visibles quand le toit se lève.
  g.add(maille(bloc(0.7, 0.06, 0.45, 0.02), bois, -1.05, 0.42, -0.6));
  for (const s of [-1, 1]) g.add(maille(bloc(0.06, 0.2, 0.4, 0.01), bois, -1.05 + s * 0.27, 0.22, -0.6));

  // Le toit de tuiles, un peu relevé aux bouts.
  const toit = new Group();
  const tuile = mat('#4c5560', 0.8);
  const versant = (s: number) => {
    const geo = new BufferGeometry().copy(new BoxGeometry(l + 1, 0.12, 1.72, 18, 1, 8) as unknown as BufferGeometry);
    const pos = geo.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const bas = (z * s) / 0.86;
      pos.setY(i, pos.getY(i) + 0.06 * bas * bas + 0.16 * Math.pow(Math.abs(x) / ((l + 1) / 2), 4) * (0.6 + 0.4 * bas));
    }
    geo.computeVertexNormals();
    const m = maille(geo, tuile, 0, 0.42, s * 0.78);
    m.rotation.x = s * 0.5;
    for (let i = 0; i <= 11; i++) {
      const x = -(l + 0.86) / 2 + (i * (l + 0.86)) / 11;
      const r = maille(
        new CylinderGeometry(0.045, 0.045, 1.7, 8).rotateX(Math.PI / 2),
        tuile,
        x,
        0.09 + 0.16 * Math.pow(Math.abs(x) / ((l + 1) / 2), 4),
        0,
      );
      m.add(r);
    }
    return m;
  };
  toit.add(versant(1), versant(-1));
  toit.add(maille(new CylinderGeometry(0.11, 0.11, l + 1.02, 12).rotateZ(Math.PI / 2), mat('#3b434d', 0.8), 0, 0.86, 0));
  for (const s of [-1, 1]) toit.add(boule(mat('#3b434d', 0.8), 0.15, 0.17, 0.15, s * (l / 2 + 0.52), 0.92, 0));
  // Les pignons.
  const pignon = new Shape();
  pignon.moveTo(-1.25, 0);
  pignon.lineTo(1.25, 0);
  pignon.lineTo(0, 0.74);
  pignon.closePath();
  for (const s of [-1, 1]) {
    const m = maille(new ExtrudeGeometry(pignon, { depth: 0.06, bevelEnabled: false }).rotateY(Math.PI / 2), crepi, s * (l / 2) - 0.03, 0.02, 0);
    toit.add(m);
  }
  toit.position.y = 1.62;
  g.add(toit);
  const lum = new PointLight('#ffb466', 0, 6, 1.6);
  lum.position.set(0, 1.1, 0.1);
  g.add(lum);
  return { g, toit, papier, portes, lum };
}

function pin() {
  const g = new Group();
  g.position.set(3.1, 0, -2.75);
  const ecorce = mat('#6d4c38');
  const c = new CatmullRomCurve3([
    new Vector3(0, -0.05, 0),
    new Vector3(0.2, 0.6, 0.02),
    new Vector3(-0.12, 1.25, 0.1),
    new Vector3(0.12, 1.95, 0),
    new Vector3(0, 2.7, -0.1),
  ]);
  const tronc = new TubeGeometry(c, 28, 0.2, 12);
  const p = tronc.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    const k = 1.25 - Math.min(1, Math.max(0, y / 2.8)) * 0.8;
    const centre = c.getPoint(Math.min(1, Math.max(0, y / 2.75)));
    p.setX(i, centre.x + (p.getX(i) - centre.x) * k);
    p.setZ(i, centre.z + (p.getZ(i) - centre.z) * k);
  }
  tronc.computeVertexNormals();
  g.add(maille(tronc, ecorce));
  // La branche basse, en avant : c'est là qu'on se perche.
  const b = new CatmullRomCurve3([new Vector3(0, 1.45, 0.1), new Vector3(-0.35, 1.85, 0.45), new Vector3(-0.7, 2.02, 0.75)]);
  g.add(maille(new TubeGeometry(b, 14, 0.085, 10), ecorce));
  const feuillage = new Group();
  const verts = ['#5f8551', '#6f9659', '#54784a'];
  (
    [
      [0, 3.0, -0.1, 0.95, 0.48],
      [0.95, 2.45, -0.25, 0.78, 0.38],
      [-0.75, 2.75, -0.5, 0.72, 0.36],
      [0.35, 2.05, -0.75, 0.75, 0.34],
      [-0.72, 1.86, 0.72, 0.62, 0.2],
      [1.0, 1.75, 0.3, 0.52, 0.27],
    ] as const
  ).forEach(([x, y, z, r, h], i) => {
    const t = maille(caillou(i * 3.1, 0.13, 3), mat(verts[i % 3]), x, y, z);
    t.scale.set(r, h, r * 0.92);
    feuillage.add(t);
  });
  g.add(feuillage);
  return { g, feuillage };
}

function lanterne() {
  const g = new Group();
  g.position.set(-0.35, 0, -2.75);
  const pierre = mat('#9b9a92');
  g.add(maille(new CylinderGeometry(0.3, 0.36, 0.16, 6), pierre, 0, 0.08, 0));
  g.add(maille(new CylinderGeometry(0.12, 0.15, 0.68, 12), pierre, 0, 0.48, 0));
  g.add(maille(new CylinderGeometry(0.32, 0.2, 0.14, 6), pierre, 0, 0.88, 0));
  const feu = new MeshStandardMaterial({ color: '#f7e2b8', roughness: 0.8, emissive: new Color('#ff9a3c'), emissiveIntensity: 0 });
  g.add(maille(new CylinderGeometry(0.2, 0.2, 0.3, 6), feu, 0, 1.1, 0));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    g.add(maille(new BoxGeometry(0.05, 0.32, 0.05), pierre, Math.sin(a) * 0.215, 1.1, Math.cos(a) * 0.215));
  }
  g.add(maille(new CylinderGeometry(0.06, 0.48, 0.26, 6), pierre, 0, 1.38, 0));
  g.add(boule(pierre, 0.08, 0.11, 0.08, 0, 1.57, 0));
  const lum = new PointLight('#ffa24d', 0, 6.5, 1.5);
  lum.position.set(0, 1.15, 0.45);
  g.add(lum);
  return { g, feu, lum };
}

function pont() {
  const g = new Group();
  g.position.set(PLACES.hashi[0], 0, PLACES.hashi[2]);
  const rouge = mat('#c23b26', 0.7);
  const bois = mat('#a9794f');
  const L = 4.0;
  const h = (x: number) => 0.56 * (1 - Math.pow((2 * x) / L, 2)) + 0.03;
  for (let i = 0; i < 17; i++) {
    const x = -L / 2 + 0.12 + (i * (L - 0.24)) / 16;
    const m = maille(bloc(0.225, 0.07, 0.95, 0.02), bois, x, h(x) - 0.03, 0);
    m.rotation.z = Math.atan((-0.56 * 8 * x) / (L * L));
    g.add(m);
  }
  for (const s of [-1, 1]) {
    const pts = Array.from({ length: 13 }, (_, i) => -L / 2 + 0.1 + (i * (L - 0.2)) / 12);
    g.add(maille(new TubeGeometry(new CatmullRomCurve3(pts.map((x) => new Vector3(x, h(x) + 0.36, s * 0.47))), 40, 0.035, 8), rouge));
    g.add(maille(new TubeGeometry(new CatmullRomCurve3(pts.map((x) => new Vector3(x, h(x) - 0.03, s * 0.47))), 40, 0.05, 8), rouge));
    for (const x of [-1.75, -0.9, 0, 0.9, 1.75]) {
      g.add(maille(new CylinderGeometry(0.04, 0.04, 0.44, 8), rouge, x, h(x) + 0.18, s * 0.47));
      g.add(boule(mat('#d9a648', 0.5), 0.055, 0.06, 0.055, x, h(x) + 0.43, s * 0.47));
    }
  }
  return g;
}

function boite() {
  const g = new Group();
  g.position.set(PLACES.hako[0], 0, PLACES.hako[2]);
  const bois = mat('#b07a45');
  const fer = mat('#3c3a3c', 0.6);
  const [l, p, h] = [1.25, 0.95, 0.72];
  g.add(maille(bloc(l, 0.07, p, 0.02), bois, 0, 0, 0));
  for (const s of [-1, 1]) {
    g.add(maille(bloc(l, h, 0.07, 0.02), bois, 0, 0, (s * (p - 0.07)) / 2));
    g.add(maille(bloc(0.07, h, p, 0.02), bois, (s * (l - 0.07)) / 2, 0, 0));
    g.add(maille(new BoxGeometry(0.09, h, 0.02), fer, s * 0.42, h / 2, p / 2 + 0.005));
  }
  g.add(maille(new BoxGeometry(0.2, 0.2, 0.03), mat('#d9a648', 0.5), 0, h - 0.1, p / 2 + 0.01));
  const couvercle = new Group();
  couvercle.position.set(0, h, -p / 2);
  couvercle.add(maille(bloc(l + 0.06, 0.1, p + 0.06, 0.03), bois, 0, 0, p / 2));
  for (const s of [-1, 1]) couvercle.add(maille(new BoxGeometry(0.09, 0.02, p + 0.07), fer, s * 0.42, 0.105, p / 2));
  g.add(couvercle);
  return { g, couvercle };
}

function fleur(c: string) {
  const g = new Group();
  const t = maille(new CylinderGeometry(0.014, 0.018, 0.32, 6), mat('#5f8551'), 0, 0.16, 0);
  const tete = new Group();
  tete.name = 'tete';
  tete.position.y = 0.34;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const p = boule(mat(c), 0.075, 0.025, 0.055, Math.cos(a) * 0.075, 0, Math.sin(a) * 0.075);
    p.rotation.y = -a;
    tete.add(p);
  }
  tete.add(boule(mat('#f0c14b'), 0.04, 0.035, 0.04, 0, 0.02, 0));
  tete.rotation.x = 0.45;
  g.add(t, tete, boule(mat('#6f9659'), 0.1, 0.02, 0.04, 0.07, 0.08, 0));
  return g;
}

export function construire(soir: boolean): Decor {
  const tout = new Group();
  // Le cadre : bois clair le jour, laque noire filetée d'or le soir.
  const cadre = mat(soir ? '#1f1a1c' : '#b98a5c', soir ? 0.28 : 0.75);
  tout.add(maille(plaque(11.1, 8.9, 0.7, 0.5, 0.09), cadre, 0, -0.72, 0));
  if (soir) tout.add(maille(plaque(11.12, 8.92, 0.7, 0.03, 0.09), mat('#c9983f', 0.4), 0, -0.36, 0));
  const pied = mat(soir ? '#141112' : '#8e6540', 0.6);
  for (const x of [-4.4, 4.4]) for (const z of [-3.4, 3.4]) tout.add(maille(bloc(0.9, 0.25, 0.7, 0.06), pied, x, -1.0, z));

  const herbe = new MeshStandardMaterial({ color: '#9db274', roughness: 1 });
  // La terre, avec le trou de l'étang.
  const sol = new Shape();
  const [X, Z, k] = [5.2, 4.1, 0.55];
  sol.moveTo(-X + k, -Z);
  sol.lineTo(X - k, -Z);
  sol.quadraticCurveTo(X, -Z, X, -Z + k);
  sol.lineTo(X, Z - k);
  sol.quadraticCurveTo(X, Z, X - k, Z);
  sol.lineTo(-X + k, Z);
  sol.quadraticCurveTo(-X, Z, -X, Z - k);
  sol.lineTo(-X, -Z + k);
  sol.quadraticCurveTo(-X, -Z, -X + k, -Z);
  const trou = flaque(ETANG.rx, ETANG.rz, 1.2);
  // L'axe des y du dessin devient -z une fois couché.
  sol.holes.push(
    new Shape(
      trou
        .getPoints()
        .map((q) => q.clone().set(q.x + ETANG.x, q.y - ETANG.z))
        .reverse(),
    ),
  );
  const terre = maille(new ExtrudeGeometry(sol, { depth: 0.36, bevelEnabled: false, curveSegments: 20 }).rotateX(-Math.PI / 2), herbe, 0, -0.36, 0);
  tout.add(terre);

  const sable = new MeshStandardMaterial({ map: texteSable(), roughness: 1 });
  const s = flaque(2.0, 1.55, 0.4, 0.05);
  const gs = plat(s, 0.012);
  const uv = gs.getAttribute('uv');
  const ps = gs.getAttribute('position');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, ps.getX(i) / 4.4 + 0.5, ps.getZ(i) / 4.4 + 0.5);
  const lit = new Mesh(gs, sable);
  lit.receiveShadow = true;
  lit.position.set(-2.9, 0.002, 1.75);
  tout.add(lit);

  // L'étang.
  tout.add(maille(plat(flaque(ETANG.rx + 0.1, ETANG.rz + 0.1, 1.2), 0.02), mat('#3f5d5c'), ETANG.x, -0.37, ETANG.z));
  const eau = new MeshStandardMaterial({ color: '#5fa3a6', roughness: 0.12, metalness: 0.05, transparent: true, opacity: 0.82 });
  const nappe = new Mesh(plat(flaque(ETANG.rx + 0.04, ETANG.rz + 0.04, 1.2), 0.01), eau);
  nappe.position.set(ETANG.x, -0.13, ETANG.z);
  nappe.receiveShadow = true;
  tout.add(nappe);
  const pierres = ['#a5a399', '#8f8d85', '#b5b2a6'];
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + 0.07 * Math.sin(i * 5);
    const r = 1.06 + 0.04 * Math.sin(i * 7);
    const kk = 1 + 0.07 * Math.sin(-a * 3 + 1.2) + 0.042 * Math.sin(-a * 5 + 2.4);
    const x = ETANG.x + Math.cos(a) * ETANG.rx * r * kk;
    const z = ETANG.z + Math.sin(a) * ETANG.rz * r * kk;
    // On laisse la rive libre là où l'on se tient, et aux deux bouts du pont.
    if (Math.abs(z - PLACES.hashi[2]) < 0.6 || x > 5 || (x < 1.1 && z > 1.9)) continue;
    const t = maille(caillou(i, 0.18, 1), mat(pierres[i % 3]), x, 0.02, z);
    const e = 0.15 + 0.07 * Math.abs(Math.sin(i * 3.3));
    t.scale.set(e * 1.2, e * 0.7, e);
    t.rotation.y = i;
    tout.add(t);
  }
  for (const [x, z, r] of [
    [3.6, 2.35, 0.24],
    [3.95, 1.95, 0.17],
    [1.75, 2.45, 0.19],
  ]) {
    const n = maille(new CylinderGeometry(r, r, 0.02, 24, 1, false, 0.35, Math.PI * 2 - 0.6), mat('#6f9a4c'), x, -0.1, z);
    tout.add(n);
  }
  const lotus = fleur('#f3b6c3').getObjectByName('tete')!;
  lotus.position.set(3.6, -0.05, 2.35);
  lotus.scale.setScalar(1.3);
  tout.add(lotus);

  // Le rocher plat, au milieu du sable.
  const roc = maille(caillou(4.2, 0.1, 3), mat('#918f88'), PLACES.iwa[0], 0.2, PLACES.iwa[2]);
  roc.scale.set(0.95, 0.46, 0.78);
  tout.add(roc);
  const petit = maille(caillou(9, 0.16, 2), mat('#a5a399'), -4.72, 0.1, 2.2);
  petit.scale.set(0.35, 0.3, 0.3);
  tout.add(petit);

  // Le chemin de pas japonais, de la porte au jardin.
  for (const [x, z, r] of [
    [-2.55, -0.55, 0.3],
    [-1.9, -0.12, 0.25],
    [-1.25, 0.25, 0.28],
    [-0.5, 0.6, 0.33],
    [0.05, 1.3, 0.25],
    [0.35, 2.05, 0.28],
  ]) {
    const t = maille(caillou(x * 9, 0.08, 2), mat('#b5b2a6'), x, 0.0, z);
    t.scale.set(r, 0.045, r * 0.82);
    tout.add(t);
  }

  // Des bosses de mousse et des touffes.
  const mousse = ['#7f9a58', '#8ba763', '#738d50'];
  (
    [
      [4.5, -3.1, 0.75, 0.3],
      [1.65, -3.2, 0.6, 0.2],
      [-4.75, -0.3, 0.45, 0.2],
      [4.75, -0.6, 0.45, 0.22],
      [-0.5, 3.55, 0.55, 0.17],
      [-4.7, 3.45, 0.45, 0.2],
      [0.75, -0.75, 0.5, 0.13],
      [1.1, 3.7, 0.4, 0.16],
    ] as const
  ).forEach(([x, z, r, h], i) => {
    const m = maille(caillou(i * 1.9, 0.1, 3), mat(mousse[i % 3]), x, 0, z);
    m.scale.set(r, h, r * 0.85);
    tout.add(m);
  });
  const brin = new CylinderGeometry(0.004, 0.016, 0.3, 4);
  for (let i = 0; i < 42; i++) {
    const x = -5 + ((i * 2.71) % 10);
    const z = -3.8 + ((i * 1.93) % 7.6);
    const dansEau = ((x - ETANG.x) / 2.3) ** 2 + ((z - ETANG.z) / 1.8) ** 2 < 1;
    const dansSable = ((x + 2.9) / 2.1) ** 2 + ((z - 1.75) / 1.65) ** 2 < 1;
    const dansMaison = x < -0.8 && z < -0.7;
    if (dansEau || dansSable || dansMaison) continue;
    for (const s of [-1, 0, 1]) {
      const b = maille(brin, mat('#7f9a58'), x + s * 0.04, 0.12, z);
      b.rotation.z = s * -0.35;
      b.castShadow = false;
      tout.add(b);
    }
  }

  // Le torii, au fond.
  const t = new Group();
  t.position.set(1.05, 0, -3.35);
  const rouge = mat('#c8412c', 0.75);
  for (const s of [-1, 1]) {
    t.add(maille(new CylinderGeometry(0.08, 0.1, 1.75, 14), rouge, s * 0.62, 0.87, 0));
    t.add(maille(new CylinderGeometry(0.125, 0.14, 0.16, 14), mat('#33292a'), s * 0.62, 0.08, 0));
  }
  t.add(maille(bloc(1.6, 0.1, 0.11, 0.02), rouge, 0, 1.36, 0));
  t.add(maille(bloc(1.95, 0.12, 0.16, 0.03), rouge, 0, 1.72, 0));
  t.add(maille(bloc(2.1, 0.09, 0.24, 0.03), mat('#33292a'), 0, 1.83, 0));
  t.add(maille(bloc(0.14, 0.26, 0.06, 0.02), mat('#d9a648', 0.5), 0, 1.46, 0.03));
  t.scale.setScalar(0.95);
  tout.add(t);

  const fleurs: Group[] = [];
  const teintes = ['#e8788a', '#f6efe6', '#7f8fd0', '#f0b0bd'];
  (
    [
      [0.55, -2.35],
      [0.95, -2.05],
      [1.4, -2.4],
      [0.75, -1.75],
      [1.75, -1.95],
      [-4.6, 0.25],
      [-4.25, -0.1],
      [4.55, 3.3],
      [4.2, 3.55],
      [-0.95, 3.4],
      [0.1, 3.65],
    ] as const
  ).forEach(([x, z], i) => {
    const f = fleur(teintes[i % teintes.length]);
    f.position.set(x, 0, z);
    f.rotation.y = i * 1.3;
    f.scale.setScalar(1.1 + 0.25 * Math.sin(i * 4));
    fleurs.push(f);
    tout.add(f);
  });

  const m = maison();
  const p = pin();
  const l = lanterne();
  const b = boite();
  tout.add(m.g, p.g, l.g, pont(), b.g);

  // La neige posée : une couche sur le toit, l'arbre, le rocher, le sol.
  const neige = new Group();
  const blanc = new MeshStandardMaterial({ color: '#f6f9fc', roughness: 1, transparent: true, opacity: 0 });
  const couche = (o: Mesh, parent: Group) => {
    o.material = blanc as Material;
    o.castShadow = false;
    parent.add(o);
  };
  const nappeNeige = new Mesh(new ExtrudeGeometry(sol, { depth: 0.012, bevelEnabled: false, curveSegments: 20 }).rotateX(-Math.PI / 2), blanc);
  nappeNeige.receiveShadow = true;
  nappeNeige.position.y = 0.014;
  neige.add(nappeNeige);
  const g2 = new IcosahedronGeometry(1, 3);
  const surRoc = new Mesh(g2, blanc);
  surRoc.position.set(PLACES.iwa[0], 0.42, PLACES.iwa[2]);
  surRoc.scale.set(0.78, 0.26, 0.62);
  neige.add(surRoc);
  p.feuillage.children.slice(0, 6).forEach((f) => {
    const n = new Mesh(g2, blanc);
    n.position.copy(f.position).y += f.scale.y * 0.42;
    n.scale.set(f.scale.x * 0.8, f.scale.y * 0.66, f.scale.z * 0.8);
    couche(n, p.feuillage);
  });
  for (const v of m.toit.children.slice(0, 2)) {
    const n = new Mesh(new BoxGeometry(MAISON.l + 0.9, 0.1, 1.6), blanc);
    n.position.y = 0.14;
    couche(n, v as unknown as Group);
  }
  neige.userData.matiere = blanc;
  tout.add(neige);

  return {
    tout,
    toit: m.toit,
    papier: m.papier,
    portes: m.portes,
    couvercle: b.couvercle,
    lanterne: l.feu,
    lumieres: [m.lum, l.lum],
    eau,
    feuillage: p.feuillage,
    fleurs,
    herbe,
    sable,
    neige,
  };
}

/** Un anneau dans l'eau, qui s'élargit et s'efface. */
export function ronde(): Mesh {
  const m = new Mesh(
    new TorusGeometry(0.3, 0.018, 6, 40).rotateX(Math.PI / 2),
    new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.7, depthWrite: false }),
  );
  m.position.y = -0.1;
  return m;
}
