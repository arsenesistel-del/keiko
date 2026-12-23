// Le micro de toute l'appli. Par défaut Soniox (micro-soniox.ts), bien plus fiable, en japonais
// comme en français, dès que le serveur de Keiko est branché. En secours, et sans serveur, la
// Web Speech API de Chrome (ja-JP), une seule écoute continue (repris de Kotodama, src/mic.js). Chrome ne redemande pas la permission et l'écoute ne se
// coupe pas d'un exercice à l'autre. Chaque exercice ne lit que ce qui est dit après son départ
// (`armer`). `ecouter` abonne une fonction aux changements d'état.

import { iaActive } from './ia';
import { MicroSoniox, sonioxPossible } from './micro-soniox';
export { attendreMots, journalMicro, type Trace } from './micro-soniox';
import { langueCourante } from './langue';

export interface Entendu {
  /** Ce qui est définitif. */
  fin: string;
  /** Ce qui est encore en cours. */
  inter: string;
  /** La transcription complète, puis les variantes proposées par Chrome. */
  cands: string[];
  /** Définitif et plus rien en cours : on peut juger. */
  pose: boolean;
}

type Gestion = (e: Entendu) => void;

interface Reconnaissance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onspeechstart?: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  start(): void;
  abort(): void;
}

const SR =
  (globalThis as unknown as { SpeechRecognition?: new () => Reconnaissance; webkitSpeechRecognition?: new () => Reconnaissance }).SpeechRecognition ??
  (globalThis as unknown as { webkitSpeechRecognition?: new () => Reconnaissance }).webkitSpeechRecognition;

/** Réglage : 'chrome' force la reconnaissance de Chrome au lieu de Soniox. */
export const CLE_MOTEUR = 'keiko.micro';
export type NomMoteur = 'soniox' | 'chrome';
export const moteurVoulu = (): NomMoteur => (localStorage.getItem(CLE_MOTEUR) === 'chrome' ? 'chrome' : 'soniox');

const sonioxUtilisable = () => sonioxPossible() && iaActive() && moteurVoulu() === 'soniox';

export const microDisponible = () => !!SR || sonioxUtilisable();

/** Délai après l'ouverture pendant lequel un résultat définitif est un reste de l'écoute d'avant. */
const RESTE_MS = 600;

const court = (s: string) => s.replace(/[\s、。！？!?.,]/g, '');

/**
 * Recolle les morceaux d'une écoute. Chrome sur Android répète souvent ce qui précède dans le
 * résultat suivant (« 同僚に », puis « 同僚にホット… ») : un morceau qui reprend tout ce qui est
 * déjà là le remplace au lieu de s'y ajouter, et un morceau déjà présent à la fin n'est pas redoublé.
 */
export function recoller(morceaux: string[]): string {
  let acc = '';
  for (const m of morceaux) {
    if (!m) continue;
    const a = court(acc);
    const b = court(m);
    if (a && b.startsWith(a)) acc = m;
    else if (a && a.endsWith(b)) continue;
    else acc += m;
  }
  return acc;
}

class MicroChrome {
  emettre: () => void = () => {};
  private rec: Reconnaissance | null = null;
  private veut = false;
  actif = false;
  refuse = false;
  private base = 0;
  private longueur = 0;
  private enCours = false;
  private iEnCours = -1;
  private lEnCours = 0;
  private iReport = -1;
  private lReport = 0;
  private gestion: Gestion | null = null;
  private debut = 0;
  /** Chrome signale le début de la parole (onspeechstart) : performance.now à ce moment. */
  debutVoix: number | null = null;

