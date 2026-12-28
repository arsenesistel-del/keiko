// 箱庭 Le plateau : la mousse, le sable ratissé, la maison, l'étang et son pont, le pin, la source
// chaude. Et ce qui s'y ajoute à mesure qu'il avance : un carillon, un cerisier, une cascade…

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
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PointLight,
  Shape,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  TubeGeometry,
  Vector3,
  type Object3D,
} from 'three';
import type { Lieu } from '../lexique';
import type { Pousse } from '../pousses';
import { bloc, boule, caillou, fondre, habiller, maille, mat, plaque } from './matiere';
import { des, eau, feuillage, herbe, parterre } from './nature';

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
  onsen: [-4.1, -0.3, 3.05],
  torii: [1.0, 0, -2.75],
};
export const ETANG = { x: 2.6, z: 1.7, rx: 1.95, rz: 1.45 };
export const MAISON = { x: -2.75, z: -2.35, l: 3.3, p: 2.5 };
export const SOURCE = { x: -4.1, z: 3.05, rx: 0.82, rz: 0.72 };
/** Sous l'avant-toit : les lanternes rouges, et le carillon. */
export const LANTERNES = [
  [-4.25, 1.28, -0.78],
  [-1.25, 1.28, -0.78],
] as const;

export interface Decor {
  tout: Group;
  toit: Group;
  /** Les panneaux de papier, éclairés de l'intérieur. */
  papier: MeshStandardMaterial;
  portes: [Mesh, Mesh];
  couvercle: Group;
  /** Tout ce qui s'allume : la lanterne de pierre, les lanternes de papier. */
  feux: MeshStandardMaterial[];
  lumieres: PointLight[];
  eau: ReturnType<typeof eau>;
  /** Se balance au vent, d'un bloc. */
  balance: Object3D[];
  fleurs: { ouvrir: (k: number) => void };
  /** Les petites choses qui vivent seules : carillon, bascule de bambou, carpes au vent. */
  vivants: ((t: number, vent: number, dt: number) => void)[];
  /** D'où monte la vapeur, d'où partent les halos. */
  halos: { p: Vector3; r: number; couleur: string }[];
  petales: string;
}

/** Le sable et ses sillons, tracés au râteau autour du rocher. */
function texteSable(): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d')!;
  g.fillStyle = '#ece1c8';
  g.fillRect(0, 0, 512, 512);
  g.lineWidth = 3;
  // Autour du rocher, le râteau tourne en rond ; ailleurs il file droit.
  const [rx, ry] = [512 * (0.5 - 1 / 4.4), 512 * (0.5 + 0.4 / 4.4)];
  for (const [coul, d] of [
    ['#d3c49f', 0],
    ['#f9f2e1', 4],
  ] as const) {
    g.strokeStyle = coul;
    for (let y = -20; y < 540; y += 15) {
      g.beginPath();
      for (let x = 0; x <= 512; x += 6) {
        const yy = y + d + Math.sin(x / 74) * 7;
        if (x) g.lineTo(x, yy);
        else g.moveTo(x, yy);
      }
      g.stroke();
    }
  }
  g.fillStyle = '#ece1c8';
  g.beginPath();
  g.ellipse(rx, ry, 188, 160, 0, 0, 7);
  g.fill();
  for (let r = 118; r < 196; r += 15)
    for (const [coul, d] of [
      ['#d3c49f', 0],
      ['#f9f2e1', 4],
    ] as const) {
      g.strokeStyle = coul;
      g.beginPath();
      g.ellipse(rx, ry, r + d, (r + d) * 0.85, 0, 0, 7);
      g.stroke();
    }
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

/** Du papier éclairé de l'intérieur. */
const lumineux = (couleur: string, feu: string) =>
  new MeshStandardMaterial({ color: couleur, roughness: 0.85, emissive: new Color(feu), emissiveIntensity: 0 });

/** Une lanterne de papier, ses cercles de bambou et son pompon. */
function chochin(papier: MeshStandardMaterial, r = 0.15): Group {
  const g = new Group();
  const noir = mat('#2c2422');
  const b = new Mesh(new SphereGeometry(1, 18, 14), papier);
  b.scale.set(r, r * 1.22, r);
  g.add(b);
  for (let i = -2; i <= 2; i++) {
    const y = i * r * 0.42;
    const rr = r * Math.sqrt(1 - (y / (r * 1.22)) ** 2);
    const c = maille(new TorusGeometry(rr, 0.005, 4, 20).rotateX(Math.PI / 2), mat('#8c2f24'), 0, y, 0);
    c.castShadow = false;
    g.add(c);
  }
  for (const s of [-1, 1]) g.add(maille(new CylinderGeometry(r * 0.5, r * 0.5, 0.035, 14), noir, 0, s * r * 1.18, 0));
  g.add(maille(new CylinderGeometry(0.006, 0.006, 0.16, 4), noir, 0, r * 1.18 + 0.08, 0));
  g.add(maille(new CylinderGeometry(0.008, 0.022, 0.1, 6), mat('#d9a648'), 0, -r * 1.18 - 0.07, 0));
  fondre(g);
  return g;
}

