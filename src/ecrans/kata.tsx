// 型 : la carte des kata, par familles, et la page de chaque kata.

import { useLayoutEffect, useState } from 'preact/hooks';
import { phraseJa } from '../anki/notes';
import { SITUATIONS } from '../japon/kit';
import { CATALOGUE, FAMILLES, kataParId, type Famille, type Kata } from '../kata/catalogue';
import { avancement, estCommence, etatKata, PALIER_MAX, PALIERS, PLACER_POUR_ACQUERIR, type PalierEx } from '../kata/moteur';
import { aller, retour } from '../route';
import type { Donnees } from '../stockage';
import { Sceau, Traits } from '../ui/ornements';
import { signaler } from '../familier/familier';

/** La première phrase du sens, pour les cases de la carte. */
const court = (s: string) => s.split(/ : |\. /)[0].replace(/\.$/, '');

/** Le dernier kata ouvert : sa case reçoit le titre de la fiche au retour. */
let kataChoisi: string | null = null;

/** Cases montrées par famille avant « Voir les autres ». */
const PAR_FAMILLE = 6;

type Filtre = 'tous' | 'encours' | 'N2' | Famille;

/** Le N3, à travailler d'abord ; le N2 vient après, à part. */
const N3 = CATALOGUE.filter((k) => !k.niveau);
const N2 = CATALOGUE.filter((k) => k.niveau === 'N2');

/** Ce qu'on a choisi sur la carte reste au retour d'une fiche. */
const memoire: { filtre: Filtre; q: string; ouvertes: Set<Famille> } = { filtre: 'tous', q: '', ouvertes: new Set() };

/** Pour chercher sans accents ni majuscules, en français, en japonais ou en rōmaji (id). */
const plat = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[～~・（）()]/g, '');

export function trouveKata(k: Kata, q: string): boolean {
  const m = plat(q.trim());
  if (!m) return true;
  return [k.id, k.ja, k.sens, k.exemple[1], ...k.cherche].some((t) => plat(t).includes(m));
}

