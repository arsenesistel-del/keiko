import { describe, expect, it } from 'vitest';
import { ESTRUCTURAS } from './catalogue';
import { composerEs, EJERCICIOS, etatEs, jugerEs, cleEs } from './moteur';
import { noter } from '../srs';

const ex = (id: string) => EJERCICIOS.get(id)!;

describe('espagnol', () => {
  it('chaque structure a ses trois paliers', () => {
    for (const e of ESTRUCTURAS) {
      expect(e.p1.length).toBeGreaterThanOrEqual(4);
      expect(e.p2.length).toBeGreaterThanOrEqual(4);
      expect(e.p3.length).toBeGreaterThanOrEqual(4);
      for (const l of e.p1) expect(l.split('|')[0]).toContain('___');
    }
  });

  it('juge sans ponctuation, sans pronom, accents tolérés', () => {
    expect(jugerEs(ex('es.ser.1.0'), 'soy').resultat).toBe('juste');
    expect(jugerEs(ex('es.ser.1.0'), 'Yo soy francés.').resultat).toBe('juste');
    expect(jugerEs(ex('es.ser.1.0'), 'es').resultat).toBe('faux');
    expect(jugerEs(ex('es.estar.3.0'), 'hoy estoy cansado').resultat).toBe('juste');
    const v = jugerEs(ex('es.estar.3.2'), 'donde estas');
    expect(v.resultat).toBe('juste');
    expect(v.remarque).toContain('accents');
    expect(jugerEs(ex('es.ser.1.0'), 'bueno, yo soy francés de Rouen', true).resultat).toBe('juste');
  });

  it('la lección commence par ser et estar, puis ouvre le palier 2', () => {
    const m = new Date('2026-12-15T12:00:00');
    const items = composerEs({}, { maintenant: m, canal: 'ecrit', taille: 16, nouveaux: 12 });
    expect(items[0]).toMatchObject({ type: 'intro' });
    expect(items.filter((i) => i.type === 'ex').length).toBe(12);
    const cartes = Object.fromEntries(['0', '1', '2'].map((n) => [cleEs(`es.ser.1.${n}`, 'ecrit'), noter(undefined, 'juste', m)]));
    expect(etatEs(ESTRUCTURAS[0], cartes).ouverts).toContain(2);
  });
});
