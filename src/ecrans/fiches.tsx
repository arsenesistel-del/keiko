// 覚え書き Les fiches mémo : la pile du jour (chercher la phrase, retourner la fiche, dire si on
// l'a), et toutes les fiches à consulter comme un aide-mémoire. Ni micro, ni chrono, ni note.

import { useEffect, useMemo, useState } from 'preact/hooks';
import {
  FICHES_FORMES,
  FICHES_REGLES,
  fichesStructures,
  minutesPile,
  pileDuJour,
  type Fiche,
  type Tirage,
} from '../fiches';
import { aller, retour } from '../route';
import type { Donnees } from '../stockage';
import { TexteJa } from '../ui/furigana';
import { parler, taire } from '../voix';
import '../fiches.css';

/** Sur l'accueil, dans la carte de la leçon : une ligne, seulement s'il y a de quoi relire. */
export function LigneFiches({ donnees, maintenant, faite }: { donnees: Donnees; maintenant: Date; faite: boolean }) {
  const n = useMemo(() => pileDuJour(donnees, maintenant).length, [donnees.cartes, donnees.fautes, maintenant]);
  if (!n) return null;
  return (
    <button class="ligne-fiches" onClick={() => aller({ nom: 'fiches' })}>
      <span class="ligne-fiches-pile" lang="ja" aria-hidden="true">
        覚
      </span>
      <span>
        <b>{faite ? 'Relire ce qui a coincé' : 'Relire avant de commencer'}</b>
        <small>
          {n} fiche{n > 1 ? 's' : ''} mémo · {minutesPile(n)} min, sans micro
        </small>
      </span>
      <i aria-hidden="true">›</i>
    </button>
  );
}

/** Du japonais : la lecture écrite à la main (来[こ]ない) toujours visible, sinon au toucher. */
function Ja({ children }: { children: string }) {
  if (!children.includes('[')) return <TexteJa texte={children} mode="toucher" />;
  return (
    <span>
      {children.split(/([一-鿿々]+\[[^\]]*\])/).map((s, i) => {
        const m = /^(.+)\[(.*)\]$/.exec(s);
        return m ? (
          <ruby key={i}>
            {m[1]}
            <rt>{m[2]}</rt>
          </ruby>
        ) : (
          s
        );
      })}
    </span>
  );
}

const Voix = ({ texte }: { texte: string }) => (
  <button type="button" class="voix" onClick={() => parler(texte, 'ami')} aria-label="Écouter">
    ♪
  </button>
);

/** Le corps d'une fiche : l'idée, le tableau, le piège, l'exemple. */
function Corps({ f, faute, reponse }: { f: Fiche; faute?: Tirage['faute']; reponse?: string }) {
  return (
    <>
      <p class="fiche-cle">{f.cle}</p>
      <ul class={`fiche-lignes${f.lignes.some((x) => x.de) ? ' de-a' : ''}`}>
        {f.lignes.map((x, i) => (
          <li key={i}>
            {/* Un même cas sur plusieurs lignes ne se répète pas. */}
            {x.quand && <small>{f.lignes[i - 1]?.quand === x.quand ? '' : x.quand}</small>}
            <span lang="ja">
              {x.de && (
                <>
                  <span class="fiche-de">
                    <Ja>{x.de}</Ja>
                  </span>
                  <i aria-label="devient">→</i>
                </>
              )}
              <b>
                <Ja>{x.a}</Ja>
              </b>
            </span>
          </li>
        ))}
      </ul>
      {faute ? (
        <p class="fiche-faux">
          <small>Tu avais dit</small>
          <s lang="ja">{faute.donne}</s>
          {faute.correction !== reponse && <b lang="ja">{faute.correction}</b>}
        </p>
      ) : (
        f.piege && (
          <p class="fiche-faux">
            <small>Le piège</small>
            <s lang="ja">{f.piege[0]}</s>
            <b lang="ja">{f.piege[1]}</b>
          </p>
        )
      )}
      {f.exemple && !reponse && (
        <p class="fiche-exemple">
          <span lang="ja">
            <Ja>{f.exemple[0]}</Ja>
            <Voix texte={f.exemple[0]} />
          </span>
          <small>{f.exemple[1]}</small>
        </p>
      )}
      {f.note && <p class="fiche-note">{f.note}</p>}
    </>
  );
}

