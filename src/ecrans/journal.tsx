// 日記 : raconter sa journée en japonais (au clavier ou à la voix). L'IA rend la version
// naturelle, les corrections une à une, et un mot sur l'ensemble. Les corrections vont au carnet.

import { useEffect, useRef, useState } from 'preact/hooks';
import { corrigerJournal, iaActive, MESSAGE_ECHEC, type CorrectionJournal, type Echec } from '../ia';
import { dire, sonSceau } from '../sons';
import { sauverFautes, type Donnees, type Faute } from '../stockage';
import { Dictee } from '../ui/dictee';
import { Sceau } from '../ui/ornements';
import { CATEGORIES } from './fautes';

interface Props {
  setDonnees: (f: (d: Donnees | null) => Donnees | null) => void;
  onFin: () => void;
}

const PISTES = [
  'Ce que tu as fait ce matin.',
  'Ce que tu as mangé, et si c’était bon.',
  'Une chose qui t’a agacé ou fait rire.',
  'Ce que tu prévois demain.',
];

export function Journal({ setDonnees, onFin }: Props) {
  const [texte, setTexte] = useState('');
  const [attente, setAttente] = useState(false);
  const [echec, setEchec] = useState<Echec | null>(null);
  const [resultat, setResultat] = useState<CorrectionJournal | null>(null);
  const champ = useRef<HTMLTextAreaElement>(null);

  useEffect(() => champ.current?.focus(), []);

  async function envoyer() {
    if (!texte.trim() || attente) return;
    setAttente(true);
    setEchec(null);
    const r = await corrigerJournal(texte.trim());
    setAttente(false);
    if (typeof r === 'string') return setEchec(r);
    setResultat(r);
    sonSceau();
    const le = new Date().toISOString();
    const nouvelles: Faute[] = r.corrections
      .filter((c) => c.donne && c.correction && c.donne !== c.correction)
      .map((c) => ({ ex: 'journal', le, donne: c.donne, correction: c.correction, explication: c.remarque || undefined, categorie: c.categorie }));
    if (nouvelles.length)
      setDonnees((d) => {
        if (!d) return d;
        const fautes = [...d.fautes, ...nouvelles];
        sauverFautes(fautes);
        return { ...d, fautes };
      });
  }

  return (
    <main class="page plein journal-parle">
      <header class="barre">
        <button class="fermer" onClick={onFin} aria-label="Fermer">
          ✕
        </button>
        <span class="mission-titre">
          <span lang="ja">日記</span> Raconte ta journée
        </span>
        <span />
      </header>

      {!iaActive() && <p class="note">Le journal a besoin de l’IA : branche-la dans 記 Carnet, partie « L’IA et la synchro ».</p>}

      {!resultat ? (
        <>
          <section class="carte mission-consigne">
            <p class="surtitre">Quelques lignes, en japonais</p>
            <p class="doux">Pas besoin que ce soit juste : écris ou dicte comme ça vient. Si un mot te manque, mets-le en français.</p>
            <ul class="pistes">
              {PISTES.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </section>
          <form
            class="saisie"
            onSubmit={(e) => {
              e.preventDefault();
              envoyer();
            }}
          >
            <div class="ligne-saisie haute">
              <textarea
                ref={champ}
                lang="ja"
                class="champ zone"
                rows={6}
                value={texte}
                placeholder="今日は…"
                spellcheck={false}
                disabled={!iaActive()}
                onInput={(e) => setTexte(e.currentTarget.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                    e.preventDefault();
                    envoyer();
                  }
                }}
              />
              <Dictee texte={texte} setTexte={setTexte} />
            </div>
            {attente && <p class="doux attente-ia">Keiko relit…</p>}
            {echec && <p class="note">{MESSAGE_ECHEC[echec].replace(' Compare toi-même.', '')}</p>}
            <button type="submit" class="principal plein-large" disabled={!texte.trim() || attente || !iaActive()}>
              Faire relire <small class="doux">Ctrl + Entrée</small>
            </button>
          </form>
        </>
      ) : (
        <>
          <section class="carte journal-version">
            <p class="surtitre">Version naturelle</p>
            <p lang="ja" class="journal-naturel">
              {resultat.version_naturelle}
              <button type="button" class="voix" onClick={() => dire(resultat.version_naturelle)} aria-label="Écouter">
                ♪
              </button>
            </p>
          </section>
          {resultat.corrections.length > 0 && (
            <section class="carte">
              <p class="surtitre">
                {resultat.corrections.length} correction{resultat.corrections.length > 1 ? 's' : ''}
              </p>
              <ul class="fautes">
                {resultat.corrections.map((c, i) => (
                  <li key={i}>
                    {CATEGORIES[c.categorie] && (
                      <p class="faute-tete">
                        <span class="pastille doux">{CATEGORIES[c.categorie]}</span>
                      </p>
                    )}
                    <p lang="ja" class="faute-donne">
                      {c.donne}
                    </p>
                    <p lang="ja" class="faute-correction">
                      {c.correction}
                    </p>
                    {c.remarque && <p class="faute-explication">{c.remarque}</p>}
                  </li>
                ))}
              </ul>
            </section>
          )}
          <div class="mission-finie">
            <Sceau texte="記" taille={56} pose />
            <p>{resultat.commentaire}</p>
          </div>
          <div class="actions bas">
            <button class="principal plein-large" onClick={onFin}>
              Terminer
            </button>
          </div>
        </>
      )}
    </main>
  );
}
