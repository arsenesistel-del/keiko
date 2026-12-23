// 読 L'article de Riho : le choisir (flux de meikasensei.com ou lien collé), l'écouter, le lire
// à voix haute (le micro suit et marque les phrases mal lues), dire ses phrases clés, répondre
// aux questions probables, et le raconter en 4/3/2.

import { useEffect, useRef, useState } from 'preact/hooks';
import {
  corrigerJournal,
  iaActive,
  type Article,
  listeArticles,
  MESSAGE_ECHEC,
  preparerArticle,
  type ArticleListe,
  type CorrectionJournal,
  type Echec,
} from '../ia';
import { caracteresJaponais } from '../kana';
import { chargerLecteur, lecteur } from '../lecture';
import { microDisponible } from '../micro';
import {
  amorceDe,
  articleCourant,
  cleArticle,
  fusionnerRiho,
  trameDe,
  nouveauSuivi,
  phrasesDe,
  procheDe,
  sourceCollee,
  suivreLecture,
  TOURS,
  type SuiviArticle,
} from '../riho';
import { sonJuste, sonSceau } from '../sons';
import { sauverFautes, sauverRiho, type Donnees, type Faute } from '../stockage';
import { cleJour } from '../temps';
import { CorrectionVue, fautesDe } from '../ui/correction';
import { Dictee } from '../ui/dictee';
import { ChampAuto } from '../ui/champ';
import { ChoixFurigana, TexteJa, useFurigana } from '../ui/furigana';
import { Sceau } from '../ui/ornements';
import { articleLu, avanceeVide, dossierDe, enrichir, prochaineEtape } from '../dossier';
import { aller } from '../route';
import { chercherTexte } from '../ui/use-dossier';
import { parler, preparerVoix, taire } from '../voix';
import { ReglageIA } from './reglage-ia';

interface Props {
  donnees: Donnees;
  setDonnees: (f: (d: Donnees | null) => Donnees | null) => void;
  onFin: () => void;
  /** L'onglet à ouvrir d'abord. */
  depart?: string;
}

type Onglet = 'lire' | 'phrases' | 'questions' | 'raconter';
const ONGLETS: { id: Onglet; ja: string; fr: string }[] = [
  { id: 'lire', ja: '読む', fr: 'Lire' },
  { id: 'phrases', ja: '言う', fr: 'Phrases' },
  { id: 'questions', ja: '問', fr: 'Questions' },
  { id: 'raconter', ja: '話す', fr: 'Raconter' },
];

const message = (e: Echec) => MESSAGE_ECHEC[e].replace(' Compare toi-même.', '').replace(' : compare toi-même.', '.');

export function ArticleRiho({ donnees, setDonnees, onFin, depart }: Props) {
  const courant = articleCourant(donnees.riho);
  const [choisir, setChoisir] = useState(!courant);
  const [onglet, setOnglet] = useState<Onglet>(ONGLETS.find((o) => o.id === depart)?.id ?? 'lire');

  /** Modifie le suivi de l'article en cours (et l'enregistre). */
  const changer = (f: (s: SuiviArticle) => SuiviArticle) =>
    setDonnees((d) => {
      if (!d) return d;
      const c = articleCourant(d.riho);
      if (!c) return d;
      const riho = d.riho.map((s) => (s.cle === c.cle ? f(s) : s));
      sauverRiho(riho);
      return { ...d, riho };
    });

  const ajouterFautes = (fs: Faute[]) =>
    fs.length &&
    setDonnees((d) => {
      if (!d) return d;
      const fautes = [...d.fautes, ...fs];
      sauverFautes(fautes);
      return { ...d, fautes };
    });

  useEffect(() => {
    if (microDisponible()) chargerLecteur().catch(() => null);
  }, []);

  if (choisir || !courant)
    return (
      <Choix
        onFin={courant ? () => setChoisir(false) : onFin}
        onChoisi={(brut) => {
          // Un article qui a son dossier écrit à la main le garde.
          const a = enrichir(brut);
          setDonnees((d) => {
            if (!d) return d;
            const deja = d.riho.find((s) => s.cle === cleArticle(a));
            const s = deja ? { ...deja, article: a, ajoute: new Date().toISOString() } : nouveauSuivi(a);
            const riho = fusionnerRiho(
              d.riho.filter((x) => x.cle !== s.cle),
              [s],
            );
            sauverRiho(riho);
            return { ...d, riho };
          });
          setOnglet('lire');
          setChoisir(false);
        }}
      />
    );

  const a = courant.article;
  return (
    <main class="page plein article-riho">
      <header class="barre">
        <button class="fermer" onClick={onFin} aria-label="Fermer">
          ✕
        </button>
        <span class="mission-titre" lang="ja">
          読 {a.titre}
        </span>
        <button class="discret" onClick={() => setChoisir(true)}>
          Changer
        </button>
      </header>

      <nav class="segments" aria-label="Étapes">
        {ONGLETS.map((o) => (
          <button key={o.id} class={onglet === o.id ? 'actif' : undefined} aria-pressed={onglet === o.id} onClick={() => setOnglet(o.id)}>
            <span lang="ja">{o.ja}</span>
            <small>{o.fr}</small>
          </button>
        ))}
      </nav>

      {onglet === 'lire' && <Lire suivi={courant} changer={changer} coller={() => setChoisir(true)} />}
      {onglet === 'phrases' && <Phrases suivi={courant} changer={changer} />}
      {onglet === 'questions' && <Questions suivi={courant} changer={changer} ajouterFautes={ajouterFautes} />}
      {onglet === 'raconter' && <Raconter suivi={courant} changer={changer} ajouterFautes={ajouterFautes} />}
    </main>
  );
}