function maison(feuPapier: MeshStandardMaterial) {
  const g = new Group();
  g.position.set(MAISON.x, 0, MAISON.z);
  const { l, p } = MAISON;
  const bois = mat('#6f4931');
  const boisClair = mat('#b0804f');
  const crepi = mat('#f2e8d5');
  g.add(maille(bloc(l + 0.35, 0.2, p + 0.6, 0.05), boisClair, 0, 0.02, 0.14));
  // Les pilotis, sous la galerie.
  for (let i = 0; i < 5; i++) g.add(maille(new CylinderGeometry(0.06, 0.07, 0.12, 8), mat('#8f8d85'), -l / 2 + (i * l) / 4, 0.0, p / 2 + 0.36));
  // Les tatamis et leurs galons, puis les lames de la galerie.
  for (const x of [-1.08, 0, 1.08])
    for (const z of [-0.6, 0.5]) {
      const t = maille(bloc(1.03, 0.022, 1.06, 0.005), mat((x === 0) === z > 0 ? '#c9c88e' : '#bfc083'), x, 0.215, z);
      t.castShadow = false;
      g.add(t);
      for (const s of [-1, 1]) {
        const b = maille(new BoxGeometry(0.04, 0.006, 1.05), mat('#4b5a40'), x + s * 0.495, 0.24, z);
        b.castShadow = false;
        g.add(b);
      }
    }
  for (let i = 1; i < 14; i++) {
    const t = maille(new BoxGeometry(0.014, 0.006, 0.34), bois, -l / 2 + (i * l) / 14, 0.222, p / 2 + 0.24);
    t.castShadow = false;
    g.add(t);
  }
  const H = 1.42;
  g.add(maille(bloc(l, H, 0.1, 0.03), crepi, 0, 0.2, -p / 2));
  g.add(maille(bloc(l, 0.32, 0.12, 0.02), bois, 0, 0.2, -p / 2));
  for (const s of [-1, 1]) {
    g.add(maille(bloc(0.1, H, p, 0.03), crepi, (s * l) / 2, 0.2, 0));
    // Un soubassement de planches, à la japonaise.
    g.add(maille(bloc(0.125, 0.5, p - 0.1, 0.015), bois, (s * l) / 2, 0.2, 0));
    for (const z of [-p / 2, 0, p / 2]) g.add(maille(bloc(0.15, H + 0.08, 0.13, 0.03), bois, (s * l) / 2, 0.2, z));
  }
  const papier = new MeshStandardMaterial({
    color: '#fbf4e4',
    roughness: 0.95,
    emissive: new Color('#ffb45e'),
    emissiveIntensity: 0,
    transparent: true,
    side: DoubleSide,
  });
  // Une fenêtre ronde au fond, et ses croisillons.
  g.add(maille(new TorusGeometry(0.34, 0.04, 8, 32), bois, 0.75, 1.02, -p / 2 + 0.06));
  const vitre = new Mesh(new CircleGeometry(0.33, 32), papier);
  vitre.position.set(0.75, 1.02, -p / 2 + 0.055);
  g.add(vitre);
  for (const a of [-0.13, 0.13]) {
    g.add(
      maille(new BoxGeometry(0.016, 0.62, 0.02), bois, 0.75 + a, 1.02, -p / 2 + 0.065),
      maille(new BoxGeometry(0.62, 0.016, 0.02), bois, 0.75, 1.02 + a, -p / 2 + 0.065),
    );
  }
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
    // Du bois en bas, des carreaux de papier au-dessus.
    m.add(maille(new BoxGeometry(large - 0.05, 0.3, 0.042), mat('#b0804f'), 0, -0.48, 0));
    for (const y of [-0.32, -0.03, 0.26]) cadre(large, 0.018, 0, y + 0.05);
    for (const x of [-large / 6, large / 6]) cadre(0.016, 0.98, x, 0.15);
    m.userData.vif = true;
    fondre(m);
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

  // Dedans, visibles quand le toit se lève : une table basse, des coussins, une alcôve et son rouleau.
  g.add(maille(bloc(0.72, 0.055, 0.5, 0.02), bois, -1.0, 0.44, -0.62));
  for (const s of [-1, 1]) for (const z of [-1, 1]) g.add(maille(bloc(0.055, 0.22, 0.055, 0.01), bois, -1.0 + s * 0.3, 0.22, -0.62 + z * 0.19));
  g.add(
    maille(bloc(0.42, 0.07, 0.42, 0.03), mat('#a8433a'), -0.38, 0.235, -0.72),
    maille(bloc(0.42, 0.07, 0.42, 0.03), mat('#4c6fb0'), -1.32, 0.235, -0.02),
  );
  g.add(
    boule(mat('#3d5a4a', 0.4), 0.09, 0.075, 0.09, -1.12, 0.56, -0.66),
    maille(new CylinderGeometry(0.04, 0.034, 0.055, 12), mat('#eadfc8', 0.5), -0.88, 0.52, -0.55),
  );
  g.add(
    maille(new BoxGeometry(0.3, 0.72, 0.012), mat('#efe4cd'), -0.85, 1.06, -p / 2 + 0.062),
    maille(new BoxGeometry(0.2, 0.52, 0.014), mat('#fdfaf2'), -0.85, 1.06, -p / 2 + 0.064),
  );
  // Sur le rouleau, un ensō tracé d'un coup.
  const enso = maille(new TorusGeometry(0.066, 0.011, 5, 24, 5.4), mat('#2a2224'), -0.85, 1.1, -p / 2 + 0.073);
  enso.rotation.z = 1.2;
  g.add(enso);
  g.add(
    maille(bloc(0.5, 0.12, 0.24, 0.02), boisClair, 0.95, 0.23, -0.98),
    maille(new CylinderGeometry(0.045, 0.06, 0.18, 12), mat('#35627f', 0.4), 1.05, 0.44, -0.98),
  );
  for (const a of [-0.35, 0.1, 0.5]) {
    const b = maille(new CylinderGeometry(0.005, 0.007, 0.3, 5), mat('#6d4c38'), 1.05 + a * 0.13, 0.65, -0.98);
    b.rotation.z = -a;
    g.add(b, boule(mat('#e8788a'), 0.028, 0.028, 0.028, 1.05 + a * 0.27, 0.78, -0.98));
  }

  // Le toit : chaque tuile est posée, et le toit se relève aux bouts.
  const toit = new Group();
  const tuiles = [mat('#4b5663', 0.75), mat('#566270', 0.75), mat('#434d59', 0.75)];
  const faite = mat('#38414b', 0.75);
  const large = l + 1;
  const courbe = (x: number, bas: number) => 0.075 * bas * bas + 0.17 * Math.pow(Math.abs(x) / (large / 2), 4) * (0.6 + 0.4 * bas);
  const r = des(11);
  const versant = (s: number) => {
    const v = new Group();
    const geo = new BufferGeometry().copy(new BoxGeometry(large, 0.07, 1.72, 18, 1, 8) as unknown as BufferGeometry);
    const pos = geo.getAttribute('position');
    for (let i = 0; i < pos.count; i++) pos.setY(i, pos.getY(i) + courbe(pos.getX(i), (pos.getZ(i) * s) / 0.86));
    geo.computeVertexNormals();
    v.add(maille(geo, faite));
    const demi = new CylinderGeometry(s > 0 ? 0.088 : 0.1, s > 0 ? 0.1 : 0.088, 0.24, 6, 1, true, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2);
    const [cols, rangs] = [22, 8];
    for (let c = 0; c < cols; c++)
      for (let q = 0; q < rangs; q++) {
        const x = -(large - 0.18) / 2 + (c * (large - 0.18)) / (cols - 1);
        const z = s * (-0.74 + (q * 1.52) / (rangs - 1));
        const t = maille(demi, tuiles[Math.floor(r() * 3)], x, 0.03 + courbe(x, (z * s) / 0.86) + 0.004 * q, z);
        t.rotation.x = s * 0.09;
        t.scale.set(1, 0.72, 1);
        v.add(t);
        // Le disque au bout de chaque rang.
        if (q === rangs - 1)
          v.add(maille(new CylinderGeometry(0.082, 0.082, 0.02, 10).rotateX(Math.PI / 2), faite, x, 0.04 + courbe(x, 1), z + s * 0.12));
      }
    v.position.set(0, 0.42, s * 0.78);
    v.rotation.x = s * 0.5;
    return v;
  };
  toit.add(versant(1), versant(-1));
  toit.add(maille(new CylinderGeometry(0.1, 0.12, l + 1.02, 12).rotateZ(Math.PI / 2), faite, 0, 0.88, 0));
  toit.add(maille(bloc(l + 0.9, 0.1, 0.14, 0.03), tuiles[1], 0, 0.93, 0));
  for (const s of [-1, 1]) {
    // Les onigawara, au bout du faîte.
    toit.add(boule(faite, 0.12, 0.2, 0.16, s * (l / 2 + 0.5), 0.96, 0), boule(faite, 0.05, 0.13, 0.05, s * (l / 2 + 0.56), 1.13, 0));
  }
  const pignon = new Shape();
  pignon.moveTo(-1.25, 0);
  pignon.lineTo(1.25, 0);
  pignon.lineTo(0, 0.74);
  pignon.closePath();
  for (const s of [-1, 1]) {
    toit.add(maille(new ExtrudeGeometry(pignon, { depth: 0.06, bevelEnabled: false }).rotateY(Math.PI / 2), crepi, s * (l / 2) - 0.03, 0.02, 0));
    toit.add(maille(bloc(0.05, 0.6, 0.09, 0.01), bois, s * (l / 2 + 0.03), 0.04, 0));
  }
  toit.position.y = 1.62;
  toit.userData.vif = true;
  fondre(toit);
  g.add(toit);
  // Les lanternes rouges pendent de l'avant-toit, et montent avec lui.
  const lampions = LANTERNES.map(([x, y, z]) => {
    const c = chochin(feuPapier, 0.155);
    c.position.set(x - MAISON.x, y - 1.62, z - MAISON.z);
    toit.add(c);
    return c;
  });
  // Un rideau court au-dessus de la porte.
  for (let i = 0; i < 4; i++) {
    const n = maille(bloc(0.4, 0.3, 0.016, 0.005), mat('#2f5277'), -0.63 + i * 0.42, 1.25, p / 2 + 0.115);
    n.rotation.x = 0.05;
    g.add(n);
    const rond = maille(new CircleGeometry(0.075, 18), mat('#f2e8d5'), -0.63 + i * 0.42, 1.4, p / 2 + 0.128);
    rond.castShadow = false;
    g.add(rond);
  }
  // La pierre du seuil, et deux paires de geta.
  const seuil = maille(caillou(2.2, 0.06, 2), mat('#a5a399'), 0, 0.02, p / 2 + 0.66);
  seuil.scale.set(0.42, 0.1, 0.2);
  g.add(seuil);
  for (const x of [-0.13, 0.02])
    g.add(
      maille(bloc(0.09, 0.03, 0.18, 0.01), bois, x, 0.12, p / 2 + 0.64),
      maille(bloc(0.075, 0.012, 0.02, 0.004), mat('#c8382a'), x, 0.152, p / 2 + 0.61),
    );
  const lum = new PointLight('#ffb466', 0, 6, 1.6);
  lum.position.set(0, 1.1, 0.1);
  g.add(lum);
  return { g, toit, papier, portes, lum, lampions };
}

