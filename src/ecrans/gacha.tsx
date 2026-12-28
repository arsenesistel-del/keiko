// ガチャ La machine à capsules du renard. Les jetons viennent des leçons et du reste du travail ;
// dedans, des pelages, des silhouettes, des accessoires, des auras, des traînées et des décors.
// Rien ne s'achète, et ce qu'on gagne par l'effort (paliers, rang, saisons) ne sort jamais d'ici.

import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { choix } from '../familier/garde-robe';
import { etapeForcee, formeVue } from '../familier/formes';
import { estPorte, ouvrirPenderie, porter } from '../familier/habits';
import { Vignette } from '../familier/vignette';
import { estSoir } from '../familier/vitrine';
import { Machine, MANIVELLE, SCENE_H, SCENE_L, type Pilote } from '../gacha/machine';
import { Ouverture, Portrait, POSER, type Sorti } from '../gacha/ouverture';
import {
  ajouterNeufs,
  bourse,
  echanger,
  GAINS,
  gainsAujourdhui,
  GARANTIE_3,
  GARANTIE_4,
  LOTS,
  NOM_GENRE,
  PRIX,
  RARETES,
  tirer,
  total,
  vedettes,
  type Genre,
  type Lot,
  type Rarete,
  type Tirage,
} from '../gacha/tirage';
import { bilanForce, etapeDe, rangDe } from '../rang';
import { sonCap } from '../sons';
import { bruitGacha, preparerBruitsGacha } from '../familier/bruits';
import { annoncer, mettreEnReserve, nommer, prechauffer } from '../gacha/annonceur';
import type { Donnees } from '../stockage';

const pluriel = (n: number, mot: string) => `${n} ${mot}${n > 1 ? 's' : ''}`;
const COMMENT: [string, number][] = [
  ['La leçon du jour', GAINS.lecon],
  ['Un jour de pratique sans la leçon', GAINS.sansLecon],
  ['Anki coché', GAINS.anneau],
  ['5 exercices de bonus (2 jetons à partir de 15)', GAINS.bonus],
  ['Un round d’oral libre ou un récit', GAINS.oral],
  ['Une vidéo ou un texte', GAINS.trace],
  ['Le défi de la semaine relevé', GAINS.defi],
  ['Cinq jours dans la semaine', GAINS.semaine],
  ['Un nouveau rang', GAINS.rang],
];

