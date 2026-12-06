// Ouverture d'un export Anki (.apkg ou .colpkg) : une archive zip qui contient la collection SQLite,
// compressée en zstd dans le format récent (collection.anki21b), en clair dans les anciens.
// Tout se passe sur l'appareil : rien ne part sur le réseau.

import { unzipSync } from 'fflate';
import { decompress } from 'fzstd';
import type { SqlJsStatic } from 'sql.js';
import { lireNote, phraseJa, stabiliteEntree, type Phrase } from './notes';

export interface BilanImport {
  phrases: Phrase[];
  /** Cartes dans l'export. */
  cartes: number;
  /** Cartes sous le seuil (stabilité < 30 j, nouvelles), leech ou suspendues. */
  attente: number;
  /** Cartes au format non reconnu. */
  illisibles: number;
  /** Phrases en double écartées. */
  doublons: number;
}

/** Extrait la base SQLite de l'archive. */
export function collection(apkg: Uint8Array): Uint8Array {
  const fichiers = unzipSync(apkg, {
    filter: (f) => /^collection\.anki(2|21|21b)$/.test(f.name),
  });
  if (fichiers['collection.anki21b']) return decompress(fichiers['collection.anki21b']);
  const brut = fichiers['collection.anki21'] ?? fichiers['collection.anki2'];
  if (!brut) throw new Error('Pas de collection Anki dans ce fichier.');
  return brut;
}

export function importer(SQL: SqlJsStatic, apkg: Uint8Array): BilanImport {
  const db = new SQL.Database(collection(apkg));
  try {
    const paquets = new Map<number, string>();
    const tables = new Set(db.exec("select name from sqlite_master where type='table'")[0]?.values.map((v) => String(v[0])));
    if (tables.has('decks')) {
      for (const [id, nom] of db.exec('select id, name from decks')[0]?.values ?? [])
        paquets.set(Number(id), String(nom).replace(/\x1f/g, '::'));
    } else {
      const json = db.exec('select decks from col')[0]?.values[0]?.[0];
      for (const d of Object.values(JSON.parse(String(json ?? '{}'))) as { id: number; name: string }[])
        paquets.set(Number(d.id), d.name);
    }

    const res = db.exec(
      'select n.id, n.tags, n.flds, c.queue, c.did, c.odid, c.data from cards c join notes n on n.id = c.nid',
    )[0];
    const lignes = res?.values ?? [];
    const parTexte = new Map<string, Phrase>();
    let attente = 0;
    let illisibles = 0;
    let doublons = 0;
    for (const [nid, tags, flds, queue, did, odid, data] of lignes) {
      const s = stabiliteEntree(Number(queue), String(tags), String(data ?? ''));
      if (s === null) {
        attente++;
        continue;
      }
      const paquet = paquets.get(Number(odid) || Number(did)) ?? '';
      const p = lireNote(String(nid), paquet, String(flds), s);
      if (!p) {
        illisibles++;
        continue;
      }
      const cle = phraseJa(p);
      const deja = parTexte.get(cle);
      if (deja) {
        doublons++;
        if (deja.stabilite >= p.stabilite) continue;
      }
      parTexte.set(cle, p);
    }
    return { phrases: [...parTexte.values()], cartes: lignes.length, attente, illisibles, doublons };
  } finally {
    db.close();
  }
}
