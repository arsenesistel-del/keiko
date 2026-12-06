import { useState } from 'preact/hooks';
import type { BilanImport } from '../anki/apkg';
import { SEUIL_STABILITE } from '../anki/notes';
import { sauverPhrases } from '../stockage';

type Etat = { phase: 'choix' } | { phase: 'lecture' } | { phase: 'fait'; bilan: BilanImport } | { phase: 'erreur'; message: string };

const nb = (n: number) => n.toLocaleString('fr-FR');

export function Import({ onFin }: { onFin: (recharger: boolean) => void }) {
  const [etat, setEtat] = useState<Etat>({ phase: 'choix' });

  async function choisir(e: Event) {
    const f = (e.currentTarget as HTMLInputElement).files?.[0];
    if (!f) return;
    setEtat({ phase: 'lecture' });
    try {
      const { importerFichier } = await import('../anki/fichier');
      const bilan = await importerFichier(f);
      if (!bilan.phrases.length) throw new Error('Aucune carte assez mûre dans ce fichier. La planification est-elle incluse ?');
      await sauverPhrases(bilan.phrases);
      setEtat({ phase: 'fait', bilan });
    } catch (err) {
      setEtat({ phase: 'erreur', message: err instanceof Error ? err.message : String(err) });
    }
  }

  return (
    <main class="ecran import">
      <header class="barre">
        <button class="discret" onClick={() => onFin(etat.phase === 'fait')}>
          ← Retour
        </button>
      </header>
      <h2 lang="ja">取り込み</h2>

      {etat.phase === 'choix' && (
        <>
          <p>
            Dans Anki sur PC : <b>Fichier › Exporter</b>, format « Paquet Anki (.apkg) », tous les paquets,
            <b> planification incluse</b>. Puis choisis le fichier ici.
          </p>
          <p class="doux">
            Entrent les cartes de stabilité FSRS d'au moins {SEUIL_STABILITE} jours, hors leech et suspendues. Le fichier est lu sur
            cet appareil et n'en sort pas. Un nouvel import ajoute les cartes devenues mûres et garde tes progrès.
          </p>
          <label class="lancer fichier">
            <span lang="ja">選ぶ</span>
            <small>Choisir le fichier .apkg</small>
            <input type="file" accept=".apkg,.colpkg" onChange={choisir} />
          </label>
        </>
      )}

      {etat.phase === 'lecture' && <p class="doux">Lecture de la collection…</p>}

      {etat.phase === 'fait' && (
        <>
          <p class="grand">
            <b>{nb(etat.bilan.phrases.length)}</b> phrases dans Keiko.
          </p>
          <p class="doux">
            Sur {nb(etat.bilan.cartes)} cartes : {nb(etat.bilan.attente)} attendent d'être mûres
            {etat.bilan.doublons ? `, ${nb(etat.bilan.doublons)} doublons écartés` : ''}
            {etat.bilan.illisibles ? `, ${nb(etat.bilan.illisibles)} au format non reconnu` : ''}.
          </p>
          <button class="lancer" onClick={() => onFin(true)}>
            <span lang="ja">戻る</span>
            <small>Retour au hub</small>
          </button>
        </>
      )}

      {etat.phase === 'erreur' && (
        <>
          <p>Ce fichier n'a pas pu être lu : {etat.message}</p>
          <button class="lancer" onClick={() => setEtat({ phase: 'choix' })}>
            <span lang="ja">再挑戦</span>
            <small>Choisir un autre fichier</small>
          </button>
        </>
      )}
    </main>
  );
}
