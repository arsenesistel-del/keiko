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

export class MicroSoniox {
  actif = false;
  refuse = false;
  /** Appelé quand Soniox ne répond pas (clé absente, réseau, refus) : on passe à Chrome. */
  panne: ((g: Gestion | null) => void) | null = null;
  emettre: () => void = () => {};

  private cle: { cle: string; jusqua: number } | null = null;
  private cleEnCours: Promise<string> | null = null;
  private flux: MediaStream | null = null;
  private ctx: AudioContext | null = null;
  private noeud: AudioNode | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private ws: WebSocket | null = null;
  private attente: Int16Array<ArrayBuffer>[] = [];
  private ecoute = 0;
  private fin = '';
  private inter = '';
  private base = 0;
  private recu = false;
  private gestion: Gestion | null = null;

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
        if (!r.ok) throw new Error(`micro/cle ${r.status}`);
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
    this.fermer();
    this.ouvrir();
    return true;
  }

  armer(g: Gestion) {
    this.gestion = g;
    if (this.ecoute) this.base = this.fin.length;
    else this.ouvrir();
  }

  desarmer() {
    this.gestion = null;
    this.fermer();
  }

  couper() {
    this.gestion = null;
    this.fermer();
  }

  arreter() {
    this.couper();
  }

  injecter(texte: string) {
    this.gestion?.({ fin: '', inter: texte, cands: [texte], pose: false });
    this.gestion?.({ fin: texte, inter: '', cands: [texte], pose: true });
  }

  private rendre() {
    const fin = this.fin.slice(this.base).replace(/^\s+/, '');
    const inter = fin ? this.inter : this.inter.replace(/^\s+/, '');
    this.gestion?.({ fin, inter, cands: [fin + inter], pose: !!fin.trim() && !inter.trim() });
  }

  private echouer(n: number, pourquoi: unknown) {
    if (n !== this.ecoute) return;
    console.warn('soniox', pourquoi);
    const g = this.gestion;
    this.gestion = null;
    this.fermer();
    this.panne?.(g);
  }

  /** Ouvre le micro et la connexion ; le son dit en attendant est gardé. */
  private ouvrir() {
    const n = ++this.ecoute;
    this.fin = this.inter = '';
    this.base = 0;
    this.attente = [];
    this.recu = false;
    this.ouvrirMicro(n).catch((e: unknown) => {
      if (n !== this.ecoute) return;
      const nom = (e as { name?: string })?.name;
      if (nom === 'NotAllowedError' || nom === 'SecurityError') {
        this.refuse = true;
        this.gestion = null;
        this.fermer();
        this.emettre();
      } else this.echouer(n, e);
    });
    this.obtenirCle().then(
      (cle) => this.connecter(n, cle),
      (e) => this.echouer(n, e),
    );
  }

  private async ouvrirMicro(n: number) {
    const flux = await navigator.mediaDevices.getUserMedia({
      audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    });
    if (n !== this.ecoute) return flux.getTracks().forEach((t) => t.stop());
    const ctx = new AudioContext();
    await ctx.resume().catch(() => {});
    const re = new Reechantillonneur(ctx.sampleRate);
    const prendre = (x: Float32Array) => {
      if (n !== this.ecoute) return;
      const pcm = re.pousser(x);
      if (!pcm.length) return;
      if (this.ws?.readyState === WebSocket.OPEN && this.attente.length === 0) this.ws.send(pcm);
      else if (this.attente.length < 2000) this.attente.push(pcm);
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
      const p = ctx.createScriptProcessor(4096, 1, 1);
      p.onaudioprocess = (e) => prendre(e.inputBuffer.getChannelData(0));
      noeud = p;
    }
    if (n !== this.ecoute) {
      flux.getTracks().forEach((t) => t.stop());
      void ctx.close();
      return;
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
    this.actif = true;
    this.emettre();
  }

  private connecter(n: number, cle: string) {
    if (n !== this.ecoute) return;
    const ws = new WebSocket(ADRESSE, ['soniox-api-key', cle]);
    ws.binaryType = 'arraybuffer';
    this.ws = ws;
    // Rien de Soniox au bout de 8 s : on passe à Chrome.
    const garde = setTimeout(() => {
      if (!this.recu) this.echouer(n, 'pas de réponse');
    }, 8000);
    ws.onopen = () => {
      if (n !== this.ecoute) return;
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
        clearTimeout(garde);
        // La clé a pu expirer entre-temps : la suivante sera neuve.
        this.cle = null;
        return this.echouer(n, `${r.error_code} ${r.error_message ?? ''}`);
      }
      this.recu = true;
      clearTimeout(garde);
      const l = lireReponse(r, this.fin);
      const change = l.fin !== this.fin || l.inter !== this.inter;
      this.fin = l.fin;
      this.inter = l.inter;
      if (change) this.rendre();
    };
    ws.onerror = () => {
      clearTimeout(garde);
      if (!this.recu) this.echouer(n, 'connexion');
    };
    ws.onclose = () => {
      clearTimeout(garde);
      if (n !== this.ecoute || ws !== this.ws) return;
      this.ws = null;
      if (!this.recu) return this.echouer(n, 'fermé');
      // Coupé en route (durée maximale, réseau) alors qu'on écoute encore : on rouvre une
      // connexion, ce qui a déjà été entendu reste.
      if (this.gestion)
        this.obtenirCle().then(
          (c) => n === this.ecoute && this.connecter(n, c),
          (x) => this.echouer(n, x),
        );
    };
  }

  /** Ferme la connexion et le micro (plus rien ne part). */
  private fermer() {
    this.ecoute++;
    const ws = this.ws;
    this.ws = null;
    if (ws) {
      ws.onmessage = ws.onerror = ws.onclose = null;
      try {
        if (ws.readyState === WebSocket.OPEN) ws.send('');
        ws.close();
      } catch {
        /* déjà fermée */
      }
    }
    this.attente = [];
    this.source?.disconnect();
    this.noeud?.disconnect();
    this.flux?.getTracks().forEach((t) => t.stop());
    void this.ctx?.close().catch(() => {});
    this.flux = this.ctx = this.source = this.noeud = null;
    const etait = this.actif;
    this.actif = false;
    if (etait) this.emettre();
  }
}
