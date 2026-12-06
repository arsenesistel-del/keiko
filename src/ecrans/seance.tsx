import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Phrase } from '../anki/notes';
import { attendus, caracteresJaponais, indices, juger, lectureAttendue } from '../exercice';
import type { Journee } from '../journal';
import { difference, estKana, normaliser } from '../kana';
import {
  cle,
  composerSeance,
  disponibles,
  formePour,
  noter,
  NOUVELLES_PAR_JOUR,
  placeDuRate,
  type Forme,
  type Resultat,
} from '../srs';
import { sauverCarte, sauverEcrites, type Donnees } from '../stockage';
import { cleJour } from '../temps';

interface Props {
  donnees: Donnees;
  /** Ignorer la limite de nouvelles cartes du jour. */
  sansLimite: boolean;
  setDonnees: (f: (d: Donnees | null) => Donnees | null) => void;
  changerJournee: (f: (j: Journee) => Journee) => void;
  onFin: () => void;
}

interface Item {
  phrase: Phrase;
  forme: Forme;
  /** 1 : premier passage (compte pour FSRS) ; 2 : retour d'un raté dans la séance. */
  essai: 1 | 2;
}

function construire(d: Donnees, sansLimite: boolean): Item[] {
  const maintenant = new Date();
  const j = d.journal[cleJour(maintenant)];
  const dispo = disponibles(d.phrases, d.cartes, 'ecrit', maintenant);
  const restantes = sansLimite ? Infinity : NOUVELLES_PAR_JOUR - (j?.nouvelles ?? 0);
  return composerSeance(dispo, restantes).map((phrase) => ({
    phrase,
    forme: formePour(phrase, d.cartes[cle(phrase.id, 'ecrit')]),
    essai: 1,
  }));
}

const NOM_FORME: Record<Forme, [string, string]> = { trou: ['穴', 'Trou'], inverse: ['逆', 'Inverse'] };

