// Le micro par Soniox (temps réel) : le son du micro part en direct chez Soniox par un
// WebSocket, avec une clé temporaire donnée par le serveur de Keiko (la vraie clé n'arrive
// jamais dans le navigateur). Japonais et français mêlés. Le micro ne s'ouvre que pendant une
// écoute (« Parler », dictée) : rien ne part hors de là, et ce qui est dit avant que la
// connexion soit prête est gardé puis envoyé.

import { SERVEUR, entetes } from './ia';
import type { Entendu } from './micro';
import { langueCourante } from './langue';

const ADRESSE = 'wss://stt-rt.soniox.com/transcribe-websocket';
const MODELE = 'stt-rt-v6';
/** Le son envoyé : 16 kHz, mono, 16 bits. Assez pour la voix, trois fois moins lourd que 48 kHz. */
const TAUX = 16000;

type Gestion = (e: Entendu) => void;

interface Jeton {
  text: string;
  is_final?: boolean;
}

/** Un caractère japonais (kana, kanji, ー, chiffres pleine chasse). */
const JA = /[\u3040-\u30ff\u3400-\u9fff\uff10-\uff19々ー]/;
const PONCT = /[、。，．,.？！?!…]/;

/**
 * Le texte de Soniox tel qu'on le relit : sans la ponctuation qu'il ajoute après un mot japonais
 * (« 、 », « 。 », « ? »), sans espace entre deux mots japonais. Le français garde la sienne.
 */
export function nettoyer(t: string): string {
  const c = [...t];
  let r = '';
  for (let k = 0; k < c.length; k++) {
    const x = c[k];
    const avant = r.replace(/\s+$/, '').slice(-1);
    if (PONCT.test(x) && (!avant || JA.test(avant))) continue;
    if (/\s/.test(x)) {
      const apres = c.slice(k + 1).find((y) => !/\s/.test(y)) ?? '';
      if (!avant || (JA.test(avant) && (JA.test(apres) || PONCT.test(apres)))) continue;
    }
    r += x;
  }
  return r;
}

/** Les jetons spéciaux de Soniox (<end> fin de phrase, <fin> finalisation) ne sont pas du texte. */
const special = (t: string) => /^<\w+>$/.test(t.trim());

/** Une réponse de Soniox : ce qui devient définitif s'ajoute, ce qui est en cours remplace l'ancien. */
export function lireReponse(r: { tokens?: Jeton[] }, fin: string): { fin: string; inter: string } {
  let inter = '';
  for (const t of r.tokens ?? []) {
    if (!t.text || special(t.text)) continue;
    if (t.is_final) fin += t.text;
    else inter += t.text;
  }
  return { fin, inter };
}

/** Rééchantillonne vers 16 kHz (moyenne sur chaque pas : filtre simple contre le repliement). */
export class Reechantillonneur {
  private reste = 0;
  private somme = 0;
  private n = 0;
  constructor(private readonly taux: number) {}
  pousser(x: Float32Array): Int16Array<ArrayBuffer> {
    const pas = this.taux / TAUX;
    const sortie: number[] = [];
    for (let i = 0; i < x.length; i++) {
      this.somme += x[i];
      this.n++;
      this.reste += 1;
      if (this.reste >= pas) {
        this.reste -= pas;
        sortie.push(this.somme / this.n);
        this.somme = 0;
        this.n = 0;
      }
    }
    const pcm = new Int16Array(sortie.length);
    for (let i = 0; i < sortie.length; i++) pcm[i] = Math.max(-1, Math.min(1, sortie[i])) * 0x7fff;
    return pcm;
  }
}

const PROCESSEUR = `
class Prise extends AudioWorkletProcessor {
  process(entrees) {
    const c = entrees[0] && entrees[0][0];
    if (c) this.port.postMessage(c.slice(0));
    return true;
  }
}
registerProcessor('keiko-prise', Prise);
`;

export const sonioxPossible = () =>
  typeof WebSocket !== 'undefined' && typeof AudioContext !== 'undefined' && !!globalThis.navigator?.mediaDevices?.getUserMedia;

