import { describe, expect, it } from 'vitest';
import { composerTrajet, consigneDite } from './trajet';

describe('mains libres', () => {
  it('dix phrases des paliers 3 et 4, sans deux fois de suite le même kata', () => {
    const t = composerTrajet({});
    expect(t).toHaveLength(10);
    expect(t.every((e) => e.palier === 3 || e.palier === 4)).toBe(true);
    for (let i = 1; i < t.length; i++) expect(t[i].kata).not.toBe(t[i - 1].kata);
  });

  it('palier 4 : la question en japonais puis la consigne en français', () => {
    const e = composerTrajet({}, 40).find((x) => x.palier === 4)!;
    expect(consigneDite(e).map(([, l]) => l)).toEqual(['ja-JP', 'fr-FR']);
  });
});