function pin(tons: string[], coeur: string) {
  const g = new Group();
  g.position.set(3.1, 0, -2.75);
  const ecorce = mat('#6b4a38');
  const c = new CatmullRomCurve3([
    new Vector3(0, -0.05, 0),
    new Vector3(0.2, 0.6, 0.02),
    new Vector3(-0.12, 1.25, 0.1),
    new Vector3(0.12, 1.95, 0),
    new Vector3(0, 2.7, -0.1),
  ]);
  const tronc = new TubeGeometry(c, 34, 0.2, 14);
  const p = tronc.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    const centre = c.getPoint(Math.min(1, Math.max(0, y / 2.75)));
    const a = Math.atan2(p.getZ(i) - centre.z, p.getX(i) - centre.x);
    // Les plaques de l'écorce, et le pied qui s'évase.
    const k =
      (1.25 - Math.min(1, Math.max(0, y / 2.8)) * 0.8 + 0.35 * Math.max(0, 0.3 - y)) *
      (1 + 0.07 * Math.sin(a * 5 + y * 9) + 0.04 * Math.sin(y * 26 + a * 2));
    p.setX(i, centre.x + (p.getX(i) - centre.x) * k);
    p.setZ(i, centre.z + (p.getZ(i) - centre.z) * k);
  }
  tronc.computeVertexNormals();
  g.add(maille(tronc, ecorce));
  for (let i = 0; i < 5; i++) {
    const a = i * 1.26 + 0.4;
    const q = new CatmullRomCurve3([
      new Vector3(Math.cos(a) * 0.12, 0.2, Math.sin(a) * 0.12),
      new Vector3(Math.cos(a) * 0.32, 0.04, Math.sin(a) * 0.32),
      new Vector3(Math.cos(a) * 0.55, -0.05, Math.sin(a) * 0.55),
    ]);
    g.add(maille(new TubeGeometry(q, 8, 0.065, 7), ecorce));
  }
  // Les branches ; la basse, en avant : c'est là qu'on se perche.
  for (const b of [
    [new Vector3(0, 1.45, 0.1), new Vector3(-0.35, 1.85, 0.45), new Vector3(-0.7, 2.02, 0.75)],
    [new Vector3(0.05, 1.7, 0), new Vector3(0.5, 2.1, -0.1), new Vector3(0.95, 2.35, -0.25)],
    [new Vector3(0.05, 1.3, 0.05), new Vector3(0.5, 1.55, 0.15), new Vector3(0.95, 1.65, 0.3)],
  ])
    g.add(maille(new TubeGeometry(new CatmullRomCurve3(b), 14, 0.075, 9), ecorce));
  const f = feuillage(
    [
      { x: 0, y: 3.0, z: -0.1, r: 0.98, h: 0.46 },
      { x: 0.95, y: 2.45, z: -0.25, r: 0.8, h: 0.36 },
      { x: -0.78, y: 2.75, z: -0.5, r: 0.75, h: 0.34 },
      { x: 0.35, y: 2.05, z: -0.75, r: 0.78, h: 0.32 },
      { x: -0.72, y: 1.84, z: 0.72, r: 0.64, h: 0.19 },
      { x: 1.0, y: 1.75, z: 0.3, r: 0.56, h: 0.25 },
    ],
    tons,
    coeur,
    'aiguille',
    520,
  );
  f.userData.vif = true;
  fondre(f);
  g.add(f);
  return { g, f };
}

function lanterne(feu: MeshStandardMaterial) {
  const g = new Group();
  g.position.set(-0.35, 0, -2.75);
  const pierre = mat('#9b9a92');
  g.add(maille(new CylinderGeometry(0.3, 0.36, 0.16, 6), pierre, 0, 0.08, 0));
  g.add(maille(new CylinderGeometry(0.12, 0.15, 0.68, 12), pierre, 0, 0.48, 0));
  g.add(maille(new TorusGeometry(0.135, 0.022, 6, 16).rotateX(Math.PI / 2), pierre, 0, 0.5, 0));
  g.add(maille(new CylinderGeometry(0.32, 0.2, 0.14, 6), pierre, 0, 0.88, 0));
  const f = new Mesh(new CylinderGeometry(0.2, 0.2, 0.3, 6), feu);
  f.position.y = 1.1;
  g.add(f);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    g.add(maille(new BoxGeometry(0.05, 0.32, 0.05), pierre, Math.sin(a) * 0.215, 1.1, Math.cos(a) * 0.215));
  }
  g.add(maille(new CylinderGeometry(0.06, 0.48, 0.26, 6), pierre, 0, 1.38, 0));
  g.add(boule(pierre, 0.08, 0.11, 0.08, 0, 1.57, 0));
  // Un peu de mousse sur l'épaule de pierre.
  const m = boule(mat('#7f9a58'), 0.17, 0.05, 0.13, -0.17, 1.4, 0.12);
  m.rotation.set(0.35, 0, 0.4);
  g.add(m);
  const lum = new PointLight('#ffa24d', 0, 6.5, 1.5);
  lum.position.set(0, 1.15, 0.45);
  g.add(lum);
  return { g, lum };
}

function pont() {
  const g = new Group();
  g.position.set(PLACES.hashi[0], 0, PLACES.hashi[2]);
  const rouge = mat('#c23b26', 0.7);
  const bois = [mat('#a9794f'), mat('#b5865a'), mat('#9c6e46')];
  const L = 4.0;
  const h = (x: number) => 0.56 * (1 - Math.pow((2 * x) / L, 2)) + 0.03;
  for (let i = 0; i < 17; i++) {
    const x = -L / 2 + 0.12 + (i * (L - 0.24)) / 16;
    const m = maille(bloc(0.22, 0.07, 0.95 + 0.02 * Math.sin(i * 7), 0.02), bois[(i * 7) % 3], x, h(x) - 0.03, 0);
    m.rotation.z = Math.atan((-0.56 * 8 * x) / (L * L));
    g.add(m);
  }
  for (const s of [-1, 1]) {
    const pts = Array.from({ length: 13 }, (_, i) => -L / 2 + 0.1 + (i * (L - 0.2)) / 12);
    const rampe = (y: number, r: number) =>
      g.add(maille(new TubeGeometry(new CatmullRomCurve3(pts.map((x) => new Vector3(x, h(x) + y, s * 0.47))), 40, r, 8), rouge));
    rampe(0.36, 0.035);
    rampe(0.2, 0.018);
    rampe(-0.03, 0.05);
    for (const x of [-1.75, -0.9, 0, 0.9, 1.75]) {
      g.add(maille(new CylinderGeometry(0.04, 0.04, 0.44, 8), rouge, x, h(x) + 0.18, s * 0.47));
      g.add(maille(new CylinderGeometry(0.048, 0.048, 0.05, 10), mat('#2c2422'), x, h(x) + 0.39, s * 0.47));
      g.add(boule(mat('#e0ad48', 0.5), 0.05, 0.062, 0.05, x, h(x) + 0.45, s * 0.47));
    }
  }
  return g;
}

function boite() {
  const g = new Group();
  g.position.set(PLACES.hako[0], 0, PLACES.hako[2]);
  const bois = mat('#b07a45');
  const veine = mat('#9a6738');
  const fer = mat('#3c3a3c', 0.55);
  const or = mat('#e0ad48', 0.5);
  const [l, p, h] = [1.25, 0.95, 0.72];
  g.add(maille(bloc(l, 0.07, p, 0.02), bois, 0, 0, 0));
  for (const s of [-1, 1]) {
    g.add(maille(bloc(l, h, 0.07, 0.02), bois, 0, 0, (s * (p - 0.07)) / 2));
    g.add(maille(bloc(0.07, h, p, 0.02), bois, (s * (l - 0.07)) / 2, 0, 0));
    g.add(maille(new BoxGeometry(0.09, h, 0.02), fer, s * 0.42, h / 2, p / 2 + 0.005));
    for (const y of [0.12, 0.36, 0.6]) g.add(boule(or, 0.018, 0.018, 0.012, s * 0.42, y, p / 2 + 0.018));
    for (const z of [-1, 1]) g.add(maille(bloc(0.12, 0.12, 0.12, 0.02), fer, s * (l / 2 - 0.05), 0, z * (p / 2 - 0.05)));
  }
  for (const y of [0.24, 0.48]) g.add(maille(new BoxGeometry(l - 0.02, 0.012, 0.01), veine, 0, y, p / 2 + 0.002));
  g.add(
    maille(new BoxGeometry(0.22, 0.2, 0.03), or, 0, h - 0.1, p / 2 + 0.01),
    maille(new BoxGeometry(0.03, 0.06, 0.01), fer, 0, h - 0.12, p / 2 + 0.03),
  );
  const couvercle = new Group();
  couvercle.position.set(0, h, -p / 2);
  couvercle.add(maille(bloc(l + 0.06, 0.1, p + 0.06, 0.03), bois, 0, 0, p / 2));
  for (const s of [-1, 1]) couvercle.add(maille(new BoxGeometry(0.09, 0.02, p + 0.07), fer, s * 0.42, 0.105, p / 2));
  couvercle.userData.vif = true;
  fondre(couvercle);
  g.add(couvercle);
  return { g, couvercle };
}

