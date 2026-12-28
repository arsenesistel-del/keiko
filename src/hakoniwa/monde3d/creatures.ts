// 箱庭 Les habitants et leurs affaires. Des figurines modelées, debout sur deux pattes : elles
// portent, donnent, dansent, dorment, et leur visage dit ce qu'elles ressentent.

import {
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
  Vector2,
} from 'three';
import type { Id } from '../lexique';
import { bloc, boule, fondre, maille, mat, peau } from './matiere';
import { fuseau, modeler, oeuf, type Pinceau, type Volume } from './sculpture';

export type Humeur = 'calme' | 'joie' | 'dort' | 'surpris' | 'triste' | 'effort';

/** Une figurine et ses parties mobiles. */
export interface Figurine {
  id: Id;
  /** Posé au sol, tourné vers où il va. */
  racine: Group;
  /** Ce qui rebondit et s'écrase. */
  corps: Group;
  tete: Group;
  bras: Group[];
  pieds: Group[];
  oreilles: Group[];
  queue: Group | null;
  /** Change de visage. */
  humeur: (h: Humeur) => void;
  /** Ferme les yeux un instant. */
  cligner: (oui: boolean) => void;
  /** Ouvre la bouche, de 0 à 1. */
  bouche: (k: number) => void;
  /** Où se tient ce qu'il porte. */
  mains: Group;
  /** Hauteur du sommet, pour poser les bulles. */
  haut: number;
}

const NOIR = '#2a2224';

/** Un petit trait courbe : paupière, sourire, sourcil. */
const trait = (r: number, ep: number, ouverture = Math.PI) => new TorusGeometry(r, ep, 6, 14, ouverture);

interface PlanVisage {
  /** Demi-écart, hauteur et avancée des yeux. */
  e: number;
  y: number;
  z: number;
  taille: number;
  sombre?: string;
  iris?: string;
  bouche: [y: number, z: number];
  /** Sans babines (l'oiseau a un bec, la tortue un trait). */
  museau?: 'babines' | 'trait' | 'aucun';
  sourcils?: string;
}

function visage(tete: Group, p: PlanVisage) {
  const { e, y, z, taille } = p;
  const sombre = p.sombre ?? NOIR;
  const nu = (m: Mesh) => ((m.castShadow = m.receiveShadow = false), m);
  const yeux = new Group();
  const clos = new Group();
  const joie = new Group();
  const brillant = mat('#ffffff', 0.3);
  for (const s of [-1, 1]) {
    const o = new Group();
    o.position.set(s * e, y, z);
    // L'œil suit la rondeur de la tête.
    o.rotation.y = s * 0.32;
    if (p.iris) o.add(nu(boule(mat(p.iris, 0.4), taille * 1.42, taille * 1.62, taille * 0.5, 0, 0, -0.012)));
    o.add(
      nu(boule(mat(sombre, 0.2), taille, taille * 1.3, taille * 0.62)),
      nu(boule(brillant, taille * 0.34, taille * 0.4, taille * 0.2, taille * 0.32, taille * 0.52, taille * 0.5)),
      nu(boule(brillant, taille * 0.16, taille * 0.17, taille * 0.12, -taille * 0.34, -taille * 0.5, taille * 0.5)),
    );
    yeux.add(o);
    const c = nu(maille(trait(taille * 1.05, taille * 0.24), mat(p.iris ?? sombre), s * e, y, z + 0.014));
    c.rotation.set(0, s * 0.32, Math.PI);
    clos.add(c);
    const j = nu(maille(trait(taille * 1.05, taille * 0.26), mat(p.iris ?? sombre), s * e, y - taille * 0.4, z + 0.014));
    j.rotation.y = s * 0.32;
    joie.add(j);
  }
  const sourcils = [-1, 1].map((s) => {
    const b = nu(
      maille(new CylinderGeometry(0.012, 0.012, taille * 1.9, 6).rotateZ(Math.PI / 2), mat(p.sourcils ?? sombre), s * e, y + taille * 2.1, z - 0.012),
    );
    b.visible = false;
    b.userData.vif = true;
    tete.add(b);
    return b;
  });
  const [by, bz] = p.bouche;
  const fermee = new Group();
  fermee.position.set(0, by, bz);
  if (p.museau !== 'aucun') {
    if (p.museau === 'trait') {
      const t = nu(maille(trait(0.06, 0.009, Math.PI * 0.8), mat(NOIR)));
      t.rotation.z = Math.PI * 1.1;
      fermee.add(t);
    } else
      for (const s of [-1, 1]) {
        const t = nu(maille(trait(0.032, 0.0085, Math.PI * 0.85), mat(NOIR), s * 0.031, 0, -0.004));
        t.rotation.set(0, s * 0.3, Math.PI * 1.075);
        fermee.add(t);
      }
  }
  const ouverte = new Group();
  ouverte.position.set(0, by - 0.03, bz - 0.012);
  if (p.museau !== 'aucun')
    ouverte.add(nu(boule(mat('#6b2426', 0.6), 0.055, 0.06, 0.03)), nu(boule(mat('#e8806f', 0.6), 0.036, 0.028, 0.02, 0, -0.03, 0.016)));
  ouverte.visible = false;
  for (const g of [yeux, clos, joie, fermee, ouverte]) g.userData.vif = true;
  tete.add(yeux, clos, joie, fermee, ouverte);
  let h: Humeur = 'calme';
  let cligne = false;
  const montrer = () => {
    clos.visible = h === 'dort' || ((cligne || h === 'effort') && h !== 'joie');
    joie.visible = h === 'joie';
    yeux.visible = !clos.visible && !joie.visible;
    yeux.scale.y = h === 'surpris' ? 1.12 : 1;
    sourcils.forEach((b, i) => {
      b.visible = h === 'triste' || h === 'surpris' || h === 'effort';
      const s = i ? 1 : -1;
      b.rotation.set(0, s * 0.32, s * (h === 'triste' ? -0.42 : h === 'effort' ? 0.4 : 0));
      b.position.y = y + taille * (h === 'surpris' ? 2.7 : h === 'effort' ? 1.9 : 2.2);
    });
  };
  montrer();
  return {
    humeur: (x: Humeur) => {
      if (x === h) return;
      h = x;
      montrer();
    },
    cligner: (oui: boolean) => {
      if (oui === cligne) return;
      cligne = oui;
      montrer();
    },
    bouche: (k: number) => {
      ouverte.visible = k > 0.04;
      fermee.visible = !ouverte.visible;
      ouverte.scale.set(0.7 + 0.5 * k, Math.max(0.05, 1.25 * k), 1);
    },
  };
}