// Les noms propres (Kaito, Riho…) sont mal reconnus sans aide : 回答 pour カイト. On donne à Soniox,
// pour chaque écoute, les mots en katakana de la réponse attendue et quelques noms fixes.
// Pas la phrase entière : elle pousserait la reconnaissance vers la bonne réponse et cacherait les fautes.
const NOMS = ['リホ', 'リホ先生', 'ハルト', 'ケイコ'];
let motsAttendus: string[] = [];

/** Les mots que la prochaine écoute doit savoir écrire. */
export function attendreMots(textes: string[]) {
  const mots = textes.flatMap((t) => t.match(/[ァ-ヶー・]{2,}/g) ?? []);
  motsAttendus = [...new Set(mots)].slice(0, 40);
}

function contexte() {
  return {
    context: {
      general: [{ key: 'sujet', value: 'Exercice de japonais d’un francophone, qui glisse parfois un mot de français' }],
      terms: [...new Set([...NOMS, ...motsAttendus])],
    },
  };
}

/** Une écoute, pour le journal du micro (Carnet) : où passe le temps. */
export interface Trace {
  quand: number;
  /** Ouverture du micro (0 s'il était déjà ouvert). */
  micro: number | null;
  /** Connexion à Soniox prête. */
  connexion: number | null;
  /** Premier mot affiché. */
  premier: number | null;
  duree: number;
  panne?: string;
}

const CLE_JOURNAL = 'keiko.micro.journal';
export const journalMicro = (): Trace[] => {
  try {
    return JSON.parse(localStorage.getItem(CLE_JOURNAL) ?? '[]');
  } catch {
    return [];
  }
};

/** 100 ms de son par envoi (1 600 échantillons à 16 kHz). */
const LOT = TAUX / 10;
/** Ce qui précède l'appui sur « Parler » et qu'on garde : le début du premier mot. */
const AVANT = 3;
/** Le micro reste ouvert entre deux écoutes, puis se ferme après ce temps sans servir. */
const VEILLE_MS = 45_000;

export class MicroSoniox {
  actif = false;
  refuse = false;
  /** Appelé quand Soniox ne répond pas (clé absente, réseau, refus) : on passe à Chrome. */
  panne: ((g: Gestion | null, pourquoi: string) => void) | null = null;
  emettre: () => void = () => {};

  private cle: { cle: string; jusqua: number } | null = null;
  private cleEnCours: Promise<string> | null = null;
  // Le micro : ouvert à la première écoute, gardé ouvert (rouvrir le micro d'Android prend
  // du temps et mange le début de la phrase), fermé après un moment sans servir.
  private flux: MediaStream | null = null;
  private ctx: AudioContext | null = null;
  private noeud: AudioNode | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private ouverture: Promise<void> | null = null;
  private veille: ReturnType<typeof setTimeout> | null = null;
  private lot: Int16Array<ArrayBuffer> = new Int16Array(LOT);
  private dansLot = 0;
  private avant: Int16Array<ArrayBuffer>[] = [];
  // L'écoute en cours.
  private ws: WebSocket | null = null;
  private attente: Int16Array<ArrayBuffer>[] = [];
  private ecoute = 0;
  private ecouteOuverte = false;
  private fin = '';
  private inter = '';
  private base = 0;
  private trace: Trace | null = null;
  private t0 = 0;
  private gestion: Gestion | null = null;
  /** Le moment où la voix a commencé dans l'écoute en cours (performance.now), mesuré au son. */
  debutVoix: number | null = null;
  /** Le bruit de fond (moyenne quadratique, échantillons 16 bits), appris entre deux mots. */
  private fond = 300;

  /** Prépare une clé d'avance : le premier « Parler » part plus vite. */
  demarrer(): boolean {
    this.obtenirCle().catch(() => {});
    return true;
  }