/** La source chaude : un rond de pierres, une eau laiteuse, un seau de bois. */
function source() {
  const g = new Group();
  const { x, z, rx, rz } = SOURCE;
  const pierres = ['#9b9a92', '#86857d', '#aeaca1'];
  for (let i = 0; i < 15; i++) {
    const a = (i / 15) * Math.PI * 2;
    const t = maille(caillou(i * 2.7, 0.18, 1), mat(pierres[i % 3]), x + Math.cos(a) * rx * 1.05, 0.02, z + Math.sin(a) * rz * 1.05);
    const e = 0.17 + 0.06 * Math.abs(Math.sin(i * 2.9));
    t.scale.set(e * 1.1, e * (0.75 + 0.35 * +(a > Math.PI)), e);
    t.rotation.y = i * 1.7;
    g.add(t);
  }
  const eauSource = new MeshStandardMaterial({ color: '#a7cfca', roughness: 0.25, transparent: true, opacity: 0.86 });
  const n = new Mesh(new CircleGeometry(1, 28).rotateX(-Math.PI / 2), eauSource);
  n.scale.set(rx, 1, rz);
  n.position.set(x, 0.075, z);
  n.receiveShadow = true;
  g.add(n);
  const s = new Group();
  s.position.set(x + 0.98, 0, z + 0.42);
  s.add(maille(new CylinderGeometry(0.13, 0.11, 0.16, 14), mat('#c99b62'), 0, 0.08, 0));
  for (const y of [0.05, 0.12]) s.add(maille(new TorusGeometry(0.125, 0.009, 5, 18).rotateX(Math.PI / 2), mat('#8a6238'), 0, y, 0));
  s.add(maille(bloc(0.15, 0.04, 0.11, 0.015), mat('#fbf7ee'), 0.02, 0.155, 0));
  g.add(s);
  return g;
}

function toriiRouge() {
  const t = new Group();
  t.position.set(1.05, 0, -3.35);
  const rouge = mat('#c8412c', 0.75);
  const noir = mat('#33292a');
  for (const s of [-1, 1]) {
    const p = maille(new CylinderGeometry(0.08, 0.1, 1.75, 14), rouge, s * 0.62, 0.87, 0);
    p.rotation.z = s * 0.03;
    t.add(p, maille(new CylinderGeometry(0.125, 0.14, 0.16, 14), noir, s * 0.64, 0.08, 0));
  }
  t.add(maille(bloc(1.6, 0.1, 0.11, 0.02), rouge, 0, 1.36, 0));
  // La poutre du haut, relevée aux bouts.
  const arc = (l: number, h: number, p: number, y: number, m: MeshStandardMaterial) => {
    const g = new BoxGeometry(l, h, p, 16, 1, 1);
    const q = g.getAttribute('position');
    for (let i = 0; i < q.count; i++) q.setY(i, q.getY(i) + 0.13 * Math.pow(Math.abs(q.getX(i)) / (l / 2), 3));
    g.computeVertexNormals();
    t.add(maille(g, m, 0, y, 0));
  };
  arc(2.0, 0.12, 0.16, 1.75, rouge);
  arc(2.2, 0.085, 0.25, 1.85, noir);
  t.add(
    maille(bloc(0.16, 0.28, 0.06, 0.02), mat('#33292a'), 0, 1.44, 0.03),
    maille(bloc(0.11, 0.22, 0.02, 0.01), mat('#e0ad48', 0.5), 0, 1.47, 0.07),
  );
  // La corde sacrée et ses éclairs de papier.
  const c = new CatmullRomCurve3([new Vector3(-0.58, 1.3, 0.07), new Vector3(0, 1.13, 0.09), new Vector3(0.58, 1.3, 0.07)]);
  t.add(maille(new TubeGeometry(c, 20, 0.035, 8), mat('#dcc48a')));
  for (const x of [-0.34, 0, 0.34]) {
    const y = 1.12 + 0.17 * (x / 0.58) ** 2;
    for (let i = 0; i < 3; i++) t.add(maille(new BoxGeometry(0.06, 0.075, 0.008), mat('#ffffff'), x + (i % 2 ? 0.03 : 0), y - 0.05 - i * 0.065, 0.1));
  }
  t.scale.setScalar(0.95);
  return t;
}

// ——— Ce qui pousse à mesure qu'il avance ———

