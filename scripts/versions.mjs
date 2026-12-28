// Compte les versions des fichiers que le téléphone garde pour toujours (voir src/versions.ts).
// À lancer après avoir refait une image ou un son : npm run versions
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const DOSSIERS = ['bruits', 'decors', 'planches', 'voix'];
export const EMPREINTES = 'scripts/empreintes.json';
export const VERSIONS = 'src/versions.json';
export const lire = (f) => JSON.parse(readFileSync(f, 'utf8'));
export const empreintes = () =>
  Object.fromEntries(
    DOSSIERS.flatMap((d) =>
      readdirSync(`public/${d}`)
        .sort()
        .map((f) => [
          `${d}/${f}`,
          createHash('sha256')
            .update(readFileSync(`public/${d}/${f}`))
            .digest('hex')
            .slice(0, 12),
        ]),
    ),
  );

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [avant, versions, apres] = [lire(EMPREINTES), lire(VERSIONS), empreintes()];
  for (const f in apres)
    if (avant[f] && avant[f] !== apres[f]) {
      versions[f] = (versions[f] ?? 1) + 1;
      console.log(`${f} : version ${versions[f]}`);
    }
  // Un fichier retiré garde son empreinte : s'il revient différent, il changera bien d'adresse.
  writeFileSync(EMPREINTES, `${JSON.stringify({ ...avant, ...apres }, null, 1)}\n`);
  writeFileSync(VERSIONS, `${JSON.stringify(versions, null, 2)}\n`);
}
