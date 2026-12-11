// 段位 : la progression. Le rang, la force (力) qui le fait monter, l'échelle des rangs et le
// mur des kata (chaque case se remplit d'encre à mesure des paliers). Une page à part, sombre
// comme le dojo le soir, quelle que soit l'heure : c'est ici que se voit la montée en puissance.

import { useMemo } from 'preact/hooks';
import { FAMILLES } from '../kata/catalogue';
import { PALIERS } from '../kata/moteur';
import { bilanForce, RANGS, versSuivant } from '../rang';
import { aller, retour } from '../route';
import type { Donnees } from '../stockage';
import { FORMES, etapeForcee, formeSuivante } from '../familier/formes';
import { choix, particuleDe, tenueDe } from '../familier/garde-robe';
import { estSoir, Vitrine } from '../familier/vitrine';
import { etapeDe } from '../rang';
import { Compteur, SceauRang } from '../ui/rang';

const nb = (n: number) => n.toLocaleString('fr-FR');

export function RangEcran({ donnees }: { donnees: Donnees }) {
  const b = useMemo(() => bilanForce(donnees.cartes), [donnees.cartes]);
  const v = versSuivant(b.force);
  const familles = FAMILLES.map((f) => ({ ...f, kata: b.parKata.filter((x) => x.kata.famille === f.id) })).filter((f) => f.kata.length);

  return (
    <main class="page plein rang-page">
      <header class="barre-rang">
        <button class="fermer" onClick={() => retour()} aria-label="Retour">
          ✕
        </button>
        <p class="surtitre" lang="ja">
          段位
        </p>
      </header>

      <section class="rang-heros">
        <button class="vers-familier" onClick={() => aller({ nom: 'familier' })} aria-label="Ouvrir sa garde-robe">
          <Vitrine
            pelage={choix().pelage}
            tenue={tenueDe(choix())}
            particule={particuleDe(choix())}
            etape={etapeForcee() ?? etapeDe(v.rang)}
            echelle={5}
            largeur={56}
            hauteur={34}
            soir={estSoir()}
          />
        </button>
        <p class="forme-nom">
          <span lang="ja">{FORMES[etapeDe(v.rang)].ja}</span> {FORMES[etapeDe(v.rang)].nom}
        </p>
        <SceauRang rang={v.rang} taille={96} pose />
        <h1 class="rang-nom">
          <span lang="ja">{v.rang.ja}</span>
          <small>{v.rang.lu}</small>
        </h1>
        <p class="rang-force">
          <span lang="ja">力</span> <Compteur de={0} a={b.force} duree={1100} />
        </p>
        <span class="jauge grande" aria-hidden="true">
          <span class="jauge-plein" style={{ width: `${v.part * 100}%` }} />
        </span>
        <p class="doux">
          {v.suivant ? (
            <>
              Encore <b>{nb(v.manque)}</b> 力 pour <span lang="ja">{v.suivant.ja}</span>
            </>
          ) : (
            'Le plus haut rang. Le mur peut encore se remplir.'
          )}
        </p>
      </section>

      <section class="formes">
        <h2 class="section-titre">
          {choix().nom || 'Ton familier'} <span lang="ja">狐</span>
        </h2>
        <p class="doux">
          {FORMES[etapeDe(v.rang)].dit}{' '}
          {formeSuivante(v.rang) ? (
            <>
              Prochaine forme, <span lang="ja">{formeSuivante(v.rang)!.forme.ja}</span>, au rang{' '}
              <span lang="ja">{formeSuivante(v.rang)!.rang.ja}</span>.
            </>
          ) : null}
        </p>
        <button class="lien-familier" onClick={() => aller({ nom: 'familier' })}>
          <span lang="ja">狐の間</span> Sa garde-robe : pelages et accessoires à débloquer
          <span aria-hidden="true">›</span>
        </button>
        <ol class="formes-liste">
          {FORMES.map((f, k) => (
            <li key={f.ja} class={k < etapeDe(v.rang) ? 'atteint' : k === etapeDe(v.rang) ? 'actuel' : 'a-venir'}>
              <span lang="ja">{k <= etapeDe(v.rang) ? f.ja : '？'}</span>
            </li>
          ))}
        </ol>
      </section>

      <section class="rang-sources">
        <h2 class="section-titre">
          Ce qui fait monter <span lang="ja">力</span>
        </h2>
        <ul>
          <li>
            <span class="source-ja" lang="ja">
              型
            </span>
            <span>
              <b>Chaque palier acquis</b>
              <small>Remettre 1, Transformer 2, Construire 3, Répondre 4, Placer 5</small>
            </span>
            <em>{nb(b.paliers)}</em>
          </li>
          <li class="source-oral">
            <span class="source-ja" lang="ja">
              声
            </span>
            <span>
              <b>À l’oral, ça compte double</b>
              <small>Un palier acquis au micro rapporte deux fois plus</small>
            </span>
            <em>+{nb(b.forceOrale)}</em>
          </li>
          <li>
            <span class="source-ja" lang="ja">
              旅
            </span>
            <span>
              <b>Kit Japon</b>
              <small>1 pour deux phrases de voyage réussies</small>
            </span>
            <em>+{nb(b.kit)}</em>
          </li>
        </ul>
        <p class="rang-stats">
          <span>
            <b>{b.commences}</b> kata commencés
          </span>
          <span>
            <b>{b.maitrises}</b> jusqu’à Répondre
          </span>
          <span>
            <b>{b.bequillesTombees}</b> <span lang="ja">杖</span> béquilles tombées
          </span>
        </p>
      </section>

      <section class="echelle">
        <h2 class="section-titre">
          L’échelle <span lang="ja">番付</span>
        </h2>
        <ol class="echelle-liste">
          {RANGS.map((r) => (
            <li key={r.n} class={r.n < v.rang.n ? 'atteint' : r.n === v.rang.n ? 'actuel' : 'a-venir'}>
              <span lang="ja">{r.ja}</span>
              <small>{nb(r.seuil)}</small>
            </li>
          ))}
        </ol>
      </section>

      <section class="mur">
        <h2 class="section-titre">
          Le mur des kata <span lang="ja">壁</span>
        </h2>
        <p class="mur-legende">
          {PALIERS.map((p, i) => (
            <span key={p.n}>
              <i class={`m${i + 1}`} /> {p.nom}
            </span>
          ))}
          <span>
            <i class="m-oral" /> à l’oral
          </span>
        </p>
        {familles.map((f) => (
          <div key={f.id} class="mur-famille" data-famille={f.id}>
            <p class="mur-titre" lang="ja">
              {f.ja}
            </p>
            <ul class="mur-cases">
              {f.kata.map((x) => (
                <li key={x.kata.id}>
                  <a
                    href={`#/kata/${x.kata.id}`}
                    class={`mur-case m${x.etat.acquis}${x.oraux ? ' oral' : ''}${x.etat.vus || x.etat.saut ? ' vu' : ''}`}
                    title={`${x.kata.ja} : ${x.etat.acquis} palier${x.etat.acquis > 1 ? 's' : ''}`}
                    onClick={(e) => (e.preventDefault(), aller({ nom: 'kata-detail', id: x.kata.id }))}
                  >
                    <span lang="ja">{x.kata.ja.replace(/^～/, '')}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>
    </main>
  );
}
