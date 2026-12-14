import { describe, expect, it } from 'vitest';
import { recoller } from './micro';

describe('micro', () => {
  it('recolle les morceaux sans les redoubler (Chrome Android répète ce qui précède)', () => {
    expect(recoller(['同僚に', 'ホットコーヒーを'])).toBe('同僚にホットコーヒーを');
    expect(recoller(['同僚に', '同僚にホットコーヒーを'])).toBe('同僚にホットコーヒーを');
    expect(recoller(['同僚にホット', 'ホット'])).toBe('同僚にホット');
    expect(recoller(['', 'はい'])).toBe('はい');
  });
});

import { lireReponse, Reechantillonneur } from './micro-soniox';

describe('micro Soniox', () => {
  it('ajoute le définitif, remplace ce qui est en cours, ignore les jetons spéciaux', () => {
    let l = lireReponse(
      {
        tokens: [
          { text: '今日', is_final: true },
          { text: 'は', is_final: false },
        ],
      },
      '',
    );
    expect(l).toEqual({ fin: '今日', inter: 'は' });
    l = lireReponse(
      {
        tokens: [
          { text: 'は', is_final: true },
          { text: '<end>', is_final: true },
          { text: ' bonjour', is_final: false },
        ],
      },
      l.fin,
    );
    expect(l).toEqual({ fin: '今日は', inter: ' bonjour' });
  });

  it('rééchantillonne 48 kHz vers 16 kHz', () => {
    const r = new Reechantillonneur(48000);
    const a = r.pousser(new Float32Array(4800).fill(0.5));
    expect(a.length).toBe(1600);
    expect(a[0]).toBe(Math.trunc(0.5 * 0x7fff));
    expect(r.pousser(new Float32Array(1)).length + r.pousser(new Float32Array(2)).length).toBe(1);
  });
});