interface Robe {
  B: string;
  W: string;
  D: string;
  /** Bout des pattes et des oreilles. */
  M: string;
  oreilles: 'renard' | 'chat' | 'rondes' | 'tombantes' | 'longues' | 'aucune';
  queue: 'renard' | 'fine' | 'courte' | 'rayee' | 'pompon' | 'pointe';
  masque?: string;
  moustaches?: boolean;
  rayures?: string;
  /** L'iris, pour qu'une robe noire garde un regard. */
  E?: string;
  /** Des touffes aux joues et au poitrail. */
  touffes?: boolean;
  carapace?: string;
  sansTruffe?: boolean;
  truffe?: string;
}

function animal(id: Id, r: Robe): Figurine {
  const cle = `${id}/${r.B}${r.W}${r.D}${r.M}`;
  const racine = new Group();
  const corps = new Group();
  racine.add(corps);
  const chair = peau();
  const piece = (nom: string, vs: Volume[], pas = 0.034, p?: Pinceau) => maille(modeler(`${cle}/${nom}`, vs, pas, p), chair);
  const { B, W, D, M } = r;

  // ——— Le corps : une poire, un ventre clair, un poitrail ———
  const zebre: Pinceau | undefined = r.rayures
    ? (x, y, z) => {
        const dos = Math.min(1, Math.max(0, (0.12 - z) / 0.12)) * (Math.abs(x) > 0.05 || z < 0 ? 1 : 0);
        return [r.rayures!, dos * Math.max(0, Math.min(1, (Math.sin(y * 34 + Math.abs(x) * 5) - 0.25) * 3))];
      }
    : undefined;
  corps.add(
    piece(
      'corps',
      [
        oeuf(0, 0.36, -0.01, 0.31, 0.3, 0.28, B),
        oeuf(0, 0.58, 0, 0.215, 0.22, 0.19, B, { k: 0.12 }),
        ...(r.touffes ? [oeuf(0, 0.6, 0.17, 0.15, 0.13, 0.1, W, { peint: 0.03 })] : []),
        oeuf(0, 0.36, 0.24, 0.21, 0.27, 0.14, W, { peint: 0.025 }),
      ],
      0.036,
      zebre,
    ),
  );

  const pieds = [-1, 1].map((s) => {
    const p = new Group();
    p.position.set(s * 0.155, 0.2, 0.01);
    p.add(
      piece(`pied${s}`, [
        fuseau([0, 0.03, 0], [0, -0.1, 0], 0.115, 0.095, B),
        oeuf(0, -0.13, 0.065, 0.115, 0.078, 0.155, M, { k: 0.05 }),
        // Les doigts, à peine marqués.
        oeuf(-0.04, -0.13, 0.225, 0.008, 0.05, 0.035, D, { peint: 0.01 }),
        oeuf(0.04, -0.13, 0.225, 0.008, 0.05, 0.035, D, { peint: 0.01 }),
      ]),
    );
    corps.add(p);
    return p;
  });
  const bras = [-1, 1].map((s) => {
    const b = new Group();
    b.position.set(s * 0.23, 0.66, 0.02);
    b.add(piece(`bras${s}`, [fuseau([0, 0, 0], [0, -0.23, 0.01], 0.09, 0.072, B), oeuf(0, -0.28, 0.02, 0.087, 0.085, 0.09, M, { k: 0.04 })]));
    b.rotation.z = s * 0.5;
    corps.add(b);
    return b;
  });

  // ——— La tête ———
  const tete = new Group();
  tete.position.y = 0.97;
  corps.add(tete);
  const tortue = !!r.carapace;
  const vTete: Volume[] = tortue
    ? [
        oeuf(0, 0, 0, 0.35, 0.32, 0.32, B),
        oeuf(0, -0.1, 0.14, 0.27, 0.19, 0.22, B, { k: 0.1 }),
        oeuf(0, -0.24, 0.16, 0.26, 0.16, 0.26, W, { peint: 0.05 }),
        fuseau([0, -0.2, -0.05], [0, -0.42, -0.04], 0.15, 0.15, B),
      ]
    : [
        oeuf(0, 0.01, 0, 0.42, 0.365, 0.355, B),
        // Les joues, plus basses que les yeux.
        oeuf(-0.21, -0.12, 0.1, 0.2, 0.17, 0.2, B, { k: 0.12 }),
        oeuf(0.21, -0.12, 0.1, 0.2, 0.17, 0.2, B, { k: 0.12 }),
        // Le museau : court, jamais allongé.
        oeuf(0, -0.115, 0.3, r.oreilles === 'chat' || r.oreilles === 'longues' ? 0.125 : 0.145, 0.095, 0.105, W, { k: 0.075 }),
        ...(r.touffes
          ? [-1, 1].flatMap((s) => [
              fuseau([s * 0.3, -0.08, 0.05], [s * 0.5, -0.13, 0], 0.12, 0.012, W, { k: 0.05, plat: 0.8 }),
              fuseau([s * 0.28, -0.17, 0.05], [s * 0.43, -0.25, 0.01], 0.1, 0.012, W, { k: 0.05, plat: 0.8 }),
            ])
          : []),
        // Le masque clair, qui remonte sur les joues.
        oeuf(-0.17, -0.17, 0.28, 0.19, 0.12, 0.2, W, { peint: 0.03 }),
        oeuf(0.17, -0.17, 0.28, 0.19, 0.12, 0.2, W, { peint: 0.03 }),
        oeuf(0, -0.2, 0.25, 0.22, 0.13, 0.25, W, { peint: 0.03 }),
        ...(id === 'inu'
          ? [oeuf(0, 0.12, 0.33, 0.045, 0.22, 0.12, W, { peint: 0.025 }), oeuf(-0.17, 0.05, 0.3, 0.12, 0.13, 0.12, D, { peint: 0.03 })]
          : []),
        ...(r.masque
          ? [-1, 1].flatMap((s) => [
              oeuf(s * 0.2, -0.0, 0.3, 0.175, 0.1, 0.14, r.masque!, { peint: 0.022, t: [0, 0, s * 0.45] }),
              oeuf(s * 0.17, 0.16, 0.3, 0.12, 0.05, 0.12, W, { peint: 0.025, t: [0, 0, s * 0.25] }),
            ])
          : []),
      ];
  const tigre: Pinceau | undefined = r.rayures
    ? (x, y, z) => {
        // Le M du chat sur le front, et trois traits sur chaque joue.
        const front =
          y > 0.12 && z > -0.1
            ? Math.max(0, Math.min(1, (Math.cos(x * 46) - 0.35) * 4)) * Math.min(1, (y - 0.12) * 12) * (Math.abs(x) < 0.2 ? 1 : 0)
            : 0;
        const joue = Math.abs(x) > 0.3 && z > -0.12 ? Math.max(0, Math.min(1, (Math.cos((y + 0.02) * 52) - 0.4) * 4)) : 0;
        return [r.rayures!, Math.max(front, joue * 0.9)];
      }
    : undefined;
  tete.add(piece('tete', vTete, 0.034, tigre));
  if (!r.sansTruffe) {
    const t = boule(mat(r.truffe ?? NOIR, 0.35), 0.047, 0.034, 0.03, 0, -0.06, 0.395);
    t.castShadow = false;
    tete.add(t);
  }
  const v = visage(
    tete,
    tortue
      ? { e: 0.135, y: 0.03, z: 0.305, taille: 0.046, bouche: [-0.1, 0.345], museau: 'trait' }
      : {
          e: 0.168,
          y: 0.025,
          z: r.masque ? 0.352 : 0.342,
          taille: 0.055,
          sombre: r.masque ? '#0f0b0c' : NOIR,
          iris: r.E ?? (r.masque ? '#f4ead8' : undefined),
          bouche: [-0.125, 0.4],
          sourcils: r.masque ? r.masque : undefined,
        },
  );
  // Les joues roses.
  for (const s of [-1, 1]) {
    const j = boule(mat('#ee9a88'), 0.06, 0.034, 0.02, s * (tortue ? 0.22 : 0.272), -0.085, tortue ? 0.245 : 0.29);
    j.rotation.y = s * 0.62;
    j.castShadow = false;
    tete.add(j);
  }

  const oreilles: Group[] = [];
  if (r.oreilles !== 'aucune')
    for (const s of [-1, 1]) {
      const o = new Group();
      let vs: Volume[];
      if (r.oreilles === 'renard') {
        vs = [
          fuseau([0, 0, 0], [s * 0.05, 0.34, -0.01], 0.15, 0.022, B, { plat: 0.62 }),
          fuseau([0, 0.02, 0.09], [s * 0.04, 0.26, 0.05], 0.1, 0.012, D, { peint: 0.015, plat: 0.9 }),
          oeuf(s * 0.05, 0.34, 0, 0.1, 0.13, 0.1, M, { peint: 0.02 }),
        ];
        o.position.set(s * 0.24, 0.24, 0);
        o.rotation.z = s * -0.2;
      } else if (r.oreilles === 'chat') {
        vs = [
          fuseau([0, 0, 0], [s * 0.03, 0.24, 0], 0.145, 0.025, B, { plat: 0.6 }),
          fuseau([0, 0.02, 0.085], [s * 0.03, 0.18, 0.05], 0.09, 0.012, D, { peint: 0.015, plat: 0.9 }),
        ];
        o.position.set(s * 0.255, 0.255, 0);
        o.rotation.z = s * -0.26;
      } else if (r.oreilles === 'longues') {
        vs = [
          fuseau([0, 0, 0], [s * 0.03, 0.3, 0], 0.075, 0.095, B, { plat: 0.6 }),
          fuseau([s * 0.03, 0.3, 0], [s * 0.05, 0.48, -0.01], 0.095, 0.045, B, { plat: 0.6 }),
          fuseau([0, 0.08, 0.06], [s * 0.04, 0.42, 0.055], 0.045, 0.045, D, { peint: 0.02 }),
        ];
        o.position.set(s * 0.14, 0.3, -0.02);
        o.rotation.z = s * -0.2;
      } else if (r.oreilles === 'rondes') {
        vs = [oeuf(0, 0.03, 0, 0.13, 0.13, 0.075, r.masque ?? B), oeuf(0, 0.02, 0.07, 0.075, 0.075, 0.05, D, { peint: 0.02 })];
        o.position.set(s * 0.28, 0.27, 0);
        o.rotation.z = s * -0.3;
      } else {
        vs = [
          fuseau([0, 0, 0], [s * 0.07, -0.28, 0.02], 0.085, 0.125, D, { plat: 0.55 }),
          oeuf(s * 0.03, -0.02, 0, 0.1, 0.09, 0.08, B, { peint: 0.05 }),
        ];
        o.position.set(s * 0.34, 0.2, 0.02);
        o.rotation.z = s * 0.24;
      }
      o.userData.repos = o.rotation.z;
      o.add(piece(`oreille${s}`, vs, 0.026));
      tete.add(o);
      oreilles.push(o);
    }
  if (r.moustaches) {
    const g = new CylinderGeometry(0.004, 0.006, 0.24, 5);
    for (const s of [-1, 1])
      for (const k of [-1, 1]) {
        const m = maille(g, mat('#f2ece4'), s * 0.33, -0.105 + k * 0.028, 0.33);
        m.rotation.set(0, s * -0.45, Math.PI / 2 + k * s * 0.13);
        m.castShadow = false;
        tete.add(m);
      }
  }

  // ——— La queue ———
  const queue = new Group();
  queue.position.set(0, 0.26, -0.22);
  const zones: Volume[] = [];
  if (r.queue === 'renard' || r.queue === 'rayee') {
    const bout = r.queue === 'renard' ? W : M;
    zones.push(
      fuseau([0, 0, 0], [0, 0.12, -0.2], 0.07, 0.13, B, { k: 0.1 }),
      oeuf(0, 0.28, -0.32, 0.17, 0.24, 0.17, B, { t: [0.35, 0, 0], k: 0.12 }),
      fuseau([0, 0.42, -0.33], [0, 0.68, -0.24], 0.14, 0.018, B, { k: 0.1 }),
      oeuf(0, 0.64, -0.27, 0.22, 0.2, 0.22, bout, { peint: 0.025 }),
    );
    if (r.touffes)
      zones.push(
        fuseau([0.05, 0.36, -0.36], [0.16, 0.55, -0.34], 0.1, 0.012, B, { k: 0.06 }),
        fuseau([-0.05, 0.36, -0.36], [-0.16, 0.52, -0.36], 0.1, 0.012, B, { k: 0.06 }),
      );
    if (r.queue === 'rayee') for (const y of [0.14, 0.3]) zones.push(oeuf(0, y, -0.28, 0.3, 0.035, 0.3, M, { peint: 0.018 }));
  } else if (r.queue === 'fine') {
    zones.push(
      fuseau([0, 0, 0], [0.04, 0.02, -0.24], 0.055, 0.052, B),
      fuseau([0.04, 0.02, -0.24], [0.1, 0.26, -0.38], 0.052, 0.05, B),
      fuseau([0.1, 0.26, -0.38], [0.04, 0.52, -0.33], 0.05, 0.052, B),
      oeuf(0.04, 0.55, -0.33, 0.1, 0.1, 0.1, W, { peint: 0.02 }),
    );
  } else if (r.queue === 'courte') {
    zones.push(
      fuseau([0, 0, 0], [0, 0.17, -0.12], 0.08, 0.09, B),
      fuseau([0, 0.17, -0.12], [0.05, 0.3, 0.0], 0.09, 0.075, B),
      fuseau([0.05, 0.3, 0.0], [0.08, 0.22, 0.07], 0.075, 0.04, W),
    );
  } else if (r.queue === 'pompon') zones.push(oeuf(0, 0.03, -0.09, 0.13, 0.13, 0.12, W));
  else zones.push(fuseau([0, -0.05, 0], [0, -0.1, -0.16], 0.06, 0.015, B));
  const raye: Pinceau | undefined =
    r.rayures && r.queue === 'fine' ? (_, y, z) => [r.rayures!, Math.max(0, Math.min(1, (Math.sin((y - z) * 30) - 0.2) * 3))] : undefined;
  queue.add(piece('queue', zones, 0.032, raye));
  corps.add(queue);

  if (r.carapace) corps.add(carapace(r.carapace));
  parure(id, corps, tete);

  const mains = new Group();
  mains.position.set(0, 0.5, 0.42);
  corps.add(mains);
  return { id, racine, corps, tete, bras, pieds, oreilles, queue, ...v, mains, haut: r.oreilles === 'longues' ? 1.85 : 1.55 };
}

