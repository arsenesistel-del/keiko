import { describe, expect, it } from 'vitest';
import { ancienneDuJour } from './ancien';
import { LIEUX } from './lieux';
import { lumiere, meteoDu, saisonDu } from './lumiere';
import { Promeneur } from './promeneur';
import type { Vie } from './vie';

describe('Le ciel', () => {
  it('garde le même temps toute la journée, et en change dans l’année', () => {
    const d = new Date(2026, 11, 27, 9);
    expect(meteoDu(d)).toEqual(meteoDu(new Date(2026, 11, 27, 22)));
    const mots = new Set(Array.from({ length: 60 }, (_, i) => meteoDu(new Date(2026, 0, 1 + i * 6, 12)).mot));
    expect(mots.size).toBeGreaterThan(4);
  });
  it('il ne pleut pas l’hiver, il neige', () => {
    for (let i = 0; i < 31; i++) {
      const d = new Date(2026, 0, 1 + i, 12);
      expect(saisonDu(d)).toBe('hiver');
      expect(meteoDu(d).pluie).toBe(false);
    }
  });
  it('le soir est sombre, le jour est clair', () => {
    expect(lumiere('soir', 22).nuit).toBe(true);
    expect(lumiere('jour', 12).nuit).toBe(false);
  });
});

describe('L’ancienne forme au loin', () => {
  it('jamais celle qu’il porte, jamais une forme pas encore atteinte', () => {
    for (let reelle = 0; reelle < 8; reelle++)
      for (let vue = 0; vue <= reelle; vue++)
        for (let j = 1; j < 20; j++) {
          const a = ancienneDuJour(reelle, vue, `2026-12-${j}`);
          if (a === null) continue;
          expect(a).not.toBe(vue);
          expect(a).toBeLessThanOrEqual(reelle);
          expect(a).toBeGreaterThan(0);
        }
  });
  it('personne tant qu’il n’a pas de passé', () => {
    expect(ancienneDuJour(0, 0, '2026-12-27')).toBeNull();
    expect(ancienneDuJour(1, 1, '2026-12-27')).toBeNull();
  });
});

describe('L’entrée du lieu', () => {
  it('passe le portail quand il y en a un, droit au milieu', () => {
    const a = { s: 'hiver', hiver: true, nuit: false } as never;
    for (const lieu of LIEUX) {
      const portail = lieu.places(a, () => 0.5, 300).find((p) => p.m.id.startsWith('torii'));
      if (!portail) continue;
      expect(lieu.entree.d, lieu.ja).toBeGreaterThan(1 / portail.f);
      expect(lieu.entree.X, lieu.ja).toBe(portail.X);
    }
  });
});

describe('Le promeneur', () => {
  /** Un lieu sans image : ce qu'il faut pour marcher et sauter. */
  const vie = (n: number) => {
    const lieu = LIEUX[n - 1];
    const a = { s: 'hiver', hiver: true, nuit: true } as never;
    const objets = lieu.places(a, () => 0.5, 300).map((p) => ({ ...p, secoue: 0 }));
    const m = {
      lieu,
      a,
      cam: 0,
      k: { w: 262, h: 280, u: 1, horizon: 160, sol: 260, course: 210 },
      objets,
      objet: (id: string) => objets.find((o) => o.id === id),
      projette: (X: number, f: number) => ({ x: 131 + X * f, y: 160 + 100 * f, e: f }),
    };
    const rien = () => {};
    return {
      m,
      betes: [],
      ancien: null,
      placeNeige: 0,
      gerbe: rien,
      jouer: rien,
      envol: rien,
      rond: rien,
      etoileFilante: rien,
      rouler: () => 1,
    } as unknown as Vie;
  };
  it('chaque scène finit, au sol ou sur son perchoir, dans le paysage', () => {
    (globalThis as { localStorage?: unknown }).localStorage ??= { getItem: () => null, setItem: () => {} };
    for (let n = 1; n <= 5; n++) {
      const v = vie(n);
      for (const o of v.m.objets) {
        const p = new Promeneur(v);
        const s = p.sceneAvec(o);
        if (!s) continue;
        p.jouer(o.id!, s());
        let t = 0;
        while (p.occupe && t < 90_000) (p.avancer(33), (t += 33));
        expect(p.occupe, `${n} ${o.id}`).toBe(false);
        expect(p.alt, `${n} ${o.id}`).toBeLessThan(1);
        expect(p.enfoui).toBe(0);
        expect(Math.abs(p.X)).toBeLessThan(560);
      }
    }
  });
  it('il descend de son toit avant d’aller ailleurs', () => {
    const p = new Promeneur(vie(1));
    [p.X, p.f, p.alt] = [-150, 0.502, 106];
    p.jouer('la', p.accourir(100, 0.8));
    for (let t = 0; t < 1500; t += 33) p.avancer(33);
    expect(p.alt).toBe(0);
  });
});