function Pile({ donnees, onNote, onFin }: { donnees: Donnees; onNote: (id: string, sue: boolean) => void; onFin: () => void }) {
  // La pile est prise une fois : les notes données en route ne la changent pas.
  const [depart] = useState(() => pileDuJour(donnees, new Date()));
  const [file, setFile] = useState(depart);
  const [ouverte, setOuverte] = useState(false);
  const [passage, setPassage] = useState(0);
  const total = depart.length;
  const sues = total - file.length;
  const t = file[0];
  useEffect(() => () => (taire(), onFin()), []);
  useEffect(() => scrollTo(0, 0), [passage, ouverte]);

  function repondre(sue: boolean) {
    taire();
    onNote(t.fiche.id, sue);
    setFile(sue ? file.slice(1) : [...file.slice(1), t]);
    setOuverte(false);
    setPassage(passage + 1);
  }

  useEffect(() => {
    if (!t) return;
    const f = (e: KeyboardEvent) => {
      if (e.repeat || (e.target as HTMLElement).closest?.('.voix, .fermer')) return;
      if (!ouverte && (e.key === ' ' || e.key === 'Enter')) setOuverte(true);
      else if (ouverte && (e.key === 'Enter' || e.key === '2')) repondre(true);
      else if (ouverte && e.key === '1') repondre(false);
      else return;
      e.preventDefault();
    };
    addEventListener('keydown', f);
    return () => removeEventListener('keydown', f);
  });

  return (
    <main class="page plein keiko fiches-page">
      <header class="barre">
        <button class="fermer" onClick={() => retour()} aria-label="Fermer">
          ✕
        </button>
        {total > 0 && (
          <ol class="rafale-points" aria-label={`${sues} fiches sues sur ${total}`}>
            {depart.map((_, n) => (
              <li key={n} class={n < sues ? 'fait' : n === sues ? 'ici' : ''} />
            ))}
          </ol>
        )}
        <span class="puce-lecon" lang="ja">
          覚え書き
        </span>
      </header>
      {!t ? (
        <section class="fiches-fin" data-sol="bas">
          <h1>{total ? 'C’est relu' : 'Rien à relire'}</h1>
          <p class="doux">
            {total
              ? 'Chaque fiche revient encore un autre jour, puis disparaît si tu ne refais pas la faute.'
              : 'Une fiche arrive ici quand quelque chose coince dans une leçon.'}
          </p>
          <button class="principal plein-large" autoFocus onClick={() => aller({ nom: 'aujourdhui' }, true)}>
            Terminer
          </button>
          <button class="oral-lien" onClick={() => aller({ nom: 'fiches', toutes: true }, true)}>
            Voir toutes les fiches
          </button>
        </section>
      ) : (
        <>
          <article class={`fiche${ouverte ? ' ouverte' : ''}`} key={passage}>
            <header class="fiche-tete">
              <b lang="ja">{t.fiche.ja}</b>
              <small>{t.fiche.nom}</small>
            </header>
            <div class="fiche-demande">
              {t.demande.contexte && (
                <p class="fiche-contexte" lang={/[ぁ-ヶ一-鿿]/.test(t.demande.contexte) ? 'ja' : undefined}>
                  {t.demande.contexte}
                </p>
              )}
              <p class="fiche-fr">{t.demande.fr}</p>
            </div>
            {ouverte ? (
              <>
                <p class="fiche-reponse" lang="ja">
                  <Ja>{t.reponse}</Ja>
                  <Voix texte={t.reponse} />
                </p>
                <Corps f={t.fiche} faute={t.faute} reponse={t.reponse} />
              </>
            ) : (
              <p class="doux fiche-consigne">Dis-la à voix haute ou dans ta tête, puis retourne la fiche.</p>
            )}
          </article>
          <div class="fiches-actions">
            {ouverte ? (
              <>
                <button class="secondaire" onClick={() => repondre(false)}>
                  À revoir
                </button>
                <button class="principal" onClick={() => repondre(true)}>
                  Je l’ai
                </button>
              </>
            ) : (
              <button class="principal" onClick={() => setOuverte(true)}>
                Retourner
              </button>
            )}
          </div>
        </>
      )}
    </main>
  );
}

function Toutes({ donnees }: { donnees: Donnees }) {
  const [ouverte, setOuverte] = useState<string | null>(null);
  const structures = useMemo(() => fichesStructures(donnees.cartes), [donnees.cartes]);
  const n = useMemo(() => pileDuJour(donnees, new Date()).length, [donnees.cartes, donnees.fautes]);
  const groupes: [string, Fiche[]][] = [
    ['Les règles de base', FICHES_REGLES],
    ['Les autres formes', FICHES_FORMES],
    ['Tes structures', structures],
  ];
  return (
    <main class="page plein voie-page fiches-toutes">
      <header class="barre-rang">
        <button class="fermer" onClick={() => retour({ nom: 'carnet' })} aria-label="Retour">
          ✕
        </button>
        <p class="surtitre">
          <span lang="ja">覚え書き</span> Tes fiches mémo
        </p>
      </header>
      {n > 0 && (
        <button class="principal plein-large" onClick={() => aller({ nom: 'fiches' }, true)}>
          Relire {n > 1 ? `les ${n} fiches` : 'la fiche'} du jour
        </button>
      )}
      {groupes
        .filter(([, fs]) => fs.length)
        .map(([titre, fs]) => (
          <section class="carte" key={titre}>
            <h2 class="voie-titre">{titre}</h2>
            <ul class="fiches-liste">
              {fs.map((f) => {
                const vue = ouverte === f.id;
                return (
                  <li key={f.id}>
                    <button aria-expanded={vue} onClick={() => setOuverte(vue ? null : f.id)}>
                      <b lang="ja">{f.ja}</b>
                      <small>{f.id.startsWith('kata:') ? f.cle : f.nom}</small>
                      <i aria-hidden="true">{vue ? '−' : '+'}</i>
                    </button>
                    {vue && (
                      <div class="fiche-corps">
                        <Corps f={f} />
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
    </main>
  );
}

export function FichesEcran({
  toutes,
  donnees,
  onNote,
  onFin,
}: {
  toutes: boolean;
  donnees: Donnees;
  onNote: (id: string, sue: boolean) => void;
  /** En quittant la pile : la synchro part. */
  onFin: () => void;
}) {
  return toutes ? <Toutes donnees={donnees} /> : <Pile donnees={donnees} onNote={onNote} onFin={onFin} />;
}