function pousser(
  pousses: ReadonlySet<Pousse>,
  tout: Group,
  toit: Group,
  d: {
    feuPapier: MeshStandardMaterial;
    vivants: Decor['vivants'];
    halos: Decor['halos'];
    balance: Object3D[];
    petales: string[];
    feux?: Map<string, MeshStandardMaterial>;
  },
) {
  const { vivants, halos, balance } = d;
  if (pousses.has('carillon')) {
    // 風鈴 : une cloche de verre et sa languette, sous l'avant-toit.
    const g = new Group();
    g.position.set(-0.55, -0.24, 1.6);
    const verre = new MeshStandardMaterial({ color: '#9fd3e0', roughness: 0.15, transparent: true, opacity: 0.72 });
    const b = new Mesh(new SphereGeometry(0.1, 18, 12, 0, 7, 0, 1.9), verre);
    b.castShadow = true;
    g.add(b, maille(new TorusGeometry(0.095, 0.007, 5, 22).rotateX(Math.PI / 2), mat('#d9527a'), 0, -0.032, 0));
    g.add(
      maille(new CylinderGeometry(0.004, 0.004, 0.22, 4), mat('#fbf7ee'), 0, 0.2, 0),
      maille(new CylinderGeometry(0.003, 0.003, 0.2, 4), mat('#fbf7ee'), 0, -0.12, 0),
    );
    g.add(maille(bloc(0.07, 0.2, 0.006, 0.002), mat('#e8788a'), 0, -0.4, 0));
    g.userData.vif = true;
    fondre(g);
    toit.add(g);
    vivants.push((t, vent) => (g.rotation.z = (0.06 + 0.4 * vent) * Math.sin(t * (1.6 + 3 * vent))));
  }
  if (pousses.has('chemin')) {
    for (const [x, z] of [
      [-1.75, 0.55],
      [-0.55, -0.35],
      [0.75, 1.05],
      [-0.55, 1.95],
    ]) {
      const b = new Mesh(new BoxGeometry(0.15, 0.2, 0.15), d.feuPapier);
      b.position.set(x, 0.18, z);
      b.castShadow = true;
      tout.add(b, maille(bloc(0.19, 0.05, 0.19, 0.01), mat('#33292a'), x, 0.02, z), maille(bloc(0.21, 0.04, 0.21, 0.01), mat('#33292a'), x, 0.28, z));
      for (const s of [-1, 1])
        for (const q of [-1, 1]) tout.add(maille(new BoxGeometry(0.02, 0.24, 0.02), mat('#33292a'), x + s * 0.08, 0.18, z + q * 0.08));
      halos.push({ p: new Vector3(x, 0.2, z), r: 0.55, couleur: '#ffb060' });
    }
  }
  if (pousses.has('cerisier')) {
    const g = new Group();
    g.position.set(-4.72, 0, -0.35);
    const ecorce = mat('#5b4040');
    const br = (a: Vector3[], r: number) => g.add(maille(new TubeGeometry(new CatmullRomCurve3(a), 12, r, 8), ecorce));
    br([new Vector3(0, -0.05, 0), new Vector3(0.06, 0.5, 0.05), new Vector3(-0.05, 1.05, 0.05), new Vector3(0.05, 1.7, 0)], 0.1);
    br([new Vector3(0, 0.95, 0.04), new Vector3(0.3, 1.35, 0.2), new Vector3(0.5, 1.6, 0.3)], 0.05);
    br([new Vector3(0, 0.8, 0.04), new Vector3(-0.25, 1.2, 0.2), new Vector3(-0.35, 1.45, 0.3)], 0.05);
    const f = feuillage(
      [
        { x: 0.05, y: 1.98, z: 0, r: 0.6, h: 0.42 },
        { x: 0.5, y: 1.72, z: 0.28, r: 0.42, h: 0.3 },
        { x: -0.35, y: 1.6, z: 0.3, r: 0.42, h: 0.3 },
        { x: -0.1, y: 1.75, z: -0.4, r: 0.45, h: 0.32 },
      ],
      d.petales,
      d.petales[1],
      'petale',
      900,
      9,
    );
    f.userData.vif = true;
    fondre(f);
    balance.push(f);
    g.add(f);
    tout.add(g);
    const r = des(5);
    for (let i = 0; i < 34; i++) {
      const p = boule(mat(d.petales[i % 2]), 0.035, 0.006, 0.026, -4.72 + (r() - 0.4) * 1.5, 0.012, -0.35 + (r() - 0.3) * 1.3);
      p.rotation.y = r() * 6;
      p.castShadow = false;
      tout.add(p);
    }
  }
  if (pousses.has('carpes')) {
    const g = new Group();
    g.position.set(4.75, 0, -0.75);
    g.add(maille(new CylinderGeometry(0.03, 0.045, 3.1, 8), mat('#e9dcc0'), 0, 1.5, 0), boule(mat('#e0ad48', 0.5), 0.075, 0.075, 0.075, 0, 3.08, 0));
    fondre(g);
    ['#2f3b57', '#c8382a', '#3f7fae'].forEach((c, i) => {
      const k = new Group();
      const l = 0.82 - i * 0.12;
      const geo = new CylinderGeometry(0.13 - i * 0.015, 0.075, l, 12, 10, true).rotateZ(Math.PI / 2).translate(l / 2, 0, 0);
      const repos = (geo.getAttribute('position').array as Float32Array).slice();
      const m = habiller(new MeshStandardMaterial({ color: c, roughness: 0.8, side: DoubleSide }), { lisere: 0.15 });
      const corps = new Mesh(geo, m);
      corps.castShadow = true;
      k.add(corps);
      const oeil = [-1, 1].map((s) => boule(mat('#ffffff'), 0.045, 0.045, 0.014, 0.1, 0.02, s * 0.125));
      const pup = [-1, 1].map((s) => boule(mat('#2a2224'), 0.022, 0.022, 0.012, 0.1, 0.02, s * 0.137));
      k.add(...oeil, ...pup, maille(new TorusGeometry(0.13 - i * 0.015, 0.012, 6, 16).rotateY(Math.PI / 2), mat('#fbf7ee')));
      k.position.set(0.03, 2.78 - i * 0.42, 0);
      fondre(k);
      k.userData.vif = true;
      g.add(k);
      const a = geo.getAttribute('position') as BufferGeometry['attributes']['position'] & { array: Float32Array; needsUpdate: boolean };
      vivants.push((t, vent) => {
        // Sans vent elles pendent, au vent elles nagent.
        const tenue = 0.35 + 0.65 * vent;
        k.rotation.z = -1.15 * (1 - tenue) + 0.05 * Math.sin(t * 2 + i);
        k.rotation.y = -0.45 + 0.2 * Math.sin(t * 0.7 + i * 0.6);
        for (let q = 0; q < repos.length; q += 3) {
          const x = repos[q];
          const o = Math.sin(t * (3 + 5 * vent) - x * 7 + i) * x * (0.08 + 0.1 * vent);
          a.array[q + 1] = repos[q + 1] + o;
          a.array[q + 2] = repos[q + 2] + o * 0.6;
        }
        a.needsUpdate = true;
      });
    });
    tout.add(g);
  }
  if (pousses.has('cascade')) {
    const [x, z] = [4.72, 2.2];
    (
      [
        [0.12, 0.28, 0, 0.4, 0.42],
        [0.05, 0.62, -0.18, 0.3, 0.32],
        [0.02, 0.6, 0.28, 0.28, 0.3],
        [-0.2, 0.08, -0.42, 0.28, 0.25],
        [-0.18, 0.06, 0.46, 0.26, 0.22],
        [0.1, 0.94, 0.03, 0.22, 0.14],
      ] as const
    ).forEach(([dx, y, dz, r, h], i) => {
      const m = maille(caillou(i * 4.3 + 1, 0.2, 2), mat(['#8b8a83', '#9d9b92', '#7d7c75'][i % 3]), x + dx, y, z + dz);
      m.scale.set(r, h, r);
      tout.add(m);
    });
    tout.add(boule(mat('#7f9a58'), 0.2, 0.06, 0.18, x + 0.12, 1.06, z + 0.02));
    const c = new CatmullRomCurve3([
      new Vector3(x + 0.02, 1.0, z + 0.03),
      new Vector3(x - 0.24, 0.9, z + 0.03),
      new Vector3(x - 0.37, 0.45, z + 0.03),
      new Vector3(x - 0.42, -0.12, z + 0.03),
    ]);
    const lame = new TubeGeometry(c, 20, 0.13, 8);
    const q = lame.getAttribute('position');
    // La nappe est plate, contre la roche.
    for (let i = 0; i < q.count; i++) {
      const u = lame.getAttribute('uv').getX(i);
      const o = c.getPoint(u);
      q.setX(i, o.x + (q.getX(i) - o.x) * 0.25);
      q.setZ(i, o.z + (q.getZ(i) - o.z) * (1 + 0.5 * u));
    }
    const m = new MeshStandardMaterial({ color: '#bfe2e6', roughness: 0.2, transparent: true, opacity: 0.82 });
    const tps = { value: 0 };
    m.onBeforeCompile = (s) => {
      s.uniforms.uT = tps;
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vF;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvF = uv;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uT; varying vec2 vF;').replace(
        '#include <color_fragment>',
        `#include <color_fragment>
          float fi = sin(vF.y * 44. + sin(vF.x * 9. - uT * 9.) * 1.4) * .5 + .5;
          float co = sin(vF.x * 26. - uT * 15. + fi * 3.) * .5 + .5;
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.), .25 + .6 * fi * co);`,
      );
    };
    const nappe = new Mesh(lame, m);
    tout.add(nappe);
    vivants.push((t) => (tps.value = t));
    tout.userData.cascade = new Vector3(x - 0.44, -0.08, z + 0.03);
  }
  if (pousses.has('bambou')) {
    const r = des(21);
    const verts = ['#8bab5a', '#7a9c4e', '#9dba6c'];
    const cannes = new Group();
    cannes.position.set(-0.95, 0, -3.55);
    for (let i = 0; i < 8; i++) {
      const [x, z] = [(r() - 0.5) * 0.75, (r() - 0.5) * 0.5];
      const h = 1.9 + r() * 0.9;
      const inc = (r() - 0.5) * 0.16;
      const c = new Group();
      c.position.set(x, 0, z);
      c.rotation.z = inc;
      const v = mat(verts[i % 3]);
      c.add(maille(new CylinderGeometry(0.035, 0.045, h, 8), v, 0, h / 2, 0));
      for (let y = 0.3; y < h; y += 0.36) c.add(maille(new TorusGeometry(0.042, 0.008, 5, 12).rotateX(Math.PI / 2), mat('#c9d79a'), 0, y, 0));
      for (let k = 0; k < 13; k++) {
        const y = h * (0.45 + 0.58 * r());
        const f = boule(mat(verts[(i + k) % 3]), 0.018, 0.16, 0.045, 0, 0, 0);
        const a = r() * 6.28;
        f.position.set(Math.cos(a) * 0.15, y, Math.sin(a) * 0.15);
        f.rotation.set(Math.sin(a) * 1.9, 0, -Math.cos(a) * 1.9);
        c.add(f);
      }
      cannes.add(c);
    }
    cannes.userData.vif = true;
    fondre(cannes);
    balance.push(cannes);
    tout.add(cannes);
    // ししおどし : le bambou se remplit, bascule, et frappe la pierre.
    const [bx, bz] = [1.2, 3.62];
    tout.add(maille(new CylinderGeometry(0.035, 0.04, 0.95, 8), mat('#a9bd6f'), bx - 0.42, 0.46, bz));
    const bec = maille(new CylinderGeometry(0.026, 0.026, 0.36, 8).rotateZ(Math.PI / 2), mat('#a9bd6f'), bx - 0.27, 0.82, bz);
    bec.rotation.z = -0.25;
    tout.add(bec);
    for (const s of [-1, 1]) tout.add(maille(bloc(0.05, 0.42, 0.05, 0.01), mat('#6d4c38'), bx + 0.06, 0, bz + s * 0.1));
    const p = maille(caillou(6, 0.12, 2), mat('#8f8d85'), bx + 0.42, 0.06, bz);
    p.scale.set(0.2, 0.1, 0.17);
    const v = maille(caillou(8, 0.12, 2), mat('#7d7c75'), bx - 0.3, 0.05, bz);
    v.scale.set(0.24, 0.12, 0.22);
    tout.add(p, v);
    const bas = new Group();
    bas.position.set(bx + 0.06, 0.36, bz);
    bas.add(maille(new CylinderGeometry(0.052, 0.052, 0.86, 10).rotateZ(Math.PI / 2), mat('#8bab5a'), 0, 0, 0));
    for (const x of [-0.2, 0.18]) bas.add(maille(new TorusGeometry(0.053, 0.008, 5, 14).rotateY(Math.PI / 2), mat('#c9d79a'), x, 0, 0));
    bas.userData.vif = true;
    fondre(bas);
    tout.add(bas);
    vivants.push((t) => {
      const c = (t % 7.5) / 7.5;
      const e = c < 0.8 ? -0.42 + 0.1 * c : c < 0.86 ? -0.34 + 0.85 * ((c - 0.8) / 0.06) : c < 0.93 ? 0.51 : 0.51 - 0.93 * ((c - 0.93) / 0.07) ** 2;
      bas.rotation.z = Math.max(-0.42, e);
    });
  }
  if (pousses.has('guirlande')) {
    // Un fil de lanternes, de la maison au torii, puis jusqu'au pin.
    const teintes = ['#d9422e', '#f0c14b', '#f3ead6', '#d9422e', '#f0c14b', '#f3ead6', '#d9422e'];
    const fil = (a: Vector3, b: Vector3, creux: number, n: number, d0: number) => {
      const m = a.clone().lerp(b, 0.5);
      m.y -= creux;
      const c = new CatmullRomCurve3([a, m, b]);
      const t = maille(new TubeGeometry(c, 20, 0.008, 4), mat('#2c2422'));
      tout.add(t);
      for (let i = 0; i < n; i++) {
        const p = c.getPoint((i + 0.7) / (n + 0.4));
        const f = teintes[(i + d0) % 7];
        const g = new Group();
        g.position.copy(p);
        const l = new Mesh(new SphereGeometry(0.105, 14, 10), feuDe(d, f));
        l.position.y = -0.14;
        l.scale.y = 0.86;
        g.add(
          l,
          maille(new CylinderGeometry(0.05, 0.05, 0.02, 10), mat('#2c2422'), 0, -0.05, 0),
          maille(new CylinderGeometry(0.05, 0.05, 0.02, 10), mat('#2c2422'), 0, -0.23, 0),
        );
        fondre(g);
        g.userData.vif = true;
        tout.add(g);
        halos.push({ p: p.clone().setY(p.y - 0.14), r: 0.5, couleur: f === '#f3ead6' ? '#ffd9a0' : f === '#f0c14b' ? '#ffc060' : '#ff7a4a' });
        vivants.push((tt, vent) => (g.rotation.z = (0.05 + 0.32 * vent) * Math.sin(tt * (1.5 + 2.4 * vent) + i * 0.9)));
      }
    };
    fil(new Vector3(-1.0, 2.0, -1.15), new Vector3(0.45, 1.68, -3.3), 0.3, 3, 0);
    fil(new Vector3(1.65, 1.68, -3.3), new Vector3(3.0, 2.0, -2.6), 0.26, 3, 3);
  }
  if (pousses.has('bougies')) {
    // 灯籠流し : de petites lumières posées sur l'eau.
    for (const [x, z, k] of [
      [1.45, 1.75, 0],
      [3.45, 1.55, 2],
      [2.05, 2.75, 4],
      [3.85, 2.5, 1],
    ]) {
      const g = new Group();
      const l = new Mesh(new BoxGeometry(0.16, 0.18, 0.16), d.feuPapier);
      l.position.y = 0.1;
      g.add(l, maille(bloc(0.24, 0.035, 0.24, 0.01), mat('#a9794f'), 0, -0.02, 0));
      g.position.set(x, -0.08, z);
      g.userData.vif = true;
      fondre(g);
      tout.add(g);
      const halo = { p: g.position.clone(), r: 0.6, couleur: '#ffb060' };
      halos.push(halo);
      vivants.push((t) => {
        g.position.set(x + 0.13 * Math.sin(t * 0.21 + k), -0.08 + 0.012 * Math.sin(t * 1.7 + k), z + 0.09 * Math.cos(t * 0.17 + k * 2));
        g.rotation.y = k + 0.3 * Math.sin(t * 0.15 + k);
        halo.p.copy(g.position).setY(0.04);
      });
    }
  }
  if (pousses.has('gardiens')) {
    // Les deux renards de pierre du sanctuaire, et leur bavoir rouge.
    for (const s of [-1, 1]) {
      const g = new Group();
      const p = mat('#b9b6ab');
      g.add(maille(bloc(0.32, 0.26, 0.36, 0.03), mat('#8f8d85'), 0, 0, 0));
      g.add(boule(p, 0.105, 0.17, 0.12, 0, 0.42, -0.02), boule(p, 0.095, 0.085, 0.095, 0, 0.64, 0.03), boule(p, 0.04, 0.035, 0.06, 0, 0.62, 0.12));
      for (const q of [-1, 1]) {
        const o = maille(new CylinderGeometry(0.004, 0.034, 0.13, 8), p, q * 0.055, 0.75, 0.0);
        o.rotation.z = q * -0.2;
        g.add(o, boule(p, 0.04, 0.12, 0.045, q * 0.06, 0.34, 0.1));
      }
      const t = boule(p, 0.06, 0.18, 0.07, s * 0.02, 0.5, -0.15);
      t.rotation.x = -0.3;
      const b = boule(mat('#c8382a'), 0.095, 0.07, 0.05, 0, 0.51, 0.08);
      g.add(t, b);
      g.position.set(1.05 + s * 0.98, 0, -3.1);
      g.rotation.y = -s * 0.2;
      tout.add(g);
    }
  }
}
/** Une matière lumineuse par couleur, allumée avec les autres. */
const feuDe = (d: { feux?: Map<string, MeshStandardMaterial> }, c: string) => {
  d.feux ??= new Map();
  let m = d.feux.get(c);
  if (!m) d.feux.set(c, (m = lumineux(c, c === '#d9422e' ? '#ff4a24' : '#ffb04a')));
  return m;
};