function carapace(c: string): Group {
  const g = new Group();
  const clair = new Color(c).offsetHSL(0.01, 0, 0.12).getStyle();
  const fonce = new Color(c).offsetHSL(0, 0, -0.12).getStyle();
  // Les écailles : le centre le plus proche fait la case, les bords font les joints.
  const centres: [number, number][] = [[0, 0]];
  for (let i = 0; i < 6; i++) centres.push([Math.cos((i * Math.PI) / 3) * 0.24, Math.sin((i * Math.PI) / 3) * 0.26]);
  for (let i = 0; i < 12; i++) centres.push([Math.cos((i * Math.PI) / 6 + 0.26) * 0.46, Math.sin((i * Math.PI) / 6 + 0.26) * 0.48]);
  const ecailles: Pinceau = (x, y) => {
    const ds = centres.map(([a, b]) => Math.hypot(x - a, y - b)).sort((a, b) => a - b);
    const joint = ds[1] - ds[0];
    return joint < 0.03 ? [fonce, 1] : [clair, Math.max(0, 0.75 - ds[0] * 4)];
  };
  const m = maille(
    modeler(`carapace/${c}`, [oeuf(0, 0, 0, 0.38, 0.42, 0.25, c), oeuf(0, 0, 0.07, 0.42, 0.46, 0.09, '#e6cf9a', { k: 0.05 })], 0.034, ecailles),
    peau(0.6),
  );
  m.position.set(0, 0.46, -0.17);
  m.rotation.x = 0.1;
  g.add(m);
  return g;
}