  private obtenirCle(): Promise<string> {
    if (this.cle && this.cle.jusqua > Date.now() + 60_000) return Promise.resolve(this.cle.cle);
    this.cleEnCours ??= (async () => {
      try {
        const r = await fetch(`${SERVEUR}/micro/cle`, { method: 'POST', headers: entetes(), signal: AbortSignal.timeout(10_000) });
        if (!r.ok) throw new Error(`clé ${r.status}`);
        const j = (await r.json()) as { cle: string; expire: string };
        this.cle = { cle: j.cle, jusqua: Date.parse(j.expire) || Date.now() + 5 * 60_000 };
        return j.cle;
      } finally {
        this.cleEnCours = null;
      }
    })();
    return this.cleEnCours;
  }

  /** Repart de zéro : nouvelle écoute, rien de ce qui précède. */
  relancer(): boolean {
    this.fermerEcoute();
    this.ouvrir();
    return true;
  }

  armer(g: Gestion) {
    this.gestion = g;
    if (this.ecouteOuverte) this.base = this.fin.length;
    else this.ouvrir();
  }

  desarmer() {
    this.gestion = null;
    this.fermerEcoute();
  }

  couper() {
    this.gestion = null;
    this.fermerEcoute();
  }

  arreter() {
    this.couper();
    this.fermerMicro();
  }

  injecter(texte: string) {
    this.gestion?.({ fin: '', inter: texte, cands: [texte], pose: false });
    this.gestion?.({ fin: texte, inter: '', cands: [texte], pose: true });
  }

  private rendre() {
    const fin = nettoyer(this.fin.slice(this.base).replace(/^\s+/, ''));
    const inter = nettoyer(fin ? this.inter : this.inter.replace(/^\s+/, ''));
    if ((fin || inter) && this.trace && this.trace.premier == null) this.trace.premier = Math.round(performance.now() - this.t0);
    this.gestion?.({ fin, inter, cands: [fin + inter], pose: !!fin.trim() && !inter.trim() });
  }

  private echouer(n: number, pourquoi: string) {
    if (n !== this.ecoute) return;
    console.warn('soniox', pourquoi);
    if (this.trace) this.trace.panne = pourquoi;
    const g = this.gestion;
    this.gestion = null;
    this.fermerEcoute();
    this.panne?.(g, pourquoi);
  }

  /** Une nouvelle écoute : le micro (déjà ouvert le plus souvent) et une connexion à Soniox. */
  private ouvrir() {
    const n = ++this.ecoute;
    this.ecouteOuverte = true;
    this.fin = this.inter = '';
    this.base = 0;
    this.t0 = performance.now();
    this.debutVoix = null;
    this.trace = { quand: Date.now(), micro: this.flux ? 0 : null, connexion: null, premier: null, duree: 0 };
    if (this.veille) clearTimeout(this.veille);
    this.veille = null;
    // Le son des derniers instants avant l'appui part avec : le premier mot n'est pas coupé.
    this.attente = this.flux ? [...this.avant, this.lot.slice(0, this.dansLot)] : [];
    this.avant = [];
    this.dansLot = 0;
    if (this.flux) {
      this.actif = true;
      this.emettre();
    } else
      this.ouvrirMicro().then(
        () => {
          if (n !== this.ecoute) return;
          if (this.trace) this.trace.micro = Math.round(performance.now() - this.t0);
          this.actif = true;
          this.emettre();
        },
        (e: unknown) => {
          if (n !== this.ecoute) return;
          const nom = (e as { name?: string })?.name;
          if (nom === 'NotAllowedError' || nom === 'SecurityError') {
            this.refuse = true;
            this.gestion = null;
            this.fermerEcoute();
            this.emettre();
          } else this.echouer(n, `micro ${nom ?? e}`);
        },
      );
    this.obtenirCle().then(
      (cle) => this.connecter(n, cle),
      (e: unknown) => this.echouer(n, String((e as Error)?.message ?? e)),
    );
  }

