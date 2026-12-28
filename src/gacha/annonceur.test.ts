import { existsSync, readdirSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { APPELS, fichierDe } from './annonceur';
import { LOTS } from './tirage';

const DOSSIER = 'public/voix';
describe('声 L’annonceur', () => {
  it('chaque lot et chaque annonce a son enregistrement', () => {
    for (const l of LOTS) expect(existsSync(`${DOSSIER}/${fichierDe(l)}.mp3`), `${l.lot} ${l.lu}`).toBe(true);
    for (const a of Object.keys(APPELS)) expect(existsSync(`${DOSSIER}/_${a}.mp3`), a).toBe(true);
  });
  it('aucun enregistrement ne traîne, et le tout reste léger', () => {
    const utiles = new Set([...LOTS.map(fichierDe), ...Object.keys(APPELS).map((a) => `_${a}`)].map((f) => `${f}.mp3`));
    const la = readdirSync(DOSSIER);
    expect(la.filter((f) => !utiles.has(f))).toEqual([]);
    expect(la.reduce((n, f) => n + statSync(`${DOSSIER}/${f}`).size, 0)).toBeLessThan(4_000_000);
  });
});