export function CarteKata({ donnees }: { donnees: Donnees }) {
  // Au retour d'une fiche, la case du kata revient à l'écran (son nom y revole).
  useLayoutEffect(() => {
    if (kataChoisi) document.querySelector('.case-kata.choisie')?.scrollIntoView({ block: 'center' });
  }, []);
  const etats = new Map(CATALOGUE.map((k) => [k.id, etatKata(k, donnees.cartes)]));
  const commences = [...etats.values()].filter(estCommence).length;
  const paliers = [...etats.values()].reduce((n, e) => n + e.acquis, 0);
  const [filtre, setFiltre] = useState<Filtre>(memoire.filtre);
  const [q, setQ] = useState(memoire.q);
  const [ouvertes, setOuvertes] = useState(memoire.ouvertes);
  memoire.filtre = filtre;
  memoire.q = q;
  memoire.ouvertes = ouvertes;
  // Le kata qu'on vient de quitter reste visible : sa famille s'ouvre.
  const choisi = kataChoisi ? kataParId.get(kataChoisi) : undefined;
  if (choisi && !ouvertes.has(choisi.famille) && N3.filter((k) => k.famille === choisi.famille).indexOf(choisi) >= PAR_FAMILLE)
    ouvertes.add(choisi.famille);
  const cherche = q.trim().length > 0;
  const enCours = CATALOGUE.filter((k) => estCommence(etats.get(k.id)!));

  const caseKata = (k: Kata) => {
    const e = etats.get(k.id)!;
    return (
      <li key={k.id}>
        <a
          href={`#/kata/${k.id}`}
          class={`case-kata${estCommence(e) ? ' commence' : ''}${e.acquis >= PALIER_MAX ? ' acquis' : ''}${k.id === kataChoisi ? ' choisie' : ''}`}
          onClick={(ev) => {
            ev.preventDefault();
            // Le nom du kata devient le titre de sa fiche (et revient à sa place au retour).
            document.querySelector('.case-kata.choisie')?.classList.remove('choisie');
            ev.currentTarget.classList.add('choisie');
            kataChoisi = k.id;
            aller({ nom: 'kata-detail', id: k.id });
          }}
        >
          <span class="case-ja" lang="ja">
            {k.ja}
          </span>
          <span class="case-sens">{court(k.sens)}</span>
          {k.niveau && <span class="case-niveau">{k.niveau}</span>}
          {(donnees.cartes[`spontane:${k.id}`]?.nets?.length ?? 0) > 0 && (
            <span class="case-ji" lang="ja" title="Sorti tout seul en 組手">
              自
            </span>
          )}
          <Traits acquis={e.acquis} enCours={avancement(e)} />
          {e.acquis >= 2 && (
            <span class="case-sceau">
              <Sceau texte={PALIERS[e.acquis - 1].ja} taille={26} />
            </span>
          )}
        </a>
      </li>
    );
  };
  const trouves = cherche ? CATALOGUE.filter((k) => trouveKata(k, q)) : [];

  return (
    <main class="page carte-kata">
      <header class="entete-espace">
        <h1 lang="ja">型</h1>
        <div>
          <p class="espace-titre">Kata</p>
          <p class="doux">
            {commences} commencé{commences > 1 ? 's' : ''} sur {CATALOGUE.length} · {paliers} palier{paliers > 1 ? 's' : ''} acquis
          </p>
        </div>
      </header>

      <div class="filtres-kata">
        <input
          type="search"
          class="cherche-kata"
          placeholder="Chercher : « même si », ても, temo…"
          value={q}
          onInput={(ev) => (setQ((ev.currentTarget as HTMLInputElement).value), signaler('frappe'))}
          aria-label="Chercher un kata"
        />
        <div class="puces-kata" role="tablist">
          <button type="button" class={`filtre-famille${filtre === 'tous' ? ' actif' : ''}`} onClick={() => setFiltre('tous')}>
            Tous
          </button>
          {enCours.length > 0 && (
            <button type="button" class={`filtre-famille${filtre === 'encours' ? ' actif' : ''}`} onClick={() => setFiltre('encours')}>
              En cours <small>{enCours.length}</small>
            </button>
          )}
          {FAMILLES.filter((f) => N3.some((k) => k.famille === f.id)).map((f) => (
            <button key={f.id} type="button" class={`filtre-famille${filtre === f.id ? ' actif' : ''}`} onClick={() => setFiltre(f.id)}>
              {f.fr}
            </button>
          ))}
          {N2.length > 0 && (
            <button type="button" class={`filtre-famille${filtre === 'N2' ? ' actif' : ''}`} onClick={() => setFiltre('N2')}>
              N2 <small>{N2.length}</small>
            </button>
          )}
        </div>
      </div>

      {cherche && (
        <section class="famille">
          <h2 class="section-titre">
            {trouves.length} kata pour « {q.trim()} »
          </h2>
          {trouves.length ? (
            <ul class="grille-kata">{trouves.map(caseKata)}</ul>
          ) : (
            <p class="doux">Rien trouvé. Essaie un mot du sens, ou la structure en kana.</p>
          )}
        </section>
      )}

      {!cherche && filtre === 'encours' && (
        <section class="famille">
          <h2 class="section-titre">
            <span lang="ja">稽古中</span> En cours
          </h2>
          <ul class="grille-kata">{enCours.map(caseKata)}</ul>
        </section>
      )}

      {!cherche && filtre === 'tous' && (
        <section class="famille kit">
          <h2 class="section-titre">
            <span lang="ja">旅</span> Kit Japon · les phrases du voyage, à sortir en moins de 2 s
          </h2>
          <ul class="grille-kit">
            {SITUATIONS.map((s) => {
              const e = etatKata(kataParId.get(`kit-${s.id}`)!, donnees.cartes);
              return (
                <li key={s.id}>
                  <a
                    href={`#/keiko/kit-${s.id}`}
                    class={`case-kit${e.vus ? ' commence' : ''}`}
                    onClick={(ev) => (ev.preventDefault(), aller({ nom: 'keiko', focus: `kit-${s.id}` }))}
                  >
                    <span lang="ja">{s.ja}</span>
                    <small>{s.fr}</small>
                    <small class="doux">
                      {e.nets[3]} / {e.total}
                    </small>
                  </a>
                </li>
              );
            })}
          </ul>
          <p class="kit-missions">
            <span class="etiquette">
              <span lang="ja">会話</span> Conversation à mission
            </span>
            {SITUATIONS.map((s) => (
              <a
                key={s.id}
                href={`#/mission/${s.id}`}
                class="pastille doux"
                onClick={(ev) => (ev.preventDefault(), aller({ nom: 'mission', id: s.id }))}
              >
                {s.fr}
              </a>
            ))}
          </p>
        </section>
      )}

      {!cherche &&
        filtre !== 'encours' &&
        filtre !== 'N2' &&
        FAMILLES.map((f) => {
          if (filtre !== 'tous' && filtre !== f.id) return null;
          const ks = N3.filter((k) => k.famille === f.id);
          if (!ks.length) return null;
          const tout = filtre === f.id || ouvertes.has(f.id);
          const vus = tout ? ks : ks.slice(0, PAR_FAMILLE);
          return (
            <section key={f.id} class="famille" data-famille={f.id}>
              <h2 class="section-titre">
                <span lang="ja">{f.ja}</span> {f.fr}
              </h2>
              <ul class="grille-kata">{vus.map(caseKata)}</ul>
              {vus.length < ks.length && (
                <button type="button" class="voir-plus" onClick={() => setOuvertes(new Set([...ouvertes, f.id]))}>
                  Voir les {ks.length - vus.length} autres
                </button>
              )}
            </section>
          );
        })}

      {!cherche && (filtre === 'tous' || filtre === 'N2') && N2.length > 0 && (
        <section class="famille niveau-n2">
          <h2 class="section-titre">
            <span lang="ja">上級へ</span> N2 · après le N3
          </h2>
          {filtre === 'tous' && (
            <p class="doux">Ces kata arrivent dans tes séances une fois tout le N3 commencé. Tu peux en ouvrir un quand tu veux.</p>
          )}
          <ul class="grille-kata">{(filtre === 'N2' ? N2 : N2.slice(0, PAR_FAMILLE)).map(caseKata)}</ul>
          {filtre === 'tous' && N2.length > PAR_FAMILLE && (
            <button type="button" class="voir-plus" onClick={() => setFiltre('N2')}>
              Voir les {N2.length - PAR_FAMILLE} autres
            </button>
          )}
        </section>
      )}
    </main>
  );
}

