// 箱庭 Les matières et les formes de base : tout est mat, comme de l'argile peinte à la main. L'air
// (vent, neige, pluie, nuit) est partagé par toutes les matières : quand il neige, tout blanchit.

import {
  BufferAttribute,
  BufferGeometry,
  Color,
  ExtrudeGeometry,
  Float32BufferAttribute,
  IcosahedronGeometry,
  InstancedMesh,
  Mesh,
  MeshStandardMaterial,
  Shape,
  SphereGeometry,
  Vector3,
  type Object3D,
} from 'three';

/** Le temps qu'il fait, lu par toutes les matières. */
export const AIR = { uTemps: { value: 0 }, uVent: { value: 0 }, uNeige: { value: 0 }, uPluie: { value: 0 }, uNuit: { value: 0 } };

export interface Habit {
  /** La neige s'y pose, la pluie le mouille. */
  dehors?: boolean;
  /** Un liseré de lumière sur les bords. */
  lisere?: number;
  /** Deux tons qui se mêlent au sol. */
  tache?: string;
  /** Bouge au vent : l'herbe par le haut, les feuilles tout entières. */
  vent?: 'herbe' | 'feuille';
}

const BRUIT = /* glsl */ `
float hach(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float brume(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(hach(i), hach(i+vec2(1,0)), f.x), mix(hach(i+vec2(0,1)), hach(i+vec2(1,1)), f.x), f.y); }
`;

/** Ajoute à une matière la neige, la pluie, le vent et le liseré. */
export function habiller<M extends MeshStandardMaterial>(m: M, h: Habit): M {
  m.customProgramCacheKey = () => JSON.stringify(h);
  const tache = h.tache ? new Color(h.tache) : null;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, AIR);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\nuniform float uTemps, uVent;\nvarying vec3 vNM;\nvarying vec3 vPM;`)
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        #ifdef USE_INSTANCING
          mat4 mm = modelMatrix * instanceMatrix;
        #else
          mat4 mm = modelMatrix;
        #endif
        vNM = normalize(mat3(mm) * objectNormal);
        vec3 pm = (mm * vec4(transformed, 1.)).xyz;
        ${
          h.vent === 'herbe'
            ? `float haut = position.y * position.y;
        float rafale = sin(pm.x * 1.1 + pm.z * .7 - uTemps * (1.4 + uVent * 3.6));
        transformed.x += haut * (.9 * rafale + .6 * sin(uTemps * 2.3 + pm.x * 5.)) * (.5 + 2.2 * uVent) + haut * uVent * 2.6;`
            : h.vent === 'feuille'
              ? `float o = pm.x * 1.7 + pm.y * 2.1 + pm.z;
        transformed += vec3(sin(uTemps * (1.3 + uVent * 5.) + o), .5 * sin(uTemps * 1.7 + o * 1.3), cos(uTemps * 1.1 + o)) * (.012 + .07 * uVent);`
              : ''
        }
        vPM = pm;`,
      );
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform float uTemps, uNeige, uPluie, uNuit;\nvarying vec3 vNM;\nvarying vec3 vPM;\n${BRUIT}`)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        ${
          tache
            ? `float ta = brume(vPM.xz * 1.15) * .65 + brume(vPM.xz * 4.3 + 9.) * .35;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(${tache.r.toFixed(4)}, ${tache.g.toFixed(4)}, ${tache.b.toFixed(4)}), smoothstep(.35, .75, ta));`
            : ''
        }
        ${
          h.dehors
            ? `float mouille = uPluie * smoothstep(-.2, .6, vNM.y);
        diffuseColor.rgb *= 1. - .24 * mouille;
        float blanc = smoothstep(1.02 - uNeige * .8, 1.2 - uNeige * .8, vNM.y + .22 * brume(vPM.xz * 6.)) * smoothstep(0., .12, uNeige);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.93, .955, 1.), blanc);`
            : ''
        }`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>\n${h.dehors ? 'roughnessFactor = mix(roughnessFactor, .38, mouille * .7);' : ''}`,
      )
      .replace(
        '#include <opaque_fragment>',
        `${
          h.lisere
            ? `float bord = pow(1. - saturate(dot(normal, normalize(vViewPosition))), 2.6);
        outgoingLight += bord * ${h.lisere.toFixed(2)} * mix(vec3(1., .93, .8), vec3(.42, .56, 1.), uNuit) * (.35 + .65 * saturate(vNM.y + .4));`
            : ''
        }
        #include <opaque_fragment>`,
      );
  };
  return m;
}

const memo = new Map<string, MeshStandardMaterial>();
const garder = (k: string, f: () => MeshStandardMaterial) => {
  let m = memo.get(k);
  if (!m) memo.set(k, (m = f()));
  return m;
};
/** Une couleur mate, partagée entre tous les objets qui l'utilisent. */
export const mat = (couleur: string, rugosite = 0.92): MeshStandardMaterial =>
  garder(`${couleur}/${rugosite}`, () => new MeshStandardMaterial({ color: new Color(couleur), roughness: rugosite, metalness: 0 }));
