// 箱庭 Les habitants et leurs affaires. De petites figurines rondes, debout sur deux pattes :
// elles portent, donnent, dansent et dorment.

import {
  CapsuleGeometry,
  CatmullRomCurve3,
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Shape,
  SRGBColorSpace,
  ExtrudeGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three';
import type { Id } from '../lexique';
import { boule, maille, mat } from './matiere';

/** Une figurine et ses parties mobiles. */
export interface Figurine {
  id: Id;
  /** Posé au sol, tourné vers où il va. */
  racine: Group;
  /** Ce qui rebondit et s'écrase. */
  corps: Group;
  tete: Group;
  bras: Group[];
  pieds: Mesh[];
  queue: Group | null;
  yeux: Group;
  clos: Group;
  /** Où se tient ce qu'il porte. */
  mains: Group;
  /** Hauteur du sommet, pour poser les bulles. */
  haut: number;
}

const NOIR = '#2a2224';

function visage(tete: Group, z: number, y: number, e: number, taille = 0.055, sombre = NOIR, iris?: string) {
  const yeux = new Group();
  const clos = new Group();
  const arc = new TorusGeometry(taille * 1.05, taille * 0.24, 6, 12, Math.PI);
  for (const s of [-1, 1]) {
    const o = boule(mat(sombre, 0.25), taille, taille * 1.25, taille * 0.6, s * e, y, z);
    const l = boule(mat('#ffffff', 0.3), taille * 0.3, taille * 0.34, taille * 0.2, s * e + taille * 0.3, y + taille * 0.5, z + taille * 0.5);
    o.castShadow = l.castShadow = false;
    if (iris) {
      const i = boule(mat(iris, 0.4), taille * 1.45, taille * 1.6, taille * 0.5, s * e, y, z - 0.012);
      i.castShadow = false;
      yeux.add(i);
    }
    yeux.add(o, l);
    const c = maille(arc, mat(iris ?? sombre), s * e, y, z + 0.01);
    c.rotation.z = Math.PI;
    c.castShadow = false;
    clos.add(c);
  }
  clos.visible = false;
  tete.add(yeux, clos);
  return { yeux, clos };
}
const joues = (tete: Group, x: number, y: number, z: number, c = '#e9917e') => {
  for (const s of [-1, 1]) {
    const j = boule(mat(c), 0.065, 0.04, 0.025, s * x, y, z);
    j.rotation.y = s * 0.5;
    j.castShadow = false;
    tete.add(j);
  }
};

interface Robe {
  B: string;
  W: string;
  D: string;
  /** Bout des pattes et des oreilles. */
  M: string;
  oreilles: 'pointues' | 'rondes' | 'tombantes';
  queue: 'renard' | 'fine' | 'courte' | 'rayee';
  masque?: string;
  moustaches?: boolean;
  rayures?: string;
  /** L'iris, pour qu'une robe noire garde un regard. */
  E?: string;
}

function animal(id: Id, r: Robe): Figurine {
  const racine = new Group();
  const corps = new Group();
  racine.add(corps);
  const robe = mat(r.B);
  const clair = mat(r.W);
  const bout = mat(r.M);
  corps.add(boule(robe, 0.33, 0.4, 0.29, 0, 0.42, 0));
  corps.add(boule(clair, 0.23, 0.3, 0.12, 0, 0.4, 0.2));

  const pieds = [-1, 1].map((s) => {
    const p = boule(bout, 0.125, 0.085, 0.17, s * 0.16, 0.08, 0.09);
    corps.add(p);
    return p;
  });
  const gBras = new CapsuleGeometry(0.075, 0.2, 6, 12);
  const bras = [-1, 1].map((s) => {
    const b = new Group();
    b.position.set(s * 0.27, 0.6, 0.04);
    const m = maille(gBras, robe, 0, -0.13, 0);
    b.add(m, boule(bout, 0.085, 0.085, 0.085, 0, -0.25, 0));
    b.rotation.z = s * 0.5;
    corps.add(b);
    return b;
  });

  const tete = new Group();
  tete.position.y = 0.98;
  corps.add(tete);
  tete.add(boule(robe, 0.42, 0.37, 0.37));
  // Le museau clair, deux joues rondes et une truffe : rien ne dépasse trop.
  tete.add(boule(clair, 0.27, 0.17, 0.16, 0, -0.13, 0.24));
  for (const s of [-1, 1]) tete.add(boule(clair, 0.15, 0.13, 0.12, s * 0.2, -0.12, 0.23));
  const truffe = boule(mat(NOIR, 0.4), 0.05, 0.036, 0.035, 0, -0.045, 0.4);
  truffe.castShadow = false;
  tete.add(truffe);
  if (r.masque)
    for (const s of [-1, 1]) {
      const m = boule(mat(r.masque), 0.15, 0.1, 0.06, s * 0.18, 0.02, 0.31);
      m.rotation.set(0, s * 0.45, s * -0.45);
      m.castShadow = false;
      tete.add(m);
    }
  const { yeux, clos } = visage(tete, r.masque ? 0.375 : 0.345, 0.03, 0.165, 0.052, r.masque ? '#120d0e' : NOIR, r.E);
  joues(tete, 0.28, -0.09, 0.3);

  for (const s of [-1, 1]) {
    const o = new Group();
    if (r.oreilles === 'pointues') {
      const g = new ConeGeometry(0.15, 0.32, 20);
      const e = maille(g, robe);
      e.scale.z = 0.55;
      const i = maille(g, mat(r.D), 0, -0.035, 0.035);
      i.scale.set(0.62, 0.7, 0.4);
      const p = maille(new ConeGeometry(0.062, 0.13, 16), bout, 0, 0.1, 0);
      p.scale.z = 0.6;
      o.add(e, i, p);
      o.position.set(s * 0.25, 0.38, 0);
      o.rotation.z = s * -0.28;
    } else if (r.oreilles === 'rondes') {
      o.add(boule(robe, 0.12, 0.12, 0.07), boule(mat(r.D), 0.07, 0.07, 0.03, 0, -0.01, 0.055));
      o.position.set(s * 0.28, 0.3, 0);
    } else {
      const e = boule(mat(r.D), 0.12, 0.23, 0.07, 0, -0.16, 0);
      o.add(e);
      o.position.set(s * 0.36, 0.22, 0.02);
      o.rotation.z = s * 0.32;
    }
    tete.add(o);
  }
  if (r.rayures) {
    // Trois traits sur le front, deux sur le dos : le chat tigré se reconnaît de loin.
    for (const [x, l] of [
      [0, 0.11],
      [-0.1, 0.08],
      [0.1, 0.08],
    ]) {
      const t = boule(mat(r.rayures), 0.022, 0.03, l, x, 0.335 - Math.abs(x) * 0.25, 0.12);
      t.rotation.x = 0.55;
      t.castShadow = false;
      tete.add(t);
    }
    for (const s of [-1, 1])
      for (const y of [0.42, 0.55]) {
        const t = boule(mat(r.rayures), 0.03, 0.025, 0.13, s * 0.3, y, -0.02);
        t.castShadow = false;
        corps.add(t);
      }
  }
  if (r.moustaches) {
    const g = new CylinderGeometry(0.006, 0.006, 0.22, 5);
    for (const s of [-1, 1])
      for (const k of [-1, 1]) {
        const m = maille(g, mat('#d8d2cc'), s * 0.36, -0.1 + k * 0.03, 0.27);
        m.rotation.set(0, s * -0.4, Math.PI / 2 + k * s * 0.14);
        m.castShadow = false;
        tete.add(m);
      }
  }

  const queue = new Group();
  queue.position.set(0, 0.28, -0.24);
  if (r.queue === 'fine') {
    const c = new CatmullRomCurve3([
      new Vector3(0, 0, 0),
      new Vector3(0.05, 0.02, -0.28),
      new Vector3(0.12, 0.28, -0.42),
      new Vector3(0.06, 0.56, -0.36),
    ]);
    queue.add(maille(new TubeGeometry(c, 20, 0.055, 10), robe), boule(robe, 0.056, 0.056, 0.056, 0.06, 0.56, -0.36));
  } else if (r.queue === 'courte') {
    const t = maille(new TorusGeometry(0.13, 0.07, 12, 20, Math.PI * 1.5), robe, 0, 0.12, -0.08);
    t.rotation.y = Math.PI / 2;
    queue.add(t);
  } else {
    const profil = [0.02, 0.1, 0.17, 0.2, 0.185, 0.12, 0.01].map((x, i) => new Vector2(x, i * 0.13));
    const q = new Group();
    const l = maille(new LatheGeometry(profil, 20), robe);
    const p = maille(
      new LatheGeometry(
        [0.19, 0.17, 0.115, 0.01].map((x, i) => new Vector2(x + 0.008, 0.44 + i * 0.117)),
        20,
      ),
      r.queue === 'renard' ? clair : mat(r.M),
    );
    q.add(l, p);
    if (r.queue === 'rayee')
      for (const y of [0.18, 0.34]) q.add(maille(new TorusGeometry(y < 0.3 ? 0.135 : 0.185, 0.03, 8, 20).rotateX(Math.PI / 2), mat(r.M), 0, y, 0));
    q.rotation.x = -0.95;
    queue.add(q);
  }
  corps.add(queue);

  const mains = new Group();
  mains.position.set(0, 0.5, 0.42);
  corps.add(mains);
  return { id, racine, corps, tete, bras, pieds, queue, yeux, clos, mains, haut: 1.55 };
}

function oiseau(): Figurine {
  const racine = new Group();
  const corps = new Group();
  racine.add(corps);
  const bleu = mat('#4f86a8');
  corps.add(boule(bleu, 0.31, 0.31, 0.34, 0, 0.4, 0), boule(mat('#f6e4c8'), 0.23, 0.22, 0.16, 0, 0.32, 0.2));
  const tete = new Group();
  tete.position.set(0, 0.74, 0.08);
  corps.add(tete);
  tete.add(boule(bleu, 0.25, 0.23, 0.24));
  const bec = maille(new ConeGeometry(0.06, 0.17, 12).rotateX(Math.PI / 2), mat('#e8a33c'), 0, -0.02, 0.3);
  tete.add(bec);
  for (const [x, h] of [
    [-0.04, 0.15],
    [0.03, 0.19],
  ]) {
    const p = boule(mat('#35627f'), 0.028, h, 0.04, x, 0.25, -0.05);
    p.rotation.x = -0.4;
    tete.add(p);
  }
  const { yeux, clos } = visage(tete, 0.2, 0.05, 0.12, 0.042);
  joues(tete, 0.17, -0.05, 0.17);
  const bras = [-1, 1].map((s) => {
    const b = new Group();
    b.position.set(s * 0.27, 0.5, -0.02);
    const a = boule(mat('#35627f'), 0.06, 0.2, 0.2, s * 0.03, -0.13, -0.04);
    b.add(a);
    b.rotation.z = s * 0.25;
    corps.add(b);
    return b;
  });
  const pieds = [-1, 1].map((s) => {
    const p = boule(mat('#e8a33c'), 0.06, 0.035, 0.1, s * 0.11, 0.04, 0.05);
    corps.add(p);
    return p;
  });
  const queue = new Group();
  queue.position.set(0, 0.38, -0.3);
  const q = boule(mat('#35627f'), 0.1, 0.04, 0.24, 0, 0.04, -0.12);
  q.rotation.x = 0.4;
  queue.add(q);
  corps.add(queue);
  const mains = new Group();
  mains.position.set(0, 0.34, 0.46);
  corps.add(mains);
  return { id: 'tori', racine, corps, tete, bras, pieds, queue, yeux, clos, mains, haut: 1.2 };
}

/** Les choses vivent aussi un peu : 魚が猫を食べる doit pouvoir se jouer. */
function chose(id: Id, faire: (corps: Group) => { haut: number; oeil?: [number, number, number, number]; face?: number }): Figurine {
  const racine = new Group();
  const corps = new Group();
  racine.add(corps);
  const tete = new Group();
  corps.add(tete);
  const { haut, oeil } = faire(corps);
  const v = oeil ? visage(tete, oeil[2], oeil[1], oeil[0], oeil[3]) : { yeux: new Group(), clos: new Group() };
  if (!oeil) tete.add(v.yeux, v.clos);
  const mains = new Group();
  mains.position.set(0, haut * 0.4, 0.4);
  corps.add(mains);
  return { id, racine, corps, tete, bras: [], pieds: [], queue: null, ...v, mains, haut };
}

function poisson(corps: Group) {
  // Une petite carpe koi, blanche et vermillon, posée sur le ventre et tournée vers nous.
  const blanc = mat('#fbf3e6', 0.55);
  const rouge = mat('#d8452a', 0.55);
  corps.add(boule(blanc, 0.21, 0.23, 0.36, 0, 0.24, 0));
  const t1 = boule(rouge, 0.17, 0.12, 0.15, 0, 0.36, 0.1);
  const t2 = boule(rouge, 0.15, 0.13, 0.12, 0.03, 0.34, -0.2);
  t1.castShadow = t2.castShadow = false;
  corps.add(t1, t2);
  const nageoire = (x: number, y: number, z: number, rx: number, ry: number, rz: number, l: number) => {
    const n = boule(rouge, 0.03, l, l * 0.7, x, y, z);
    n.rotation.set(rx, ry, rz);
    corps.add(n);
  };
  nageoire(0, 0.3, -0.42, -0.9, 0, 0, 0.16);
  nageoire(0, 0.14, -0.42, 0.9, 0, 0, 0.16);
  nageoire(0, 0.47, -0.02, 0, 0, 0, 0.09);
  nageoire(-0.22, 0.16, 0.08, 0, 0, 1, 0.1);
  nageoire(0.22, 0.16, 0.08, 0, 0, -1, 0.1);
  const b = boule(mat('#e08a78'), 0.05, 0.03, 0.03, 0, 0.2, 0.35);
  b.castShadow = false;
  corps.add(b);
  return { haut: 0.55, oeil: [0.13, 0.29, 0.28, 0.045] as [number, number, number, number] };
}
function pomme(corps: Group) {
  corps.add(boule(mat('#cf3a2b', 0.45), 0.25, 0.23, 0.25, 0, 0.23, 0));
  corps.add(maille(new CylinderGeometry(0.015, 0.02, 0.14, 8), mat('#5c4030'), 0, 0.49, 0));
  const f = boule(mat('#6f9a4c'), 0.1, 0.02, 0.05, 0.1, 0.52, 0);
  f.rotation.z = 0.4;
  corps.add(f);
  return { haut: 0.58, oeil: [0.08, 0.26, 0.23, 0.028] as [number, number, number, number] };
}
function onigiri(corps: Group) {
  const s = new Shape();
  s.moveTo(-0.17, 0);
  s.lineTo(0.17, 0);
  s.quadraticCurveTo(0.3, 0.02, 0.23, 0.15);
  s.lineTo(0.08, 0.4);
  s.quadraticCurveTo(0, 0.5, -0.08, 0.4);
  s.lineTo(-0.23, 0.15);
  s.quadraticCurveTo(-0.3, 0.02, -0.17, 0);
  const g = new ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.03, bevelSegments: 4, curveSegments: 10 });
  g.translate(0, 0.03, -0.07);
  corps.add(maille(g, mat('#fdf9ef')));
  const nori = maille(
    new ExtrudeGeometry(new Shape([new Vector2(-0.11, 0), new Vector2(0.11, 0), new Vector2(0.11, 0.17), new Vector2(-0.11, 0.17)]), {
      depth: 0.27,
      bevelEnabled: false,
    }),
    mat('#26332b'),
    0,
    -0.002,
    -0.135,
  );
  corps.add(nori);
  return { haut: 0.5, oeil: [0.07, 0.27, 0.125, 0.026] as [number, number, number, number] };
}
function balle(corps: Group) {
  // Un temari : la balle brodée.
  corps.add(boule(mat('#2f5d8a', 0.7), 0.24, 0.24, 0.24, 0, 0.24, 0));
  const bande = new TorusGeometry(0.238, 0.02, 8, 36);
  ['#f0c14b', '#e8604a', '#f7ede0'].forEach((c, i) => {
    const t = maille(bande, mat(c), 0, 0.24, 0);
    t.rotation.set(i * 0.9, i * 1.05, 0);
    t.castShadow = false;
    corps.add(t);
  });
  return { haut: 0.5 };
}
/** Le parapluie de papier huilé : fermé il se porte, ouvert il abrite. */
function parapluie(corps: Group) {
  const manche = maille(new CylinderGeometry(0.018, 0.018, 1.05, 8), mat('#6b4630'), 0, 0.5, 0);
  const toile = new MeshStandardMaterial({ color: '#c8412c', roughness: 0.7, side: DoubleSide });
  const ouvert = new Group();
  ouvert.name = 'ouvert';
  const cone = new Mesh(new ConeGeometry(0.74, 0.3, 20, 1, true), toile);
  cone.castShadow = true;
  const anneau = new Mesh(new ConeGeometry(0.5, 0.2, 20, 1, true), new MeshStandardMaterial({ color: '#f3e3c8', roughness: 0.8, side: DoubleSide }));
  anneau.position.y = 0.056;
  anneau.scale.set(1.0, 1.0, 1.0);
  const coeur = new Mesh(new ConeGeometry(0.3, 0.125, 20, 1, true), toile);
  coeur.position.y = 0.1;
  ouvert.add(cone, anneau, coeur, boule(mat('#3a2a24'), 0.035, 0.06, 0.035, 0, 0.17, 0));
  ouvert.position.y = 0.98;
  ouvert.visible = false;
  const ferme = new Group();
  ferme.name = 'ferme';
  ferme.add(
    maille(new ConeGeometry(0.1, 0.72, 14), mat('#c8412c'), 0, 0.62, 0),
    maille(new TorusGeometry(0.066, 0.014, 6, 16).rotateX(Math.PI / 2), mat('#f3e3c8'), 0, 0.5, 0),
  );
  corps.add(manche, ouvert, ferme);
  return { haut: 1.1 };
}

