// 型 : la carte des kata, par familles, et la page de chaque kata.

import { useLayoutEffect } from 'preact/hooks';
import { phraseJa } from '../anki/notes';
import { SITUATIONS } from '../japon/kit';
import { CATALOGUE, FAMILLES, kataParId } from '../kata/catalogue';
import { avancement, estCommence, etatKata, PALIER_MAX, PALIERS, PLACER_POUR_ACQUERIR, type PalierEx } from '../kata/moteur';
import { aller, retour } from '../route';
import type { Donnees } from '../stockage';
import { Sceau, Traits } from '../ui/ornements';

/** La première phrase du sens, pour les cases de la carte. */
const court = (s: string) => s.split(/ : |\. /)[0].replace(/\.$/, '');

/** Le dernier kata ouvert : sa case reçoit le titre de la fiche au retour. */
let kataChoisi: string | null = null;

export function CarteKata({ donnees }: { donnees: Donnees }) {
  // Au retour d'une fiche, la case du kata revient à l'écran (son nom y revole).
  useLayoutEffect(() => {
    if (kataChoisi) document.querySelector('.case-kata.choisie')?.scrollIntoView({ block: 'center' });
  }, []);
  const etats = new Map(CATALOGUE.map((k) => [k.id, etatKata(k, donnees.cartes)]));
  const commences = [...etats.values()].filter(estCommence).length;
  const paliers = [...etats.values()].reduce((n, e) => n + e.acquis, 0);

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

      {FAMILLES.map((f) => {
        const ks = CATALOGUE.filter((k) => k.famille === f.id);
        if (!ks.length) return null;
        return (
          <section key={f.id} class="famille" data-famille={f.id}>
            <h2 class="section-titre">
              <span lang="ja">{f.ja}</span> {f.fr}
            </h2>
            <ul class="grille-kata">
              {ks.map((k) => {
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
                      <Traits acquis={e.acquis} enCours={avancement(e)} />
                      {e.acquis >= 2 && (
                        <span class="case-sceau">
                          <Sceau texte={PALIERS[e.acquis - 1].ja} taille={26} />
                        </span>
                      )}
                    </a>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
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

  return (
    <main class="page detail-kata">
      <button class="retour" onClick={() => retour({ nom: 'kata' })}>
        ← Kata
      </button>
      <header class="detail-entete">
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
