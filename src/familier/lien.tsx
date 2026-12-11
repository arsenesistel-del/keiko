// 絆 et 芸, dans le 狐の間 : le lien qui grandit (et ne redescend jamais), et les tours qu'on
// lui demande en japonais. On parle (ou on tape), il comprend et obéit, ou il penche la tête et
// montre ce qu'il a entendu : un petit miroir de la prononciation, sans note ni sanction.

import { useEffect, useMemo, useState } from 'preact/hooks';
import { micro, microDisponible } from '../micro';
import { dire } from '../sons';
import type { Donnees } from '../stockage';
import { choix } from './garde-robe';
import { kizuna, noterMoment, NIVEAUX } from './kizuna';
import { comprendre, TOURS, type Tour } from './tours';
import { demanderTour } from './vitrine';

type Replique = { ja: string; fr: string; fr_vu: boolean; k: number };

export function Gei({ donnees, etape }: { donnees: Donnees; etape: number }) {
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const f = () => setVersion((v) => v + 1);
    addEventListener('keiko-kizuna', f);
    return () => removeEventListener('keiko-kizuna', f);
  }, []);
  const k = useMemo(() => kizuna(donnees.journal), [donnees.journal, version]);
  const [ecoute, setEcoute] = useState(false);
  const [entendu, setEntendu] = useState('');
  const [tape, setTape] = useState('');
  const [replique, setReplique] = useState<Replique | null>(null);
  const [modele, setModele] = useState<Tour | null>(null);
  const [monte, setMonte] = useState<number | null>(null);
  const nom = choix().nom;

  useEffect(() => () => micro.arreter(), []);

  const repondre = (ja: string, fr: string) => setReplique({ ja, fr, fr_vu: false, k: Math.random() });

  const recevoir = (dits: string[]) => {
    const avant = kizuna(donnees.journal).niveau.n;
    const c = comprendre(dits, k.niveau.n, nom);
    if (c.genre === 'tour') {
      if (!c.ouvert) {
        demanderTour('verrou');
        repondre('まだできないよ…', `Je ne sais pas encore faire ça : 絆 au niveau ${c.tour.niveau}.`);
        return;
      }
      demanderTour(c.tour.id);
      repondre(c.tour.reponse[0], c.tour.reponse[1]);
      noterMoment('tour');
    } else if (c.genre === 'parole') {
      demanderTour(c.joie ? 'joie' : 'assis');
      repondre(c.reponse[0], c.reponse[1]);
      noterMoment('parole');
    } else if (c.genre === 'nom') {
      demanderTour('nom');
      repondre('呼んだ？', 'Tu m’as appelé ?');
      noterMoment('parole');
    } else {
      demanderTour('perdu');
      repondre(`え？「${dits[0]}」？`, `Hein ? « ${dits[0]} » ? Je n’ai pas compris.`);
    }
    const apres = kizuna(donnees.journal).niveau.n;
    if (apres > avant) setTimeout(() => setMonte(apres), 900);
  };

  const parler = () => {
    if (ecoute) {
      micro.arreter();
      setEcoute(false);
      return;
    }
    setEntendu('');
    setReplique(null);
    if (!micro.relancer()) return;
    setEcoute(true);
    demanderTour('ecoute');
    micro.armer((e) => {
      setEntendu(e.fin + e.inter);
      if (e.pose && e.fin.trim()) {
        micro.arreter();
        setEcoute(false);
        recevoir([e.fin, ...e.cands]);
      }
    });
  };

  const envoyerTape = (e: Event) => {
    e.preventDefault();
    const t = tape.trim();
    if (!t) return;
    setEntendu(t);
    setTape('');
    recevoir([t]);
  };

  return (
    <div class="lien">
      {replique && (
        <button
          key={replique.k}
          class="lien-bulle"
          onClick={() => {
            if (!replique.fr_vu) void dire(replique.ja.replace(/「.*」/, ''));
            setReplique((r) => r && { ...r, fr_vu: !r.fr_vu });
          }}
        >
          <span lang="ja">{replique.ja}</span>
          {replique.fr_vu ? <small>{replique.fr}</small> : <small class="lien-bulle-aide">toucher pour traduire</small>}
        </button>
      )}

      <div class="gei">
        {etape === 0 ? (
          <p class="doux petit">Une étincelle ne fait pas de tours : il faudra qu’il devienne renardeau (rang 八級).</p>
        ) : (
          <>
            <ul class="gei-liste">
              {TOURS.map((t) => {
                const ok = k.niveau.n >= t.niveau;
                return (
                  <li key={t.id}>
                    <button
                      class={`gei-tour${ok ? '' : ' verrou'}${modele?.id === t.id ? ' choisi' : ''}`}
                      onClick={() => {
                        setModele(t);
                        void dire(t.ja);
                      }}
                    >
                      <span lang="ja">{t.ja}</span>
                      <small>{ok ? t.fr : `絆 ${t.niveau}`}</small>
                    </button>
                  </li>
                );
              })}
            </ul>
            {modele && (
              <p class="gei-modele">
                <b lang="ja">{modele.ja}</b> <i>{modele.lu}</i> : {modele.fr} {k.niveau.n < modele.niveau ? `(au 絆 ${modele.niveau})` : ''}
                <small> Écoute-le, puis dis-le-lui toi-même.</small>
              </p>
            )}
            <div class="gei-parler">
              {microDisponible() && (
                <button class={`lancer gei-micro${ecoute ? ' ecoute' : ''}`} onClick={parler}>
                  <span lang="ja">{ecoute ? '聞' : '話'}</span>
                  <small>{ecoute ? 'Il t’écoute…' : 'Parle-lui'}</small>
                </button>
              )}
              <form class="gei-tape" onSubmit={envoyerTape}>
                <input
                  lang="ja"
                  value={tape}
                  placeholder="おすわり"
                  onInput={(e) => setTape(e.currentTarget.value)}
                  aria-label="Lui écrire un ordre en japonais"
                />
                <button type="submit" class="discret">
                  Dire
                </button>
              </form>
            </div>
            {entendu && (
              <p class="gei-entendu doux petit">
                Il a entendu : <span lang="ja">{entendu}</span>
              </p>
            )}
            <p class="gei-aide">
              <span lang="ja">芸</span> Touche un tour pour l’entendre, puis dis-le-lui. Il comprend aussi les mots doux (かわいい, 大好き, えらい…)
              et son nom.
            </p>
          </>
        )}
      </div>

      {monte != null && (
        <div class="promotion kizuna-monte" role="dialog" aria-label="Le lien grandit">
          <div class="promotion-rayons" aria-hidden="true" />
          <p class="promotion-titre" lang="ja">
            絆
          </p>
          <p class="promotion-nom">
            <b lang="ja">{NIVEAUX[monte - 1].ja}</b> <span>{NIVEAUX[monte - 1].fr}</span>
          </p>
          <p class="promotion-texte">
            Le lien passe au niveau {monte}.
            {TOURS.filter((t) => t.niveau === monte).length
              ? ` Nouveau tour : ${TOURS.filter((t) => t.niveau === monte)
                  .map((t) => t.ja)
                  .join(', ')}.`
              : ''}
          </p>
          <div class="deblocage-actions">
            <button class="lancer" onClick={() => setMonte(null)}>
              <span lang="ja">よし</span>
              <small>Continuer</small>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/** Le 絆 : son niveau, la jauge vers le suivant. */
export function Kizuna({ donnees }: { donnees: Donnees }) {
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const f = () => setVersion((v) => v + 1);
    addEventListener('keiko-kizuna', f);
    return () => removeEventListener('keiko-kizuna', f);
  }, []);
  const k = useMemo(() => kizuna(donnees.journal), [donnees.journal, version]);
  const part = k.suivant ? (k.points - k.niveau.seuil) / (k.suivant.seuil - k.niveau.seuil) : 1;
  return (
    <section class="kizuna">
      <div class="kizuna-tete">
        <span class="kizuna-ja" lang="ja">
          絆
        </span>
        <span>
          <small>Niveau {k.niveau.n}</small>
          <b>
            <span lang="ja">{k.niveau.ja}</span> {k.niveau.fr}
          </b>
        </span>
        <span class="kizuna-coeurs" aria-label={`Niveau ${k.niveau.n} sur 10`}>
          {NIVEAUX.map((n) => (
            <i key={n.n} class={n.n <= k.niveau.n ? 'plein' : ''}>
              ♥
            </i>
          ))}
        </span>
      </div>
      <span class="jauge kizuna-jauge">
        <span class="jauge-plein" style={{ width: `${part * 100}%` }} />
      </span>
      <small class="doux">
        {k.suivant ? (
          <>
            Prochain : <span lang="ja">{k.suivant.ja}</span> {k.suivant.fr}. Le lien grandit avec chaque jour de pratique, l’anneau fermé, les
            caresses, les tours. Il ne redescend jamais.
          </>
        ) : (
          'Le lien est au plus haut. Il ne redescendra jamais.'
        )}
      </small>
    </section>
  );
}
