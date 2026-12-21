// 道 La voie : où il en est, ce que Keiko change en chemin, et les preuves que ça marche. Un
// rouleau peint (絵巻) à faire défiler : cinq lieux, celui d'aujourd'hui au centre.

import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { capsuleDue, lireCapsules, type Capsule } from '../capsule';
import { CATALOGUE } from '../kata/catalogue';
import { avancement, estCommence, etatKata, PALIERS } from '../kata/moteur';
import { aller, retour } from '../route';
import type { Donnees } from '../stockage';
import { LecteurCapsule } from '../ui/lecteur-capsule';
import { Traits } from '../ui/ornements';
import { Paysage } from '../ui/paysage';
import { Compteur } from '../ui/rang';
import { atteint, debit, etapeVoie, ETAPES_VOIE, mesurer, montee, partCritere, preuves, projection, vitesse, type Critere, type Mesures, type Preuve } from '../voie';

const nb = (n: number) => n.toLocaleString('fr-FR');
const jourCourt = (k: string) => new Date(`${k}T12:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });

/** « vers la mi-janvier » : une projection n'a pas la précision d'un jour. */
export function versQuand(d: Date): string {
  const mois = d.toLocaleDateString('fr-FR', { month: 'long' });
  const j = d.getDate();
  return j <= 10 ? `début ${mois}` : j <= 20 ? `à la mi-${mois}` : `fin ${mois}`;
}

export function LigneCritere({ c, m }: { c: Critere; m: Mesures }) {
  const v = m[c.mesure];
  const ok = atteint(c, m);
  const val = v == null ? 'pas encore mesuré' : c.bas ? `${nb(v)} ${c.unite} → ${nb(c.but)} ${c.unite}` : `${nb(Math.min(v, c.but))} / ${nb(c.but)}`;
  return (
    <li class={`critere${ok ? ' ok' : ''}`}>
      <p>
        <span>{c.bas ? <>{nb(c.but)} {c.unite} ou moins {c.dit}</> : <>{nb(c.but)} {c.dit}</>}</span>
        <b>{ok ? '✓' : val}</b>
      </p>
      <span class="jauge" aria-hidden="true">
        <span class="jauge-plein" style={{ width: `${partCritere(c, m) * 100}%` }} />
      </span>
    </li>
  );
}

export function CartePreuve({ p }: { p: Preuve }) {
  return (
    <article class="preuve">
      <p class="preuve-fr">{p.fr}</p>
      <div class="preuve-avant">
        <small>{jourCourt(p.rate)}</small>
        {p.donne ? <s lang="ja">{p.donne}</s> : <span>tu séchais</span>}
      </div>
      <div class="preuve-apres">
        <small>{jourCourt(p.reussi)}</small>
        <b lang="ja">{p.ja}</b>
      </div>
    </article>
  );
}

function Montee({ donnees }: { donnees: Donnees }) {
  const pts = useMemo(() => montee(donnees, new Date()), [donnees.cartes, donnees.journal]);
  if (pts.length < 3) return null;
  const W = 320;
  const H = 120;
  const max = Math.max(...pts.map((p) => p.force), 1);
  const x = (i: number) => 4 + (i / (pts.length - 1)) * (W - 12);
  const y = (f: number) => H - 6 - (f / max) * (H - 26);
  const trait = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.force).toFixed(1)}`).join('');
  const der = pts[pts.length - 1];
  return (
    <section class="carte montee">
      <h2 class="voie-titre">Ta montée</h2>
      <p class="doux">
        Ta force <span lang="ja">力</span> depuis le {jourCourt(pts[0].jour)}. Elle ne vient que de ce qui est acquis.
      </p>
      <svg viewBox={`0 0 ${W} ${H + 16}`} role="img" aria-label={`Force : de ${pts[0].force} à ${der.force}`}>
        <defs>
          <linearGradient id="montee-fond" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="var(--sceau)" stop-opacity="0.32" />
            <stop offset="1" stop-color="var(--sceau)" stop-opacity="0" />
          </linearGradient>
        </defs>
        <path d={`${trait}L${x(pts.length - 1)},${H}L${x(0)},${H}Z`} fill="url(#montee-fond)" />
        <path d={trait} class="montee-trait" pathLength={1} />
        <circle cx={x(pts.length - 1)} cy={y(der.force)} r="4.5" class="montee-point" />
        <text x={x(pts.length - 1) - 2} y={y(der.force) - 10} text-anchor="end" class="montee-valeur">
          {nb(der.force)}
        </text>
        <text x="4" y={H + 13} class="montee-date">
          {jourCourt(pts[0].jour)}
        </text>
        <text x={W - 8} y={H + 13} text-anchor="end" class="montee-date">
          aujourd’hui
        </text>
      </svg>
    </section>
  );
}