export function DetailKata({ id, donnees, sauter }: { id: string; donnees: Donnees; sauter: (kata: string, n: number) => void }) {
  const k = kataParId.get(id);
  if (!k)
    return (
      <main class="page">
        <p>Ce kata n'existe pas.</p>
        <button class="discret" onClick={() => aller({ nom: 'kata' }, true)}>
          Retour aux kata
        </button>
      </main>
    );
  const e = etatKata(k, donnees.cartes);
  const dansAnki = donnees.phrases.filter((p) => k.cherche.some((c) => phraseJa(p).includes(c)));
  const fam = FAMILLES.find((f) => f.id === k.famille);

  return (
    <main class="page detail-kata" data-famille={k.famille}>
      <button class="retour" onClick={() => retour({ nom: 'kata' })}>
        ← Kata
      </button>
      <header class="detail-entete">
        {fam && (
          <p class="detail-famille">
            <span lang="ja">{fam.ja}</span> {fam.fr}
            {k.niveau ? ` · ${k.niveau}` : ' · N3'}
          </p>
        )}
        <h1 lang="ja">{k.ja}</h1>
        <p class="detail-sens">{k.sens}</p>
      </header>

      <section class="bloc">
        <h2 class="section-titre">
          <span lang="ja">接続</span> Jointures
        </h2>
        <ul class="jointures" lang="ja">
          {k.jointures.map((j) => (
            <li key={j}>{j}</li>
          ))}
        </ul>
        <blockquote class="exemple">
          <p lang="ja">{k.exemple[0]}</p>
          <p class="doux">{k.exemple[1]}</p>
        </blockquote>
        {k.note && <p class="note">{k.note}</p>}
      </section>

      <section class="bloc">
        <h2 class="section-titre">
          <span lang="ja">段階</span> Paliers
        </h2>
        <ol class="paliers">
          {PALIERS.filter((p) => !p.seance).map((p) => {
            const acquis = p.n <= e.acquis;
            const ouvert = p.n === 5 ? e.placer.ouvert : e.ouverts.includes(p.n as PalierEx);
            const nets = p.n === 5 ? 0 : e.nets[p.n as PalierEx];
            return (
              <li key={p.n} class={acquis ? 'acquis' : ouvert ? 'ouvert' : 'ferme'}>
                <span class="palier-ja" lang="ja">
                  {acquis ? <Sceau texte={p.ja} taille={34} /> : p.ja}
                </span>
                <span class="palier-nom">
                  {p.nom}
                  <small>
                    {acquis
                      ? 'Acquis'
                      : p.n === 5 && ouvert
                        ? `${e.placer.jours} / ${PLACER_POUR_ACQUERIR} conversations où tu l’as placé deux fois`
                        : ouvert
                          ? `${nets} / 4 réussis sans indice, sur deux jours`
                          : `S’ouvre après 3 réussites au palier ${p.n - 1}`}
                  </small>
                </span>
              </li>
            );
          })}
        </ol>
        {(donnees.cartes[`spontane:${k.id}`]?.nets?.length ?? 0) > 0 && (
          <p class="sorti-seul">
            <Sceau texte="自" taille={30} />
            <span>
              Sorti tout seul en <span lang="ja">組手</span>,{' '}
              {donnees.cartes[`spontane:${k.id}`]!.nets!.length === 1 ? 'une fois' : `${donnees.cartes[`spontane:${k.id}`]!.nets!.length} jours`}.
            </span>
          </p>
        )}
        {e.placer.ouvert && (
          <button class="secondaire large" onClick={() => aller({ nom: 'placer', id: k.id })}>
            <span lang="ja">使</span> Le placer en conversation
          </button>
        )}
        {e.acquis < 4 && (
          <div class="petites-actions">
            <button type="button" onClick={() => sauter(k.id, e.acquis + 1)}>
              Je connais déjà le palier « {PALIERS[e.acquis].nom} » : passer
            </button>
          </div>
        )}
      </section>

      {dansAnki.length > 0 && (
        <section class="bloc">
          <h2 class="section-titre">
            <span lang="ja">自分の文</span> Dans ton Anki · {dansAnki.length}
          </h2>
          <ul class="phrases-anki">
            {dansAnki.slice(0, 4).map((p) => (
              <li key={p.id}>
                <p lang="ja">{phraseJa(p)}</p>
                {p.fr && <p class="doux">{p.fr}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}

      <div class="pied-action" data-sol>
        <button class="lancer" onClick={() => aller({ nom: 'keiko', focus: k.id })}>
          <span lang="ja">稽古する</span>
          <small>Travailler ce kata</small>
        </button>
      </div>
    </main>
  );
}