/** Ce qui fait que chacun est quelqu'un : une écharpe, un grelot, un chapeau, des lunettes. */
function parure(id: Id, corps: Group, tete: Group) {
  const tour = (c: string, r = 0.205, ep = 0.05) => {
    const t = maille(new TorusGeometry(r, ep, 10, 28).rotateX(Math.PI / 2), mat(c), 0, 0.72, 0.01);
    t.scale.set(1.04, 1.15, 0.95);
    corps.add(t);
    return t;
  };
  if (id === 'kitsune') {
    const c = '#c8382a';
    tour(c, 0.215, 0.058);
    for (const [x, l, a] of [
      [0.13, 0.26, 0.12],
      [0.2, 0.2, 0.42],
    ]) {
      const p = maille(bloc(0.1, l, 0.035, 0.015), mat(c), x, 0.7, 0.2);
      p.rotation.set(-0.12, 0, Math.PI - a);
      corps.add(p);
    }
    corps.add(boule(mat(c), 0.062, 0.055, 0.05, 0.14, 0.7, 0.2));
  } else if (id === 'neko') {
    tour('#c8382a', 0.21, 0.03);
    corps.add(boule(mat('#e4b440', 0.35), 0.058, 0.058, 0.058, 0, 0.655, 0.225));
    const f = maille(new TorusGeometry(0.057, 0.007, 5, 18).rotateX(Math.PI / 2), mat('#9a7220', 0.5), 0, 0.655, 0.225);
    corps.add(f);
  } else if (id === 'inu') {
    // Un foulard vert à pois, la pointe devant.
    tour('#3d7a4e', 0.215, 0.05);
    const v = new Shape([new Vector2(-0.2, 0), new Vector2(0.2, 0), new Vector2(0.02, -0.25), new Vector2(-0.02, -0.25)]);
    const f = maille(
      new ExtrudeGeometry(v, { depth: 0.02, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.012 }),
      mat('#3d7a4e'),
      0,
      0.72,
      0.2,
    );
    f.rotation.x = -0.42;
    corps.add(f);
    for (const [x, y, z] of [
      [-0.08, 0.67, 0.262],
      [0.08, 0.67, 0.262],
      [0, 0.6, 0.29],
    ])
      corps.add(boule(mat('#f3ead6'), 0.02, 0.02, 0.012, x, y, z));
  } else if (id === 'tanuki') {
    // La feuille sur la tête : celle qui le fait changer de forme. Et la gourde.
    const f = boule(mat('#7fa84b'), 0.13, 0.016, 0.085, 0.02, 0.4, 0.06);
    f.rotation.set(0.25, 0.5, 0.16);
    const n = maille(new CylinderGeometry(0.007, 0.007, 0.22, 5).rotateZ(Math.PI / 2), mat('#5d7f33'), 0.02, 0.413, 0.062);
    n.rotation.copy(f.rotation);
    tete.add(f, n);
    corps.add(
      boule(mat('#c98d4b', 0.5), 0.085, 0.09, 0.075, -0.27, 0.28, 0.16),
      boule(mat('#c98d4b', 0.5), 0.056, 0.055, 0.05, -0.27, 0.385, 0.16),
      maille(new CylinderGeometry(0.02, 0.024, 0.05, 8), mat('#8c2f24'), -0.27, 0.45, 0.16),
    );
    const t = maille(new TorusGeometry(0.3, 0.014, 6, 30).rotateX(Math.PI / 2), mat('#8c2f24'), 0, 0.42, 0);
    t.scale.set(1.03, 1, 0.95);
    corps.add(t);
  } else if (id === 'usagi') {
    // Un petit nœud bleu et son col.
    tour('#4c6fb0', 0.2, 0.035);
    for (const s of [-1, 1]) {
      const p = boule(mat('#4c6fb0'), 0.075, 0.05, 0.035, s * 0.07, 0.69, 0.22);
      p.rotation.z = s * 0.35;
      corps.add(p);
    }
    corps.add(boule(mat('#f0c14b', 0.5), 0.028, 0.028, 0.026, 0, 0.69, 0.245));
  } else if (id === 'kame') {
    // Des lunettes rondes : c'est l'ancien du jardin.
    for (const s of [-1, 1]) {
      const l = maille(new TorusGeometry(0.088, 0.0115, 8, 26), mat('#3a2c26', 0.4), s * 0.137, 0.03, 0.352);
      l.rotation.y = s * 0.25;
      l.castShadow = false;
      tete.add(l);
    }
    const p = maille(new CylinderGeometry(0.01, 0.01, 0.08, 6).rotateZ(Math.PI / 2), mat('#3a2c26', 0.4), 0, 0.04, 0.37);
    tete.add(p);
    tour('#c9a55c', 0.17, 0.03);
  }
}

