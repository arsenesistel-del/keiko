// 会話 : une conversation à mission. L'IA joue l'employé (ou le passant), corrige chaque phrase,
// et dit quand la mission est accomplie. Les corrections vont au carnet de fautes.

import { useEffect, useRef, useState } from 'preact/hooks';
import { converser, iaActive, MESSAGE_ECHEC, type Echec, type Message, type Replique } from '../ia';
import { situationDe } from '../japon/kit';
import { kataParId } from '../kata/catalogue';
import { clePlacer } from '../kata/moteur';
import { cleJour } from '../temps';
import { Dictee } from '../ui/dictee';
import { dire, sonSceau } from '../sons';
import { sauverCarte, sauverFautes, type Donnees, type Faute } from '../stockage';
import { Sceau } from '../ui/ornements';

interface Tour {
  /** Ce que l'apprenant a dit (absent au premier tour). */
  dit?: string;
  replique: Replique;
}

interface Props {
  /** Situation du kit Japon, ou kata à placer (palier 5). */
  id: string;
  placer?: boolean;
  setDonnees: (f: (d: Donnees | null) => Donnees | null) => void;
  onFin: () => void;
}

const AMI = 'ami japonais de ton âge, rencontré dans un café de Tokyo, curieux et bavard, qui parle à la forme neutre';

