// 聞 et 話 : les espaces qui arrivent, avec ce qu'ils contiendront et quand.

const CONTENU = {
  ecoute: {
    ja: '聞',
    titre: 'Écoute',
    intro: "Comprendre sans sous-titres, à partir de tes propres vidéos et de phrases faites pour toi.",
    a_venir: [
      ['Tes vidéos du lundi et du jeudi', 'découpées phrase par phrase, à écouter sans rien voir', 10],
      ['Dictées', 'sur ton vocabulaire et tes kata', 11],
      ['Le mode trajet', 'mains libres, pour le train : une voix demande, tu réponds', 11],
    ],
  },
  parole: {
    ja: '話',
    titre: 'Parole',
    intro: "Parler pour de vrai : avec le micro, puis avec une IA qui connaît ton japonais.",
    a_venir: [
      ['Le micro', 'tous les kata à l’oral, chronométrés', 3],
      ['Conversations à mission', 'placer un kata, réserver, commander', 7],
      ['Le journal parlé', 'une minute le soir, corrigée', 7],
      ['Le kit Japon', 'konbini, gare, restaurant, hôtel', 6],
      ['Le cycle Riho', 'l’article du lundi, le 4/3/2, la simulation du vendredi', 8],
    ],
  },
} as const;

export function Bientot({ espace }: { espace: keyof typeof CONTENU }) {
  const c = CONTENU[espace];
  return (
    <main class="page bientot">
      <header class="entete-espace">
        <h1 lang="ja">{c.ja}</h1>
        <div>
          <p class="espace-titre">{c.titre}</p>
          <p class="doux">En préparation</p>
        </div>
      </header>
      <p class="intro-espace">{c.intro}</p>
      <ol class="a-venir">
        {c.a_venir.map(([titre, detail, seance]) => (
          <li key={titre}>
            <span class="a-venir-seance">Séance {seance}</span>
            <b>{titre}</b>
            <span class="doux">{detail}</span>
          </li>
        ))}
      </ol>
    </main>
  );
}
