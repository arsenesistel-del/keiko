// Installer Keiko comme une vraie appli : le navigateur propose l'installation (Chrome, Edge,
// Android) par un évènement qu'on garde pour le bouton du Carnet. Sur iPhone, c'est à la main.

interface Invite extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let invite: Invite | null = null;
const abonnes = new Set<() => void>();
const prevenir = () => abonnes.forEach((f) => f());

if (typeof window !== 'undefined') {
  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    invite = e as Invite;
    prevenir();
  });
  addEventListener('appinstalled', () => {
    invite = null;
    prevenir();
  });
}

export const estInstallee = () =>
  matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: window-controls-overlay)').matches || (navigator as { standalone?: boolean }).standalone === true;

export const estIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

export const peutInstaller = () => !!invite;

export async function installer(): Promise<boolean> {
  if (!invite) return false;
  await invite.prompt();
  const { outcome } = await invite.userChoice;
  invite = null;
  prevenir();
  return outcome === 'accepted';
}

export function suivreInstallation(f: () => void) {
  abonnes.add(f);
  return () => void abonnes.delete(f);
}
