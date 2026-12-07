// 会話 : une conversation à mission. L'IA joue l'employé (ou le passant), corrige chaque phrase,
// et dit quand la mission est accomplie. Les corrections vont au carnet de fautes.

import { useEffect, useRef, useState } from 'preact/hooks';
import { converser, iaActive, MESSAGE_ECHEC, type Echec, type Message, type Replique } from '../ia';
import { situationDe } from '../japon/kit';
import { dire, sonSceau } from '../sons';
import { sauverFautes, type Donnees, type Faute } from '../stockage';
import { Sceau } from '../ui/ornements';

interface Tour {
  /** Ce que l'apprenant a dit (absent au premier tour). */
  dit?: string;
  replique: Replique;
}

interface Props {
  id: string;
  setDonnees: (f: (d: Donnees | null) => Donnees | null) => void;
  onFin: () => void;
}

export function Mission({ id, setDonnees, onFin }: Props) {
  const s = situationDe(`kit-${id}`);
  const [mission] = useState(() => (s ? s.missions[Math.floor(Math.random() * s.missions.length)] : ''));
  const [tours, setTours] = useState<Tour[]>([]);
  const [saisie, setSaisie] = useState('');
  const [attente, setAttente] = useState(false);
  const [echec, setEchec] = useState<Echec | null>(null);
  const [traductions, setTraductions] = useState(false);
  const champ = useRef<HTMLInputElement>(null);
  const bas = useRef<HTMLDivElement>(null);
  const finie = tours.some((t) => t.replique.mission_finie);

  const historique = (ts: Tour[]): Message[] =>
    ts.flatMap((t) => [...(t.dit ? [{ role: 'user' as const, content: t.dit }] : []), { role: 'assistant' as const, content: t.replique.reponse }]);

  async function tour(dit?: string) {
    if (!s) return;
    setAttente(true);
    setEchec(null);
    const messages = [...historique(tours), ...(dit ? [{ role: 'user' as const, content: dit }] : [])];
    const r = await converser(s.role, mission, messages);
    setAttente(false);
    if (typeof r === 'string') return setEchec(r);
    setTours((ts) => [...ts, { dit, replique: r }]);
    setSaisie('');
    dire(r.reponse);
    if (dit && r.correction && r.correction !== dit) {
      const f: Faute = { ex: `mission:${id}`, le: new Date().toISOString(), donne: dit, correction: r.correction, explication: r.remarque || undefined };
      setDonnees((d) => {
        if (!d) return d;
        const fautes = [...d.fautes, f];
        sauverFautes(fautes);
        return { ...d, fautes };
      });
    }
    if (r.mission_finie) setTimeout(sonSceau, 300);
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
          <span lang="ja">会話</span> {s.fr}
        </span>
        <button class={`bascule-traduction${traductions ? ' actif' : ''}`} onClick={() => setTraductions(!traductions)} aria-pressed={traductions}>
          FR
        </button>
      </header>

      <section class="carte mission-consigne">
        <p class="surtitre">Ta mission</p>
        <p>{mission}</p>
        <p class="doux">En face de toi : {s.role}. Réponds en japonais, comme sur place.</p>
      </section>

      {!iaActive() && <p class="note">La conversation a besoin de l’IA : branche-la dans 記 Carnet, partie « L’IA et la synchro ».</p>}

      <div class="fil">
        {tours.map((t, k) => (
          <div key={k} class="echange">
            {t.dit && (
              <div class="bulle moi">
                <p lang="ja">{t.dit}</p>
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
        {attente && <p class="doux attente-ia">…</p>}
        {echec && <p class="note">{MESSAGE_ECHEC[echec].replace(' Compare toi-même.', '')}</p>}
        {finie && (
          <div class="mission-finie">
            <Sceau texte="達" taille={64} pose />
            <p>Mission accomplie.</p>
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
          <button type="submit" class="principal plein-large" disabled={!saisie.trim() || attente}>
            Dire
          </button>
        </form>
      )}
    </main>
  );
}
