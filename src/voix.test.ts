import { beforeEach, describe, expect, it } from 'vitest';
import { voixParDefaut, type VoixNaturelle } from './voix';

const voix: VoixNaturelle[] = [
  { id: 'a', nom: 'George', genre: 'male', accent: 'british' },
  { id: 'b', nom: 'Sarah', genre: 'female', accent: 'american' },
  { id: 'c', nom: 'Yuki', genre: 'female', langue: 'ja' },
  { id: 'd', nom: 'Kenji', genre: 'male', accent: 'japanese' },
];

describe('voix naturelles', () => {
  beforeEach(() => {
    const m = new Map<string, string>();
    (globalThis as any).localStorage = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => m.set(k, v) };
  });
  it('Riho : une femme japonaise, Haruto : un homme japonais', () => {
    expect(voixParDefaut(voix, 'riho')?.id).toBe('c');
    expect(voixParDefaut(voix, 'ami')?.id).toBe('d');
  });
  it('sans femme japonaise, Riho garde une voix de femme', () => {
    const l = voix.filter((v) => v.id !== 'c');
    expect(voixParDefaut(l, 'riho')?.id).toBe('b');
    expect(voixParDefaut(l, 'ami')?.id).toBe('d');
  });
  it('garde la voix choisie', () => {
    localStorage.setItem('keiko.voix.riho', 'b');
    expect(voixParDefaut(voix, 'riho')?.id).toBe('b');
  });
});
