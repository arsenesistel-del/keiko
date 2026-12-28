import { expect, test } from 'vitest';
// @ts-expect-error : un script, sans types.
import { empreintes, EMPREINTES, lire } from '../scripts/versions.mjs';

test('aucun fichier gardé par le téléphone ne change sans changer d’adresse', () => {
  const [connues, la] = [lire(EMPREINTES), empreintes()] as Record<string, string>[];
  const changes = Object.keys(la).filter((f) => connues[f] !== la[f]);
  expect(changes, 'lancer « npm run versions »').toEqual([]);
});