/** 門松 : du 27 décembre au 7 janvier, l'entrée est prête pour le Nouvel An. */
function nouvelAn(tout: Group) {
  for (const s of [-1, 1]) {
    const g = new Group();
    g.position.set(MAISON.x + s * 1.12, 0, MAISON.z + 1.9);
    g.add(maille(new CylinderGeometry(0.15, 0.17, 0.26, 16), mat('#c9ab6c'), 0, 0.13, 0));
    for (const y of [0.07, 0.19]) g.add(maille(new TorusGeometry(0.163, 0.013, 5, 20).rotateX(Math.PI / 2), mat('#7a5a30'), 0, y, 0));
    [
      [0, 0.72, 0],
      [-0.075, 0.58, 0.05],
      [0.075, 0.48, 0.05],
    ].forEach(([x, h, z]) => {
      g.add(maille(new CylinderGeometry(0.045, 0.045, h, 10), mat('#86a857'), x, 0.2 + h / 2, z));
      // Le biseau clair du bambou coupé.
      const c = maille(new CylinderGeometry(0.044, 0.044, 0.01, 12), mat('#f1ecc8'), x, 0.21 + h, z + 0.004);
      c.rotation.x = 0.7;
      c.scale.set(1, 1, 1.35);
      g.add(c);
    });
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * 6.28;
      const f = boule(mat(i % 2 ? '#4f7a45' : '#5f8a50'), 0.02, 0.15, 0.02, Math.cos(a) * 0.12, 0.36, Math.sin(a) * 0.12);
      f.rotation.set(Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7);
      g.add(f);
    }
    for (const [x, y, z] of [
      [-0.09, 0.31, 0.14],
      [0.03, 0.29, 0.17],
      [0.11, 0.33, 0.11],
    ])
      g.add(boule(mat('#c8382a'), 0.027, 0.027, 0.027, x, y, z));
    tout.add(g);
  }
}

