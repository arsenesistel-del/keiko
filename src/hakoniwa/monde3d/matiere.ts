// 箱庭 Les matières et les formes de base : tout est mat, comme de l'argile peinte à la main.

import {
  BufferGeometry,
  Color,
  ExtrudeGeometry,
  Float32BufferAttribute,
  IcosahedronGeometry,
  Mesh,
  MeshStandardMaterial,
  Shape,
  SphereGeometry,
  Vector3,
  type Object3D,
} from 'three';

const memo = new Map<string, MeshStandardMaterial>();
/** Une couleur mate, partagée entre tous les objets qui l'utilisent. */
export function mat(couleur: string, rugosite = 0.92): MeshStandardMaterial {
  const k = `${couleur}/${rugosite}`;
  let m = memo.get(k);
  if (!m) memo.set(k, (m = new MeshStandardMaterial({ color: new Color(couleur), roughness: rugosite, metalness: 0 })));
  return m;
}
export function viderMatieres() {
  for (const m of memo.values()) m.dispose();
  memo.clear();
}

export function maille(g: BufferGeometry, m: MeshStandardMaterial, x = 0, y = 0, z = 0): Mesh {
  const o = new Mesh(g, m);
  o.position.set(x, y, z);
  o.castShadow = true;
  o.receiveShadow = true;
  return o;
}

const BOULE = new SphereGeometry(1, 28, 20);
/** Une boule étirée : la forme de presque tout ce qui vit ici. */
export function boule(m: MeshStandardMaterial, rx: number, ry = rx, rz = rx, x = 0, y = 0, z = 0): Mesh {
  const o = maille(BOULE, m, x, y, z);
  o.scale.set(rx, ry, rz);
  return o;
}

/** Un bloc aux arêtes adoucies, posé sur sa base. */
export function bloc(l: number, h: number, p: number, r = 0.08): BufferGeometry {
  const a = l / 2 - r;
  const b = p / 2 - r;
  const s = new Shape();
  s.moveTo(-a, -b - 0.0001);
  s.lineTo(a, -b);
  s.lineTo(a, b);
  s.lineTo(-a, b);
  s.closePath();
  const g = new ExtrudeGeometry(s, {
    depth: Math.max(0.001, h - 2 * r),
    bevelEnabled: true,
    bevelThickness: r,
    bevelSize: r,
    bevelSegments: 3,
    steps: 1,
  });
  g.rotateX(-Math.PI / 2);
  g.translate(0, r, 0);
  return g;
}

/** Une plaque aux coins ronds, pour le plateau et la mousse. */
export function plaque(l: number, p: number, coin: number, h: number, bord = 0.06): BufferGeometry {
  const s = new Shape();
  const x = l / 2;
  const y = p / 2;
  s.moveTo(-x + coin, -y);
  s.lineTo(x - coin, -y);
  s.quadraticCurveTo(x, -y, x, -y + coin);
  s.lineTo(x, y - coin);
  s.quadraticCurveTo(x, y, x - coin, y);
  s.lineTo(-x + coin, y);
  s.quadraticCurveTo(-x, y, -x, y - coin);
  s.lineTo(-x, -y + coin);
  s.quadraticCurveTo(-x, -y, -x + coin, -y);
  const g = new ExtrudeGeometry(s, { depth: h, bevelEnabled: bord > 0, bevelThickness: bord, bevelSize: bord, bevelSegments: 4, curveSegments: 14 });
  g.rotateX(-Math.PI / 2);
  return g;
}

/** Un caillou, une touffe : une boule un peu cabossée, toujours la même pour la même graine. */
export function caillou(graine: number, creux = 0.16, detail = 2): BufferGeometry {
  const g = new IcosahedronGeometry(1, detail);
  const p = g.getAttribute('position');
  const v: number[] = [];
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const b = 1 + creux * (Math.sin(x * 2.3 + graine) * Math.cos(y * 2.9 + graine * 1.7) + 0.5 * Math.sin(z * 4.1 + graine * 0.6));
    v.push(x * b, y * b, z * b);
  }
  g.setAttribute('position', new Float32BufferAttribute(v, 3));
  // Des normales douces : presque celles d'une boule, sans facettes.
  g.setAttribute(
    'normal',
    new Float32BufferAttribute(
      Array.from({ length: p.count }, (_, i) => new Vector3(v[i * 3], v[i * 3 + 1], v[i * 3 + 2]).normalize().toArray()).flat(),
      3,
    ),
  );
  return g;
}

/** Rend ce qu'un objet a pris sur la carte graphique. */
export function liberer(o: Object3D) {
  o.traverse((x) => {
    const m = x as Mesh;
    if (m.geometry && m.geometry !== BOULE) m.geometry.dispose();
  });
}
