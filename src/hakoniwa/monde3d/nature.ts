// 箱庭 Ce qui pousse : l'herbe brin par brin, les feuillages, les fleurs, et l'eau de l'étang.

import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  Quaternion,
  Vector3,
} from 'three';
import { AIR, boule, caillou, fondre, habiller, maille, mat } from './matiere';

/** Un hasard qui donne toujours le même jardin. */
export function des(graine: number) {
  let s = graine >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** L'herbe : des centaines de brins en un seul dessin, couchés par le vent. */
export function herbe(n: number, tons: string[], libre: (x: number, z: number) => boolean): InstancedMesh {
  const g = new BufferGeometry();
  // Un brin : large au pied, pointu en haut, un peu courbé.
  const h = 0.24;
  const p = [-0.016, 0, 0, 0.016, 0, 0, -0.011, h * 0.55, 0.012, 0.011, h * 0.55, 0.012, 0, h, 0.045];
  g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(Array(5).fill([0, 0.96, 0.28]).flat()), 3));
  g.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4]);
  const m = habiller(new MeshStandardMaterial({ roughness: 1, side: DoubleSide }), { dehors: true, vent: 'herbe' });
  const o = new InstancedMesh(g, m, n);
  const r = des(7);
  const pose = new Object3D();
  const c = new Color();
  const cs = tons.map((t) => new Color(t));
  let i = 0;
  for (let e = 0; e < n * 6 && i < n; e++) {
    const [x, z] = [(r() - 0.5) * 10.1, (r() - 0.5) * 7.9];
    // L'herbe pousse par touffes.
    const touffe = Math.sin(x * 2.3 + 1) * Math.cos(z * 2.9 - 0.6) + Math.sin(x * 0.9 - z * 1.3);
    if (!libre(x, z) || touffe + r() * 1.5 < 0.35) continue;
    pose.position.set(x, 0, z);
    pose.rotation.set(0, (r() - 0.5) * 2.4, (r() - 0.5) * 0.5);
    pose.scale.setScalar(0.45 + r() * 0.6);
    pose.updateMatrix();
    o.setMatrixAt(i, pose.matrix);
    o.setColorAt(i, c.copy(cs[Math.floor(r() * cs.length)]).offsetHSL(0, 0, (r() - 0.5) * 0.06));
    i++;
  }
  o.count = i;
  o.receiveShadow = true;
  o.frustumCulled = false;
  return o;
}

export interface Touffe {
  x: number;
  y: number;
  z: number;
  /** Rayon et hauteur. */
  r: number;
  h: number;
}

