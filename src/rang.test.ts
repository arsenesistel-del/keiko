import { describe, expect, it } from 'vitest';
import { kataParId } from './kata/catalogue';
import { cleExercice, exercicesDuKata } from './kata/moteur';
import { bilanForce, etapeDe, forceKata, rangDe, RANGS, versSuivant } from './rang';
import type { Canal, EtatCarte } from './srs';

const carte = (jours: string[]): EtatCarte => ({
  fsrs: { due: '2027-01-01T00:00:00Z', stability: 10, difficulty: 5, elapsed_days: 0, scheduled_days: 10, learning_steps: 0, reps: 1, lapses: 0, state: 2 } as any,
  dernier: 'juste',
  nets: jours,
});

/** Réussit nettement les quatre premiers exercices d'un palier, sur deux jours. */
function reussir(cartes: Record<string, EtatCarte>, kataId: string, palier: number, canal: Canal) {
  const exs = exercicesDuKata(kataParId.get(kataId)!).filter((e) => e.palier === palier);
  exs.slice(0, 4).forEach((e, i) => (cartes[cleExercice(e.id, canal)] = carte([i < 2 ? '2026-12-01' : '2026-12-02'])));
}

describe('rang', () => {
  it('rangs dans l’ordre, du 十級 au 十段', () => {
    expect(RANGS).toHaveLength(20);
    expect(RANGS[0].ja).toBe('十級');
    expect(RANGS[10].ja).toBe('初段');
    expect(RANGS[19].ja).toBe('十段');
    for (let i = 1; i < RANGS.length; i++) expect(RANGS[i].seuil).toBeGreaterThan(RANGS[i - 1].seuil);
    expect(rangDe(0).ja).toBe('十級');
    expect(rangDe(4).ja).toBe('九級');
    expect(rangDe(99999).ja).toBe('十段');
  });

  it('avancement vers le rang suivant', () => {
    const v = versSuivant(7);
    expect(v.rang.ja).toBe('九級');
    expect(v.suivant?.ja).toBe('八級');
    expect(v.manque).toBe(3);
    expect(v.part).toBeCloseTo(0.5);
    expect(versSuivant(5000).suivant).toBeNull();
  });

  it('rien d’acquis : 力 nul', () => {
    expect(bilanForce({}).force).toBe(0);
  });

  it('un palier acquis au clavier donne son numéro, à l’oral le double', () => {
    const ecrit: Record<string, EtatCarte> = {};
    reussir(ecrit, 'bayokatta', 1, 'ecrit');
    expect(forceKata(kataParId.get('bayokatta')!, ecrit).force).toBe(1);

    const oral: Record<string, EtatCarte> = {};
    reussir(oral, 'bayokatta', 1, 'oral');
    reussir(oral, 'bayokatta', 2, 'ecrit');
    const f = forceKata(kataParId.get('bayokatta')!, oral);
    expect(f.etat.acquis).toBe(2);
    expect(f.oraux).toBe(1);
    expect(f.force).toBe(2 + 2);
    const b = bilanForce(oral);
    expect(b.force).toBe(4);
    expect(b.forceOrale).toBe(1);
    expect(b.paliers).toBe(2);
  });

  it('le compagnon change de forme avec le rang', () => {
    expect(etapeDe(RANGS[0])).toBe(0);
    expect(etapeDe(RANGS[2])).toBe(1);
    expect(etapeDe(RANGS[19])).toBe(7);
  });
});