function oiseau(): Figurine {
  const racine = new Group();
  const corps = new Group();
  racine.add(corps);
  const [bleu, fonce, creme, or] = ['#4c8ab0', '#2f5d7c', '#f7e6cb', '#e8a33c'];
  const chair = peau();
  corps.add(
    maille(
      modeler(
        'tori/corps',
        [
          oeuf(0, 0.38, 0, 0.29, 0.29, 0.32, bleu),
          fuseau([0, 0.42, -0.2], [0, 0.5, -0.46], 0.13, 0.03, bleu, { k: 0.1, plat: 0.9 }),
          oeuf(0, 0.32, 0.2, 0.24, 0.24, 0.2, creme, { peint: 0.03 }),
        ],
        0.034,
        (x, y, z) => (z > 0.12 && y < 0.42 ? ['#e6c79a', Math.max(0, Math.sin(x * 40 + Math.floor(y * 16) * 1.6) - 0.55) * 1.2] : null),
      ),
      chair,
    ),
  );
  const tete = new Group();
  tete.position.set(0, 0.74, 0.06);
  corps.add(tete);
  tete.add(
    maille(
      modeler(
        'tori/tete',
        [
          oeuf(0, 0, 0, 0.265, 0.245, 0.25, bleu),
          fuseau([0, 0.18, 0.02], [0, 0.38, -0.16], 0.07, 0.014, fonce, { k: 0.05 }),
          fuseau([-0.03, 0.17, 0.05], [-0.05, 0.32, -0.02], 0.05, 0.012, fonce, { k: 0.05 }),
          oeuf(-0.12, -0.08, 0.18, 0.12, 0.11, 0.12, creme, { peint: 0.02 }),
          oeuf(0.12, -0.08, 0.18, 0.12, 0.11, 0.12, creme, { peint: 0.02 }),
        ],
        0.03,
      ),
      chair,
    ),
  );
  // Le bec s'ouvre quand il chante.
  const bec = (y: number) => {
    const m = maille(new ConeGeometry(0.055, 0.17, 12).rotateX(Math.PI / 2), mat(or, 0.6), 0, y, 0.29);
    m.scale.y = 0.55;
    tete.add(m);
    return m;
  };
  const haut = bec(-0.015);
  const bas = bec(-0.04);
  haut.userData.vif = bas.userData.vif = true;
  bas.scale.setScalar(0.8);
  bas.scale.y = 0.4;
  const v = visage(tete, { e: 0.125, y: 0.045, z: 0.205, taille: 0.044, bouche: [-0.03, 0.3], museau: 'aucun' });
  for (const s of [-1, 1]) {
    const j = boule(mat('#ee9a88'), 0.045, 0.028, 0.018, s * 0.17, -0.055, 0.19);
    j.rotation.y = s * 0.7;
    j.castShadow = false;
    tete.add(j);
  }
  const bras = [-1, 1].map((s) => {
    const b = new Group();
    b.position.set(s * 0.25, 0.5, -0.02);
    b.add(
      maille(
        modeler(
          `tori/aile${s}`,
          [
            fuseau([0, 0, 0], [s * 0.05, -0.2, -0.06], 0.1, 0.085, fonce, { plat: 1.4 }),
            fuseau([s * 0.03, -0.16, -0.08], [s * 0.06, -0.3, -0.2], 0.06, 0.014, fonce, { k: 0.05 }),
            fuseau([s * 0.03, -0.16, -0.02], [s * 0.06, -0.34, -0.08], 0.06, 0.014, fonce, { k: 0.05 }),
            oeuf(s * 0.06, -0.03, 0, 0.08, 0.09, 0.14, bleu, { peint: 0.02 }),
          ],
          0.028,
        ),
        chair,
      ),
    );
    b.rotation.z = s * 0.25;
    corps.add(b);
    return b;
  });
  const pieds = [-1, 1].map((s) => {
    const p = new Group();
    p.position.set(s * 0.11, 0.14, 0.03);
    p.add(maille(new CylinderGeometry(0.02, 0.02, 0.12, 6), mat(or), 0, -0.05, 0));
    for (const a of [-0.45, 0, 0.45]) {
      const d = boule(mat(or), 0.022, 0.018, 0.065, Math.sin(a) * 0.05, -0.12, Math.cos(a) * 0.05);
      d.rotation.y = a;
      p.add(d);
    }
    corps.add(p);
    return p;
  });
  const queue = new Group();
  queue.position.set(0, 0.46, -0.36);
  for (const a of [-0.3, 0, 0.3]) {
    const q = boule(mat(fonce), 0.05, 0.022, 0.19, Math.sin(a) * 0.1, 0.03, -0.12);
    q.rotation.set(0.42, a, 0);
    queue.add(q);
  }
  corps.add(queue);
  // Une petite écharpe jaune.
  const e = maille(new TorusGeometry(0.2, 0.042, 10, 26).rotateX(Math.PI / 2), mat('#e2b13f'), 0, 0.58, 0.04);
  corps.add(e);
  const bout = maille(bloc(0.075, 0.17, 0.03, 0.012), mat('#e2b13f'), 0.13, 0.57, 0.23);
  bout.rotation.set(-0.35, 0, Math.PI - 0.15);
  corps.add(bout);
  const mains = new Group();
  mains.position.set(0, 0.34, 0.46);
  corps.add(mains);
  return {
    id: 'tori',
    racine,
    corps,
    tete,
    bras,
    pieds,
    oreilles: [],
    queue,
    ...v,
    bouche: (k) => {
      haut.rotation.x = -0.35 * k;
      bas.rotation.x = 0.5 * k;
    },
    mains,
    haut: 1.25,
  };
}

