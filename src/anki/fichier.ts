// Import d'un fichier choisi par Arsène, dans le navigateur. Chargé à la demande :
// sql.js (SQLite en WebAssembly) ne pèse que sur l'écran d'import.
import initSqlJs from 'sql.js';
import wasm from 'sql.js/dist/sql-wasm-browser.wasm?url';
import { importer, type BilanImport } from './apkg';

export async function importerFichier(f: File): Promise<BilanImport> {
  const SQL = await initSqlJs({ locateFile: () => wasm });
  return importer(SQL, new Uint8Array(await f.arrayBuffer()));
}