  /** Un lot de 100 ms est prêt : à Soniox pendant une écoute, sinon gardé un court instant. */
  private envoyerLot(pcm: Int16Array<ArrayBuffer>) {
    this.ecouterVoix(pcm);
    if (!this.ecouteOuverte) {
      this.avant.push(pcm);
      if (this.avant.length > AVANT) this.avant.shift();
      return;
    }
    if (this.ws?.readyState === WebSocket.OPEN && this.attente.length === 0) this.ws.send(pcm);
    else if (this.attente.length < 3000) this.attente.push(pcm);
  }

  /**
   * Le début de la voix, au son : le premier lot nettement plus fort que le bruit de fond. Le
   * texte, lui, arrive bien après (réseau, reconnaissance) : c'est ce moment-ci qui compte pour
   * « commencer à parler en moins de 3 secondes ».
   */
  private ecouterVoix(pcm: Int16Array) {
    let somme = 0;
    for (let k = 0; k < pcm.length; k += 4) somme += pcm[k] * pcm[k];
    const rms = Math.sqrt(somme / Math.ceil(pcm.length / 4));
    const seuil = Math.max(900, this.fond * 3.5);
    if (this.ecouteOuverte && this.debutVoix === null && rms > seuil && performance.now() - this.t0 > 150)
      // Le lot couvre les 100 ms écoulées : la voix a commencé à peu près en son milieu.
      this.debutVoix = performance.now() - 50;
    else if (rms < seuil) this.fond = this.fond * 0.9 + Math.min(rms, 4000) * 0.1;
  }

  private ouvrirMicro(): Promise<void> {
    this.ouverture ??= (async () => {
      try {
        // Sans annulation d'écho : sur Android, elle fait passer le téléphone en mode « appel »
        // (son plus faible, micro plus lent à s'ouvrir). Le micro n'écoute que quand on parle.
        const flux = await navigator.mediaDevices.getUserMedia({
          audio: { channelCount: 1, echoCancellation: false, noiseSuppression: true, autoGainControl: true },
        });
        const ctx = new AudioContext();
        await ctx.resume().catch(() => {});
        const re = new Reechantillonneur(ctx.sampleRate);
        const prendre = (x: Float32Array) => {
          const pcm = re.pousser(x);
          for (let k = 0; k < pcm.length; k++) {
            this.lot[this.dansLot++] = pcm[k];
            if (this.dansLot === LOT) {
              const plein = this.lot;
              this.lot = new Int16Array(LOT);
              this.dansLot = 0;
              this.envoyerLot(plein);
            }
          }
        };
        const source = ctx.createMediaStreamSource(flux);
        let noeud: AudioNode;
        if (ctx.audioWorklet) {
          const url = URL.createObjectURL(new Blob([PROCESSEUR], { type: 'application/javascript' }));
          await ctx.audioWorklet.addModule(url);
          URL.revokeObjectURL(url);
          const w = new AudioWorkletNode(ctx, 'keiko-prise');
          w.port.onmessage = (e) => prendre(e.data as Float32Array);
          noeud = w;
        } else {
          const p = ctx.createScriptProcessor(2048, 1, 1);
          p.onaudioprocess = (e) => prendre(e.inputBuffer.getChannelData(0));
          noeud = p;
        }
        source.connect(noeud);
        // Relié à la sortie sans son : certains navigateurs ne font tourner le nœud qu'ainsi.
        const muet = ctx.createGain();
        muet.gain.value = 0;
        noeud.connect(muet).connect(ctx.destination);
        this.flux = flux;
        this.ctx = ctx;
        this.source = source;
        this.noeud = noeud;
        if (!this.ecouteOuverte) this.mettreEnVeille();
      } finally {
        this.ouverture = null;
      }
    })();
    return this.ouverture;
  }

