// Les ornements de Keiko : le sceau vermillon (la seule couleur, pour la réussite),
// les traits de pinceau des paliers, la barre de progression en trait d'encre.

import { PALIERS } from '../kata/moteur';

/** Le sceau (判子) : posé quand un palier est acquis ou que l'anneau se ferme. */
export function Sceau({ texte, taille = 64, pose = false }: { texte: string; taille?: number; pose?: boolean }) {
  const long = [...texte].length;
  return (
    <svg class={`sceau${pose ? ' pose' : ''}`} viewBox="0 0 100 100" width={taille} height={taille} role="img" aria-label={`Sceau ${texte}`}>
      <defs>
        <filter id="encre-sceau" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="3.5" />
        </filter>
      </defs>
      <g filter="url(#encre-sceau)">
        <rect x="7" y="7" width="86" height="86" rx="12" class="sceau-fond" />
        <rect x="14" y="14" width="72" height="72" rx="7" class="sceau-cadre" />
        <text
          x="50"
          y="52"
          text-anchor="middle"
          dominant-baseline="central"
          class="sceau-texte"
          style={{ fontSize: `${long > 2 ? 26 : long > 1 ? 34 : 50}px` }}
          lang="ja"
          {...(long > 2 ? { textLength: 60, lengthAdjust: 'spacingAndGlyphs' } : {})}
        >
          {texte}
        </text>
      </g>
    </svg>
  );
}

/** Cinq traits de pinceau, un par palier : pleins si acquis, à moitié si en cours. */
export function Traits({ acquis, enCours = 0 }: { acquis: number; enCours?: number }) {
  return (
    <span class="traits" role="img" aria-label={`${acquis} palier${acquis > 1 ? 's' : ''} sur 5`}>
      {PALIERS.map((p, i) => (
        <span
          key={p.n}
          class={i < acquis ? 'trait plein' : i === acquis && enCours > 0 ? 'trait entame' : 'trait'}
          style={i === acquis && enCours > 0 ? { '--part': String(Math.min(1, enCours)) } : undefined}
        />
      ))}
    </span>
  );
}

/** Barre de progression en trait de pinceau. */
export function Pinceau({ part, feu = false }: { part: number; feu?: boolean }) {
  return (
    <div class={`pinceau${feu ? ' feu' : ''}`} aria-hidden="true">
      <div style={{ width: `${Math.max(0, Math.min(1, part)) * 100}%` }}>{part > 0 && <i class="pointe" key={part} />}</div>
    </div>
  );
}