function Choix({ onFin, onChoisi }: { onFin: () => void; onChoisi: (a: import('../ia').Article) => void }) {
  const [liste, setListe] = useState<ArticleListe[] | null>(null);
  const [lien, setLien] = useState('');
  const [attente, setAttente] = useState(false);
  const [echec, setEchec] = useState<string | null>(null);
  const [active, setActive] = useState(iaActive);
  const zone = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!active) return;
    listeArticles().then((l) => setListe(typeof l === 'string' ? [] : l));
  }, [active]);

  async function preparer(source: { url: string } | { texte: string }) {
    setAttente(true);
    setEchec(null);
    const r = await preparerArticle(source);
    setAttente(false);
    if (typeof r === 'string')
      return setEchec(
        r === 'reseau'
          ? 'url' in source
            ? 'Je n’arrive pas à lire cette page. Ouvre l’article, sélectionne tout le texte, copie-le, puis reviens ici et appuie sur « Coller l’article ».'
            : 'Keiko n’a pas réussi à préparer ce texte. Réessaie dans un instant.'
          : message(r),
      );
    onChoisi(r);
  }

  async function coller() {
    setEchec(null);
    try {
      const t = await navigator.clipboard.readText();
      const s = sourceCollee(t);
      if (s) {
        setLien(t);
        return preparer(s);
      }
      setEchec('Rien à coller : copie d’abord le texte de l’article (ou son lien).');
    } catch {
      zone.current?.focus();
      setEchec('Ton téléphone ne laisse pas Keiko lire le presse-papiers : appuie longuement dans la case ci-dessous, puis « Coller ».');
    }
  }

  return (
    <main class="page plein article-riho">
      <header class="barre">
        <button class="fermer" onClick={onFin} aria-label="Fermer">
          ✕
        </button>
        <span class="mission-titre">
          <span lang="ja">読</span> L’article de Riho
        </span>
        <span />
      </header>

      {!active ? (
        <section class="carte mission-consigne">
          <p class="surtitre">D’abord, brancher l’IA sur cet appareil</p>
          <p class="doux">C’est elle qui prépare l’article. Tape la même phrase secrète que sur ton autre appareil.</p>
          <ReglageIA synchroniser={async () => true} onBranche={() => setActive(true)} />
        </section>
      ) : attente ? (
        <section class="carte attente-article">
          <Sceau texte="読" taille={56} />
          <p>Keiko prépare l’article : texte, mots, phrases clés et questions. Une minute environ.</p>
          <span class="points">
            <i />
            <i />
            <i />
          </span>
        </section>
      ) : (
        <>
          <section class="carte mission-consigne coller-article">
            <p class="surtitre">Le plus simple</p>
            <ol class="etapes-coller">
              <li>Ouvre l’article sur meikasensei.com.</li>
              <li>Sélectionne tout le texte (ou juste l’adresse de la page) et copie.</li>
              <li>Reviens ici et appuie sur le bouton.</li>
            </ol>
            <button type="button" class="lancer" onClick={coller}>
              <small>Coller l’article</small>
            </button>
          </section>
          {echec && <p class="note">{echec}</p>}
          <form
            class="saisie bloc"
            onSubmit={(e) => {
              e.preventDefault();
              const s = sourceCollee(lien);
              if (s) preparer(s);
            }}
          >
            <p class="surtitre">Ou colle-le toi-même ici</p>
            <textarea
              ref={zone}
              class="champ zone"
              lang="ja"
              rows={5}
              value={lien}
              placeholder="Appuie longuement ici, puis « Coller » : tout le texte de l’article, ou son lien."
              onInput={(e) => setLien(e.currentTarget.value)}
            />
            <p class="doux petit">Copier toute la page marche : Keiko retire les furigana, les menus et le bas de page.</p>
            <button type="submit" class="principal plein-large" disabled={!lien.trim()}>
              Préparer l’article
            </button>
          </form>
          {liste && liste.length > 0 && (
            <section class="bloc">
              <p class="surtitre">Ou choisis dans les derniers articles</p>
              <ul class="liste-articles">
                {liste.map((l) => (
                  <li key={l.url}>
                    <button class="carte article-choix" onClick={() => preparer({ url: l.url })}>
                      <span lang="ja">{l.titre.split(/\s*[|｜]\s*/)[0]}</span>
                      <small class="doux">
                        {l.titre.split(/\s*[|｜]\s*/)[1] ?? ''} {l.date && `· ${l.date.split('-').reverse().join('/')}`}
                      </small>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </main>
  );
}

type Changer = (f: (s: SuiviArticle) => SuiviArticle) => void;

const LARGE = '(min-width: 1100px)';
function useLarge() {
  const [large, setLarge] = useState(() => matchMedia(LARGE).matches);
  useEffect(() => {
    const m = matchMedia(LARGE);
    const f = () => setLarge(m.matches);
    m.addEventListener('change', f);
    return () => m.removeEventListener('change', f);
  }, []);
  return large;
}

/** Le texte n'est pas encore là : Keiko va le chercher tout de suite, et dit ce qui coince. */
function TexteAttendu({ url, changer, coller }: { url?: string; changer: Changer; coller: () => void }) {
  const [attente, setAttente] = useState(false);
  const [echec, setEchec] = useState<string | null>(null);
  const vivant = useRef(true);
  const ia = iaActive();

  async function chercher() {
    if (!url) return;
    setAttente(true);
    setEchec(null);
    const r = await chercherTexte(url);
    if (typeof r !== 'string') changer((s) => (s.article.url === url ? { ...s, article: { ...s.article, paragraphes: r } } : s));
    if (!vivant.current) return;
    setAttente(false);
    if (typeof r === 'string') setEchec(r === 'reseau' ? 'Keiko n’a pas réussi à lire la page. Réessaie, ou colle le texte toi-même.' : message(r));
  }
  useEffect(() => {
    if (ia) chercher();
    return () => {
      vivant.current = false;
    };
  }, []);

  return (
    <section class="carte texte-attendu" aria-live="polite">
      <p>
        {attente ? (
          <>
            <b>Keiko va chercher le texte chez Riho.</b> Une minute environ, une seule fois : ensuite il s’ouvre tout de suite.
          </>
        ) : echec ? (
          <>
            <b>Le texte n’est pas arrivé.</b> {echec}
          </>
        ) : (
          <>
            <b>Le texte de l’article n’est pas encore là.</b> Il faut l’IA sur cet appareil (la phrase secrète, dans les réglages).
          </>
        )}
      </p>
      {attente && (
        <span class="points">
          <i />
          <i />
          <i />
        </span>
      )}
      {echec && (
        <button class="principal" onClick={chercher}>
          Réessayer
        </button>
      )}
      {!attente && (
        <button class="secondaire" onClick={coller}>
          {ia ? 'Coller le texte' : 'Brancher l’IA'}
        </button>
      )}
      {url && (
        <a class="secondaire lien-article" href={url} target="_blank" rel="noreferrer">
          Le lire sur meikasensei.com
        </a>
      )}
    </section>
  );
}

function Lire({ suivi, changer, coller }: { suivi: SuiviArticle; changer: Changer; coller: () => void }) {
  const a = suivi.article;
  const [lecture, setLecture] = useState<number | null>(null);
  const [entendu, setEntendu] = useState('');
  const debut = useRef(0);
  // ♪ Le lecteur : l'article phrase par phrase, avec pause, reprise, phrase précédente ou
  // suivante, vitesse, et arrêt. La pause coupe la voix et reprend au début de la phrase
  // (la vraie pause de la synthèse vocale ne marche pas sur Android).
  const phrasesTout = a.paragraphes.flatMap((p, n) => phrasesDe(p).map((texte, i) => ({ n, i, texte })));
  const [voix, setVoix] = useState<{ k: number; pause: boolean } | null>(null);
  const [vitesse, setVitesse] = useState(() => Number(localStorage.getItem('keiko.riho.vitesse')) || 0.95);
  const jeton = useRef(0);
  const vitesseRef = useRef(vitesse);
  vitesseRef.current = vitesse;

  async function jouer(depuis: number) {
    const j = ++jeton.current;
    for (let k = Math.max(0, depuis); k < phrasesTout.length; k++) {
      if (j !== jeton.current) return;
      setVoix({ k, pause: false });
      const suite = parler(phrasesTout[k].texte, 'riho', vitesseRef.current);
      if (phrasesTout[k + 1]) preparerVoix(phrasesTout[k + 1].texte, 'riho', vitesseRef.current);
      await suite;
      if (j !== jeton.current) return;
      await new Promise((ok) => setTimeout(ok, phrasesTout[k + 1]?.n === phrasesTout[k].n ? 180 : 600));
    }
    if (j === jeton.current) setVoix(null);
  }
  function couper() {
    jeton.current++;
    taire();
  }
  const pause = () => {
    couper();
    setVoix((v) => v && { ...v, pause: true });
  };
  const arreter = () => {
    couper();
    setVoix(null);
  };
  useEffect(() => couper, []);
  // La phrase lue reste à l'écran.
  useEffect(() => {
    if (voix && !voix.pause) document.querySelector('.texte-article .en-voix')?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [voix?.k]);
  const furi = useFurigana();
  const derniere = (n: number) => [...suivi.lectures].reverse().find((l) => l.paragraphe === n);
  const indexDe = (n: number, i: number) => phrasesTout.findIndex((x) => x.n === n && x.i === i);

  function commencer(n: number) {
    arreter();
    setLecture(n);
    setEntendu('');
    debut.current = 0;
  }

  useEffect(() => {
    if (lecture !== null && entendu && !debut.current) debut.current = Date.now();
  }, [entendu]);

  async function finir() {
    const n = lecture!;
    setLecture(null);
    const lire = lecteur() ?? (await chargerLecteur().catch(() => null));
    if (!lire || !entendu.trim()) return;
    const phrases = phrasesDe(a.paragraphes[n]);
    const { ratees } = suivreLecture(phrases, entendu, lire);
    const minutes = Math.max(0.05, (Date.now() - (debut.current || Date.now())) / 60000);
    const cpm = Math.round(caracteresJaponais(a.paragraphes[n]) / minutes);
    if (!ratees.length) sonJuste();
    changer((s) => ({ ...s, lectures: [...s.lectures, { le: new Date().toISOString(), paragraphe: n, cpm, ratees }] }));
  }

  // L'article d'un dossier : une fois lu, la suite est l'étape du jour.
  const dossier = dossierDe(a);
  const lu = articleLu(suivi.dossier);
  const etape = dossier && prochaineEtape(dossier, suivi.dossier);
  function jaiLu() {
    if (!lu)
      changer((s) => {
        const v = s.dossier ?? avanceeVide();
        return { ...s, dossier: { ...v, faites: { ...v.faites, lecture: new Date().toISOString() } } };
      });
    aller({ nom: 'dossier', etape: etape?.id }, true);
  }

  // Sur grand écran, le résumé et les mots restent ouverts à côté du texte.
  const large = useLarge();
  return (
    <div class="lire-grille">
      <section class="bloc">
        <ChoixFurigana />
        <div class="petites-actions">
          {!voix && a.paragraphes.length > 0 && (
            <button class="secondaire" onClick={() => jouer(0)}>
              ♪ Écouter tout l’article
            </button>
          )}
        </div>
        <details class="resume" open={large}>
          <summary>En bref, en français</summary>
          <p>{a.resume_fr}</p>
        </details>
        <details class="vocabulaire" open={large}>
          <summary>{a.vocabulaire.length} mots à connaître</summary>
          <dl>
            {a.vocabulaire.map((v) => (
              <div key={v.mot}>
                <dt lang="ja">
                  {v.mot} <small>{v.lecture}</small>
                </dt>
                <dd>{v.sens}</dd>
              </div>
            ))}
          </dl>
        </details>
      </section>

      {!a.paragraphes.length && <TexteAttendu url={a.url} changer={changer} coller={coller} />}
      {a.paragraphes.map((p, n) => {
        const l = derniere(n);
        const phrases = phrasesDe(p);
        return (
          <section key={n} class={`carte paragraphe${lecture === n ? ' en-lecture' : ''}`}>
            <p lang="ja" class={`texte-article furi-${furi}`}>
              {phrases.map((ph, i) => (
                <span
                  key={i}
                  class={
                    [
                      l?.ratees.includes(i) && 'ratee',
                      voix && phrasesTout[voix.k]?.n === n && phrasesTout[voix.k]?.i === i && 'en-voix',
                      voix && 'saute',
                    ]
                      .filter(Boolean)
                      .join(' ') || undefined
                  }
                  onClick={voix ? () => jouer(indexDe(n, i)) : undefined}
                >
                  <TexteJa texte={ph} mode={furi} />
                </span>
              ))}
            </p>
            {lecture === n && (
              <p lang="ja" class="entendu">
                {entendu || 'Lis à voix haute…'}
              </p>
            )}
            <div class="paragraphe-pied">
              {l && lecture !== n && (
                <small class="doux">
                  {l.cpm} car./min{l.ratees.length ? ` · ${l.ratees.length} phrase${l.ratees.length > 1 ? 's' : ''} à reprendre` : ' · fluide'}
                </small>
              )}
              <span class="paragraphe-boutons">
                <button type="button" class="voix" onClick={() => jouer(indexDe(n, 0))} aria-label="Écouter à partir de ce paragraphe">
                  ♪
                </button>
                {microDisponible() &&
                  (lecture === n ? (
                    <>
                      <Dictee texte={entendu} setTexte={setEntendu} auto />
                      <button class="principal" onClick={finir}>
                        Fini
                      </button>
                    </>
                  ) : (
                    <button class="secondaire" onClick={() => commencer(n)} disabled={lecture !== null}>
                      <span lang="ja">読</span> Lire à voix haute
                    </button>
                  ))}
              </span>
            </div>
          </section>
        );
      })}
      {dossier && a.paragraphes.length > 0 && (
        <button class="lancer article-lu" onClick={jaiLu}>
          <span lang="ja">{lu ? '準備' : '読んだ'}</span>
          <small>
            {lu ? '' : 'J’ai lu. '}
            {etape ? `Étape ${dossier.etapes.indexOf(etape) + 1} : ${etape.nom}` : 'Retour au dossier'}
          </small>
        </button>
      )}
      {voix && (
        <div class="lecteur-voix" role="region" aria-label="Lecture de l’article">
          <span class="lecteur-voix-pos">
            {voix.k + 1}/{phrasesTout.length}
          </span>
          <button type="button" onClick={() => jouer(voix.k - 1)} disabled={voix.k === 0} aria-label="Phrase précédente">
            ⏮
          </button>
          {voix.pause ? (
            <button type="button" class="lecteur-voix-principal" onClick={() => jouer(voix.k)} aria-label="Reprendre">
              ▶
            </button>
          ) : (
            <button type="button" class="lecteur-voix-principal" onClick={pause} aria-label="Pause">
              ❚❚
            </button>
          )}
          <button type="button" onClick={() => jouer(voix.k + 1)} disabled={voix.k + 1 >= phrasesTout.length} aria-label="Phrase suivante">
            ⏭
          </button>
          <button
            type="button"
            class="lecteur-voix-vitesse"
            onClick={() => {
              const v = vitesse >= 1.05 ? 0.7 : vitesse >= 0.9 ? 1.1 : 0.95;
              setVitesse(v);
              localStorage.setItem('keiko.riho.vitesse', String(v));
            }}
            aria-label="Vitesse"
          >
            {vitesse >= 1.05 ? 'Rapide' : vitesse >= 0.9 ? 'Normal' : 'Lent'}
          </button>
          <button type="button" onClick={arreter} aria-label="Arrêter">
            ■
          </button>
        </div>
      )}
    </div>
  );
}

function Phrases({ suivi, changer }: { suivi: SuiviArticle; changer: Changer }) {
  const a = suivi.article;
  const jour = cleJour(new Date());
  return (
    <>
      <p class="doux intro-onglet">Dis chaque phrase en japonais, au clavier ou au micro, puis compare.</p>
      {a.phrases_cles.map((p, i) => (
        <PhraseCle
          key={i}
          p={p}
          faite={suivi.phrases.includes(`${i}|${jour}`)}
          reussie={() => changer((s) => ({ ...s, phrases: [...new Set([...s.phrases, `${i}|${jour}`])] }))}
        />
      ))}
      {a.structures.length > 0 && (
        <section class="bloc">
          <p class="surtitre">Structures de l’article</p>
          <ul class="structures-article">
            {a.structures.map((s) => (
              <li key={s.forme}>
                <strong lang="ja">{s.forme}</strong> <span class="doux">{s.sens}</span>
                <p lang="ja">{s.exemple}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

function PhraseCle({ p, faite, reussie }: { p: { ja: string; fr: string; note: string }; faite: boolean; reussie: () => void }) {
  const [saisie, setSaisie] = useState('');
  const [verdict, setVerdict] = useState<'juste' | 'faux' | 'vu' | null>(faite ? 'juste' : null);

  async function verifier() {
    const lire = lecteur() ?? (await chargerLecteur().catch(() => null));
    const juste = !!lire && procheDe(p.ja, saisie, lire);
    setVerdict(juste ? 'juste' : 'faux');
    if (juste) {
      sonJuste();
      reussie();
    }
    parler(p.ja, 'riho');
  }

  return (
    <section class={`carte phrase-cle${verdict === 'juste' ? ' juste' : ''}`}>
      <p class="phrase-fr">{p.fr}</p>
      {verdict ? (
        <>
          {saisie && verdict !== 'juste' && (
            <p lang="ja" class="faute-donne">
              {saisie}
            </p>
          )}
          <p lang="ja" class="phrase-ja">
            {p.ja}
            <button type="button" class="voix" onClick={() => parler(p.ja, 'riho')} aria-label="Écouter">
              ♪
            </button>
          </p>
          <p class="doux">{p.note}</p>
          {verdict !== 'juste' && (
            <button
              class="discret"
              onClick={() => {
                setSaisie('');
                setVerdict(null);
              }}
            >
              Réessayer
            </button>
          )}
        </>
      ) : (
        <form
          class="saisie"
          onSubmit={(e) => {
            e.preventDefault();
            if (saisie.trim()) verifier();
          }}
        >
          <div class="ligne-saisie">
            <ChampAuto
              lang="ja"
              value={saisie}
              placeholder="En japonais"
              autocomplete="off"
              spellcheck={false}
              onInput={(e) => setSaisie(e.currentTarget.value)}
            />
            <Dictee texte={saisie} setTexte={setSaisie} />
          </div>
          <div class="petites-actions">
            <button type="submit" class="principal" disabled={!saisie.trim()}>
              Comparer
            </button>
            <button type="button" class="discret" onClick={() => setVerdict('vu')}>
              Voir
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

type Question = Article['questions'][number];

/** Les articles préparés avant le 8/12 n'ont pas de béquilles : on peut les redemander. */
function AjouterBequilles({ suivi, changer }: { suivi: SuiviArticle; changer: Changer }) {
  const [attente, setAttente] = useState(false);
  const [echec, setEchec] = useState<string | null>(null);
  const a = suivi.article;
  if (a.trame && a.questions.some((q) => q.exemple)) return null;
  return (
    <div class="ajouter-bequilles">
      <p class="doux petit">
        <span lang="ja">杖</span> Cet article a été préparé avant les béquilles complètes (début de réponse, mots, exemple, fil du récit).
      </p>
      {echec && <p class="note">{echec}</p>}
      <button
        class="secondaire"
        disabled={attente || !iaActive()}
        onClick={async () => {
          setAttente(true);
          setEchec(null);
          const r = await preparerArticle(a.url ? { url: a.url } : { texte: a.paragraphes.join('\n\n') });
          setAttente(false);
          if (typeof r === 'string') return setEchec(message(r));
          changer((s) => ({ ...s, article: { ...s.article, questions: r.questions, trame: r.trame } }));
        }}
      >
        {attente ? 'Keiko prépare (une minute)…' : 'Ajouter les béquilles'}
      </button>
    </div>
  );
}

function Questions({ suivi, changer, ajouterFautes }: { suivi: SuiviArticle; changer: Changer; ajouterFautes: (f: Faute[]) => void }) {
  const a = suivi.article;
  const [ouverte, setOuverte] = useState<number | null>(null);
  return (
    <>
      <p class="doux intro-onglet">
        Ce que Riho pourrait te demander. Réponds comme en cours (au micro ou au clavier), l’IA corrige. Si tu bloques, prends une béquille.
      </p>
      <AjouterBequilles suivi={suivi} changer={changer} />
      {a.questions.map((q, i) => (
        <section key={i} class={`carte question-riho${ouverte === i ? ' ouverte' : ''}`}>
          <button class="question-tete" onClick={() => setOuverte(ouverte === i ? null : i)} aria-expanded={ouverte === i}>
            <span class="question-num">{i + 1}</span>
            <span class="question-textes">
              <span lang="ja">{q.ja}</span>
              <small class="doux">{q.fr}</small>
            </span>
          </button>
          {ouverte === i && <Reponse key={i} q={q} article={a} ajouterFautes={ajouterFautes} />}
        </section>
      ))}
    </>
  );
}

/** Les béquilles d'une question, de la plus légère à la plus forte : début, mots, exemple. */
function Bequilles({ q, article, inserer }: { q: Question; article: Article; inserer: (s: string) => void }) {
  const [n, setN] = useState(0);
  const amorce = q.amorce || amorceDe(q.ja);
  const mots = q.mots?.length
    ? q.mots
    : [
        ...article.structures.slice(0, 2).map((s) => `${s.forme} : ${s.sens}`),
        ...article.vocabulaire.slice(0, 3).map((v) => `${v.mot}（${v.lecture}）: ${v.sens}`),
      ];
  // Une béquille sans contenu n'est jamais proposée (pas de liste de mots vide).
  const etapes = [
    { cle: 'amorce', ja: '始め方', fr: 'Pour commencer' },
    ...(mots.length ? [{ cle: 'mots', ja: '言葉', fr: 'Des mots' }] : []),
    ...(q.exemple ? [{ cle: 'exemple', ja: '例', fr: 'Un exemple' }] : []),
  ];
  const ouvert = (cle: string) => {
    const i = etapes.findIndex((e) => e.cle === cle);
    return i >= 0 && i < n;
  };
  return (
    <div class="bequilles-riho">
      <div class="bequilles-tete">
        <span class="bequilles-ja" lang="ja">
          杖
        </span>
        <span class="bequilles-jauge" aria-hidden="true">
          {etapes.map((_, k) => (
            <i key={k} class={k < n ? 'pris' : ''} />
          ))}
        </span>
        {n < etapes.length && (
          <button type="button" class="bequille-suivante" onClick={() => setN(n + 1)}>
            <span lang="ja">{etapes[n].ja}</span> {etapes[n].fr}
          </button>
        )}
      </div>
      {ouvert('amorce') && (
        <div class="bequille amorce">
          <p lang="ja">{amorce}</p>
          <button type="button" class="discret" onClick={() => inserer(amorce.split('～')[0])}>
            Partir de là
          </button>
        </div>
      )}
      {ouvert('mots') && (
        <ul class="bequille mots-utiles">
          {mots.map((m) => {
            const ja = m.split(/[（(:：]/)[0].trim();
            const lu = m.match(/[（(](.+?)[）)]/)?.[1];
            const sens = m.split(/[:：]/).slice(1).join(':').trim();
            return (
              <li key={m}>
                <button type="button" onClick={() => inserer(ja)} title="Ajouter à ta réponse">
                  <span lang="ja">
                    {ja} {lu && <small lang="ja">{lu}</small>}
                  </span>
                  {sens && <small>{sens}</small>}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {ouvert('exemple') && q.exemple && (
        <div class="bequille exemple-riho">
          <p lang="ja">
            {q.exemple}
            <button type="button" class="voix" onClick={() => parler(q.exemple!, 'riho')} aria-label="Écouter l’exemple">
              ♪
            </button>
          </p>
          <small class="doux">{q.exemple_fr}</small>
          <p class="doux petit">Redis-le à ta façon : change un détail, mets ta vie dedans.</p>
        </div>
      )}
    </div>
  );
}

function Reponse({ q, article, ajouterFautes }: { q: Question; article: Article; ajouterFautes: (f: Faute[]) => void }) {
  const [texte, setTexte] = useState('');
  const [attente, setAttente] = useState(false);
  const [echec, setEchec] = useState<Echec | null>(null);
  const [r, setR] = useState<CorrectionJournal | null>(null);

  useEffect(() => {
    parler(q.ja, 'riho');
  }, []);

  async function envoyer() {
    setAttente(true);
    setEchec(null);
    const c = await corrigerJournal(
      texte.trim(),
      `Au cours de conversation, la professeure lui demande, à propos de l'article « ${article.titre} » : ${q.ja}`,
    );
    setAttente(false);
    if (typeof c === 'string') return setEchec(c);
    setR(c);
    ajouterFautes(fautesDe(c, 'riho'));
  }

  if (r) return <CorrectionVue r={r} />;
  return (
    <form
      class="saisie"
      onSubmit={(e) => {
        e.preventDefault();
        if (texte.trim() && !attente) envoyer();
      }}
    >
      <p class="petites-actions reecouter">
        <button type="button" class="voix" onClick={() => parler(q.ja, 'riho')} aria-label="Réécouter la question">
          ♪
        </button>
        <small class="doux">Réécouter</small>
      </p>
      <Bequilles q={q} article={article} inserer={(s) => setTexte((x) => (x ? `${x}${s}` : s))} />
      <div class="ligne-saisie haute">
        <ChampAuto
          lang="ja"
          class="champ zone courte"
          multiligne
          lignesMin={3}
          value={texte}
          placeholder="Ta réponse"
          spellcheck={false}
          onInput={(e) => setTexte(e.currentTarget.value)}
        />
        <Dictee texte={texte} setTexte={setTexte} />
      </div>
      {attente && (
        <p class="doux attente-ia">
          Keiko relit{' '}
          <span class="points">
            <i />
            <i />
            <i />
          </span>
        </p>
      )}
      {echec && <p class="note">{message(echec)}</p>}
      <button type="submit" class="principal plein-large" disabled={!texte.trim() || attente || !iaActive()}>
        Faire corriger
      </button>
    </form>
  );
}

const LIENS = ['まず', 'それから', 'そして', 'でも', 'つまり', '最後に'];

/** Le fil du récit : complet au premier tour, les mots seuls au deuxième, rien au troisième. */
function Trame({ article, tour }: { article: Article; tour: number }) {
  const trame = article.trame?.length ? article.trame : trameDe(article);
  if (tour >= 2)
    return (
      <p class="trame-tombee">
        <span lang="ja">杖</span> Plus de béquille : tu l’as raconté deux fois, il est à toi.
      </p>
    );
  return (
    <div class={`trame${tour === 1 ? ' allegee' : ''}`}>
      <p class="trame-titre">
        <span lang="ja">筋</span> {tour === 0 ? 'Le fil de l’article' : 'Plus que les mots-clés'}
      </p>
      <ol>
        {trame.map((e, k) => (
          <li key={k} style={{ '--k': k }}>
            {tour === 0 && (
              <span class="trame-idee">
                <span lang="ja">{e.ja}</span>
                {e.fr && <small>{e.fr}</small>}
              </span>
            )}
            <span class="trame-mots" lang="ja">
              {e.mots.map((m) => (
                <i key={m}>{m}</i>
              ))}
            </span>
          </li>
        ))}
      </ol>
      <p class="trame-liens" lang="ja">
        {LIENS.map((l) => (
          <i key={l}>{l}</i>
        ))}
      </p>
    </div>
  );
}

/** Les cadres d'un récit : on en touche un pendant le tour, son début s'écrit, on finit la phrase. */
const GABARITS: [string, string][] = [
  ['この記事は〜について書いてあります。', 'Cet article parle de…'],
  ['まず、〜。', 'D’abord, …'],
  ['筆者によると、〜そうです。', 'D’après l’auteur, il paraît que…'],
  ['例えば、〜。', 'Par exemple, …'],
  ['でも、〜。', 'Mais …'],
  ['つまり、〜ということです。', 'Bref, …'],
  ['私は〜と思いました。', 'Moi, j’ai trouvé que…'],
];

function Gabarits({ tour, inserer }: { tour: number; inserer: ((t: string) => void) | null }) {
  if (tour >= 2) return null;
  return (
    <div class="gabarits">
      <p class="trame-titre">
        <span lang="ja">型</span> {inserer ? 'Touche un début de phrase, puis finis-la' : 'Les débuts de phrase (touche pour écouter)'}
      </p>
      <p class="gabarits-liste">
        {GABARITS.map(([ja, fr]) => (
          <button
            type="button"
            key={ja}
            class="gabarit"
            onClick={() => (inserer ? inserer(ja.split('〜')[0]) : parler(ja.replace('〜', ''), 'riho'))}
          >
            <span lang="ja">{ja}</span>
            {tour === 0 && <small>{fr}</small>}
          </button>
        ))}
      </p>
    </div>
  );
}

/** Au premier tour : les phrases clés de l'article, à réutiliser telles quelles. */
function PhrasesAReutiliser({ article }: { article: Article }) {
  if (!article.phrases_cles?.length) return null;
  return (
    <details class="a-reutiliser">
      <summary>
        <span lang="ja">借</span> Phrases de l’article à réutiliser
      </summary>
      <ul>
        {article.phrases_cles.slice(0, 6).map((p) => (
          <li key={p.ja}>
            <button type="button" class="voix" onClick={() => parler(p.ja, 'riho')} aria-label="Écouter">
              ♪
            </button>
            <span lang="ja">{p.ja}</span>
            <small>{p.fr}</small>
          </li>
        ))}
      </ul>
    </details>
  );
}

function Raconter({ suivi, changer, ajouterFautes }: { suivi: SuiviArticle; changer: Changer; ajouterFautes: (f: Faute[]) => void }) {
  const a = suivi.article;
  const [tour, setTour] = useState(0);
  const [phase, setPhase] = useState<'pret' | 'parle' | 'fini'>('pret');
  const [reste, setReste] = useState(TOURS[0]);
  const [texte, setTexte] = useState('');
  const [textes, setTextes] = useState<string[]>([]);
  const [attente, setAttente] = useState(false);
  const [echec, setEchec] = useState<Echec | null>(null);
  const [r, setR] = useState<CorrectionJournal | null>(null);
  const texteRef = useRef(texte);
  texteRef.current = texte;

  useEffect(() => {
    if (phase !== 'parle') return;
    const fin = Date.now() + reste * 1000;
    const id = setInterval(() => {
      const s = Math.max(0, Math.round((fin - Date.now()) / 1000));
      setReste(s);
      if (s === 0) {
        clearInterval(id);
        terminerTour();
      }
    }, 250);
    return () => clearInterval(id);
  }, [phase, tour]);

  const textesRef = useRef(textes);
  textesRef.current = textes;

  function terminerTour() {
    const nouveaux = [...textesRef.current, texteRef.current.trim()];
    textesRef.current = nouveaux;
    setTextes(nouveaux);
    setTexte('');
    if (nouveaux.length === TOURS.length) {
      setPhase('fini');
      sonSceau();
      changer((s) => ({ ...s, recits: [...s.recits, { le: new Date().toISOString(), caracteres: nouveaux.map(caracteresJaponais) }] }));
    } else {
      setPhase('pret');
      setTour(nouveaux.length);
      setReste(TOURS[nouveaux.length]);
    }
  }

  async function corriger() {
    setAttente(true);
    setEchec(null);
    const c = await corrigerJournal(
      textes[textes.length - 1],
      `Il raconte de mémoire, à l'oral et en une minute, l'article « ${a.titre} ». Résumé de l'article : ${a.resume_fr}`,
    );
    setAttente(false);
    if (typeof c === 'string') return setEchec(c);
    setR(c);
    ajouterFautes(fautesDe(c, 'riho'));
  }

  const precedent = suivi.recits[suivi.recits.length - (phase === 'fini' ? 2 : 1)];
  const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  if (phase === 'fini')
    return (
      <section class="carte recit-fini">
        <p class="surtitre">4/3/2 terminé</p>
        <ol class="tours-resultat">
          {textes.map((t, i) => (
            <li key={i}>
              <span>{mmss(TOURS[i])}</span>
              <strong>{caracteresJaponais(t)}</strong> caractères
            </li>
          ))}
        </ol>
        {precedent && <p class="doux">La dernière fois : {precedent.caracteres.join(' · ')}.</p>}
        {r ? (
          <CorrectionVue r={r} />
        ) : (
          <>
            {echec && <p class="note">{message(echec)}</p>}
            <button class="principal plein-large" onClick={corriger} disabled={attente || !iaActive() || !textes[textes.length - 1]}>
              {attente ? 'Keiko relit…' : 'Faire corriger le dernier récit'}
            </button>
          </>
        )}
        <button
          class="discret"
          onClick={() => {
            setTextes([]);
            setTour(0);
            setReste(TOURS[0]);
            setR(null);
            setPhase('pret');
          }}
        >
          Recommencer
        </button>
      </section>
    );

  return (
    <section class="carte recit">
      <p class="surtitre">
        Tour {tour + 1} sur 3 · {mmss(TOURS[tour])}
      </p>
      <p class="doux">
        Raconte l’article de mémoire, comme à Riho. Trois fois, de plus en plus vite : 2 min, 1 min 30, 1 min. Les béquilles tombent à chaque tour ;
        on corrige seulement à la fin.
      </p>
      <AjouterBequilles suivi={suivi} changer={changer} />
      <Trame article={a} tour={tour} />
      {phase !== 'parle' && <Gabarits tour={tour} inserer={null} />}
      {tour === 0 && <PhrasesAReutiliser article={a} />}
      <p class={`minuteur${phase === 'parle' && reste <= 10 ? ' presque' : ''}`} aria-live="polite">
        {mmss(reste)}
      </p>
      {phase === 'parle' ? (
        <>
          <div class="ligne-saisie haute">
            <ChampAuto
              lang="ja"
              class="champ zone"
              multiligne
              lignesMin={5}
              value={texte}
              spellcheck={false}
              onInput={(e) => setTexte(e.currentTarget.value)}
            />
            <Dictee texte={texte} setTexte={setTexte} auto />
          </div>
          <Gabarits tour={tour} inserer={(t) => setTexte((v) => (v && !/[。、\s]$/.test(v) ? v + '。' : v) + t)} />
          <button class="secondaire large" onClick={terminerTour}>
            J’ai fini ce tour
          </button>
        </>
      ) : (
        <button class="principal plein-large" onClick={() => setPhase('parle')}>
          {tour === 0 ? 'Commencer' : `Tour ${tour + 1}`}
        </button>
      )}
    </section>
  );
}