export function Mission({ id, placer, setDonnees, onFin }: Props) {
  const k = placer ? kataParId.get(id) : undefined;
  const situation = placer ? undefined : situationDe(`kit-${id}`);
  const s = k
    ? {
        role: AMI,
        fr: `Placer ${k.ja}`,
        missions: [`Place ${k.ja} deux fois dans la conversation, naturellement. Parle de ce que tu veux : ta semaine, tes projets, le Japon.`],
      }
    : situation;
  const [mission] = useState(() => (s ? s.missions[Math.floor(Math.random() * s.missions.length)] : ''));
  const [tours, setTours] = useState<Tour[]>([]);
  const [saisie, setSaisie] = useState('');
  const [attente, setAttente] = useState(false);
  const [echec, setEchec] = useState<Echec | null>(null);
  const [traductions, setTraductions] = useState(false);
  const champ = useRef<HTMLInputElement>(null);
  const bas = useRef<HTMLDivElement>(null);
  const placees = tours.filter((t) => t.replique.structure_placee).length;
  const finie = k ? placees >= 2 : tours.some((t) => t.replique.mission_finie);

  const historique = (ts: Tour[]): Message[] =>
    ts.flatMap((t) => [...(t.dit ? [{ role: 'user' as const, content: t.dit }] : []), { role: 'assistant' as const, content: t.replique.reponse }]);

  async function tour(dit?: string) {
    if (!s) return;
    setAttente(true);
    setEchec(null);
    const messages = [...historique(tours), ...(dit ? [{ role: 'user' as const, content: dit }] : [])];
    const r = await converser(s.role, mission, messages, k ? { ja: k.ja, sens: k.sens } : undefined);
    setAttente(false);
    if (typeof r === 'string') return setEchec(r);
    setTours((ts) => [...ts, { dit, replique: r }]);
    setSaisie('');
    dire(r.reponse);
    if (dit && r.correction && r.correction !== dit) {
      const f: Faute = { ex: k ? `placer:${id}` : `mission:${id}`, le: new Date().toISOString(), donne: dit, correction: r.correction, explication: r.remarque || undefined };
      setDonnees((d) => {
        if (!d) return d;
        const fautes = [...d.fautes, f];
        sauverFautes(fautes);
        return { ...d, fautes };
      });
    }
    const fin = k ? placees + (r.structure_placee ? 1 : 0) >= 2 : r.mission_finie;
    if (fin) setTimeout(sonSceau, 300);
    if (fin && k) {
      // Palier 5 : un jour de plus où la structure a été placée.
      const cle = clePlacer(k.id);
      const jour = cleJour(new Date());
      setDonnees((d) => {
        if (!d) return d;
        const avant = d.cartes[cle];
        const nets = [...new Set([...(avant?.nets ?? []), jour])];
        const e = { fsrs: { ...(avant?.fsrs ?? {}), last_review: new Date().toISOString(), reps: (avant?.fsrs?.reps ?? 0) + 1 } as any, nets };
        sauverCarte(cle, e);
        return { ...d, cartes: { ...d.cartes, [cle]: e } };
      });
    }
  }

  useEffect(() => {
    if (iaActive() && s) tour();
  }, []);
  useEffect(() => {
    bas.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    if (!attente) champ.current?.focus();
  }, [tours.length, attente]);

  if (!s) return null;

  return (
    <main class="page plein mission">
      <header class="barre">
        <button class="fermer" onClick={onFin} aria-label="Arrêter">
          ✕
        </button>
        <span class="mission-titre">
          <span lang="ja">{k ? '使' : '会話'}</span> {s.fr}
          {k && <span class="compte"> · {Math.min(placees, 2)} / 2</span>}
        </span>
        <button class={`bascule-traduction${traductions ? ' actif' : ''}`} onClick={() => setTraductions(!traductions)} aria-pressed={traductions}>
          FR
        </button>
      </header>

      <section class="carte mission-consigne">
        <p class="surtitre">Ta mission</p>
        <p>{mission}</p>
        <p class="doux">{k ? `En face de toi : un ${AMI}.` : `En face de toi : ${s.role}. Réponds en japonais, comme sur place.`}</p>
      </section>

      {!iaActive() && <p class="note">La conversation a besoin de l’IA : branche-la dans 記 Carnet, partie « L’IA et la synchro ».</p>}

      <div class="fil">
        {tours.map((t, k) => (
          <div key={k} class="echange">
            {t.dit && (
              <div class={`bulle moi${t.replique.structure_placee ? ' placee' : ''}`}>
                <p lang="ja">
                  {t.dit}
                  {t.replique.structure_placee && <span class="marque-placee"> 使</span>}
                </p>
                {t.replique.correction && t.replique.correction !== t.dit && (
                  <div class="correction-bulle">
                    <p lang="ja">{t.replique.correction}</p>
                    {t.replique.remarque && <p class="doux">{t.replique.remarque}</p>}
                  </div>
                )}
              </div>
            )}
            <div class="bulle eux">
              <p lang="ja">
                {t.replique.reponse}
                <button type="button" class="voix" onClick={() => dire(t.replique.reponse)} aria-label="Réécouter">
                  ♪
                </button>
              </p>
              {traductions && <p class="doux">{t.replique.traduction}</p>}
            </div>
          </div>
        ))}
        {attente && <p class="bulle eux attente-ia" aria-label="Réponse en cours"><span class="points"><i /><i /><i /></span></p>}
        {echec && <p class="note">{MESSAGE_ECHEC[echec].replace(' Compare toi-même.', '')}</p>}
        {finie && (
          <div class="mission-finie">
            <Sceau texte="達" taille={64} pose />
            <p>{k ? `${k.ja} placé deux fois.` : 'Mission accomplie.'}</p>
          </div>
        )}
        <div ref={bas} />
      </div>

      {finie ? (
        <div class="actions bas">
          <button class="principal plein-large" onClick={onFin}>
            Terminer
          </button>
        </div>
      ) : (
        <form
          class="saisie"
          onSubmit={(e) => {
            e.preventDefault();
            if (saisie.trim() && !attente) tour(saisie.trim());
          }}
        >
          <div class="ligne-saisie">
            <input
              ref={champ}
              lang="ja"
              class="champ"
              value={saisie}
              placeholder="Ta réplique"
              autocomplete="off"
              spellcheck={false}
              disabled={!iaActive()}
              onInput={(e) => setSaisie(e.currentTarget.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.isComposing || e.keyCode === 229)) e.preventDefault();
              }}
            />
            <Dictee texte={saisie} setTexte={setSaisie} />
          </div>
          <button type="submit" class="principal plein-large" disabled={!saisie.trim() || attente}>
            Dire
          </button>
        </form>
      )}
    </main>
  );
}