  private connecter(n: number, cle: string) {
    if (n !== this.ecoute) return;
    const ws = new WebSocket(ADRESSE, ['soniox-api-key', cle]);
    ws.binaryType = 'arraybuffer';
    this.ws = ws;
    let ouverte = false;
    // Pas de connexion au bout de 6 s : on passe à Chrome pour cette écoute.
    const garde = setTimeout(() => {
      if (!ouverte) this.echouer(n, 'connexion trop lente');
    }, 6000);
    ws.onopen = () => {
      if (n !== this.ecoute) return;
      ouverte = true;
      clearTimeout(garde);
      if (this.trace) this.trace.connexion = Math.round(performance.now() - this.t0);
      ws.send(
        JSON.stringify({
          model: MODELE,
          audio_format: 'pcm_s16le',
          sample_rate: TAUX,
          num_channels: 1,
          language_hints: langueCourante() === 'es' ? ['es', 'fr'] : ['ja', 'fr'],
          enable_endpoint_detection: true,
          ...contexte(),
        }),
      );
      for (const pcm of this.attente) ws.send(pcm);
      this.attente = [];
    };
    ws.onmessage = (e) => {
      if (n !== this.ecoute) return;
      let r: { tokens?: Jeton[]; error_code?: number; error_message?: string; finished?: boolean };
      try {
        r = JSON.parse(e.data as string);
      } catch {
        return;
      }
      if (r.error_code) {
        // La clé a pu expirer entre-temps : la suivante sera neuve.
        this.cle = null;
        return this.echouer(n, `soniox ${r.error_code} ${r.error_message ?? ''}`.trim());
      }
      const l = lireReponse(r, this.fin);
      const change = l.fin !== this.fin || l.inter !== this.inter;
      this.fin = l.fin;
      this.inter = l.inter;
      if (change) this.rendre();
    };
    ws.onerror = () => {
      if (!ouverte) {
        clearTimeout(garde);
        this.echouer(n, 'connexion refusée');
      }
    };
    ws.onclose = () => {
      clearTimeout(garde);
      if (n !== this.ecoute || ws !== this.ws) return;
      this.ws = null;
      if (!ouverte) return this.echouer(n, 'connexion fermée');
      // Coupé en route (durée maximale, réseau) alors qu'on écoute encore : on rouvre une
      // connexion, ce qui a déjà été entendu reste.
      if (this.gestion)
        this.obtenirCle().then(
          (c) => n === this.ecoute && this.connecter(n, c),
          (x: unknown) => this.echouer(n, String((x as Error)?.message ?? x)),
        );
    };
  }

  /** Fin d'une écoute : la connexion se ferme, plus rien ne part ; le micro reste un moment. */
  private fermerEcoute() {
    this.ecoute++;
    const ouverte = this.ecouteOuverte;
    this.ecouteOuverte = false;
    const ws = this.ws;
    this.ws = null;
    if (ws) {
      ws.onmessage = ws.onerror = ws.onclose = ws.onopen = null;
      try {
        if (ws.readyState === WebSocket.OPEN) ws.send('');
        ws.close();
      } catch {
        /* déjà fermée */
      }
    }
    this.attente = [];
    this.avant = [];
    if (ouverte && this.trace) {
      this.trace.duree = Math.round(performance.now() - this.t0);
      if (this.trace.duree > 300 || this.trace.premier != null || this.trace.panne) {
        const j = [this.trace, ...journalMicro()].slice(0, 30);
        try {
          localStorage.setItem(CLE_JOURNAL, JSON.stringify(j));
        } catch {
          /* plein */
        }
      }
    }
    this.trace = null;
    if (this.flux) this.mettreEnVeille();
    const etait = this.actif;
    this.actif = false;
    if (etait) this.emettre();
  }

  private mettreEnVeille() {
    if (this.veille) clearTimeout(this.veille);
    this.veille = setTimeout(() => !this.ecouteOuverte && this.fermerMicro(), VEILLE_MS);
  }

  /** Le micro se ferme vraiment (fin de séance, ou plus servi depuis un moment). */
  private fermerMicro() {
    if (this.veille) clearTimeout(this.veille);
    this.veille = null;
    this.source?.disconnect();
    this.noeud?.disconnect();
    this.flux?.getTracks().forEach((t) => t.stop());
    void this.ctx?.close().catch(() => {});
    this.flux = this.ctx = this.source = this.noeud = null;
    this.avant = [];
    this.dansLot = 0;
  }
}
