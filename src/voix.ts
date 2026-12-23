// Les voix naturelles (ElevenLabs, par le serveur de Keiko) : Riho virtuelle et Haruto parlent
// avec une vraie voix. Sans clé, sans réseau ou au-delà du plafond : la voix du téléphone (dire).

import { entetes, iaActive, SERVEUR } from './ia';
import { dire } from './sons';

export type Role = 'riho' | 'ami';

export interface VoixNaturelle {
  id: string;
  nom: string;
  genre?: string;
  langue?: string;
  accent?: string;
  apercu?: string;
}
export interface ListeVoix {
  voix: VoixNaturelle[];
  utilise: number;
  plafond: number;
}

const CLE_ACTIVE = 'keiko.voix.naturelle';
const cleRole = (r: Role) => `keiko.voix.${r}`;

export const voixNaturelleVoulue = () => localStorage.getItem(CLE_ACTIVE) !== 'non';
export const vouloirVoixNaturelle = (oui: boolean) => localStorage.setItem(CLE_ACTIVE, oui ? 'oui' : 'non');
export const voixDuRole = (r: Role) => localStorage.getItem(cleRole(r));
export const choisirVoixDuRole = (r: Role, id: string) => localStorage.setItem(cleRole(r), id);

/** Le serveur n'a pas de clé ElevenLabs (ou plus de caractères ce mois-ci) : on n'insiste pas jusqu'au rechargement. */
let indisponible = false;
let liste: Promise<ListeVoix | null> | null = null;

export function listeVoix(forcer = false): Promise<ListeVoix | null> {
  if (!iaActive()) return Promise.resolve(null);
  if (!liste || forcer)
    liste = fetch(`${SERVEUR}/voix/liste`, { headers: entetes(), signal: AbortSignal.timeout(10_000) })
      .then(async (r) => {
        if (r.status === 503) indisponible = true;
        const l = r.ok ? ((await r.json()) as ListeVoix) : null;
        return Array.isArray(l?.voix) ? l : null;
      })
      .catch(() => null);
  return liste;
}

const feminine = (v: VoixNaturelle) => /female|femme|woman/i.test(v.genre ?? '');
const japonaise = (v: VoixNaturelle) => /^ja/i.test(v.langue ?? '') || /japan|japon/i.test(`${v.accent ?? ''} ${v.nom}`);

/** La voix de Riho (femme) ou d'Haruto (homme) : celle choisie, sinon une voix du bon genre, japonaise si le compte en a une. */
export function voixParDefaut(voix: VoixNaturelle[], r: Role): VoixNaturelle | undefined {
  const choisie = voixDuRole(r);
  const trouvee = voix.find((v) => v.id === choisie);
  if (trouvee) return trouvee;
  const genre = (v: VoixNaturelle) => (r === 'riho' ? feminine(v) : !feminine(v) && !!v.genre);
  const note = (v: VoixNaturelle) => (genre(v) ? 2 : 0) + (japonaise(v) ? 1 : 0);
  return [...voix].sort((a, b) => note(b) - note(a))[0];
}

/** Les sons déjà reçus, pour réécouter sans redemander. */
const sons = new Map<string, string>();
/** Les sons en route : la phrase préparée d'avance n'est pas demandée deux fois. */
const enRoute = new Map<string, Promise<string | null>>();
let enCours: HTMLAudioElement | null = null;
/** Change à chaque prise de parole et à chaque arrêt : un son qui arrive trop tard ne se joue pas. */
let tour = 0;

/** Coupe la voix en cours (on va parler au micro). */
export function taire() {
  tour++;
  enCours?.pause();
  enCours = null;
  if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
}

function son(texte: string, voix: string, vitesse: number): Promise<string | null> {
  const cle = `${voix}|${vitesse}|${texte}`;
  const connu = sons.get(cle);
  if (connu) return Promise.resolve(connu);
  let p = enRoute.get(cle);
  if (!p) {
    p = demanderSon(cle, texte, voix, vitesse).finally(() => enRoute.delete(cle));
    enRoute.set(cle, p);
  }
  return p;
}

async function demanderSon(cle: string, texte: string, voix: string, vitesse: number): Promise<string | null> {
  const r = await fetch(`${SERVEUR}/voix`, {
    method: 'POST',
    headers: entetes(),
    body: JSON.stringify({ texte, voix, vitesse }),
    signal: AbortSignal.timeout(12_000),
  });
  if (r.status === 503 || r.status === 429) indisponible = true;
  if (!r.ok) return null;
  const url = URL.createObjectURL(await r.blob());
  sons.set(cle, url);
  if (sons.size > 60) {
    const [vieux] = sons.keys();
    URL.revokeObjectURL(sons.get(vieux)!);
    sons.delete(vieux);
  }
  return url;
}

const naturelle = () => !indisponible && voixNaturelleVoulue() && iaActive();

async function sonDuRole(texte: string, r: Role, vitesse: number): Promise<string | null> {
  const l = await listeVoix();
  const v = l && voixParDefaut(l.voix, r);
  return v ? son(texte.slice(0, 600), v.id, Math.max(0.7, Math.min(1.2, vitesse))) : null;
}

/** Va chercher un son d'avance, sans le jouer : la phrase suivante s'enchaîne sans blanc. */
export function preparerVoix(texte: string, r: Role, vitesse = 1) {
  if (texte.trim() && naturelle()) sonDuRole(texte, r, vitesse).catch(() => null);
}

/**
 * Dit une réplique avec la voix naturelle du rôle ; la promesse se résout quand elle se tait.
 * `vitesse` suit celle de dire() (0.7 = lent).
 */
export async function parler(texte: string, r: Role, vitesse = 1): Promise<void> {
  taire();
  const moi = tour;
  if (!texte.trim() || !naturelle()) return dire(texte, vitesse * 0.95);
  let a: HTMLAudioElement | null = null;
  try {
    const url = await sonDuRole(texte, r, vitesse);
    if (moi !== tour) return;
    if (!url) return dire(texte, vitesse * 0.95);
    const lu = (a = new Audio(url));
    enCours = lu;
    await new Promise<void>((ok, ko) => {
      lu.onended = () => ok();
      lu.onpause = () => ok();
      lu.onerror = () => ko(new Error('audio'));
      lu.play().catch(ko);
    });
  } catch {
    if (moi === tour) return dire(texte, vitesse * 0.95);
  } finally {
    if (enCours === a) enCours = null;
  }
}

/** Pour les tests. */
export function oublierVoix() {
  indisponible = false;
  liste = null;
  sons.clear();
  enRoute.clear();
}