/** Les couleurs du renard : celles du pelage qu'il porte dans l'appli. */
export interface Pelage {
  B: string;
  D: string;
  W: string;
  M: string;
  E: string;
}

const sombre = (c: string) => new Color(c).getHSL({ h: 0, s: 0, l: 0 }, SRGBColorSpace).l < 0.32;

export function fabriquer(id: Id, renard: Pelage): Figurine | null {
  switch (id) {
    case 'kitsune':
      return animal(id, { ...renard, E: sombre(renard.B) ? renard.E : undefined, oreilles: 'pointues', queue: 'renard' });
    case 'neko':
      return animal(id, {
        B: '#98a0b0',
        W: '#fbf7f0',
        D: '#e3a6a0',
        M: '#fbf7f0',
        oreilles: 'pointues',
        queue: 'fine',
        moustaches: true,
        rayures: '#5f6779',
      });
    case 'inu':
      return animal(id, { B: '#c48d58', W: '#fff8ea', D: '#6e4429', M: '#fff8ea', oreilles: 'tombantes', queue: 'courte' });
    case 'tanuki':
      return animal(id, { B: '#7f7369', W: '#ddd0bf', D: '#3f3531', M: '#3f3531', oreilles: 'rondes', queue: 'rayee', masque: '#3f3531' });
    case 'tori':
      return oiseau();
    case 'sakana':
      return chose(id, poisson);
    case 'ringo':
      return chose(id, pomme);
    case 'onigiri':
      return chose(id, onigiri);
    case 'boru':
      return chose(id, balle);
    case 'kasa':
      return chose(id, parapluie);
    default:
      return null;
  }
}

/** Une petite ombre douce sous les pieds, pour bien poser chacun par terre. */
export function socle(r: number): Mesh {
  const m = new Mesh(
    new CircleGeometry(r, 24).rotateX(-Math.PI / 2),
    new MeshBasicMaterial({ color: '#2a1d12', transparent: true, opacity: 0.16, depthWrite: false }),
  );
  m.position.y = 0.012;
  return m;
}
