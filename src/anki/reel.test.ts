/// <reference types="node" />
// Vérification sur le vrai export d'Arsène, qui n'est jamais dans le dépôt :
// KEIKO_APKG=/chemin/vers/export.apkg npm test
// Sans cette variable, le test est sauté. Il n'affiche que des chiffres, aucune phrase.
import { readFileSync } from 'node:fs';
import initSqlJs from 'sql.js';
import { describe, expect, it } from 'vitest';
import { estJuste, motifAccepte } from '../kana';
import { importer } from './apkg';
import { phraseJa } from './notes';

const chemin = process.env.KEIKO_APKG;

describe.skipIf(!chemin)('export Anki réel', () => {
  it('importe environ 1 900 phrases lisibles', async () => {
    const SQL = await initSqlJs();
    const bilan = importer(SQL, new Uint8Array(readFileSync(chemin!)));
    const ps = bilan.phrases;
    const cibles = ps.flatMap((p) => p.segments.filter((s) => s.cible));
    const stats = {
      cartes: bilan.cartes,
      phrases: ps.length,
      attente: bilan.attente,
      illisibles: bilan.illisibles,
      doublons: bilan.doublons,
      avecKana: ps.filter((p) => p.kana).length,
      alignees: ps.filter((p) => p.kana && motifAccepte(phraseJa(p), p.kana)).length,
      avecTraduction: ps.filter((p) => p.fr).length,
      ciblesSansLecture: cibles.filter((s) => !s.kana).length,
      ciblesJugeables: cibles.filter((s) => s.kana && estJuste(s.kana, s.ja, s.kana) && estJuste(s.ja, s.ja, s.kana)).length,
      cibles: cibles.length,
      parPaquet: Object.fromEntries(
        [...new Set(ps.map((p) => p.paquet))].map((k) => [k, ps.filter((p) => p.paquet === k).length]),
      ),
    };
    console.log(stats);
    expect(ps.length).toBeGreaterThan(1800);
    expect(stats.illisibles).toBeLessThan(20);
  });
});
