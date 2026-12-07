// La section « Installer » du Carnet.

import { useEffect, useState } from 'preact/hooks';
import { estInstallee, estIOS, installer, peutInstaller, suivreInstallation } from '../installer';

export function Installation() {
  const [, maj] = useState(0);
  useEffect(() => suivreInstallation(() => maj((n) => n + 1)), []);

  if (estInstallee()) return <p class="doux">Keiko est installée sur cet appareil : elle s’ouvre comme une appli, même hors ligne.</p>;
  if (peutInstaller())
    return (
      <>
        <p class="doux">Une icône sur l’écran d’accueil ou le bureau, une fenêtre à elle, et le hors-ligne.</p>
        <button class="secondaire large" onClick={() => installer()}>
          Installer Keiko
        </button>
      </>
    );
  if (estIOS())
    return <p class="doux">Sur iPhone : dans Safari, touche le bouton Partager, puis « Sur l’écran d’accueil ».</p>;
  return <p class="doux">Dans Chrome ou Edge : menu ⋮, puis « Installer Keiko » (ou « Ajouter à l’écran d’accueil » sur Android).</p>;
}
