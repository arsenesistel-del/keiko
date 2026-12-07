// 聞 Les sous-titres japonais d'une vidéo YouTube, pour l'écoute découpée phrase par phrase.
// On demande la fiche de la vidéo au lecteur YouTube (client Android), on prend la piste
// japonaise (faite à la main de préférence, sinon automatique) et on la lit en json3.

export interface Ligne {
  /** Début et fin, en secondes. */
  debut: number;
  fin: number;
  texte: string;
}

export interface SousTitres {
  id: string;
  titre: string;
  auto: boolean;
  lignes: Ligne[];
}

export const estIdVideo = (v: unknown): v is string => typeof v === 'string' && /^[\w-]{11}$/.test(v);

type Recuperer = (url: string, init?: RequestInit) => Promise<Response>;

interface Piste {
  baseUrl: string;
  languageCode: string;
  kind?: string;
}

const CLIENT = { clientName: 'ANDROID', clientVersion: '20.10.38', androidSdkVersion: 30, hl: 'ja', gl: 'JP' };

/** Les lignes d'une piste json3 : un évènement par ligne, sans les retours à la ligne vides. */
export function lireJson3(j: { events?: { tStartMs?: number; dDurationMs?: number; segs?: { utf8?: string }[] }[] }): Ligne[] {
  const lignes: Ligne[] = [];
  for (const e of j.events ?? []) {
    const texte = (e.segs ?? []).map((s) => s.utf8 ?? '').join('').replace(/\s+/g, ' ').trim();
    if (!texte || e.tStartMs == null) continue;
    const debut = e.tStartMs / 1000;
    lignes.push({ debut, fin: debut + (e.dDurationMs ?? 3000) / 1000, texte });
  }
  // Les pistes automatiques se chevauchent : chaque ligne s'arrête où commence la suivante.
  for (let i = 0; i < lignes.length - 1; i++) lignes[i].fin = Math.min(lignes[i].fin, lignes[i + 1].debut) || lignes[i + 1].debut;
  return lignes;
}

export async function sousTitres(id: string, recuperer: Recuperer): Promise<SousTitres | null> {
  const r = await recuperer('https://www.youtube.com/youtubei/v1/player?prettyPrint=false', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'user-agent': `com.google.android.youtube/${CLIENT.clientVersion} (Linux; U; Android 11) gzip` },
    body: JSON.stringify({ context: { client: CLIENT }, videoId: id }),
  });
  if (!r.ok) return null;
  const fiche = (await r.json()) as {
    videoDetails?: { title?: string };
    captions?: { playerCaptionsTracklistRenderer?: { captionTracks?: Piste[] } };
  };
  const pistes = (fiche.captions?.playerCaptionsTracklistRenderer?.captionTracks ?? []).filter((p) => p.languageCode?.startsWith('ja'));
  const piste = pistes.find((p) => p.kind !== 'asr') ?? pistes[0];
  if (!piste) return null;
  const url = new URL(piste.baseUrl);
  url.searchParams.set('fmt', 'json3');
  const s = await recuperer(url.toString(), { headers: { 'user-agent': 'Mozilla/5.0' } });
  if (!s.ok) return null;
  const lignes = lireJson3(await s.json());
  if (!lignes.length) return null;
  return { id, titre: fiche.videoDetails?.title ?? '', auto: piste.kind === 'asr', lignes };
}
