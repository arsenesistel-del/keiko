// 先生の言葉 Toutes les phrases de Riho : où en est chacune, et de quoi en retirer une. Ouvert par
// un lien (#/redites/<paquet>), l'écran montre d'abord les phrases à ajouter.

import { useMemo, useState } from 'preact/hooks';
import { cleRedite, deballer, fusionnerRedites, JOURS_REDITE, NEUVES_PAR_LECON, toutesRedites, vientSeule, type Redite } from '../redites';
import { iaActive } from '../ia';
import { aller, retour } from '../route';
import { sonSceau } from '../sons';
import { sauverRedites, type Donnees } from '../stockage';
import { TexteJa } from '../ui/furigana';
import { parler } from '../voix';
import '../retour.css';
import '../regles.css';

const jourDe = (le: string) => new Date(`${le}T12:00:00`).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });

interface Props {
  paquet?: string;
  donnees: Donnees;
  setDonnees: (f: (d: Donnees | null) => Donnees | null) => void;
  onChange: () => void;
}

export function ReditesEcran({ paquet, donnees, setDonnees, onChange }: Props) {
  const [aRetirer, setARetirer] = useState<string | null>(null);
  const [copie, setCopie] = useState(false);
  /** null : le bouton seul ; sinon la case où coller à la main, et ce qui n'a pas marché. */
  const [collage, setCollage] = useState<string | null>(null);
  const recues = useMemo(() => (paquet ? deballer(paquet) : []), [paquet]);
  const toutes = toutesRedites(donnees);
  const connues = new Set((donnees.redites ?? []).map((r) => r.id));
  const nouvelles = recues.filter((r) => !connues.has(r.id));

  function garder(ajout: Redite[]) {
    setDonnees((d) => {
      if (!d) return d;
      const redites = fusionnerRedites(d.redites ?? [], ajout);
      sauverRedites(redites);
      return { ...d, redites };
    });
    onChange();
  }

  function ouvrirLien(texte: string) {
    const m = /#\/redites\/([\w-]+)/.exec(texte);
    if (!m) return setCollage('Je ne trouve pas de lien là-dedans. Colle-le ici en entier.');
    setCollage(null);
    aller({ nom: 'redites', paquet: m[1] });
  }

  const tete = (
    <header class="barre-rang">
      <button class="fermer" onClick={() => retour({ nom: 'retour' })} aria-label="Retour">
        ✕
      </button>
      <p class="surtitre">
        <span lang="ja">先生の言葉</span> Les phrases de Riho
      </p>
    </header>
  );

  // Un autre navigateur (celui qu'une appli ouvre toute seule) a son propre stockage : y ajouter les
  // phrases ne servirait à rien, les leçons sont ailleurs.
  if (paquet && recues.length && !iaActive() && !Object.keys(donnees.cartes).length)
    return (
      <main class="page plein voie-page redites-page">
        {tete}
        <section class="retour-verdict">
          <h1>Tes leçons ne sont pas ici</h1>
          <p>
            Ce lien s’est ouvert dans un autre navigateur que ton Keiko. Copie-le, ouvre Keiko comme d’habitude, puis touche « Ton retour » sur
            l’accueil, « Les phrases de Riho », et touche « Coller un lien ».
          </p>
        </section>
        <button class="principal plein-large" onClick={() => navigator.clipboard.writeText(location.href).then(() => setCopie(true))}>
          {copie ? 'Lien copié' : 'Copier le lien'}
        </button>
      </main>
    );

  if (paquet)
    return (
      <main class="page plein voie-page redites-page">
        {tete}
        <section class="retour-verdict">
          <h1>
            {!recues.length
              ? 'Ce lien est abîmé'
              : nouvelles.length
                ? `${nouvelles.length} phrase${nouvelles.length > 1 ? 's' : ''} du cours`
                : 'Tu les as déjà'}
          </h1>
          <p>
            {!recues.length
              ? 'Il manque un morceau. Demande à Claude de te le redonner.'
              : nouvelles.length
                ? `Ton cours du ${jourDe(recues[0].le)}. Keiko t’en apprend ${NEUVES_PAR_LECON} par leçon, puis te les redemande les jours suivants.`
                : 'Ces phrases sont déjà dans tes leçons.'}
          </p>
        </section>
        <button
          class="principal plein-large"
          onClick={() => {
            if (nouvelles.length) {
              garder(nouvelles);
              sonSceau();
            }
            aller({ nom: 'redites' }, true);
          }}
        >
          {nouvelles.length ? 'Ajouter à mes leçons' : 'Voir mes phrases'}
        </button>
        {nouvelles.length > 0 && (
          <ul class="redites-liste carte">
            {nouvelles.map((r) => (
              <li key={r.id}>
                <p lang="ja">{r.ja}</p>
                <small>{r.fr}</small>
              </li>
            ))}
          </ul>
        )}
      </main>
    );

  const cours = [...new Set(toutes.map((r) => r.le))].sort().reverse();
  const seules = toutes.filter((r) => vientSeule(donnees.cartes[cleRedite(r.id)])).length;
  return (
    <main class="page plein voie-page redites-page">
      {tete}
      <section class="retour-verdict">
        <h1>{toutes.length ? `${seules} sur ${toutes.length} viennent seules` : 'Pas encore de phrases'}</h1>
        <p>
          {toutes.length
            ? `Une phrase est à toi quand tu l’as dite de mémoire, et vite, ${JOURS_REDITE} jours différents. Après la première fois, Keiko te demande la même tournure avec une autre idée.`
            : 'Importe un cours enregistré : Keiko relève les phrases que Riho t’a données, et te les fait redire dans tes leçons.'}
        </p>
      </section>
      {!toutes.length && (
        <button class="principal plein-large" onClick={() => aller({ nom: 'cours' })}>
          Importer un cours
        </button>
      )}
      {cours.map((le) => (
        <section class="carte" key={le}>
          <h2 class="voie-titre">Cours du {jourDe(le)}</h2>
          <ul class="redites-liste">
            {toutes
              .filter((r) => r.le === le)
              .map((r) => {
                const n = Math.min(JOURS_REDITE, donnees.cartes[cleRedite(r.id)]?.nets?.length ?? 0);
                return (
                  <li key={r.id} class={n >= JOURS_REDITE ? 'tenue' : ''}>
                    <div class="redite-ligne">
                      <p lang="ja">
                        <TexteJa texte={r.ja} mode="toucher" />
                      </p>
                      <button class="voix" onClick={() => parler(r.ja, 'riho')} aria-label="Écouter">
                        ♪
                      </button>
                    </div>
                    <small>{r.fr}</small>
                    <div class="redite-pied">
                      <span class="retour-jours" aria-label={`${n} jours réussis sur ${JOURS_REDITE}`}>
                        {Array.from({ length: JOURS_REDITE }, (_, i) => (
                          <i key={i} class={i < n ? 'fait' : ''} />
                        ))}
                      </span>
                      <button
                        class="redite-retirer"
                        onClick={() => {
                          if (aRetirer !== r.id) return setARetirer(r.id);
                          garder([{ ...r, retiree: true }]);
                        }}
                      >
                        {aRetirer === r.id ? 'Oui, la retirer' : 'Retirer'}
                      </button>
                    </div>
                  </li>
                );
              })}
          </ul>
        </section>
      ))}
      {collage === null ? (
        <button
          class="secondaire plein-large"
          onClick={() =>
            (navigator.clipboard?.readText?.() ?? Promise.reject()).then(ouvrirLien, () =>
              setCollage('Le presse-papiers est fermé. Colle le lien ici.'),
            )
          }
        >
          Coller un lien
        </button>
      ) : (
        <label class="redites-coller">
          {collage}
          <input
            class="champ"
            placeholder="https://…"
            autocomplete="off"
            onInput={(e) => /#\/redites\/[\w-]+/.test(e.currentTarget.value) && ouvrirLien(e.currentTarget.value)}
          />
        </label>
      )}
    </main>
  );
}
