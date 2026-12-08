// L'encre au toucher : une goutte qui s'étale depuis le doigt sur les boutons principaux,
// comme un pinceau posé sur le papier. Rien avec « réduire les animations ».

const CIBLES = '.principal, .lancer, .secondaire, .bande-rang, .pour-finir, .lien-familier, .prochain, .bequille-suivante, .objet, .case-kata';

export function installerEncre() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  addEventListener(
    'pointerdown',
    (e) => {
      const el = (e.target as Element | null)?.closest?.(CIBLES) as HTMLElement | null;
      if (!el || (el as HTMLButtonElement).disabled) return;
      const r = el.getBoundingClientRect();
      const cadre = document.createElement('span');
      cadre.className = 'encre-cadre';
      const goutte = document.createElement('span');
      goutte.className = 'encre-goutte';
      const d = Math.hypot(r.width, r.height) * 2;
      goutte.style.cssText = `left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px;width:${d}px;height:${d}px`;
      cadre.appendChild(goutte);
      if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
      el.appendChild(cadre);
      setTimeout(() => cadre.remove(), 700);
    },
    { passive: true },
  );
}