interface Saison {
  herbe: string;
  tache: string;
  brins: string[];
  petales: string[];
  pin: string[];
  coeur: string;
}
/** Le jardin suit les mois : tendre au printemps, roux en automne, un peu éteint l'hiver. */
function saison(mois: number): Saison {
  if (mois >= 3 && mois <= 5)
    return {
      herbe: '#a3bf72',
      tache: '#8bb061',
      brins: ['#8fb45c', '#a6c574', '#7ba250'],
      petales: ['#fbd3dc', '#f3a9bd', '#fff0f3'],
      pin: ['#6d9a58', '#5f8b4e', '#7fab63'],
      coeur: '#41633c',
    };
  if (mois >= 6 && mois <= 8)
    return {
      herbe: '#93b364',
      tache: '#76a052',
      brins: ['#7aa84e', '#8fbb5f', '#699643'],
      petales: ['#8fbf62', '#6fa34c', '#a6cf78'],
      pin: ['#5b8f50', '#4d7f45', '#6da05a'],
      coeur: '#355a34',
    };
  if (mois >= 9 && mois <= 11)
    return {
      herbe: '#b3ab69',
      tache: '#a08f52',
      brins: ['#b59a4e', '#a3a357', '#c4a85a'],
      petales: ['#e0572f', '#c93b26', '#f08a3c'],
      pin: ['#658a50', '#587b46', '#7c9a58'],
      coeur: '#3f5a37',
    };
  return {
    herbe: '#a2ad7b',
    tache: '#8c9f69',
    brins: ['#8d9f62', '#a3ac74', '#7c9058'],
    petales: ['#fbdbe2', '#f0b3c3', '#fff4f6'],
    pin: ['#5f8a58', '#517a4d', '#729a64'],
    coeur: '#37573a',
  };
}

export interface OptionsDecor {
  soir: boolean;
  date: Date;
  pousses: ReadonlySet<Pousse>;
}