/** Les choses vivent aussi un peu : 魚が猫を食べる doit pouvoir se jouer. */
function chose(
  id: Id,
  faire: (corps: Group) => { haut: number; oeil?: [e: number, y: number, z: number, taille: number, bouche?: number] },
): Figurine {
  const racine = new Group();
  const corps = new Group();
  racine.add(corps);
  const tete = new Group();
  corps.add(tete);
  const { haut, oeil } = faire(corps);
  const rien = { humeur: () => {}, cligner: () => {}, bouche: () => {} };
  const v = oeil
    ? visage(tete, {
        e: oeil[0],
        y: oeil[1],
        z: oeil[2],
        taille: oeil[3],
        bouche: [oeil[1] - oeil[3] * 1.6, oeil[4] ?? oeil[2]],
        museau: oeil[4] === undefined ? 'aucun' : 'trait',
      })
    : rien;
  const mains = new Group();
  mains.position.set(0, haut * 0.4, 0.4);
  corps.add(mains);
  return { id, racine, corps, tete, bras: [], pieds: [], oreilles: [], queue: null, ...v, mains, haut };
}

function poisson(corps: Group) {
  // Une carpe koi, blanche et vermillon, posée sur le ventre et tournée vers nous.
  const [blanc, rouge, clair] = ['#fbf3e6', '#d8452a', '#f3b9a0'];
  corps.add(
    maille(
      modeler(
        'sakana',
        [
          oeuf(0, 0.23, 0.04, 0.2, 0.215, 0.33, blanc),
          fuseau([0, 0.23, -0.2], [0, 0.25, -0.42], 0.13, 0.05, blanc, { k: 0.08 }),
          // La queue en éventail, la dorsale et les nageoires.
          fuseau([0, 0.26, -0.38], [0, 0.44, -0.6], 0.05, 0.04, rouge, { k: 0.05 }),
          fuseau([0, 0.24, -0.4], [0, 0.08, -0.57], 0.05, 0.035, rouge, { k: 0.05 }),
          fuseau([0, 0.42, 0.06], [0, 0.5, -0.12], 0.035, 0.022, rouge, { k: 0.05 }),
          fuseau([-0.16, 0.15, 0.1], [-0.32, 0.07, 0.02], 0.045, 0.028, clair, { k: 0.04 }),
          fuseau([0.16, 0.15, 0.1], [0.32, 0.07, 0.02], 0.045, 0.028, clair, { k: 0.04 }),
          oeuf(0.02, 0.4, 0.14, 0.15, 0.12, 0.13, rouge, { peint: 0.012 }),
          oeuf(-0.05, 0.4, -0.16, 0.16, 0.13, 0.12, rouge, { peint: 0.012 }),
          oeuf(0.16, 0.26, -0.06, 0.08, 0.09, 0.08, rouge, { peint: 0.012 }),
        ],
        0.028,
        // Les écailles, à peine.
        (x, y, z) => (z < 0.12 && z > -0.36 ? ['#e2cdb8', Math.max(0, Math.sin(z * 62 + Math.cos((x + y) * 48) * 1.2) - 0.72) * 1.3] : null),
      ),
      peau(0.5),
    ),
  );
  for (const s of [-1, 1]) {
    const b = maille(new CylinderGeometry(0.004, 0.009, 0.13, 5), mat('#e6a58c'), s * 0.1, 0.13, 0.35);
    b.rotation.set(0.6, 0, s * 0.9);
    b.castShadow = false;
    corps.add(b);
  }
  return { haut: 0.55, oeil: [0.125, 0.28, 0.29, 0.043, 0.362] as [number, number, number, number, number] };
}
function pomme(corps: Group) {
  corps.add(
    maille(
      modeler(
        'ringo',
        [
          oeuf(-0.05, 0.25, 0, 0.2, 0.21, 0.22, '#cf3a2b', { k: 0.1 }),
          oeuf(0.05, 0.25, 0, 0.2, 0.21, 0.22, '#cf3a2b', { k: 0.1 }),
          oeuf(0, 0.2, 0, 0.19, 0.2, 0.19, '#cf3a2b', { k: 0.1 }),
          oeuf(0, 0.5, 0, 0.07, 0.09, 0.07, '#c9a13f', { creux: true, k: 0.09 }),
          oeuf(0, 0.44, 0, 0.13, 0.05, 0.13, '#dfae45', { peint: 0.03 }),
        ],
        0.026,
        (x, y, z) => ['#e9764a', Math.max(0, Math.sin(Math.atan2(x, z) * 17 + y * 9) - 0.6) * 0.5],
      ),
      peau(0.42),
    ),
  );
  const q = maille(new CylinderGeometry(0.012, 0.018, 0.16, 8), mat('#5c4030'), 0.01, 0.48, 0);
  q.rotation.z = -0.15;
  corps.add(q);
  const f = boule(mat('#6f9a4c'), 0.1, 0.016, 0.052, 0.1, 0.53, 0);
  f.rotation.z = 0.4;
  corps.add(f);
  return { haut: 0.58, oeil: [0.08, 0.27, 0.235, 0.027, 0.242] as [number, number, number, number, number] };
}
function onigiri(corps: Group) {
  corps.add(
    maille(
      modeler(
        'onigiri',
        [
          oeuf(-0.14, 0.12, 0, 0.12, 0.11, 0.115, '#fdf9ef', { k: 0.16 }),
          oeuf(0.14, 0.12, 0, 0.12, 0.11, 0.115, '#fdf9ef', { k: 0.16 }),
          oeuf(0, 0.36, 0, 0.1, 0.1, 0.105, '#fdf9ef', { k: 0.2 }),
          oeuf(0, 0.2, 0, 0.17, 0.15, 0.125, '#fdf9ef', { k: 0.14 }),
        ],
        0.026,
        // Les grains de riz.
        (x, y, z) => ['#e9e0cb', Math.max(0, Math.sin(x * 95 + Math.sin(y * 60) * 2) * Math.sin(y * 85 + z * 70) - 0.45)],
      ),
      peau(0.9),
    ),
  );
  const s = new Shape([new Vector2(-0.105, 0), new Vector2(0.105, 0), new Vector2(0.105, 0.15), new Vector2(-0.105, 0.15)]);
  corps.add(
    maille(
      new ExtrudeGeometry(s, { depth: 0.275, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2 }),
      mat('#1f2c25', 0.7),
      0,
      0.004,
      -0.1375,
    ),
  );
  return { haut: 0.5, oeil: [0.068, 0.24, 0.135, 0.028, 0.158] as [number, number, number, number, number] };
}
function balle(corps: Group) {
  // Un temari : la balle brodée, une fleur de fils sur chaque pôle.
  corps.add(
    maille(
      modeler('boru', [oeuf(0, 0.24, 0, 0.24, 0.24, 0.24, '#28507c')], 0.024, (x, y0, z) => {
        const y = y0 - 0.24;
        const a = Math.atan2(z, x);
        const h = Math.abs(y) / 0.24;
        const petale = 0.42 + 0.34 * Math.abs(Math.cos(a * 4));
        if (Math.abs(y) < 0.026) return ['#f0c14b', 1];
        if (h > petale) return [h > petale + 0.16 ? '#e8604a' : '#f7ede0', 1];
        return Math.abs(Math.sin(a * 4)) < 0.09 ? ['#7fb0d8', 1] : null;
      }),
      peau(0.7),
    ),
  );
  return { haut: 0.5 };
}
/** Le parapluie de papier huilé : fermé il se porte, ouvert il abrite. */
function parapluie(corps: Group) {
  const manche = maille(new CylinderGeometry(0.018, 0.018, 1.05, 8), mat('#6b4630'), 0, 0.5, 0);
  const papier = (c: string) => new MeshStandardMaterial({ color: c, roughness: 0.62, side: DoubleSide, flatShading: true });
  const rouge = papier('#c8382a');
  const ouvert = new Group();
  ouvert.name = 'ouvert';
  ouvert.userData.vif = true;
  const cone = new Mesh(new ConeGeometry(0.78, 0.32, 16, 1, true), rouge);
  cone.castShadow = true;
  const anneau = new Mesh(new ConeGeometry(0.55, 0.226, 16, 1, true), papier('#f3e3c8'));
  anneau.position.y = 0.055;
  const coeur = new Mesh(new ConeGeometry(0.37, 0.152, 16, 1, true), rouge);
  coeur.position.y = 0.1;
  ouvert.add(cone, anneau, coeur, boule(mat('#3a2a24'), 0.035, 0.06, 0.035, 0, 0.18, 0));
  // Les baleines, visibles par-dessous.
  for (let i = 0; i < 16; i++) {
    const a = ((i + 0.5) / 16) * Math.PI * 2;
    const b = maille(new CylinderGeometry(0.006, 0.006, 0.8, 4), mat('#6b4630'), Math.sin(a) * 0.38, -0.012, Math.cos(a) * 0.38);
    b.rotation.set(Math.cos(a) * 1.18, 0, -Math.sin(a) * 1.18);
    b.castShadow = false;
    ouvert.add(b);
  }
  ouvert.position.y = 0.98;
  ouvert.visible = false;
  const ferme = new Group();
  ferme.name = 'ferme';
  ferme.userData.vif = true;
  ferme.add(
    maille(new ConeGeometry(0.1, 0.72, 10), mat('#c8382a'), 0, 0.62, 0),
    maille(new TorusGeometry(0.066, 0.014, 6, 16).rotateX(Math.PI / 2), mat('#f3e3c8'), 0, 0.5, 0),
  );
  corps.add(manche, ouvert, ferme);
  return { haut: 1.1 };
}
/** Le tambour sur son pied, avec sa peau tendue et ses clous. */
function tambour(corps: Group) {
  const bois = mat('#8e2f22', 0.55);
  const t = new Group();
  t.position.y = 0.52;
  t.rotation.x = -0.5;
  const profil = [0.27, 0.315, 0.33, 0.315, 0.27].map((x, i) => new Vector2(x, -0.24 + i * 0.12));
  t.add(maille(new LatheGeometry(profil, 26).rotateX(Math.PI / 2), bois));
  for (const s of [-1, 1]) {
    const p = maille(new CylinderGeometry(0.262, 0.272, 0.03, 26).rotateX(Math.PI / 2), mat('#f4e8cf'), 0, 0, s * 0.245);
    if (s > 0) p.name = 'peau';
    t.add(p);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      t.add(boule(mat('#2c2524', 0.4), 0.017, 0.017, 0.014, Math.cos(a) * 0.282, Math.sin(a) * 0.282, s * 0.215));
    }
  }
  // Le tomoe, au milieu de la peau.
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const c = boule(mat('#2c2524'), 0.042, 0.042, 0.006, Math.cos(a) * 0.07, Math.sin(a) * 0.07, 0.262);
    const q = maille(new TorusGeometry(0.095, 0.017, 6, 14, 1.5), mat('#2c2524'), 0, 0, 0.258);
    q.rotation.z = a + 0.1;
    q.scale.z = 0.3;
    t.add(c, q);
  }
  corps.add(t);
  for (const s of [-1, 1]) {
    corps.add(
      maille(bloc(0.07, 0.56, 0.09, 0.02), mat('#3b2a24'), s * 0.31, 0, 0.06),
      maille(bloc(0.09, 0.07, 0.62, 0.02), mat('#3b2a24'), s * 0.31, 0, 0),
    );
  }
  corps.add(maille(bloc(0.62, 0.06, 0.07, 0.02), mat('#3b2a24'), 0, 0.12, 0.06));
  return { haut: 0.95 };
}
function the(corps: Group) {
  const v = [0.1, 0.13, 0.142, 0.14, 0.132, 0.128, 0.12, 0.11].map((x, i) => new Vector2(x, [0, 0.03, 0.1, 0.2, 0.23, 0.23, 0.2, 0.18][i]));
  corps.add(maille(new LatheGeometry(v, 24), mat('#56708c', 0.45)));
  corps.add(maille(new CircleGeometry(0.122, 24).rotateX(-Math.PI / 2), mat('#8fae4a', 0.3), 0, 0.195, 0));
  const t = maille(new TorusGeometry(0.139, 0.012, 6, 24).rotateX(Math.PI / 2), mat('#eadfc8'), 0, 0.12, 0);
  corps.add(t, maille(new CylinderGeometry(0.2, 0.17, 0.025, 24), mat('#7a4b30'), 0, 0.012, 0));
  return { haut: 0.42 };
}
function livre(corps: Group) {
  // Un livre à l'ancienne, relié au fil, ouvert vers nous.
  const g = new Group();
  g.position.y = 0.2;
  g.rotation.x = 0.55;
  for (const s of [-1, 1]) {
    const c = maille(bloc(0.28, 0.022, 0.36, 0.01), mat('#2f5277'), s * 0.14, -0.018, 0);
    const p = maille(bloc(0.255, 0.034, 0.33, 0.012), mat('#fbf3df'), s * 0.132, 0, 0);
    c.rotation.z = p.rotation.z = s * 0.2;
    g.add(c, p);
    for (let i = 0; i < 4; i++) {
      const l = maille(
        bloc(0.014, 0.004, 0.2 - (i % 2) * 0.05, 0.001),
        mat('#5a4a44'),
        s * (0.055 + i * 0.05),
        0.04 + (0.055 + i * 0.05) * 0.2,
        -0.01,
      );
      l.rotation.z = s * 0.2;
      l.castShadow = false;
      g.add(l);
    }
  }
  corps.add(g);
  return { haut: 0.42 };
}
function bonhomme(corps: Group) {
  const n = '#f4f8fd';
  corps.add(
    maille(
      modeler('yukidaruma', [oeuf(0, 0.27, 0, 0.32, 0.3, 0.31, n, { k: 0.05 }), oeuf(0, 0.72, 0, 0.235, 0.225, 0.23, n, { k: 0.05 })], 0.036),
      peau(0.95),
    ),
  );
  // Le seau sur la tête, l'écharpe, les bras de bois.
  const s = maille(new CylinderGeometry(0.16, 0.13, 0.17, 16), mat('#c8382a', 0.5), 0.04, 0.98, 0);
  s.rotation.z = -0.18;
  corps.add(s);
  const e = maille(new TorusGeometry(0.2, 0.045, 8, 24).rotateX(Math.PI / 2), mat('#3d7a4e'), 0, 0.54, 0);
  corps.add(e);
  const nez = maille(new ConeGeometry(0.03, 0.17, 10).rotateX(Math.PI / 2), mat('#e58a3a'), 0, 0.7, 0.28);
  corps.add(nez);
  for (const k of [-1, 1]) {
    const b = maille(new CylinderGeometry(0.012, 0.018, 0.36, 6), mat('#6d4c38'), k * 0.4, 0.46, 0.02);
    b.rotation.z = k * -0.95;
    corps.add(b);
  }
  for (const y of [0.22, 0.34]) corps.add(boule(mat('#2c2524'), 0.025, 0.025, 0.015, 0, y, 0.305));
  return { haut: 1.1, oeil: [0.085, 0.77, 0.21, 0.027] as [number, number, number, number] };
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
  const f = creer(id, renard);
  if (!f) return null;
  // Chaque partie qui bouge devient une seule pièce : dix fois moins à dessiner.
  const vifs = [f.tete, f.mains, f.queue, ...f.bras, ...f.pieds, ...f.oreilles].filter((x): x is Group => !!x);
  for (const x of vifs) x.userData.vif = true;
  const groupes: Group[] = [];
  f.racine.traverse((x) => {
    if ((x as Group).isGroup && (x.userData.vif || x === f.corps)) groupes.push(x as Group);
  });
  for (const g of groupes) fondre(g, 'peau');
  return f;
}

