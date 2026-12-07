// La section « Rappel du soir » du Carnet.

import { useEffect, useState } from 'preact/hooks';
import { activerRappel, desactiverRappel, essayerRappel, rappelActif, rappelBloqueIOS, rappelPossible } from '../rappel';

export function Rappel() {
  const [actif, setActif] = useState<boolean | null>(null);
  const [message, setMessage] = useState('');
  const [occupe, setOccupe] = useState(false);
  useEffect(() => void rappelActif().then(setActif), []);

  if (!rappelPossible()) return <p class="doux">Ce navigateur ne sait pas recevoir de notifications.</p>;
  if (rappelBloqueIOS()) return <p class="doux">Sur iPhone, installe d’abord Keiko sur l’écran d’accueil : les notifications viennent avec.</p>;

  async function basculer() {
    setOccupe(true);
    setMessage('');
    if (actif) {
      await desactiverRappel();
      setActif(false);
    } else {
      const r = await activerRappel();
      if (r === 'ok') setActif(true);
      else
        setMessage(
          r === 'refuse'
            ? 'Les notifications sont bloquées pour Keiko : autorise-les dans les réglages du navigateur.'
            : r === 'sans-ia'
              ? 'Le rappel passe par le serveur : branche d’abord l’IA, juste au-dessus.'
              : 'Le serveur ne répond pas. Réessaie plus tard.',
        );
    }
    setOccupe(false);
  }

  return (
    <>
      <p class="doux">Vers 20 h, une notification douce, seulement les jours où le 稽古 n’est pas fait. Une par jour au plus.</p>
      <div class="rangee">
        <button class="secondaire" onClick={basculer} disabled={occupe || actif === null}>
          {actif ? 'Couper le rappel' : 'Activer le rappel'}
        </button>
        {actif && (
          <button
            class="discret"
            onClick={async () => setMessage((await essayerRappel()) ? 'Essai envoyé : la notification arrive dans quelques secondes.' : 'L’essai n’est pas parti.')}
          >
            M’envoyer un essai
          </button>
        )}
      </div>
      {message && <p class="note">{message}</p>}
    </>
  );
}
