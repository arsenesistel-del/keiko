import { render } from 'preact';
import { registerSW } from 'virtual:pwa-register';
import { App } from './app';
import './installer';
import './style.css';
import './finition.css';
import './kumite.css';
import './interface.css';
import './voie.css';
import './monde.css';
import './dossier.css';
import './gacha.css';
import './village.css';
import { installerEncre } from './ui/encre';

// La nouvelle version s'installe d'elle-même : on la cherche au lancement, au retour sur
// l'appli et toutes les heures, puis la page se recharge (registerType autoUpdate).
registerSW({
  immediate: true,
  onRegisteredSW(_url, r) {
    if (!r) return;
    const chercher = () => r.update().catch(() => {});
    setInterval(chercher, 60 * 60 * 1000);
    document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && chercher());
  },
});
installerEncre();
render(<App />, document.getElementById('app')!);
