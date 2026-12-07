// Brancher l'IA sur cet appareil : la phrase secrète, la dépense du mois, la synchro.

import { useEffect, useState } from 'preact/hooks';
import { brancher, etatServeur, iaActive, oublierPhrase, type EtatServeur } from '../ia';
import { derniereSynchro } from '../synchro';

const dollars = (n: number) => `${n.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} $`;

export function ReglageIA({ synchroniser, onBranche }: { synchroniser: () => Promise<boolean>; onBranche?: () => void }) {
  const [active, setActive] = useState(iaActive);
  const [etat, setEtat] = useState<EtatServeur | null>(null);
  const [joignable, setJoignable] = useState(true);
  const [phrase, setPhrase] = useState('');
  const [message, setMessage] = useState('');
  const [occupe, setOccupe] = useState(false);
  const [derniere, setDerniere] = useState(derniereSynchro);

  useEffect(() => {
    if (!active) return;
    etatServeur().then(
      (e) => {
        setEtat(e);
        setJoignable(true);
      },
      () => setJoignable(false),
    );
  }, [active]);

  async function envoyer(e: Event) {
    e.preventDefault();
    setOccupe(true);
    setMessage('');
    try {
      const r = await brancher(phrase.trim());
      if (r === 'courte') setMessage('Au moins 8 caractères.');
      else if (r === 'mauvaise') setMessage('Ce n’est pas la phrase choisie la première fois.');
      else {
        setPhrase('');
        setActive(true);
        onBranche?.();
        await synchroniser();
        setDerniere(derniereSynchro());
      }
    } catch {
      setMessage('Le serveur ne répond pas. Réessaie plus tard.');
    }
    setOccupe(false);
  }

  if (!active)
    return (
      <form class="reglage-ia" onSubmit={envoyer}>
        <p class="doux">
          La première fois, choisis une phrase secrète (au moins 8 caractères) : elle protège ta clé. Sur ton autre
          appareil, retape la même.
        </p>
        <input
          class="champ"
          type="password"
          autocomplete="current-password"
          value={phrase}
          placeholder="Phrase secrète"
          onInput={(e) => setPhrase(e.currentTarget.value)}
        />
        <button class="secondaire large" disabled={occupe || phrase.trim().length < 8}>
          Brancher
        </button>
        {message && <p class="note">{message}</p>}
      </form>
    );

  return (
    <div class="reglage-ia">
      <p class="doux">
        Branchée.{' '}
        {etat?.ok && etat.depense != null && etat.plafond != null
          ? `Ce mois : ${dollars(etat.depense)} sur ${dollars(etat.plafond)} permis.`
          : !joignable
            ? 'Le serveur ne répond pas pour l’instant.'
            : etat && !etat.ok
              ? 'La phrase n’est plus reconnue : débranche puis rebranche.'
              : ''}
        {derniere && ` Dernière synchro le ${new Date(derniere).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}.`}
      </p>
      <div class="petites-actions">
        <button
          type="button"
          disabled={occupe}
          onClick={async () => {
            setOccupe(true);
            setMessage((await synchroniser()) ? 'Synchronisé.' : 'La synchro n’a pas marché.');
            setDerniere(derniereSynchro());
            setOccupe(false);
          }}
        >
          Synchroniser
        </button>
        <button
          type="button"
          onClick={() => {
            oublierPhrase();
            setActive(false);
          }}
        >
          Débrancher cet appareil
        </button>
      </div>
      {message && <p class="note">{message}</p>}
    </div>
  );
}
