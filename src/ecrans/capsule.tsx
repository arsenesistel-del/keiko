// 声 Enregistrer la capsule du mois : une question, une minute, on garde ou on recommence.
import { useEffect, useRef, useState } from 'preact/hooks';
import { DUREE, DUREE_MIN, enregistrerVoix, garderCapsule, jeterCapsule, lireCapsules, QUESTION, type Capsule, type Prise } from '../capsule';
import { signaler } from '../familier/familier';
import { micro } from '../micro';
import { retour } from '../route';
import { dire } from '../sons';
import { LecteurCapsule } from '../ui/lecteur-capsule';

const R = 88;
const TOUR = 2 * Math.PI * R;

export function CapsuleEcran() {
  const [gardees, setGardees] = useState<Capsule[]>([]);
  const [prise, setPrise] = useState<Prise | null>(null);
  const [passe, setPasse] = useState(0);
  const [essai, setEssai] = useState<Capsule | null>(null);
  const [erreur, setErreur] = useState('');
  const [attente, setAttente] = useState(false);
  const halo = useRef<HTMLSpanElement>(null);
  const encours = useRef<Prise | null>(null);
  const parti = useRef(false);

  useEffect(() => {
    lireCapsules().then(setGardees, () => setErreur('Les capsules ne s’ouvrent pas sur ce navigateur.'));
    return () => {
      parti.current = true;
      encours.current?.annuler();
    };
  }, []);

  useEffect(() => {
    if (!prise) return;
    const t0 = performance.now();
    const id = setInterval(() => {
      const t = (performance.now() - t0) / 1000;
      setPasse(t);
      halo.current?.style.setProperty('--volume', String(prise.volume()));
      if (t >= DUREE) finir();
    }, 80);
    return () => clearInterval(id);
  }, [prise]);

  async function commencer() {
    setErreur('');
    setEssai(null);
    setAttente(true);
    micro.arreter();
    try {
      const p = await enregistrerVoix();
      if (parti.current) return p.annuler();
      encours.current = p;
      setPasse(0);
      setPrise(p);
    } catch {
      setErreur('Le micro n’est pas accessible. Autorise-le dans les réglages du navigateur, puis réessaie.');
    }
    setAttente(false);
  }
  async function finir() {
    const p = encours.current;
    if (!p) return;
    encours.current = null;
    setPrise(null);
    const r = await p.finir();
    if (parti.current) return;
    if (r.duree < DUREE_MIN) return setErreur(`C’est trop court pour comparer plus tard : vise au moins ${DUREE_MIN} secondes.`);
    const le = new Date().toISOString();
    setEssai({ ...r, id: le, le });
  }
  async function garder() {
    if (!essai) return;
    try {
      await garderCapsule(essai);
      setGardees([...gardees, essai]);
      setEssai(null);
      signaler('anneau');
    } catch {
      setErreur('Elle n’a pas pu être gardée : il manque peut-être de la place sur l’appareil.');
    }
  }

  const faite = gardees.length > 0 && !essai && !prise;
  return (
    <main class="page plein capsule-page">
      <header class="barre-rang">
        <button class="fermer" onClick={() => retour({ nom: 'voie' })} aria-label="Retour">
          ✕
        </button>
        <p class="surtitre">
          <span lang="ja">声</span> Ta capsule de voix
        </p>
      </header>

      <section class="capsule-question">
        <h1 lang="ja">{QUESTION.ja}</h1>
        <p>{QUESTION.fr}</p>
        {!prise && (
          <button class="lien-voie" onClick={() => dire(QUESTION.ja)}>
            ♪ L’écouter
          </button>
        )}
      </section>

      {essai ? (
        <section class="carte capsule-essai">
          <LecteurCapsule c={essai} />
          <button class="lancer" onClick={garder}>
            <span lang="ja">残す</span>
            <small>Garder cette voix</small>
          </button>
          <button class="lien-voie" onClick={commencer}>
            Recommencer
          </button>
        </section>
      ) : (
        <section class="capsule-prise">
          <button class={`capsule-rond${prise ? ' prend' : ''}`} disabled={attente} onClick={prise ? finir : commencer} aria-label={prise ? 'Terminer' : 'Commencer à parler'}>
            <span class="capsule-halo" ref={halo} aria-hidden="true" />
            <svg viewBox="0 0 200 200" aria-hidden="true">
              <circle cx="100" cy="100" r={R} class="capsule-piste" />
              <circle cx="100" cy="100" r={R} class="capsule-trait" stroke-dasharray={`${Math.min(1, passe / DUREE) * TOUR * (prise ? 1 : 0)} ${TOUR}`} transform="rotate(-90 100 100)" />
            </svg>
            <span class="capsule-centre">
              {prise ? <b>{Math.max(0, Math.ceil(DUREE - passe))}</b> : <span lang="ja">声</span>}
              <small>{prise ? 'touche pour finir' : attente ? 'un instant…' : faite ? 'en refaire une' : 'commencer'}</small>
            </span>
          </button>
          <p class="doux">
            {prise
              ? 'Continue, même avec des mots simples. Personne ne corrige.'
              : 'Une minute, une fois par mois, toujours la même question. Rien n’est corrigé. Dans quelques mois, tu réécouteras la première.'}
          </p>
        </section>
      )}
      {erreur && (
        <p class="capsule-erreur" role="alert">
          {erreur}
        </p>
      )}

      {gardees.length > 0 && !prise && (
        <section class="carte capsules">
          <h2 class="section-titre">Tes voix</h2>
          {gardees.map((c, i) => (
            <LecteurCapsule key={c.id} c={c} premiere={i === 0} onJeter={() => jeterCapsule(c.id).then(() => setGardees((g) => g.filter((x) => x.id !== c.id)))} />
          ))}
          <p class="doux petit">Gardées sur cet appareil seulement.</p>
        </section>
      )}
    </main>
  );
}
