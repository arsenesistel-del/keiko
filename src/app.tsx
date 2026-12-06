import { useCallback, useEffect, useState } from 'preact/hooks';
import { Hub } from './ecrans/hub';
import { Import } from './ecrans/import';
import { Seance } from './ecrans/seance';
import { journeeVide, type Journee } from './journal';
import { charger, sauverJournee, type Donnees } from './stockage';
import { ambianceA, cleJour, type Ambiance } from './temps';

// ?ambiance=jour ou ?ambiance=soir force l'ambiance (utile pour les captures).
function ambianceForcee(): Ambiance | null {
  const v = new URLSearchParams(location.search).get('ambiance');
  return v === 'jour' || v === 'soir' ? v : null;
}

export type Ecran = 'hub' | 'seance' | 'import';

export function App() {
  const [maintenant, setMaintenant] = useState(() => new Date());
  const [donnees, setDonnees] = useState<Donnees | null>(null);
  const [ecran, setEcranBrut] = useState<Ecran>('hub');
  // Au-delà des nouvelles du jour, s'il veut continuer : pas de plafond.
  const [sansLimite, setSansLimite] = useState(false);
  const setEcran = (e: Ecran, libre = false) => {
    setSansLimite(libre);
    setEcranBrut(e);
  };

  useEffect(() => {
    const id = setInterval(() => setMaintenant(new Date()), 60_000);
    charger().then(setDonnees, () =>
      setDonnees({ phrases: [], cartes: {}, journal: {}, ecrites: [] }),
    );
    return () => clearInterval(id);
  }, []);

  const ambiance = ambianceForcee() ?? ambianceA(maintenant);
  useEffect(() => {
    document.documentElement.dataset.ambiance = ambiance;
    const fond = getComputedStyle(document.documentElement).getPropertyValue('--fond').trim();
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', fond);
  }, [ambiance]);

  /** Modifie la journée de pratique en cours et l'enregistre. */
  const changerJournee = useCallback((f: (j: Journee) => Journee) => {
    setDonnees((d) => {
      if (!d) return d;
      const jour = cleJour(new Date());
      const j = f({ ...journeeVide(), ...d.journal[jour] });
      sauverJournee(jour, j);
      return { ...d, journal: { ...d.journal, [jour]: j } };
    });
  }, []);

  if (!donnees) return <main class="ecran" />;

  if (ecran === 'import')
    return (
      <Import
        onFin={async (recharger) => {
          if (recharger) setDonnees(await charger());
          setEcran('hub');
        }}
      />
    );

  if (ecran === 'seance')
    return (
      <Seance
        donnees={donnees}
        sansLimite={sansLimite}
        setDonnees={setDonnees}
        changerJournee={changerJournee}
        onFin={() => {
          setMaintenant(new Date());
          setEcran('hub');
        }}
      />
    );

  return <Hub donnees={donnees} maintenant={maintenant} changerJournee={changerJournee} aller={setEcran} />;
}
