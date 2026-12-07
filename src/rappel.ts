// 鈴 Le rappel du soir (20 h, seulement si le 稽古 du jour n'est pas fait) : abonnement Web Push
// de cet appareil auprès du serveur de Keiko.

import { entetes, iaActive, SERVEUR } from './ia';
import { estInstallee, estIOS } from './installer';

export const rappelPossible = () => typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
/** Sur iPhone, les notifications n'existent que pour l'appli installée. */
export const rappelBloqueIOS = () => estIOS() && !estInstallee();

const decoder = (b64: string) => Uint8Array.from(atob(b64.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (b64.length % 4)) % 4)), (c) => c.charCodeAt(0));

async function abonnementActuel(): Promise<PushSubscription | null> {
  const r = await navigator.serviceWorker.getRegistration();
  return (await r?.pushManager.getSubscription()) ?? null;
}

export async function rappelActif(): Promise<boolean> {
  if (!rappelPossible() || Notification.permission !== 'granted') return false;
  return !!(await abonnementActuel());
}

const poster = (chemin: string, corps: unknown) =>
  fetch(`${SERVEUR}${chemin}`, { method: 'POST', headers: entetes(), body: JSON.stringify(corps), signal: AbortSignal.timeout(20_000) });

export async function activerRappel(): Promise<'ok' | 'refuse' | 'sans-ia' | 'erreur'> {
  if (!iaActive()) return 'sans-ia';
  if ((await Notification.requestPermission()) !== 'granted') return 'refuse';
  try {
    const r = await navigator.serviceWorker.ready;
    const { cle } = (await (await fetch(`${SERVEUR}/push/cle`, { signal: AbortSignal.timeout(20_000) })).json()) as { cle: string };
    const a = (await r.pushManager.getSubscription()) ?? (await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: decoder(cle) }));
    const rep = await poster('/push/abonner', { abonnement: a.toJSON() });
    return rep.ok ? 'ok' : 'erreur';
  } catch {
    return 'erreur';
  }
}

export async function desactiverRappel() {
  const a = await abonnementActuel();
  if (!a) return;
  await poster('/push/desabonner', { abonnement: { endpoint: a.endpoint } }).catch(() => null);
  await a.unsubscribe();
}

export const essayerRappel = () => poster('/push/essai', {}).then((r) => r.ok, () => false);