/** Un feuillage : un cœur sombre, et une peau de feuilles qui frémit. `forme` : aiguilles du pin, ou pétales. */
export function feuillage(ts: Touffe[], tons: string[], coeur: string, forme: 'aiguille' | 'petale', densite = 230, graine = 3): Group {
  const g = new Group();
  const r = des(graine);
  const [pos, nor, col, idx]: number[][] = [[], [], [], []];
  const cs = tons.map((t) => new Color(t));
  const c = new Color();
  const v = new Vector3();
  const nn = new Vector3();
  const u = new Vector3();
  const w = new Vector3();
  const haut = new Vector3(0, 1, 0);
  ts.forEach((t, i) => {
    const m = maille(caillou(i * 3.1 + graine, 0.13, 3), mat(coeur), t.x, t.y, t.z);
    m.scale.set(t.r * 0.9, t.h * 0.86, t.r * 0.84);
    g.add(m);
    const n = Math.round(densite * (t.r / 0.8) ** 2);
    for (let k = 0; k < n; k++) {
      // Répartis sur la boule, un peu moins dessous.
      const y = 1 - 2 * ((k + 0.5) / n) ** 1.15;
      const a = k * 2.39996 + r() * 0.5;
      const s = Math.sqrt(Math.max(0, 1 - y * y));
      v.set(Math.cos(a) * s, y, Math.sin(a) * s);
      const creux = 0.9 + r() * 0.17;
      const [px, py, pz] = [t.x + v.x * t.r * creux, t.y + v.y * t.h * creux, t.z + v.z * t.r * 0.94 * creux];
      nn.set(v.x / t.r, v.y / t.h, v.z / t.r).normalize();
      u.crossVectors(nn, haut).normalize();
      if (u.lengthSq() < 0.1) u.set(1, 0, 0);
      const l = forme === 'aiguille' ? 0.085 + r() * 0.055 : 0.04 + r() * 0.025;
      const e = forme === 'aiguille' ? 0.021 : l * 0.62;
      // Les aiguilles s'ouvrent vers le haut et l'extérieur, les pétales se posent à plat.
      w.copy(nn)
        .multiplyScalar(forme === 'aiguille' ? 0.75 : 0.35)
        .addScaledVector(haut, forme === 'aiguille' ? 0.55 : 0.1)
        .addScaledVector(u, (r() - 0.5) * 1.7)
        .add(new Vector3(0, forme === 'aiguille' ? 0 : -0.5, 0.3 * (r() - 0.3)))
        .normalize();
      u.crossVectors(w, nn).normalize();
      const b = pos.length / 3;
      pos.push(
        ...[px - u.x * e, py - u.y * e, pz - u.z * e],
        ...[px + w.x * l, py + w.y * l, pz + w.z * l],
        ...[px + u.x * e, py + u.y * e, pz + u.z * e],
        ...[px - w.x * l * 0.45, py - w.y * l * 0.45, pz - w.z * l * 0.45],
      );
      // Clair dessus, sombre dessous : le volume se lit même à l'ombre.
      c.copy(cs[Math.floor(r() * cs.length)]).offsetHSL(0, 0, 0.05 * v.y + (r() - 0.5) * 0.04);
      for (let q = 0; q < 4; q++) {
        nor.push(nn.x * 0.85, nn.y * 0.85 + 0.2, nn.z * 0.85);
        col.push(c.r, c.g, c.b);
      }
      idx.push(b, b + 2, b + 1, b, b + 3, b + 2);
    }
  });
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3));
  geo.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
  geo.setIndex(idx);
  const m = new Mesh(
    geo,
    habiller(new MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: DoubleSide }), { dehors: true, vent: 'feuille' }),
  );
  m.castShadow = true;
  m.receiveShadow = true;
  g.add(m);
  return g;
}

/** Les fleurs du jardin : en boutons, puis ouvertes quand on le dit. */
export function parterre(places: [x: number, z: number, teinte: string, taille: number][]) {
  const modele = new Group();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    // Un pétale : une bille très fine, comme un ongle de papier.
    const p = boule(mat('#ffffff'), 0.049, 0.014, 0.036, Math.cos(a) * 0.05, 0.008, Math.sin(a) * 0.05);
    p.rotation.set(0, -a, 0.25);
    modele.add(p);
  }
  modele.add(boule(mat('#ffd75e'), 0.026, 0.02, 0.026, 0, 0.016, 0));
  fondre(modele);
  const geo = (modele.children[0] as Mesh).geometry;
  const tetes = new InstancedMesh(geo, habiller(new MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }), { lisere: 0.2 }), places.length);
  tetes.castShadow = true;
  const tiges = new Group();
  const c = new Color();
  places.forEach(([x, z, t, s], i) => {
    tetes.setColorAt(i, c.set(t));
    const g = new Group();
    g.position.set(x, 0, z);
    g.rotation.y = i * 1.3;
    g.scale.setScalar(s);
    const tige = boule(mat('#5f8551'), 0.014, 0.17, 0.014, 0, 0.16, 0);
    const feuille = boule(mat('#6f9659'), 0.085, 0.016, 0.036, 0.06, 0.08, 0);
    feuille.rotation.z = 0.5;
    g.add(tige, feuille);
    tiges.add(g);
  });
  const [m, q, p, e] = [new Matrix4(), new Quaternion(), new Vector3(), new Vector3()];
  const axe = new Vector3(1, 0, 0);
  let vu = -1;
  /** k : 0 en boutons, 1 toutes ouvertes ; elles s'ouvrent par vagues. */
  const ouvrir = (k: number) => {
    if (Math.abs(k - vu) < 0.002) return;
    vu = k;
    places.forEach(([x, z, , s], i) => {
      const o = Math.min(1, Math.max(0, k * 1.7 - ((i * 0.37) % 1) * 0.7));
      const d = o >= 1 ? 1 : 1 + 2.6 * (o - 1) ** 3 + 1.6 * (o - 1) ** 2;
      p.set(x, 0.33 * s * (0.8 + 0.25 * d), z);
      q.setFromAxisAngle(axe, 1.0 - 0.5 * d);
      e.setScalar(s * (0.5 + 2.15 * d));
      tetes.setMatrixAt(i, m.compose(p, q, e));
    });
    tetes.instanceMatrix.needsUpdate = true;
  };
  ouvrir(0);
  tetes.frustumCulled = false;
  return { tetes, tiges, ouvrir };
}

