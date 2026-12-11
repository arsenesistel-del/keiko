// Le micro : Web Speech API de Chrome (ja-JP), une seule écoute continue pour toute l'appli
// (repris de Kotodama, src/mic.js). Chrome ne redemande pas la permission et l'écoute ne se
// coupe pas d'un exercice à l'autre. Chaque exercice ne lit que ce qui est dit après son départ
// (`armer`). `ecouter` abonne une fonction aux changements d'état.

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
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  start(): void;
  abort(): void;
}

const SR =
  (globalThis as unknown as { SpeechRecognition?: new () => Reconnaissance; webkitSpeechRecognition?: new () => Reconnaissance }).SpeechRecognition ??
  (globalThis as unknown as { webkitSpeechRecognition?: new () => Reconnaissance }).webkitSpeechRecognition;

export const microDisponible = () => !!SR;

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

class Micro {
  private rec: Reconnaissance | null = null;
  private abonnes: (() => void)[] = [];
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

  demarrer(): boolean {
    if (!SR) return false;
    if (this.rec) return true;
    const r = (this.rec = new SR());
    r.lang = 'ja-JP';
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
    this.gestion?.({ fin: '', inter: texte, cands: [texte], pose: false });
    this.gestion?.({ fin: texte, inter: '', cands: [texte], pose: true });
  }
}

export const micro = new Micro();
(globalThis as unknown as { keikoMicro: Micro }).keikoMicro = micro;