export function construire({ soir, date, pousses }: OptionsDecor): Decor {
  const tout = new Group();
  const S = saison(date.getMonth() + 1);
  // Le cadre : bois clair le jour, laque noire filetée d'or le soir.
  const cadre = mat(soir ? '#1f1a1c' : '#b98a5c', soir ? 0.28 : 0.75);
  const support = new Group();
  support.userData.vif = true;
  support.add(maille(plaque(11.1, 8.9, 0.7, 0.5, 0.09), cadre, 0, -0.72, 0));
  if (soir) support.add(maille(plaque(11.12, 8.92, 0.7, 0.03, 0.09), mat('#c9983f', 0.4), 0, -0.36, 0));
  else support.add(maille(plaque(11.14, 8.94, 0.7, 0.035, 0.085), mat('#a07446', 0.75), 0, -0.4, 0));
  const pied = mat(soir ? '#141112' : '#8e6540', 0.6);
  for (const x of [-4.4, 4.4]) for (const z of [-3.4, 3.4]) support.add(maille(bloc(0.9, 0.25, 0.7, 0.06), pied, x, -1.0, z));
  // Des coins de laiton.
  for (const x of [-1, 1]) {
    const c = maille(bloc(0.5, 0.36, 0.05, 0.02), mat('#d9a648', 0.4), x * 4.9, -0.62, 4.55);
    support.add(c);
    for (const q of [-0.13, 0.13]) support.add(boule(mat('#8a6420', 0.4), 0.028, 0.028, 0.02, x * 4.9 + q, -0.44, 4.58));
  }
  tout.add(support);

  // La terre, avec le trou de l'étang ; sur la tranche, l'herbe laisse voir le sol brun.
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
  const pre = habiller(new MeshStandardMaterial({ color: S.herbe, roughness: 1 }), { dehors: true, tache: S.tache });
  const terre = new Mesh(new ExtrudeGeometry(sol, { depth: 0.36, bevelEnabled: false, curveSegments: 20 }).rotateX(-Math.PI / 2), [
    pre,
    mat('#8a6a4a'),
  ]);
  terre.position.y = -0.36;
  terre.receiveShadow = true;
  terre.castShadow = true;
  tout.add(terre);

  const sable = habiller(new MeshStandardMaterial({ map: texteSable(), roughness: 1 }), { dehors: true });
  const gs = plat(flaque(2.0, 1.55, 0.4, 0.05), 0.012);
  const uv = gs.getAttribute('uv');
  const ps = gs.getAttribute('position');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, ps.getX(i) / 4.4 + 0.5, 0.5 - ps.getZ(i) / 4.4);
  const lit = new Mesh(gs, sable);
  lit.receiveShadow = true;
  lit.position.set(-2.9, 0.002, 1.75);
  tout.add(lit);

  // L'étang.
  tout.add(maille(plat(flaque(ETANG.rx + 0.1, ETANG.rz + 0.1, 1.2), 0.02), mat('#2f4f50'), ETANG.x, -0.37, ETANG.z));
  const nappeEau = eau(ETANG);
  const nappe = new Mesh(plat(flaque(ETANG.rx + 0.04, ETANG.rz + 0.04, 1.2), 0.01), nappeEau);
  nappe.position.set(ETANG.x, -0.13, ETANG.z);
  nappe.receiveShadow = true;
  tout.add(nappe);
  const pierres = ['#a5a399', '#8f8d85', '#b5b2a6'];
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI * 2 + 0.07 * Math.sin(i * 5);
    const r = 1.06 + 0.04 * Math.sin(i * 7);
    const kk = 1 + 0.07 * Math.sin(-a * 3 + 1.2) + 0.042 * Math.sin(-a * 5 + 2.4);
    const x = ETANG.x + Math.cos(a) * ETANG.rx * r * kk;
    const z = ETANG.z + Math.sin(a) * ETANG.rz * r * kk;
    // On laisse la rive libre là où l'on se tient, et aux deux bouts du pont.
    if (Math.abs(z - PLACES.hashi[2]) < 0.6 || x > 5 || (x < 1.1 && z > 1.9)) continue;
    const t = maille(caillou(i, 0.18, 1), mat(pierres[i % 3]), x, 0.02, z);
    const e = 0.15 + 0.08 * Math.abs(Math.sin(i * 3.3));
    t.scale.set(e * 1.2, e * 0.8, e);
    t.rotation.y = i;
    tout.add(t);
    if (i % 4 === 1) tout.add(boule(mat('#7f9a58'), e * 0.8, e * 0.25, e * 0.6, x, 0.02 + e * 0.62, z));
  }
  for (const [x, z, r] of [
    [3.6, 2.35, 0.24],
    [3.95, 1.95, 0.17],
    [1.75, 2.45, 0.19],
    [1.5, 2.2, 0.13],
    [3.3, 2.62, 0.14],
  ]) {
    const n = maille(new CylinderGeometry(r, r * 0.96, 0.018, 24, 1, false, 0.35, Math.PI * 2 - 0.6), mat('#6f9a4c'), x, -0.1, z);
    n.rotation.y = x * 7;
    tout.add(n);
  }
  const lotus = new Group();
  for (const [n, r, h, c] of [
    [8, 0.1, 0.35, '#f4b9c8'],
    [6, 0.055, 0.85, '#fbdde4'],
  ] as const)
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.28 + h;
      const p = boule(mat(c), 0.042, 0.018, 0.085, Math.cos(a) * r, 0.03 + h * 0.05, Math.sin(a) * r);
      p.rotation.set(0, Math.PI / 2 - a, 0);
      p.rotateX(-h);
      lotus.add(p);
    }
  lotus.add(boule(mat('#f0c14b'), 0.03, 0.03, 0.03, 0, 0.08, 0));
  lotus.position.set(3.6, -0.08, 2.35);
  lotus.scale.setScalar(1.25);
  tout.add(lotus);
  // Les joncs, au fond de l'eau.
  const r0 = des(33);
  for (let i = 0; i < 16; i++) {
    const [x, z, h] = [4.05 + (r0() - 0.5) * 0.5, 0.62 + (r0() - 0.5) * 0.24, 0.5 + r0() * 0.45];
    const j = maille(new CylinderGeometry(0.006, 0.014, h, 4), mat(i % 2 ? '#7f9f55' : '#93ad62'), x, h / 2 - 0.12, z);
    j.rotation.z = (r0() - 0.5) * 0.35;
    tout.add(j);
    if (i % 4 === 0) tout.add(boule(mat('#7a4b30'), 0.022, 0.07, 0.022, x, h - 0.1, z));
  }

  // Le rocher plat, au milieu du sable, et sa mousse.
  const roc = maille(caillou(4.2, 0.1, 3), mat('#918f88'), PLACES.iwa[0], 0.2, PLACES.iwa[2]);
  roc.scale.set(0.95, 0.46, 0.78);
  tout.add(roc);
  const lichen = maille(caillou(5, 0.16, 2), mat('#83995e'), PLACES.iwa[0] - 0.62, 0.32, PLACES.iwa[2] + 0.12);
  lichen.scale.set(0.27, 0.16, 0.36);
  tout.add(lichen);

  // Le chemin de pas japonais, de la porte au jardin.
  for (const [x, z, r] of [
    [-2.55, -0.55, 0.3],
    [-1.9, -0.12, 0.25],
    [-1.25, 0.25, 0.28],
    [-0.5, 0.6, 0.33],
    [0.05, 1.3, 0.25],
    [0.35, 2.05, 0.28],
    [0.15, -0.35, 0.24],
    [0.55, -1.15, 0.27],
    [0.9, -1.95, 0.25],
    [1.02, -2.7, 0.3],
  ]) {
    const t = maille(caillou(x * 9, 0.08, 2), mat(pierres[Math.abs(Math.round(x * 7)) % 3]), x, 0.0, z);
    t.scale.set(r, 0.05, r * 0.82);
    tout.add(t);
  }

  // Des bosses de mousse.
  const mousse = ['#7f9a58', '#8ba763', '#738d50'];
  (
    [
      [4.55, -3.2, 0.7, 0.28],
      [1.95, -3.5, 0.5, 0.2],
      [4.8, 0.05, 0.36, 0.18],
      [-0.5, 3.62, 0.5, 0.16],
      [-2.6, 3.78, 0.42, 0.15],
      [1.25, -0.85, 0.42, 0.11],
      [-4.85, 0.35, 0.3, 0.14],
    ] as const
  ).forEach(([x, z, r, h], i) => {
    const m = maille(caillou(i * 1.9, 0.1, 3), mat(mousse[i % 3]), x, 0, z);
    m.scale.set(r, h, r * 0.85);
    tout.add(m);
  });

  // Une palissade de bambou, au fond.
  const bam = mat('#c4a86a');
  for (let i = 0; i < 9; i++) tout.add(maille(new CylinderGeometry(0.028, 0.03, 0.62 + 0.05 * Math.sin(i * 5), 7), bam, 3.95 + i * 0.13, 0.3, -3.85));
  for (const y of [0.2, 0.46]) tout.add(maille(new CylinderGeometry(0.02, 0.02, 1.16, 6).rotateZ(Math.PI / 2), mat('#a98a50'), 4.47, y, -3.81));

  const libre = (x: number, z: number) => {
    const e = (cx: number, cz: number, rx: number, rz: number) => ((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2 < 1;
    if (Math.abs(x) > 5.05 || Math.abs(z) > 3.95) return false;
    if (e(ETANG.x, ETANG.z, 2.25, 1.75) || e(-2.9, 1.75, 2.08, 1.62) || e(SOURCE.x, SOURCE.z, 1.08, 0.98)) return false;
    if (x < -0.85 && x > -4.65 && z < -0.55) return false;
    if (Math.abs(z - PLACES.hashi[2]) < 0.5 && x > 0.4) return false;
    if (e(-0.35, -2.75, 0.4, 0.4) || e(3.1, -2.75, 0.4, 0.4) || e(-0.55, 0.55, 0.7, 0.5)) return false;
    // Le chemin reste dégagé.
    return ![
      [-1.9, -0.12],
      [-1.25, 0.25],
      [0.05, 1.3],
      [0.35, 2.05],
      [0.15, -0.35],
      [0.55, -1.15],
      [0.9, -1.95],
      [1.02, -2.7],
    ].some(([a, b]) => Math.hypot(x - a, z - b) < 0.3);
  };
  const brins = herbe(1500, S.brins, libre);
  tout.add(brins);

  tout.add(toriiRouge());
  const teintes = ['#ef7f93', '#fbf6ee', '#8b9be0', '#f7bccb', '#f6d060'];
  const rf = des(17);
  const lieux: [number, number, string, number][] = [];
  for (const [cx, cz, n, e] of [
    [0.45, -2.3, 5, 0.35],
    [1.55, -2.1, 5, 0.35],
    [-4.75, 0.55, 3, 0.2],
    [4.5, 3.45, 5, 0.3],
    [-0.95, 3.5, 5, 0.4],
    [0.25, 3.62, 4, 0.3],
    [4.75, -1.5, 4, 0.3],
    [-0.3, -1.4, 5, 0.4],
    [1.7, -0.45, 3, 0.3],
    [-3.0, 3.75, 3, 0.3],
  ])
    for (let i = 0; i < n; i++) lieux.push([cx + (rf() - 0.5) * 2 * e, cz + (rf() - 0.5) * 2 * e, teintes[Math.floor(rf() * 5)], 0.85 + rf() * 0.45]);
  const fleurs = parterre(lieux);
  tout.add(fleurs.tetes, fleurs.tiges);

  const feuPapier = lumineux('#d9422e', '#ff5a2a');
  const feuChaud = lumineux('#f7e2b8', '#ff9a3c');
  const m = maison(feuPapier);
  const p = pin(S.pin, S.coeur);
  const l = lanterne(feuChaud);
  const b = boite();
  tout.add(m.g, p.g, l.g, pont(), b.g, source());

  const vivants: Decor['vivants'] = [];
  const halos: Decor['halos'] = [
    ...LANTERNES.map(([x, y, z]) => ({ p: new Vector3(x, y, z), r: 0.95, couleur: '#ff7040' })),
    { p: new Vector3(-0.35, 1.12, -2.6), r: 1.25, couleur: '#ffab58' },
  ];
  m.lampions.forEach((c, i) => vivants.push((t, vent) => (c.rotation.z = (0.03 + 0.3 * vent) * Math.sin(t * (1.3 + 2.5 * vent) + i))));
  const balance: Object3D[] = [p.f];
  const extra = {
    feuPapier: feuChaud,
    vivants,
    halos,
    balance,
    petales: S.petales,
    feux: undefined as Map<string, MeshStandardMaterial> | undefined,
  };
  pousser(pousses, tout, m.toit, extra);
  const [mois, jour] = [date.getMonth() + 1, date.getDate()];
  if ((mois === 12 && jour >= 26) || (mois === 1 && jour <= 7)) nouvelAn(tout);
  fondre(tout);

  return {
    tout,
    toit: m.toit,
    papier: m.papier,
    portes: m.portes,
    couvercle: b.couvercle,
    feux: [feuPapier, feuChaud, ...(extra.feux?.values() ?? [])],
    lumieres: [m.lum, l.lum],
    eau: nappeEau,
    balance,
    fleurs,
    vivants,
    halos,
    petales: S.petales[0],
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