/** La matière des volumes peints point par point : les habitants et ce qu'ils portent. */
export const peau = (rugosite = 0.82): MeshStandardMaterial =>
  garder(`peau/${rugosite}`, () => habiller(new MeshStandardMaterial({ vertexColors: true, roughness: rugosite }), { lisere: 0.34 }));
/** La matière du décor fondu en un seul bloc. */
const decorPeint = (rugosite: number): MeshStandardMaterial =>
  garder(`decor/${rugosite}`, () => habiller(new MeshStandardMaterial({ vertexColors: true, roughness: rugosite }), { dehors: true, lisere: 0.1 }));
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

const BOULE = new SphereGeometry(1, 24, 16);
const BILLE = new SphereGeometry(1, 14, 10);
const GRAIN = new SphereGeometry(1, 8, 6);
/** Une boule étirée : la forme de presque tout ce qui vit ici. */
export function boule(m: MeshStandardMaterial, rx: number, ry = rx, rz = rx, x = 0, y = 0, z = 0): Mesh {
  const r = Math.max(rx, ry, rz);
  const o = maille(r < 0.05 ? GRAIN : r < 0.18 ? BILLE : BOULE, m, x, y, z);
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

/**
 * Fond tout ce qui ne bouge pas en un ou deux blocs peints : des centaines de pièces, presque rien à
 * dessiner. Les objets marqués `userData.vif` (et ce qu'ils contiennent) restent à part.
 */
export function fondre(g: Object3D, genre: 'decor' | 'peau' = 'decor') {
  g.updateMatrixWorld(true);
  const inverse = g.matrixWorld.clone().invert();
  const nos = new Set(memo.values());
  const lots = new Map<string, Mesh[]>();
  const poli = (m: Mesh) => (m.material as MeshStandardMaterial).roughness < (genre === 'peau' ? 0.45 : 0.6);
  const voir = (o: Object3D) => {
    if (o !== g && (o.userData.vif || !o.visible)) return;
    const x = o as Mesh;
    if (x.isMesh && !(x as unknown as InstancedMesh).isInstancedMesh && nos.has(x.material as MeshStandardMaterial)) {
      const k = `${poli(x)}/${x.castShadow}`;
      if (!lots.has(k)) lots.set(k, []);
      lots.get(k)!.push(x);
    }
    for (const c of o.children) voir(c);
  };
  voir(g);
  for (const lot of lots.values()) {
    const geos = lot.map((m) => {
      const geo = m.geometry.clone();
      geo.applyMatrix4(m.matrixWorld.clone().premultiply(inverse));
      return { geo, m };
    });
    const n = geos.reduce((s, x) => s + x.geo.getAttribute('position').count, 0);
    const [pos, nor, col] = [new Float32Array(n * 3), new Float32Array(n * 3), new Float32Array(n * 3)];
    const index: number[] = [];
    let i = 0;
    for (const { geo, m } of geos) {
      const p = geo.getAttribute('position');
      const peint = geo.getAttribute('color');
      const c = (m.material as MeshStandardMaterial).color;
      pos.set(p.array as Float32Array, i * 3);
      nor.set(geo.getAttribute('normal').array as Float32Array, i * 3);
      for (let k = 0; k < p.count; k++) col.set(peint ? [peint.getX(k), peint.getY(k), peint.getZ(k)] : [c.r, c.g, c.b], (i + k) * 3);
      const t = geo.index;
      for (let k = 0; k < (t ? t.count : p.count); k++) index.push(i + (t ? t.getX(k) : k));
      i += p.count;
      geo.dispose();
    }
    const geo = new BufferGeometry();
    geo.setAttribute('position', new BufferAttribute(pos, 3));
    geo.setAttribute('normal', new BufferAttribute(nor, 3));
    geo.setAttribute('color', new BufferAttribute(col, 3));
    geo.setIndex(index);
    const p = poli(lot[0]);
    const bloc = new Mesh(geo, genre === 'peau' ? peau(p ? 0.3 : 0.82) : decorPeint(p ? 0.5 : 0.92));
    bloc.castShadow = lot[0].castShadow;
    bloc.receiveShadow = lot[0].receiveShadow;
    for (const m of lot) m.removeFromParent();
    g.add(bloc);
  }
}

/** Rend ce qu'un objet a pris sur la carte graphique. */
export function liberer(o: Object3D) {
  o.traverse((x) => {
    const m = x as Mesh;
    if (m.geometry && ![BOULE, BILLE, GRAIN].includes(m.geometry as SphereGeometry) && !m.geometry.userData.garde) m.geometry.dispose();
    if ((m as unknown as InstancedMesh).isInstancedMesh) (m as unknown as InstancedMesh).dispose();
  });
}
