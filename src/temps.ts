// Le temps de Keiko : la journée commence à 4 h (comme dans Kotodama),
// et l'ambiance passe du jour (papier et encre) au soir (lanterne) selon l'heure.

export type Ambiance = 'jour' | 'soir';

/** Heure où commence une nouvelle journée de pratique. */
export const DEBUT_JOURNEE = 4;
/** Le soir va de 19 h à 7 h. */
export const DEBUT_SOIR = 19;
export const FIN_SOIR = 7;

export function ambianceA(date: Date): Ambiance {
  const h = date.getHours();
  return h >= DEBUT_SOIR || h < FIN_SOIR ? 'soir' : 'jour';
}

/** Clé AAAA-MM-JJ de la journée de pratique (une séance à 2 h compte pour la veille). */
export function cleJour(date: Date): string {
  const d = new Date(date.getTime());
  if (d.getHours() < DEBUT_JOURNEE) d.setDate(d.getDate() - 1);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const jj = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${jj}`;
}

const JOURS_JA = ['日', '月', '火', '水', '木', '金', '土'];
const JOURS_FR = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];

/** « 12月6日（土） » et « samedi », d'après la journée de pratique. */
export function dateAffichee(date: Date): { ja: string; fr: string } {
  const [a, m, j] = cleJour(date).split('-').map(Number);
  const d = new Date(a, m - 1, j);
  return { ja: `${m}月${j}日（${JOURS_JA[d.getDay()]}）`, fr: JOURS_FR[d.getDay()] };
}
