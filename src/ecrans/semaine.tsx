// 週 Ta semaine : le défi de la semaine, cette semaine face à la précédente, et huit semaines en
// courbe. On y vient en touchant les jours de la semaine sur l'accueil, ou depuis le Carnet.

import { useMemo } from 'preact/hooks';
import { avancementDefi, defiDeLaSemaine, defiReleve, ecart, memePeriode, semaines, type Semaine } from '../bilan';
import { OBJECTIF_SEMAINE } from '../journal';
import { retour } from '../route';
import type { Donnees } from '../stockage';
import { Sceau } from '../ui/ornements';
import { Compteur } from '../ui/rang';

const nb = (n: number) => n.toLocaleString('fr-FR');
const court = (k: string) => {
  const [, m, j] = k.split('-').map(Number);
  return `${j}/${m}`;
};

export function SemaineEcran({ donnees, maintenant = new Date() }: { donnees: Donnees; maintenant?: Date }) {
  const huit = useMemo(() => semaines(donnees.journal, maintenant, 8), [donnees.journal]);
  const defi = useMemo(() => defiDeLaSemaine(donnees.journal, maintenant), [donnees.journal]);
  const cette = huit[7];
  const avant = useMemo(() => memePeriode(donnees.journal, maintenant), [donnees.journal]);
  const releve = defiReleve(defi);
  const part = avancementDefi(defi);
  const taux = (s: Semaine) => (s.exercices ? Math.round((100 * s.justes) / s.exercices) : 0);

  const tuiles: { ja: string; nom: string; val: number; avant: number; unite?: string; mieuxBas?: boolean }[] = [
    { ja: '日', nom: 'jours de pratique', val: cette.jours, avant: avant.jours },
    { ja: '型', nom: 'exercices', val: cette.exercices, avant: avant.exercices },
    { ja: '話', nom: 'phrases dites au micro', val: cette.dites, avant: avant.dites },
    { ja: '字', nom: 'caractères tapés', val: cette.caracteres, avant: avant.caracteres },
    { ja: '聞', nom: 'phrases répétées à l’oreille', val: cette.dictees, avant: avant.dictees },
    { ja: '正', nom: 'de réponses justes', val: taux(cette), avant: taux(avant), unite: '%' },
  ];

  const max = Math.max(10, ...huit.map((s) => s.exercices));
  const L = 300;
  const H = 120;
  const pas = L / huit.length;

  return (
    <main class="page plein semaine-page">
      <header class="barre-rang">
        <button class="fermer" onClick={() => retour()} aria-label="Retour">
          ✕
        </button>
        <p class="surtitre">
          <span lang="ja">週</span> Ta semaine · du {court(cette.debut)}
        </p>
      </header>

      <section class={`carte defi-carte${releve ? ' releve' : ''}`} data-defi={defi.id} data-sol>
        <p class="surtitre">Le défi de la semaine</p>
        <div class="defi-tete">
          <span class="defi-kanji" lang="ja">
            {defi.ja}
          </span>
          <div>
            <h1 class="defi-titre">{defi.titre}</h1>
            <p class="doux">{defi.dit}</p>
          </div>
          {releve && <Sceau texte="達" taille={56} pose />}
        </div>
        <span class="jauge grande" aria-hidden="true">
          <span class="jauge-plein" style={{ width: `${part * 100}%` }} />
        </span>
        <p class="defi-compte">
          <strong>
            <Compteur de={0} a={defi.fait} duree={800} />
          </strong>{' '}
          {defi.id === 'reflexe' ? `${defi.unite} · but ${defi.but} s ou moins` : `/ ${nb(defi.but)} ${defi.unite}`}
        </p>
        <p class="doux petit">{releve ? 'Relevé. Le prochain arrive lundi.' : 'Un défi raté ne coûte rien : rien ne redescend.'}</p>
      </section>

      <p class="doux petit semaine-note">Les écarts comparent à la semaine d’avant, arrêtée au même jour.</p>
      <section class="semaine-tuiles">
        {tuiles.map((t, i) => {
          const e = ecart(t.val, t.avant);
          const sens = e === '=' ? 'egal' : e.startsWith('+') ? 'hausse' : 'baisse';
          return (
            <div class="tuile-stat" key={t.nom}>
              <span class="tuile-ja" lang="ja">
                {t.ja}
              </span>
              <strong>
                <Compteur de={0} a={t.val} duree={800} delai={i * 70} />
                {t.unite}
              </strong>
              <small>{t.nom}</small>
              <em class={`ecart ${sens}`} title="Face à la semaine d’avant, au même jour">
                {e}
                {e !== '=' && t.unite}
              </em>
            </div>
          );
        })}
      </section>

      <section class="carte courbe-carte">
        <p class="surtitre">Huit semaines</p>
        <svg class="courbe" viewBox={`0 0 ${L} ${H + 22}`} role="img" aria-label="Exercices et jours de pratique sur huit semaines">
          <line x1="0" x2={L} y1={H - (OBJECTIF_SEMAINE / 7) * H} y2={H - (OBJECTIF_SEMAINE / 7) * H} class="courbe-objectif" />
          {huit.map((s, k) => {
            const h = (s.exercices / max) * (H - 10);
            return (
              <g key={s.debut} style={{ '--k': k }}>
                <rect
                  class={`courbe-barre${k === 7 ? ' cette' : ''}`}
                  x={k * pas + pas * 0.2}
                  y={H - h}
                  width={pas * 0.6}
                  height={Math.max(h, 1)}
                  rx="3"
                />
                <text x={k * pas + pas / 2} y={H + 15} class="courbe-date">
                  {court(s.debut)}
                </text>
              </g>
            );
          })}
          <polyline class="courbe-jours" points={huit.map((s, k) => `${k * pas + pas / 2},${H - (s.jours / 7) * H}`).join(' ')} />
          {huit.map((s, k) => (
            <circle key={s.debut} class="courbe-point" cx={k * pas + pas / 2} cy={H - (s.jours / 7) * H} r="3.5" />
          ))}
        </svg>
        <p class="legende">
          <span class="legende-barre" /> exercices <span class="legende-point" /> jours de pratique <span class="legende-trait" /> objectif{' '}
          {OBJECTIF_SEMAINE}/7
        </p>
      </section>
    </main>
  );
}