export function Seance({ donnees, sansLimite, setDonnees, changerJournee, onFin }: Props) {
  const [file, setFile] = useState<Item[]>(() => construire(donnees, sansLimite));
  const [i, setI] = useState(0);
  const [saisie, setSaisie] = useState('');
  const [nbIndices, setNbIndices] = useState(0);
  const [resultat, setResultat] = useState<Resultat | null>(null);
  const [bilan, setBilan] = useState({ cartes: 0, justes: 0 });
  const champ = useRef<HTMLInputElement>(null);

  const item = file[i] as Item | undefined;
  const att = useMemo(() => (item ? attendus(item.phrase, item.forme) : []), [item]);
  const lesIndices = useMemo(() => (item ? indices(item.phrase, item.forme) : []), [item]);

  useEffect(() => {
    champ.current?.focus();
  }, [i]);

  function valider(abandon = false) {
    const ok = !abandon && juger(saisie, att);
    setResultat(ok ? (nbIndices ? 'aide' : 'juste') : 'faux');
  }

  function suivante() {
    if (!item || !resultat) return;
    if (item.essai === 1) {
      const k = cle(item.phrase.id, 'ecrit');
      const avant = donnees.cartes[k];
      const etat = noter(avant, resultat, new Date());
      sauverCarte(k, etat);
      const nouvelleEcrite =
        item.forme === 'inverse' && resultat === 'juste' && !donnees.ecrites.includes(item.phrase.id);
      const ecrites = nouvelleEcrite ? [...donnees.ecrites, item.phrase.id] : donnees.ecrites;
      if (nouvelleEcrite) sauverEcrites(ecrites);
      setDonnees((d) => d && { ...d, cartes: { ...d.cartes, [k]: etat }, ecrites });
      changerJournee((j) => ({
        ...j,
        cartes: j.cartes + 1,
        justes: j.justes + (resultat === 'faux' ? 0 : 1),
        nouvelles: j.nouvelles + (avant ? 0 : 1),
        caracteres: j.caracteres + caracteresJaponais(saisie),
      }));
      setBilan((b) => ({ cartes: b.cartes + 1, justes: b.justes + (resultat === 'faux' ? 0 : 1) }));
      if (resultat === 'faux') {
        const reste = file.length - i - 1;
        const copie = [...file];
        copie.splice(i + 1 + placeDuRate(reste), 0, { ...item, essai: 2 });
        setFile(copie);
      }
    }
    setI(i + 1);
    setSaisie('');
    setNbIndices(0);
    setResultat(null);
  }

  function envoyer(e: Event) {
    e.preventDefault();
    if (resultat) suivante();
    else valider();
  }

  // Fin de séance.
  if (!item) {
    const encore = construire(donnees, sansLimite);
    return (
      <main class="ecran seance fin">
        <h2 lang="ja">お疲れさま</h2>
        <p class="grand">
          {bilan.cartes} carte{bilan.cartes > 1 ? 's' : ''}, <b>{bilan.justes}</b> du premier coup.
        </p>
        {encore.length > 0 && (
          <button
            class="lancer"
            onClick={() => {
              setFile(encore);
              setI(0);
              setBilan({ cartes: 0, justes: 0 });
            }}
          >
            <span lang="ja">もう一度</span>
            <small>Encore {encore.length} cartes</small>
          </button>
        )}
        <button class={encore.length ? 'discret' : 'lancer'} onClick={onFin}>
          {encore.length ? 'Retour au hub' : <><span lang="ja">戻る</span><small>Retour au hub</small></>}
        </button>
      </main>
    );
  }

  const p = item.phrase;
  const [kanjiForme, nomForme] = NOM_FORME[item.forme];
  const lecture = lectureAttendue(att);
  const plusieurs = att.length > 1;

  return (
    <main class="ecran seance">
      <header class="barre">
        <button class="discret" onClick={onFin} aria-label="Arrêter la séance">
          ✕
        </button>
        <div class="progres" aria-hidden="true">
          <div style={{ width: `${(i / file.length) * 100}%` }} />
        </div>
        <span class="forme">
          <span lang="ja">{kanjiForme}</span> {nomForme}
          {item.essai === 2 ? ' · retour' : ''}
        </span>
      </header>

      <section class="carte">
        {item.forme === 'trou' ? (
          <>
            <p class="phrase" lang="ja">
              {p.segments.map((s, k) =>
                s.cible ? (
                  <span key={k} class={resultat ? `cible ${resultat}` : 'trou'}>
                    {resultat ? s.ja : '　'.repeat(Math.min(5, Math.max(2, [...(s.kana ?? s.ja)].length)))}
                  </span>
                ) : (
                  <span key={k}>{s.ja}</span>
                ),
              )}
            </p>
            {p.indice && <p class="indice-carte">{p.indice}</p>}
            {p.fr && <p class="fr">{p.fr}</p>}
          </>
        ) : (
          <>
            <p class="fr grand">{p.fr}</p>
            {resultat && (
              <p class="phrase" lang="ja">
                {p.segments.map((s, k) => (
                  <span key={k} class={s.cible && !p.sensInverse ? `cible ${resultat}` : undefined}>
                    {s.ja}
                  </span>
                ))}
              </p>
            )}
          </>
        )}

        {!resultat && nbIndices > 0 && (
          <ol class="indices" lang="ja">
            {lesIndices.slice(0, nbIndices).map((t, k) => (
              <li key={k}>{t}</li>
            ))}
          </ol>
        )}

        {resultat && (
          <div class="solution">
            {p.kana && (
              <p class="kana" lang="ja">
                {p.kana}
              </p>
            )}
            {item.forme === 'inverse' && !p.kana && lecture && <p class="kana" lang="ja">{lecture}</p>}
            {(p.lemme || p.sens) && (
              <p class="lemme">
                {p.lemme && <span lang="ja">{p.lemme}</span>}
                {p.sens && <span> · {p.sens}</span>}
              </p>
            )}
            {p.note && <p class="note">{p.note}</p>}
          </div>
        )}
      </section>

      <form class="saisie" onSubmit={envoyer}>
        {resultat && (
          <p class={`verdict ${resultat}`}>
            {resultat === 'juste' && <><span lang="ja">正解</span> Juste</>}
            {resultat === 'aide' && <><span lang="ja">正解</span> Juste, avec indice</>}
            {resultat === 'faux' && <><span lang="ja">まだ</span> Pas encore</>}
          </p>
        )}
        {resultat === 'faux' && saisie.trim() && <Difference attendu={att} saisie={saisie} />}
        <input
          ref={champ}
          lang="ja"
          class="champ"
          value={saisie}
          readOnly={!!resultat}
          placeholder={
            item.forme === 'trou' ? (plusieurs ? 'Les mots manquants, séparés par une espace' : 'Le mot manquant') : 'La phrase en japonais'
          }
          autocomplete="off"
          autocapitalize="off"
          spellcheck={false}
          enterKeyHint={resultat ? 'next' : 'done'}
          onInput={(e) => setSaisie(e.currentTarget.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.isComposing || e.keyCode === 229)) e.preventDefault();
          }}
        />
        <div class="actions">
          {!resultat ? (
            <>
              <button
                type="button"
                class="secondaire"
                disabled={nbIndices >= lesIndices.length}
                onClick={() => {
                  setNbIndices(nbIndices + 1);
                  champ.current?.focus();
                }}
              >
                Indice {nbIndices}/{lesIndices.length}
              </button>
              <button type="button" class="secondaire" onClick={() => valider(true)}>
                Je sèche
              </button>
              <button type="submit" class="principal" disabled={!saisie.trim()}>
                Valider
              </button>
            </>
          ) : (
            <>
              {resultat === 'faux' && saisie.trim() && (
                <button type="button" class="secondaire" onClick={() => setResultat(nbIndices ? 'aide' : 'juste')}>
                  C'était juste
                </button>
              )}
              <button type="submit" class="principal">
                Suivante
              </button>
            </>
          )}
        </div>
      </form>
    </main>
  );
}

/** Ta réponse face à l'attendu : en kana si tu as tapé en kana, sinon tel qu'écrit. */
function Difference({ attendu, saisie }: { attendu: { ja: string; kana?: string }[]; saisie: string }) {
  const donne = normaliser(saisie);
  const enKana = [...donne].every(estKana) && attendu.every((a) => a.kana);
  const cible = normaliser(attendu.map((a) => (enKana ? a.kana! : a.ja)).join(''));
  return (
    <p class="difference" lang="ja">
      <span class="etiquette">Ta réponse</span>
      {difference(cible, donne).map((m, k) => (
        <span key={k} class={m.etat}>
          {m.texte}
        </span>
      ))}
    </p>
  );
}