/** Les structures en cours, palier par palier, les plus avancées d'abord. */
function EnCours({ donnees }: { donnees: Donnees }) {
  const chantier = useMemo(
    () =>
      CATALOGUE.map((k) => ({ k, e: etatKata(k, donnees.cartes) }))
        .filter(({ e }) => estCommence(e) && e.acquis < 5)
        .sort((a, b) => b.e.acquis - a.e.acquis || b.e.vus - a.e.vus)
        .slice(0, 4),
    [donnees.cartes],
  );
  if (!chantier.length) return null;
  return (
    <section class="carte">
      <h2 class="voie-titre">Les structures en cours</h2>
      <ul class="chantier">
        {chantier.map(({ k, e }) => {
          const p = PALIERS[Math.min(4, e.acquis)];
          const part = avancement(e);
          return (
            <li key={k.id} data-famille={k.famille}>
              <button class="chantier-ligne" onClick={() => aller({ nom: 'kata-detail', id: k.id })}>
                <span class="chantier-ja" lang="ja">
                  {k.ja}
                </span>
                <span class="chantier-corps">
                  <Traits acquis={e.acquis} enCours={Math.max(0.08, part)} />
                  <small>
                    {p.nom} · {Math.round(part * 100)} %
                  </small>
                </span>
                <i aria-hidden="true">›</i>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function VoieEcran({ donnees, maintenant }: { donnees: Donnees; maintenant: Date }) {
  const ici = etapeVoie(donnees);
  const [vue, setVue] = useState(ici);
  const m = useMemo(() => mesurer(donnees), [donnees.cartes, donnees.journal, donnees.kumite]);
  const proj = useMemo(() => projection(donnees, maintenant), [donnees.cartes, donnees.journal]);
  const pr = useMemo(() => preuves(donnees), [donnees.cartes, donnees.fautes]);
  const v = useMemo(() => vitesse(donnees), [donnees.journal]);
  const plusVite = v && v.maintenant < v.avant ? v : null;
  const db = useMemo(() => debit(donnees), [donnees.journal]);
  const plusFluide = db && db.maintenant > db.avant ? db : null;
  const [toutes, setToutes] = useState(false);
  const [capsules, setCapsules] = useState<Capsule[]>([]);
  const rouleau = useRef<HTMLDivElement>(null);
  useEffect(() => {
    lireCapsules().then(setCapsules, () => {});
    const el = rouleau.current?.children[ici - 1] as HTMLElement | undefined;
    if (el) rouleau.current!.scrollLeft = el.offsetLeft - (rouleau.current!.clientWidth - el.offsetWidth) / 2;
  }, []);
  /** Le lieu au centre du rouleau est celui dont on parle dessous. */
  const defile = () => {
    const r = rouleau.current!;
    const milieu = r.scrollLeft + r.clientWidth / 2;
    const n = [...r.children].findIndex((x) => (x as HTMLElement).offsetLeft + (x as HTMLElement).offsetWidth > milieu) + 1;
    if (n && n !== vue) setVue(n);
  };
  const montrer = (n: number) => {
    const el = rouleau.current!.children[n - 1] as HTMLElement;
    const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
    rouleau.current!.scrollTo({ left: el.offsetLeft - (rouleau.current!.clientWidth - el.offsetWidth) / 2, behavior: calme ? 'auto' : 'smooth' });
    setVue(n);
  };
  const e = ETAPES_VOIE[vue - 1];
  const due = capsuleDue(maintenant);

  return (
    <main class="page plein voie-page">
      <header class="barre-rang">
        <button class="fermer" onClick={() => retour()} aria-label="Retour">
          ✕
        </button>
        <p class="surtitre">
          <span lang="ja">道</span> Ta voie
        </p>
      </header>

      <div class="rouleau" ref={rouleau} onScroll={defile}>
        {ETAPES_VOIE.map((x) => (
          <button
            key={x.n}
            class={`lieu${x.n === ici ? ' ici' : ''}${x.n > ici ? ' a-venir' : ''}${x.n === vue ? ' vu' : ''}`}
            onClick={() => montrer(x.n)}
            aria-label={`Étape ${x.n}, ${x.nom}${x.n === ici ? ', tu es ici' : ''}`}
            aria-current={x.n === ici ? 'step' : undefined}
          >
            <Paysage etape={x.n} maintenant={maintenant} fixe={x.n !== ici} />
            <span class="lieu-cartouche" lang="ja" aria-hidden="true">
              {x.ja}
            </span>
            {x.n === ici && <span class="lieu-ici">Tu es ici</span>}
          </button>
        ))}
      </div>
      <div class="rouleau-points" aria-hidden="true">
        {ETAPES_VOIE.map((x) => (
          <i key={x.n} class={`${x.n <= ici ? 'fait' : ''}${x.n === vue ? ' vu' : ''}`} />
        ))}
      </div>

      <section class="etape-voie" key={vue}>
        <span class="etape-age" lang="ja" aria-hidden="true">
          {e.age}
        </span>
        <div>
          <p class="surtitre">
            Étape {e.n} sur 5 · {e.lu}
          </p>
          <h1>{e.nom}</h1>
          <p>{e.dit}</p>
        </div>
      </section>
      <section class="carte etape-carte" key={`c${vue}`}>
        <p class="etape-lecon">
          <span lang="ja">課</span>
          <span>
            <b>{vue > ici ? 'Ce que tes leçons deviendront' : vue === ici ? 'Tes leçons en ce moment' : 'Tes leçons à ce moment-là'}</b>
            {e.lecon}
          </span>
        </p>
        {e.criteres.length > 0 && vue >= ici && (
          <>
            <h2 class="voie-titre">{vue === ici ? 'Pour passer à la suite' : 'Ce qu’il faudra pour la passer'}</h2>
            <ul class="criteres">
              {e.criteres.map((c) => (
                <LigneCritere key={c.mesure} c={c} m={m} />
              ))}
            </ul>
          </>
        )}
        {vue < ici && <p class="etape-passee">Étape passée. Rien ne redescend.</p>}
        {vue === ici && proj && (
          <p class="etape-projection">
            À ton rythme des deux dernières semaines, {ETAPES_VOIE[ici].nom.toLowerCase()} arrive <b>{versQuand(proj.date)}</b>
            {proj.partielle ? ', si ta vitesse suit' : ''}.
          </p>
        )}
      </section>

      {(pr.length > 0 || plusVite || plusFluide) && (
        <section class="carte preuves">
          <h2 class="voie-titre">
            Tes preuves
            {pr.length > 0 && (
              <em>
                <Compteur de={0} a={pr.length} />
              </em>
            )}
          </h2>
          {plusVite && (
            <p class="preuve-vitesse">
              Avant de parler, tu prenais <b>{nb(plusVite.avant)} s</b> au début. Maintenant, <b>{nb(plusVite.maintenant)} s</b>.
            </p>
          )}
          {plusFluide && (
            <p class="preuve-vitesse">
              Quand tu racontes, tu es passé de <b>{nb(plusFluide.avant)}</b> à <b>{nb(plusFluide.maintenant)} kana par minute</b>.
            </p>
          )}
          {pr.length > 0 && <p class="doux">Des phrases que tu as ratées, puis réussies sans aucun indice.</p>}
          {pr.slice(0, toutes ? 40 : 3).map((p) => (
            <CartePreuve key={p.id} p={p} />
          ))}
          {pr.length > 3 && !toutes && (
            <button class="lien-voie" onClick={() => setToutes(true)}>
              En voir plus
            </button>
          )}
        </section>
      )}

      <Montee donnees={donnees} />

      <section class="carte capsules">
        <h2 class="voie-titre">Ta voix, mois après mois</h2>
        <p class="doux">Une minute par mois, toujours la même question. Dans trois mois, tu réécouteras la première.</p>
        {capsules.map((c, i) => (
          <LecteurCapsule key={c.id} c={c} premiere={i === 0} />
        ))}
        <button class={due ? 'principal' : 'secondaire'} onClick={() => aller({ nom: 'capsule' })}>
          {due ? 'Enregistrer celle de ce mois' : 'Ouvrir les capsules'}
        </button>
      </section>

      <EnCours donnees={donnees} />

      <p class="voie-note">
        <span lang="ja">守破離</span> Suivre la forme, s’en détacher, la quitter. Au dojo, on apprend comme ça depuis des siècles. Keiko t’aide de moins en moins, jusqu’à ce que tu parles sans lui.
      </p>
    </main>
  );
}
