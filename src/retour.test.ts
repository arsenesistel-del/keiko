import { describe, expect, it } from 'vitest';
import { journeeVide, type Journee } from './journal';
import { exporter, faireRetour, jalonAAnnoncer, jalons, verdict, type Photo } from './retour';
import type { Donnees } from './stockage';

const j = (reaction: number, justes = 14): Journee => ({ ...journeeVide(), cartes: 18, justes, reactions: Array(12).fill(reaction) });
const quinze = Object.fromEntries(Array.from({ length: 15 }, (_, i) => [`2026-12-${String(9 + i).padStart(2, '0')}`, j(i < 8 ? 4000 : 2500)]));
const base = { phrases: [], cartes: {}, journal: quinze, ecrites: [], fautes: [], riho: [], saga: [], kumite: [], cours: [] } as Donnees;
const photo = (p: Partial<Photo>): Photo => ({
  jour: '',
  structures: 0,
  dites: 0,
  force: 0,
  reaction: null,
  justesse: null,
  jours: 0,
  bases: 0,
  ...p,
});

describe('振り返り', () => {
  it('les points tombent à 2, 4 et 6 semaines du premier jour', () => {
    const p = jalons(base, new Date('2026-12-23T18:00:00'));
    expect(p.map((x) => x.jour)).toEqual(['2026-12-23', '2027-01-06', '2027-01-20']);
    expect(p.map((x) => x.passe)).toEqual([true, false, false]);
    expect(p.map((x) => x.depuis)).toEqual(['2026-12-15', '2026-12-23', '2027-01-06']);
  });
  it('annoncés une semaine, ou jusqu’à la lecture', () => {
    expect(jalonAAnnoncer(base, new Date('2026-12-22T18:00:00'), 0)).toBeNull();
    expect(jalonAAnnoncer(base, new Date('2026-12-24T18:00:00'), 0)?.semaines).toBe(2);
    expect(jalonAAnnoncer(base, new Date('2026-12-24T18:00:00'), 2)).toBeNull();
    expect(jalonAAnnoncer(base, new Date('2026-12-31T18:00:00'), 0)).toBeNull();
  });
  it('dit ce qui bouge, et le dit aussi quand ça ne bouge pas', () => {
    expect(verdict(photo({ reaction: 4 }), photo({ reaction: 3 })).titre).toBe('Tu parles plus vite');
    expect(verdict(photo({ justesse: 70 }), photo({ justesse: 80 })).titre).toBe('Tu te trompes moins');
    expect(verdict(photo({ justesse: 80, structures: 3 }), photo({ justesse: 70, structures: 5 })).dit).toContain('2 structures');
    expect(verdict(photo({ reaction: 3 }), photo({ reaction: 3, structures: 4 })).titre).toBe('Tu avances en largeur');
    expect(verdict(photo({}), photo({})).titre).toBe('Rien n’a bougé');
  });
  it('se tait les trois premiers jours, puis parle', () => {
    expect(faireRetour(base, new Date('2026-12-10T18:00:00'))).toBeNull();
    const r = faireRetour(base, new Date('2026-12-23T18:00:00'))!;
    expect(r.semaine).toBe(3);
    expect(r.verdict.titre).toBe('Tu parles plus vite');
  });
  it('l’export ne contient rien de ce qu’il a dit librement', () => {
    const le = '2026-12-20T18:00:00Z';
    const d = {
      ...base,
      phrases: [{ id: 'SECRET' }],
      cartes: {
        'kata:hazu.1.0:oral': { fsrs: { reps: 1 }, nets: ['2026-12-20'] },
        'jardin:ba.1': { fsrs: { reps: 1 }, nets: [] },
        'SECRET:ecrit': { fsrs: {} },
        'kata:riho.SECRET.3.0:oral': { fsrs: {} },
      },
      fautes: [
        { ex: 'hazu.3.0', le, donne: 'exercice', correction: 'juste' },
        { ex: 'hazu.4.0', le, donne: 'SECRET', correction: 'SECRET' },
        { ex: 'journal', le, donne: 'SECRET', correction: 'SECRET', explication: 'SECRET' },
        { ex: 'aisance.iikae.3.0', le, donne: 'SECRET', correction: 'SECRET' },
      ],
      kumite: [{ le, sujet: 'SECRET', cibles: [], speech: { fr: 'SECRET' }, fiche: [{ dit: 'SECRET' }] }],
      cours: [{ le, texte: 'SECRET' }],
      riho: [{ cle: 'SECRET' }],
    } as unknown as Donnees;
    const t = JSON.stringify(exporter(d, new Date(le)));
    expect(t).not.toContain('SECRET');
    expect(t).toContain('exercice');
    expect(t).toContain('hazu.1.0');
    expect(t).toContain('jardin:ba.1');
  });
});