export function GachaEcran({
  donnees,
  onTirages,
  onFin,
}: {
  donnees: Donnees;
  /** Enregistre des tirages (ou un échange) : avant l'animation, pour ne rien perdre. */
  onTirages: (ts: Tirage[]) => void;
  onFin: () => void;
}) {
  const b = useMemo(() => bourse(donnees), [donnees]);
  const etape = etapeForcee() ?? formeVue(etapeDe(rangDe(bilanForce(donnees.cartes).force)));
  const enAvant = useMemo(() => vedettes(), []);
  const gains = gainsAujourdhui(donnees.journal);
  const soir = estSoir();
  const [c, setC] = useState(choix);
  const [sortis, setSortis] = useState<Sorti[] | null>(null);
  const [occupe, setOccupe] = useState(false);
  const [fiche, setFiche] = useState<Lot | null>(null);
  const pilote = useRef<Pilote | null>(null);
  const monte = useRef(true);
  useEffect(() => {
    const f = () => setC(choix());
    addEventListener('keiko-familier-choix', f);
    preparerBruitsGacha();
    // L'annonceur se tient prêt, puis toutes ses répliques se rangent pour le hors-ligne.
    prechauffer([], ['shoukan', 'juuren', 'iza', 'mouichido', 'kuruzo', 'masaka', 'unmei']);
    const id = setTimeout(() => void mettreEnReserve(), 6000);
    return () => {
      clearTimeout(id);
      monte.current = false;
      removeEventListener('keiko-familier-choix', f);
    };
  }, []);

  const lancer = async (n: number, tourne = true, encore = false) => {
    if (occupe) return;
    if (b.jetons < n) return pilote.current?.refuser();
    setOccupe(true);
    setSortis(null);
    annoncer(encore ? 'mouichido' : n >= 10 ? 'juuren' : tourne ? 'shoukan' : 'iza');
    const ts = tirer(donnees.gacha ?? [], n);
    const deja = new Set(b.possedes);
    const xs = ts.map((t) => {
      const double = deja.has(t.lot);
      deja.add(t.lot);
      return { t, double };
    });
    onTirages(ts);
    ajouterNeufs(xs.filter((x) => !x.double).map((x) => x.t.lot));
    window.scrollTo({ top: 0, behavior: 'smooth' });
    await pilote.current?.jouer(
      ts.map((t) => t.r),
      tourne,
    );
    // La plus belle en dernier.
    if (monte.current) setSortis([...xs].sort((x, y) => x.t.r - y.t.r));
  };
  // « Encore dix » repart du rendu suivant : la bourse et les objets y sont à jour.
  const lancerRef = useRef(lancer);
  lancerRef.current = lancer;
  const fermer = () => {
    const joie = !!sortis?.some((x) => !x.double);
    setSortis(null);
    setOccupe(false);
    pilote.current?.finir(joie);
  };

  // La manivelle au doigt : un tour complet lâche une capsule.
  const zone = useRef<HTMLDivElement>(null);
  const doigt = useRef<{ a: number; tourne: number } | null>(null);
  const angle = (e: PointerEvent) => {
    const r = zone.current!.getBoundingClientRect();
    return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2));
  };
  const saisir = (e: PointerEvent) => {
    if (occupe) return;
    if (b.jetons < 1) return pilote.current?.refuser();
    zone.current!.setPointerCapture(e.pointerId);
    doigt.current = { a: angle(e), tourne: 0 };
  };
  const tournerDoigt = (e: PointerEvent) => {
    const d = doigt.current;
    if (!d) return;
    const a = angle(e);
    const pas = Math.atan2(Math.sin(a - d.a), Math.cos(a - d.a));
    d.a = a;
    if (Math.abs(pas) > 1.2) return;
    d.tourne += pas;
    pilote.current?.tourner(pas);
    if (Math.abs(d.tourne) >= Math.PI * 1.7) {
      doigt.current = null;
      void lancer(1, false);
    }
  };
  const lacher = () => {
    const d = doigt.current;
    doigt.current = null;
    // Un simple toucher sur la manivelle : le renard s'en charge.
    if (d && Math.abs(d.tourne) < 0.12) void lancer(1);
  };

  const reste3 = GARANTIE_3 - b.depuis3;
  const reste4 = GARANTIE_4 - b.depuis4;
  return (
    <main class="page plein rang-page gacha">
      <header class="barre-rang gacha-tete">
        <button class="fermer" onClick={onFin} aria-label="Retour">
          ✕
        </button>
        <p class="surtitre" lang="ja">
          狐ガチャ
        </p>
        <p class="gacha-bourse">
          <span class="gacha-jetons" aria-label={pluriel(b.jetons, 'jeton')}>
            <i class="jeton" aria-hidden="true" />
            <b>{b.jetons}</b>
          </span>
          <span class="gacha-eclats" aria-label={pluriel(b.eclats, 'éclat')}>
            <i class="eclat" aria-hidden="true" />
            <b>{b.eclats}</b>
          </span>
        </p>
      </header>

      <section class="gacha-scene">
        <div class="gacha-cadre">
          <Machine c={c} etape={etape} soir={soir} pilote={pilote} />
          <div
            ref={zone}
            class={`gacha-manivelle${!occupe && b.jetons > 0 ? ' invite' : ''}`}
            style={{
              left: `${((MANIVELLE.x - MANIVELLE.r - 4) / SCENE_L) * 100}%`,
              top: `${((MANIVELLE.y - MANIVELLE.r - 4) / SCENE_H) * 100}%`,
              width: `${((MANIVELLE.r * 2 + 8) / SCENE_L) * 100}%`,
              height: `${((MANIVELLE.r * 2 + 8) / SCENE_H) * 100}%`,
            }}
            onPointerDown={saisir}
            onPointerMove={tournerDoigt}
            onPointerUp={lacher}
            onPointerCancel={() => (doigt.current = null)}
            aria-hidden="true"
          />
        </div>
        <div class="gacha-commandes">
          <button class="gacha-tirer" onClick={() => lancer(1)} disabled={occupe || b.jetons < 1}>
            <b>Une capsule</b>
            <small>
              <i class="jeton" aria-hidden="true" /> 1 jeton
            </small>
          </button>
          <button class="gacha-tirer dix" onClick={() => lancer(10)} disabled={occupe || b.jetons < 10}>
            <b>Dix d’un coup</b>
            <small>
              <i class="jeton" aria-hidden="true" /> 10 jetons
            </small>
          </button>
        </div>
        <p class="gacha-garantie">
          {b.jetons < 1 ? 'Plus de jetons : la leçon du jour en rapporte trois. ' : ''}
          <b lang="ja">特上</b> ou mieux d’ici {pluriel(reste3, 'capsule')}, <b lang="ja">極</b> d’ici {reste4} au plus tard.
        </p>
      </section>

      <section class="gacha-vedettes">
        <h2>Plus de chances cette semaine</h2>
        <ul>
          {enAvant.map((l) => (
            <li key={l.lot}>
              <button class="gacha-lot" style={{ '--rar': RARETES[l.r].couleur, '--rar-c': RARETES[l.r].clair }} onClick={() => setFiche(l)}>
                <Vignette genre={l.genre} id={l.id} c={c} etape={etape} soir />
                <b lang="ja">{RARETES[l.r].ja}</b>
                <span>{l.nom}</span>
                {b.possedes.has(l.lot) && <i aria-label="à lui">✓</i>}
              </button>
            </li>
          ))}
        </ul>
      </section>

      <Album b={b} c={c} etape={etape} onFiche={setFiche} />

      <section class="gacha-infos">
        <details open={total(gains) === 0 && b.jetons < 3}>
          <summary>
            Gagner des jetons
            <small>{total(gains) ? `+${total(gains)} aujourd’hui` : 'rien encore aujourd’hui'}</small>
          </summary>
          <ul class="gacha-gains">
            {COMMENT.map(([quoi, n]) => (
              <li key={quoi}>
                <span>{quoi}</span>
                <b>+{n}</b>
              </li>
            ))}
          </ul>
          <p class="doux petit">
            Chaque jour déjà pratiqué avant l’arrivée de la machine a compté pour un jeton. Rien ne s’achète, et les jetons ne se périment pas.
          </p>
        </details>
        <details>
          <summary>
            Les chances
            <small>une capsule sur dix est superbe</small>
          </summary>
          <ul class="gacha-gains">
            {([4, 3, 2, 1] as Rarete[]).map((r) => (
              <li key={r} style={{ '--rar': RARETES[r].couleur }}>
                <span>
                  <b class="gacha-sceau" lang="ja">
                    {RARETES[r].ja}
                  </b>{' '}
                  {RARETES[r].nom}, {LOTS.filter((l) => l.r === r).length} objets
                </span>
                <b>{Math.round(RARETES[r].chance * 100)} %</b>
              </li>
            ))}
          </ul>
          <p class="doux petit">
            Au moins un 特上 toutes les {GARANTIE_3} capsules, un 極 toutes les {GARANTIE_4}. Un objet déjà à lui laisse des éclats, qui s’échangent
            dans l’album contre celui que tu veux.
          </p>
        </details>
      </section>

      {sortis && (
        <Ouverture
          key={sortis[0].t.id}
          sortis={sortis}
          c={c}
          etape={etape}
          jetons={b.jetons}
          onRejouer={(n) => {
            setSortis(null);
            setOccupe(false);
            setTimeout(() => lancerRef.current(n, true, true), 0);
          }}
          onHabiller={() => {
            fermer();
            ouvrirPenderie();
          }}
          onFin={fermer}
        />
      )}
      {fiche && (
        <Fiche
          l={fiche}
          a={b.possedes.has(fiche.lot)}
          eclats={b.eclats}
          etape={etape}
          onEchange={() => {
            const t = echanger(donnees, fiche.lot);
            if (!t) return;
            onTirages([t]);
            ajouterNeufs([t.lot]);
            bruitGacha('ouvre', t.r);
            if (t.r >= 3) setTimeout(sonCap, 500);
            if (t.r >= 3) setTimeout(() => annoncer('kourin'), 700);
            else void nommer(fiche);
          }}
          onFin={() => setFiche(null)}
        />
      )}
    </main>
  );
}

