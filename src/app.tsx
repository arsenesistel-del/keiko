import { useEffect, useState } from 'preact/hooks';
import { ambianceA, dateAffichee, type Ambiance } from './temps';

// ?ambiance=jour ou ?ambiance=soir force l'ambiance (utile pour les captures).
function ambianceForcee(): Ambiance | null {
  const v = new URLSearchParams(location.search).get('ambiance');
  return v === 'jour' || v === 'soir' ? v : null;
}

export function App() {
  const [maintenant, setMaintenant] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setMaintenant(new Date()), 60_000);
    return () => clearInterval(id);
  }, []);

  const ambiance = ambianceForcee() ?? ambianceA(maintenant);
  useEffect(() => {
    document.documentElement.dataset.ambiance = ambiance;
    const fond = getComputedStyle(document.documentElement).getPropertyValue('--fond').trim();
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', fond);
  }, [ambiance]);

  const date = dateAffichee(maintenant);

  return (
    <main class="hub">
      <header class="entete">
        <h1 class="titre" lang="ja">稽古</h1>
        <p class="date">
          <span lang="ja">{date.ja}</span>
          <span class="date-fr">{date.fr}</span>
        </p>
      </header>

      <section class="anneau" aria-label="Anneau du jour">
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <circle class="anneau-fond" cx="60" cy="60" r="52" />
        </svg>
        <p class="anneau-texte" lang="ja">今日</p>
      </section>

      <p class="vide">
        Le hub arrive à la séance 1.
        <br />
        <span lang="ja">千里の道も一歩から</span>
      </p>

      <footer class="compteurs" lang="ja">
        <span>読める <b>·</b></span>
        <span>言える <b>·</b></span>
        <span>書ける <b>·</b></span>
      </footer>
    </main>
  );
}
