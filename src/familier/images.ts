// Les images rendues d'avance (décors, planches de techniques) : chargées une fois, puis gardées.

const demandes = new Map<string, Promise<HTMLImageElement | null>>();
const pretes = new Map<string, HTMLImageElement>();

export function charger(src: string): Promise<HTMLImageElement | null> {
  const deja = demandes.get(src);
  if (deja) return deja;
  if (typeof Image === 'undefined') return Promise.resolve(null);
  const p = new Promise<HTMLImageElement | null>((ok) => {
    const i = new Image();
    i.onload = () => {
      pretes.set(src, i);
      ok(i);
    };
    i.onerror = () => {
      // Hors ligne la première fois : on réessaiera un peu plus tard.
      setTimeout(() => demandes.delete(src), 4000);
      ok(null);
    };
    i.src = src;
  });
  demandes.set(src, p);
  return p;
}
/** L'image si elle est là ; sinon on la demande, et ce sera pour une prochaine fois. */
export function image(src: string): HTMLImageElement | null {
  const i = pretes.get(src);
  if (!i) void charger(src);
  return i ?? null;
}
