import { describe, expect, it } from 'vitest';
import { chiffres, dernierBilan, eleveProbable, fusionnerCours, type CoursEnregistre } from './cours';

const t = (qui: string, texte: string, debut: number, fin: number, ja: number, fr: number) => ({ qui, texte, debut, fin, ja, fr });
const tours = [
  t('1', '今週はどうでしたか？', 0, 3000, 9, 0),
  t('2', 'えーと、忙しかったです euh comment dire', 3000, 9000, 8, 11),
  t('1', 'そうなんですね。', 9000, 11000, 7, 0),
  t('2', 'なんか、週末に映画を見ました', 11000, 15000, 13, 0),
];

describe('cours enregistré', () => {
  it('trouve ma voix : celle qui parle le plus français', () => {
    expect(eleveProbable(tours)).toBe('2');
  });
  it('compte ma part de français, mes hésitations et mon temps de parole', () => {
    const c = chiffres({ tours, eleve: '2', duree: 10 * 60_000 });
    expect(c.francais).toBeCloseTo(11 / 32);
    expect(c.hesitations).toBe(3); // えーと, euh, なんか en 10 min
    expect(c.parole).toBeCloseTo(10 / 15);
    expect(c.plusLongue).toBe(13);
  });
  it('fusionne en gardant le cours qui a son bilan', () => {
    const a: CoursEnregistre = { le: '2026-12-12T12:00:00.000Z', duree: 1, eleve: '2', tours };
    const b = { ...a, bilan: { resume: 'r', francais: [], fautes: [], reussites: [], a_travailler: 'x', vocabulaire: [], a_preparer: [] } };
    expect(fusionnerCours([a], [b])[0].bilan).toBeTruthy();
    expect(fusionnerCours([b], [a])[0].bilan).toBeTruthy();
    expect(dernierBilan([b], '2026-12-13')?.le).toBe(a.le);
    expect(dernierBilan([b], a.le)).toBeUndefined();
  });
});
