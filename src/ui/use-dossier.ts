// Pose le dossier de la semaine dès que Keiko s'ouvre, puis va chercher le texte de l'article :
// rien à coller, rien à choisir. Sans IA ou sans réseau, le dossier se travaille quand même.

import { useEffect, useRef } from 'preact/hooks';
import { dossierDuMoment, poserDossier, suiviDuDossier } from '../dossier';
import { iaActive, preparerArticle, type Echec } from '../ia';
import { sauverRiho, type Donnees } from '../stockage';

type Poser = (f: (d: Donnees | null) => Donnees | null) => void;

/** Les vérifications automatiques des autres écrans s'en passent. */
const coupe = () => localStorage.getItem('keiko.dossier') === 'non';

/** Une seule demande à la fois, que ce soit l'ouverture de Keiko ou l'écran de l'article qui la fasse. */
let demandeEnCours: Promise<string[] | Echec> | null = null;
export function chercherTexte(url: string): Promise<string[] | Echec> {
  demandeEnCours ??= preparerArticle({ url })
    .then((a) => (typeof a === 'string' ? a : a.paragraphes?.length ? a.paragraphes : ('reseau' as const)))
    .finally(() => (demandeEnCours = null));
  return demandeEnCours;
}

export function useDossier(donnees: Donnees | null, setDonnees: Poser) {
  const demande = useRef(false);
  const m = new Date();
  const dossier = donnees && !coupe() ? dossierDuMoment(m) : undefined;
  const suivi = dossier && suiviDuDossier(donnees!.riho, dossier);

  useEffect(() => {
    if (!dossier || suivi) return;
    setDonnees((d) => {
      if (!d) return d;
      const riho = poserDossier(d.riho, new Date());
      if (riho !== d.riho) sauverRiho(riho);
      return { ...d, riho };
    });
  }, [dossier, !!suivi]);

  const sansTexte = !!suivi && !suivi.article.paragraphes.length;
  useEffect(() => {
    if (!dossier || !sansTexte || demande.current || !iaActive()) return;
    demande.current = true;
    chercherTexte(dossier.url).then((paragraphes) => {
      if (typeof paragraphes === 'string') {
        // Un nouvel essai dans cinq minutes, pas avant : la préparation coûte un appel à l'IA.
        setTimeout(() => (demande.current = false), 5 * 60_000);
        return;
      }
      setDonnees((d) => {
        if (!d) return d;
        const vise = suiviDuDossier(d.riho, dossier);
        const riho = d.riho.map((s) => (s === vise ? { ...s, article: { ...s.article, paragraphes } } : s));
        sauverRiho(riho);
        return { ...d, riho };
      });
    });
  });
}