const GENRES: Genre[] = ['s', 'w', 'p', 'a', 'o', 't', 'd'];

/** 図鑑 Tout ce que la machine contient : en ombre ce qui manque, qu'on peut prendre contre des éclats. */
function Album({ b, c, etape, onFiche }: { b: ReturnType<typeof bourse>; c: ReturnType<typeof choix>; etape: number; onFiche: (l: Lot) => void }) {
  const [genre, setGenre] = useState<Genre>('s');
  const liste = useMemo(() => LOTS.filter((l) => l.genre === genre).sort((x, y) => y.r - x.r), [genre]);
  const a = (g: Genre) => LOTS.filter((l) => l.genre === g && b.possedes.has(l.lot)).length;
  const tous = LOTS.filter((l) => b.possedes.has(l.lot)).length;
  return (
    <section class="gacha-album">
      <header>
        <h2>
          <span lang="ja">図鑑</span> L’album
        </h2>
        <p>
          <b>{tous}</b> / {LOTS.length}
        </p>
      </header>
      <span class="jauge">
        <span class="jauge-plein" style={{ width: `${(tous / LOTS.length) * 100}%` }} />
      </span>
      <div class="gacha-genres" role="tablist">
        {GENRES.map((g) => (
          <button key={g} role="tab" aria-selected={genre === g} onClick={() => setGenre(g)}>
            <span>{NOM_GENRE[g].nom}s</span>
            <small>
              {a(g)}/{LOTS.filter((l) => l.genre === g).length}
            </small>
          </button>
        ))}
      </div>
      <ul class="gacha-grille" key={genre}>
        {liste.map((l) => {
          const ok = b.possedes.has(l.lot);
          return (
            <li key={l.lot}>
              <button
                class={`gacha-lot${ok ? '' : ' manque'}`}
                style={{ '--rar': RARETES[l.r].couleur, '--rar-c': RARETES[l.r].clair }}
                onClick={() => onFiche(l)}
                aria-label={`${l.nom}${ok ? '' : ', pas encore à lui'}`}
              >
                <Vignette genre={l.genre} id={l.id} c={c} etape={etape} soir ombre={!ok} />
                <b lang="ja">{RARETES[l.r].ja}</b>
                <span>{l.nom}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Un objet de près : on l'essaie, on l'écoute, on le porte ou on l'échange. */
function Fiche({
  l,
  a,
  eclats,
  etape,
  onEchange,
  onFin,
}: {
  l: Lot;
  a: boolean;
  eclats: number;
  etape: number;
  onEchange: () => void;
  onFin: () => void;
}) {
  const [c, setC] = useState(choix);
  const [essai, setEssai] = useState(1);
  const prix = PRIX[l.r];
  const mis = estPorte(c, l.genre, l.id);
  useEffect(() => {
    const f = (e: KeyboardEvent) => e.key === 'Escape' && onFin();
    addEventListener('keydown', f);
    return () => removeEventListener('keydown', f);
  }, []);
  return (
    <div
      class="gacha-voile montre fiche-lot"
      data-r={l.r}
      style={{ '--rar': RARETES[l.r].couleur, '--rar-c': RARETES[l.r].clair }}
      role="dialog"
      aria-modal="true"
      aria-label={l.nom}
      onClick={(e) => e.target === e.currentTarget && onFin()}
    >
      <div class="gacha-montre">
        <p class="gacha-rarete">
          <b lang="ja">{RARETES[l.r].ja}</b> {RARETES[l.r].nom}
        </p>
        <Portrait l={l} base={c} etape={etape} essai={essai} />
        <button class="gacha-nom" onClick={() => void nommer(l)} aria-label={`Écouter ${l.nom}`}>
          {l.lu !== l.ja && <small lang="ja">{l.lu}</small>}
          <span lang="ja">{l.ja}</span>
        </button>
        <p class="gacha-fr">
          {l.nom} <small>{NOM_GENRE[l.genre].nom}</small>
        </p>
        <p class="gacha-dit">{l.dit}</p>
        <div class="gacha-suite">
          {a ? (
            <button class="gacha-bouton" disabled={mis} onClick={() => (setC(porter(l.genre, l.id)), setEssai((k) => k + 1))}>
              {mis ? (l.genre === 'w' ? 'Il la connaît' : l.genre === 'd' ? 'Installé' : 'Il le porte') : (POSER[l.genre] ?? 'Le porter')}
            </button>
          ) : (
            <button class="gacha-bouton" disabled={eclats < prix} onClick={() => (onEchange(), setEssai((k) => k + 1))}>
              {eclats < prix ? `Encore ${prix - eclats} éclats` : `Échanger contre ${prix} éclats`}
            </button>
          )}
          <button class="gacha-bouton discret" onClick={onFin}>
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
}