  demarrer(): boolean {
    if (!SR) return false;
    if (this.rec) return true;
    const r = (this.rec = new SR());
    r.lang = langueCourante() === 'es' ? 'es-ES' : 'ja-JP';
    r.continuous = true;
    r.interimResults = true;
    r.maxAlternatives = 5;
    r.onstart = () => {
      if (r !== this.rec) return;
      this.debut = performance.now();
      this.actif = true;
      this.base = this.longueur = 0;
      this.enCours = false;
      this.iEnCours = this.iReport = -1;
      this.emettre();
    };
    r.onspeechstart = () => {
      if (r === this.rec && this.gestion && this.debutVoix === null) this.debutVoix = performance.now();
    };
    r.onend = () => {
      if (r !== this.rec) return;
      this.actif = false;
      this.enCours = false;
      this.emettre();
      if (this.veut && !this.refuse)
        setTimeout(() => {
          try {
            r.start();
          } catch {
            /* déjà relancé */
          }
        }, 120);
    };
    r.onerror = (e) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
        this.refuse = true;
        this.veut = false;
        this.emettre();
      }
    };
    r.onresult = (e) => {
      if (r !== this.rec) return;
      // Juste après l'ouverture, un résultat déjà définitif ne peut pas venir de ce qui vient d'être
      // dit : c'est un reste de l'écoute d'avant (Android le renvoie parfois). On l'oublie.
      if (performance.now() - this.debut < RESTE_MS) for (let j = this.base; j < e.results.length; j++) if (e.results[j].isFinal) this.base = j + 1;
      this.longueur = e.results.length;
      let inter = '';
      let iEnCours = -1;
      let lEnCours = 0;
      const fins: string[][] = [];
      for (let j = 0; j < e.results.length; j++) {
        const x = e.results[j];
        if (!x.isFinal && iEnCours < 0) {
          iEnCours = j;
          lEnCours = x[0].transcript.length;
        }
        if (j < this.base) continue;
        // La phrase précédente peut encore se finaliser : on ne garde que ce qui a été dit après.
        const couper = (t: string) => (j === this.iReport ? (t.length > this.lReport ? t.slice(this.lReport) : '') : t);
        if (x.isFinal) {
          const alts = Array.from(x).map((a) => couper(a.transcript));
          if (j === this.iReport && court(alts[0]).length <= 2) continue;
          fins.push(alts);
        } else inter += couper(x[0].transcript);
      }
      this.enCours = iEnCours >= 0;
      this.iEnCours = iEnCours;
      this.lEnCours = lEnCours;
      if (!this.gestion) return;
      const fin = recoller(fins.map((a) => a[0]));
      const tout = recoller([fin, inter]);
      inter = tout.startsWith(fin) ? tout.slice(fin.length) : inter;
      const cands = [fin + inter];
      fins.forEach((alts, i) => alts.slice(1).forEach((a) => cands.push(recoller([...fins.map((b, k) => (k === i ? a : b[0])), inter]))));
      this.gestion({ fin, inter, cands, pose: !!fin && !inter });
    };
    this.veut = true;
    try {
      r.start();
    } catch {
      /* déjà lancé */
    }
    return true;
  }

  /**
   * Repart de zéro : l'écoute en cours est coupée et oubliée (ses derniers morceaux, qui
   * arrivent parfois après coup, sont ignorés), une nouvelle commence. Pour « Parler » et
   * « Recommencer » : on ne voit que ce qui est dit après l'appui.
   */
  relancer(): boolean {
    if (!SR) return false;
    this.debutVoix = null;
    const ancien = this.rec;
    this.rec = null;
    this.longueur = 0;
    this.enCours = false;
    this.iEnCours = this.iReport = -1;
    this.actif = false;
    this.emettre();
    if (!ancien) return this.demarrer();
    ancien.onresult = null;
    let parti = false;
    const partir = () => {
      if (parti || this.rec) return;
      parti = true;
      this.demarrer();
    };
    ancien.onend = partir;
    ancien.onerror = null;
    try {
      ancien.abort();
    } catch {
      /* déjà arrêtée */
    }
    // Certains navigateurs ne signalent pas la fin d'une écoute coupée.
    setTimeout(partir, 350);
    return true;
  }

  /** Écoute pour un exercice : seul ce qui est dit à partir de maintenant compte. */
  armer(g: Gestion) {
    if (this.enCours && this.iEnCours >= 0) {
      this.base = this.iEnCours;
      this.iReport = this.iEnCours;
      this.lReport = this.lEnCours;
    } else {
      this.base = this.longueur;
      this.iReport = -1;
    }
    this.gestion = g;
  }

  desarmer() {
    this.gestion = null;
  }

  /**
   * Coupe l'écoute et l'oublie (Annuler, Envoyer) : rien de ce qui se dit ensuite n'est gardé,
   * et le prochain « Parler » repart d'une écoute neuve.
   */
  couper() {
    this.gestion = null;
    const ancien = this.rec;
    this.rec = null;
    this.longueur = 0;
    this.enCours = false;
    this.iEnCours = this.iReport = -1;
    this.actif = false;
    if (ancien) {
      ancien.onresult = null;
      ancien.onend = null;
      ancien.onerror = null;
      try {
        ancien.abort();
      } catch {
        /* déjà arrêtée */
      }
    }
    this.emettre();
  }

  arreter() {
    this.veut = false;
    this.gestion = null;
    try {
      this.rec?.abort();
    } catch {
      /* rien */
    }
    this.rec = null;
    this.actif = false;
    this.emettre();
  }

  /** Pour les vérifications automatiques : fait comme si la phrase avait été dite. */
  injecter(texte: string) {
    this.gestion?.({ fin: '', inter: texte, cands: [texte], pose: false });
    this.gestion?.({ fin: texte, inter: '', cands: [texte], pose: true });
  }
}