/** L'eau : des rides, une lisière claire, le ciel qui s'y reflète et des éclats qui dansent. */
export function eau(centre: { x: number; z: number; rx: number; rz: number }): MeshStandardMaterial & { ciel: Color } {
  const m = new MeshStandardMaterial({ color: '#3f8f95', roughness: 0.14, metalness: 0, transparent: true, opacity: 0.9 }) as MeshStandardMaterial & {
    ciel: Color;
  };
  m.ciel = new Color('#dcecea');
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, AIR, { uCiel: { value: m.ciel } });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPM;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPM = (modelMatrix * vec4(transformed, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTemps, uVent, uPluie, uNuit, uNeige; uniform vec3 uCiel; varying vec3 vPM;
        float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
          return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }
        float vagues(vec2 p){ float t = uTemps * (.35 + uVent);
          return n2(p*2.6 + vec2(t, t*.6)) + .55*n2(p*5.7 - vec2(t*1.2, t*.5)) + .3*n2(p*11. + t*1.7) * (1. + uPluie); }`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec2 pe = (vPM.xz - vec2(${centre.x.toFixed(3)}, ${centre.z.toFixed(3)})) / vec2(${centre.rx.toFixed(3)}, ${centre.rz.toFixed(3)});
        float bordE = length(pe);
        float v0 = vagues(vPM.xz);
        diffuseColor.rgb = mix(diffuseColor.rgb * .62, diffuseColor.rgb * 1.25 + vec3(.03,.07,.05), smoothstep(.25, 1.02, bordE + .12 * (v0 - .9)));
        // Les filets de lumière au fond.
        float fil = abs(n2(vPM.xz * 3.1 + uTemps * .22) - n2(vPM.zx * 3.4 - uTemps * .19));
        diffuseColor.rgb += (1. - smoothstep(0., .07, fil)) * .16 * (1. - uNuit * .7) * vec3(.8, 1., .9);
        float ecume = smoothstep(.93, 1., bordE + .05 * sin(uTemps * 1.3 + v0 * 5.));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .95, .93), ecume * .45);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.8, .88, .95), uNeige * .35);`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        float ep = .05;
        vec2 pente = vec2(vagues(vPM.xz + vec2(ep, 0.)) - v0, vagues(vPM.xz + vec2(0., ep)) - v0) / ep;
        normal = normalize(normal + (viewMatrix * vec4(-pente.x, 0., -pente.y, 0.)).xyz * (.09 + .1 * uVent + .08 * uPluie));`,
      )
      .replace(
        '#include <opaque_fragment>',
        `float fr = pow(1. - saturate(dot(normal, normalize(vViewPosition))), 2.2);
        outgoingLight = mix(outgoingLight, uCiel, .12 + .55 * fr);
        float eclat = smoothstep(1.5, 1.62, v0) * (1. - uPluie * .7);
        outgoingLight += eclat * mix(vec3(1., .97, .85), vec3(.6, .75, 1.), uNuit) * .5;
        #include <opaque_fragment>`,
      );
  };
  return m;
}
