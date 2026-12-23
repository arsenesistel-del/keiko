// 道 Outils : tout ce qui n'est pas la séance du jour, rangé par usage. On y vient quand on
// en a besoin ; l'accueil, lui, ne montre que le 稽古 et la trace du jour.

import { articleCourant } from '../riho';
import { aller, type Route } from '../route';
import { episodeCourant } from '../saga';
import type { Donnees } from '../stockage';

interface Outil {
  route: Route;
  ja: string;
  nom: string;
  dit: string;
  couleur: string;
}

export function Outils({ donnees }: { donnees: Donnees }) {
  const riho = articleCourant(donnees.riho);
  const saga = episodeCourant(donnees.saga);
  const groupes: { titre: string; outils: Outil[] }[] = [
    {
      titre: 'Le cours de Riho',
      outils: [
        {
          route: { nom: 'article' },
          ja: '読',
          nom: 'L’article de la semaine',
          dit: riho ? riho.article.titre : 'Le lire, dire ses phrases, le raconter',
          couleur: 'ai',
        },
        {
          route: { nom: 'kumite', riho: true },
          ja: '稽古前',
          nom: 'Riho virtuelle',
          dit: 'Répéter le cours, au micro, avant le vrai',
          couleur: 'sakura',
        },
        {
          route: { nom: 'cours' },
          ja: '録',
          nom: 'Ton cours, audité',
          dit: 'L’enregistrement transcrit, ta part de français, le bilan',
          couleur: 'fuji',
        },
      ],
    },
    {
      titre: 'Écouter',
      outils: [
        { route: { nom: 'video' }, ja: '観', nom: 'Une vidéo', dit: 'Ta youtubeuse, passage par passage', couleur: 'fuji' },
        { route: { nom: 'dictee' }, ja: '聞', nom: 'Dictée', dit: 'Huit phrases à l’oreille', couleur: 'sora' },
      ],
    },
    {
      titre: 'Parler',
      outils: [
        { route: { nom: 'jardin' }, ja: '箱庭', nom: 'Le jardin', dit: 'Un petit monde qui fait ce que tu dis', couleur: 'matcha' },
        { route: { nom: 'kumite' }, ja: '組手', nom: 'Oral libre', dit: 'Six phrases avec Haruto, bilan à la fin', couleur: 'ai' },
        { route: { nom: 'trajet' }, ja: '行', nom: 'Mains libres', dit: 'La voix demande, tu réponds', couleur: 'matcha' },
        { route: { nom: 'journal' }, ja: '日記', nom: 'Ta journée', dit: 'Quelques lignes dites, corrigées', couleur: 'yamabuki' },
      ],
    },
    {
      titre: 'Lire',
      outils: [{ route: { nom: 'saga' }, ja: '物', nom: 'La Saga', dit: saga ? saga.titre : 'Tirer des phrases d’un épisode', couleur: 'cha' }],
    },
  ];

  return (
    <main class="page outils">
      <button class="retour" onClick={() => history.back()}>
        ← Carnet
      </button>
      <header class="entete-espace">
        <h1 lang="ja">道</h1>
        <div>
          <p class="espace-titre">Outils</p>
          <p class="doux">La séance du jour en prend déjà le meilleur. Ici, pour y aller à la main.</p>
        </div>
      </header>
      {groupes.map((g) => (
        <section key={g.titre} class="bloc outils-groupe">
          <p class="surtitre">{g.titre}</p>
          <div class="outils-liste">
            {g.outils.map((o) => (
              <button key={o.nom} class={`entree ${o.couleur} entree-large`} onClick={() => aller(o.route)}>
                <span lang="ja" class="entree-kanji">
                  {o.ja}
                </span>
                <span class="entree-texte">
                  <strong>{o.nom}</strong>
                  <small>{o.dit}</small>
                </span>
              </button>
            ))}
          </div>
        </section>
      ))}
    </main>
  );
}
