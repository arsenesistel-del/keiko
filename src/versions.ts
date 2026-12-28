// Les images et les sons gardés sur le téléphone (vite.config.ts, « CacheFirst ») n'y sont plus jamais redemandés.
// Quand on en refait un, il lui faut donc une nouvelle adresse : `npm run versions` compte ses versions
// (versions.json), et versions.test.ts refuse un fichier changé sans que ce soit fait.

import VERSIONS from './versions.json';

const v = VERSIONS as Record<string, number>;
/** L'adresse d'un fichier de public/ ; `chemin` sans barre au début. */
export const adressePublique = (chemin: string) => `${import.meta.env.BASE_URL}${chemin}${v[chemin] ? `?v=${v[chemin]}` : ''}`;
