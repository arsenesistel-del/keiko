// Copie le dictionnaire de kuromoji (lecture en kana de ce qui est dit) dans public/dict/,
// servi tel quel. Pas dans le dépôt : recopié à chaque build.
import { cp, mkdir } from 'node:fs/promises';
await mkdir('public/dict', { recursive: true });
await cp('node_modules/kuromoji/dict', 'public/dict', { recursive: true });