/**
 * Le micro vu du reste de l'appli : Soniox quand c'est possible, Chrome sinon. Si Soniox tombe
 * en panne (pas de clé, réseau, refus), l'écoute en cours repart aussitôt sur Chrome, et Chrome
 * sert deux minutes avant qu'on réessaie Soniox.
 */
class Micro {
  private chrome = new MicroChrome();
  private soniox = new MicroSoniox();
  private abonnes: (() => void)[] = [];
  /** Soniox est tombé : Chrome jusqu'à cette heure. */
  private panneJusqua = 0;
  private courant: MicroChrome | MicroSoniox | null = null;

  constructor() {
    const emettre = () => this.emettre();
    this.chrome.emettre = emettre;
    this.soniox.emettre = emettre;
    this.soniox.panne = (g) => {
      this.panneJusqua = Date.now() + 2 * 60_000;
      if (this.courant !== this.soniox) return;
      this.courant = this.chrome;
      if (!SR) return this.emettre();
      this.chrome.relancer();
      if (g) this.chrome.armer(g);
      this.emettre();
    };
  }

  /** Le moteur en service : Soniox, Chrome, ou aucun. */
  get moteur(): NomMoteur | null {
    const m = this.courant ?? this.choisir();
    return m === this.soniox ? 'soniox' : m ? 'chrome' : null;
  }

  get actif() {
    return (this.courant ?? this.choisir())?.actif ?? false;
  }

  get refuse() {
    return (this.courant ?? this.choisir())?.refuse ?? false;
  }

  private choisir(): MicroChrome | MicroSoniox | null {
    if (Date.now() > this.panneJusqua && sonioxUtilisable()) return this.soniox;
    return SR ? this.chrome : null;
  }

  /** Le moteur à employer maintenant ; on coupe l'autre s'il tournait. */
  private prendre() {
    const m = this.choisir();
    if (this.courant && this.courant !== m) this.courant.arreter();
    this.courant = m;
    return m;
  }

  demarrer(): boolean {
    return this.prendre()?.demarrer() ?? false;
  }

  relancer(): boolean {
    return this.prendre()?.relancer() ?? false;
  }

  /** Le début de la voix dans l'écoute en cours (performance.now), s'il a été repéré. */
  get debutVoix(): number | null {
    return this.courant?.debutVoix ?? null;
  }

  armer(g: Gestion) {
    (this.courant ?? this.prendre())?.armer(g);
  }

  desarmer() {
    this.courant?.desarmer();
  }

  couper() {
    this.courant?.couper();
  }

  arreter() {
    this.courant?.arreter();
  }

  ecouter(f: () => void) {
    this.abonnes.push(f);
    return () => {
      this.abonnes = this.abonnes.filter((x) => x !== f);
    };
  }

  private emettre() {
    for (const f of this.abonnes) f();
  }

  /** Pour les vérifications automatiques : fait comme si la phrase avait été dite. */
  injecter(texte: string) {
    this.courant?.injecter(texte);
  }
}

export const micro = new Micro();

/**
 * Quand la voix a commencé : au son si le micro l'a repéré, sinon maintenant. Le texte arrive
 * une à deux secondes après la voix (réseau, reconnaissance) : on ne compte pas ce retard.
 */
export const instantVoix = (depuis = 0) => {
  const v = micro.debutVoix;
  return v !== null && v >= depuis ? Math.min(performance.now(), v) : performance.now();
};
(globalThis as unknown as { keikoMicro: Micro }).keikoMicro = micro;
