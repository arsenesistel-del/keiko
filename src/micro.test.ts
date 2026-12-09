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
