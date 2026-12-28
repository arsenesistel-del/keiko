// 箱庭 Parler au jardin quand rien n'est attendu : au micro, une phrase complète suivie d'un silence
// part toute seule ; au clavier, on valide. Sert au jardin libre et aux histoires.

import { useEffect, useRef, useState } from 'preact/hooks';
import { IconeMicro, Onde } from '../ecrans/keiko';
import { lecteur } from '../lecture';
import { attendreMots, micro } from '../micro';
import { taireBruits } from './bruits';
import { NOMS } from './lexique';
import { comprendre } from './phrase';

const SILENCE = 900;

export function Parole({
  oral,
  pret,
  auto = 0,
  invite,
  exemple,
  onDebut,
  onDit,
}: {
  oral: boolean;
  /** Faux pendant qu'une scène se joue. */
  pret: boolean;
  /** Change de valeur : le micro s'ouvre tout seul. */
  auto?: number;
  invite: string;
  exemple: string;
  onDebut?: () => void;
  onDit: (dit: string) => void;
}) {
  const [ecoute, setEcoute] = useState(false);
  const [texte, setTexte] = useState('');
  const minute = useRef(0);
  const dire = useRef(onDit);
  dire.current = onDit;

  const fermer = () => {
    clearTimeout(minute.current);
    if (oral) micro.couper();
    taireBruits(false);
    setEcoute(false);
  };
  useEffect(
    () => () => {
      clearTimeout(minute.current);
      taireBruits(false);
      if (oral) micro.arreter();
    },
    [],
  );
  useEffect(() => {
    if (auto && oral && pret) ouvrir();
  }, [auto, pret]);
  // Une scène commence : on n'écoute plus.
  useEffect(() => {
    if (!pret && ecoute) fermer();
  }, [pret]);

  function envoyer(dit: string) {
    if (!dit.trim()) return;
    fermer();
    setTexte('');
    dire.current(dit.trim());
  }
  function ouvrir() {
    onDebut?.();
    setTexte('');
    setEcoute(true);
    taireBruits(true);
    attendreMots(NOMS.filter(([n]) => n.genre !== 'lieu').map(([n]) => n.ja));
    micro.relancer();
    let base = '';
    micro.armer(function entendre(e) {
      const dit = base + e.fin + e.inter;
      setTexte(dit);
      clearTimeout(minute.current);
      if (e.pose && comprendre(dit, lecteur() ?? undefined).ok) minute.current = window.setTimeout(() => envoyer(dit), SILENCE);
      if (e.pose) {
        base += e.fin;
        micro.armer(entendre);
      }
    });
  }

  if (!oral)
    return (
      <form
        class="jardin-clavier"
        onSubmit={(e) => {
          e.preventDefault();
          if (pret) envoyer(texte);
        }}
      >
        <input
          class="champ"
          lang="ja"
          value={texte}
          placeholder={exemple}
          autocomplete="off"
          onInput={(e) => setTexte((e.target as HTMLInputElement).value)}
        />
        <button class="secondaire" disabled={!texte.trim() || !pret}>
          C’est dit
        </button>
      </form>
    );
  if (!ecoute)
    return (
      <button class="secondaire plein-large jardin-parler" disabled={!pret} onClick={ouvrir}>
        <IconeMicro /> {invite}
      </button>
    );
  return (
    <>
      <p class={`jardin-entendu${texte ? '' : ' vide'}`} lang="ja">
        {texte || (
          <>
            <Onde parle /> <span lang="fr">Parle, le jardin écoute</span>
          </>
        )}
      </p>
      <div class="jardin-boutons">
        <button class="secondaire" onClick={ouvrir} disabled={!texte}>
          Effacer
        </button>
        <button class="principal" onClick={() => envoyer(texte)} disabled={!texte}>
          C’est dit
        </button>
      </div>
    </>
  );
}
