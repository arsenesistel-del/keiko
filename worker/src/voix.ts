// Les voix naturelles d'ElevenLabs : Riho virtuelle et Haruto parlent avec une vraie voix au lieu
// de la synthèse du téléphone. La clé reste ici ; le navigateur reçoit le son (mp3), gardé en cache.

type Recuperer = (url: string, init?: RequestInit) => Promise<Response>;

export const ELEVEN = 'https://api.elevenlabs.io';
/** Le modèle temps réel le plus expressif, qui parle japonais. */
export const MODELE_VOIX = 'eleven_v4_turbo';
/** Une réplique, pas un livre. */
export const TEXTE_VOIX_MAX = 600;
/** Caractères par mois au-delà desquels Keiko repasse à la voix du téléphone (réglable : VOIX_PLAFOND). */
export const PLAFOND_CARACTERES = 100_000;

export interface VoixEleven {
  id: string;
  nom: string;
  genre?: string;
  langue?: string;
  accent?: string;
  /** Un court extrait, pour choisir. */
  apercu?: string;
}

export const estIdVoix = (v: unknown): v is string => typeof v === 'string' && /^[A-Za-z0-9]{8,40}$/.test(v);

export interface DemandeVoix {
  texte: string;
  voix: string;
  vitesse: number;
}

export function lireDemandeVoix(d: unknown): DemandeVoix | null {
  if (!d || typeof d !== 'object') return null;
  const { texte, voix, vitesse } = d as Record<string, unknown>;
  if (typeof texte !== 'string' || !texte.trim() || texte.length > TEXTE_VOIX_MAX || !estIdVoix(voix)) return null;
  const v = typeof vitesse === 'number' && Number.isFinite(vitesse) ? Math.min(1.2, Math.max(0.7, vitesse)) : 1;
  return { texte: texte.trim(), voix, vitesse: Math.round(v * 100) / 100 };
}

/** Le son d'une réplique, en mp3. */
export async function syntheser(cle: string, d: DemandeVoix, recuperer: Recuperer): Promise<ArrayBuffer> {
  const r = await recuperer(`${ELEVEN}/v1/text-to-speech/${d.voix}?output_format=mp3_44100_64`, {
    method: 'POST',
    headers: { 'xi-api-key': cle, 'content-type': 'application/json', accept: 'audio/mpeg' },
    body: JSON.stringify({
      text: d.texte,
      model_id: MODELE_VOIX,
      language_code: 'ja',
      voice_settings: { stability: 0.45, similarity_boost: 0.75, speed: d.vitesse },
    }),
  });
  if (!r.ok) throw new Error(`elevenlabs ${r.status} ${(await r.text().catch(() => '')).slice(0, 200)}`);
  return r.arrayBuffer();
}

/** Les voix du compte (celles ajoutées depuis la bibliothèque comprises), japonaises d'abord. */
export async function listerVoix(cle: string, recuperer: Recuperer): Promise<VoixEleven[]> {
  const r = await recuperer(`${ELEVEN}/v2/voices?page_size=100`, { headers: { 'xi-api-key': cle } });
  if (!r.ok) throw new Error(`elevenlabs ${r.status}`);
  const j = (await r.json()) as { voices?: { voice_id?: unknown; name?: unknown; labels?: Record<string, unknown>; preview_url?: unknown }[] };
  const txt = (x: unknown) => (typeof x === 'string' && x ? x : undefined);
  const voix = (j.voices ?? [])
    .filter((v) => estIdVoix(v.voice_id))
    .map((v) => ({
      id: v.voice_id as string,
      nom: txt(v.name)?.slice(0, 60) ?? 'Voix',
      genre: txt(v.labels?.gender),
      langue: txt(v.labels?.language),
      accent: txt(v.labels?.accent),
      apercu: txt(v.preview_url),
    }));
  return voix.sort((a, b) => Number(estJaponaise(b)) - Number(estJaponaise(a)));
}

export const estJaponaise = (v: Pick<VoixEleven, 'langue' | 'accent' | 'nom'>) =>
  /^ja/i.test(v.langue ?? '') || /japan|japon/i.test(`${v.accent ?? ''} ${v.nom}`);