function creer(id: Id, renard: Pelage): Figurine | null {
  switch (id) {
    case 'kitsune':
      return animal(id, { ...renard, E: sombre(renard.B) ? renard.E : undefined, oreilles: 'renard', queue: 'renard', touffes: true });
    case 'neko':
      return animal(id, {
        B: '#a3abba',
        W: '#fdf9f2',
        D: '#eba9a2',
        M: '#fdf9f2',
        oreilles: 'chat',
        queue: 'fine',
        moustaches: true,
        rayures: '#5d6578',
        truffe: '#d9807a',
      });
    case 'inu':
      return animal(id, { B: '#cf9760', W: '#fff8ea', D: '#7a4d2e', M: '#fff8ea', oreilles: 'tombantes', queue: 'courte' });
    case 'tanuki':
      return animal(id, {
        B: '#8b7b6c',
        W: '#e3d6c3',
        D: '#5a4a40',
        M: '#40332d',
        oreilles: 'rondes',
        queue: 'rayee',
        masque: '#40332d',
        touffes: true,
      });
    case 'usagi':
      return animal(id, { B: '#f6efe6', W: '#ffffff', D: '#f0b3b0', M: '#ffffff', oreilles: 'longues', queue: 'pompon', truffe: '#e58f92' });
    case 'kame':
      return animal(id, {
        B: '#8fb56a',
        W: '#dfe3ae',
        D: '#6f9450',
        M: '#a5c67e',
        oreilles: 'aucune',
        queue: 'pointe',
        carapace: '#8a5a34',
        sansTruffe: true,
      });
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
    case 'taiko':
      return chose(id, tambour);
    case 'ocha':
      return chose(id, the);
    case 'hon':
      return chose(id, livre);
    case 'yukidaruma':
      return chose(id, bonhomme);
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
