// Le lecteur YouTube intégré (API IFrame), chargé à la demande.

export interface LecteurYT {
  seekTo(s: number, permettre: boolean): void;
  playVideo(): void;
  pauseVideo(): void;
  getCurrentTime(): number;
  getDuration(): number;
  setPlaybackRate(v: number): void;
  getVideoData?(): { title?: string };
  destroy(): void;
}

interface YTGlobal {
  Player: new (
    el: HTMLElement,
    o: { videoId: string; playerVars?: Record<string, number | string>; events?: { onReady?: () => void } },
  ) => LecteurYT;
}

let chargement: Promise<YTGlobal> | null = null;

export function chargerYouTube(): Promise<YTGlobal> {
  const w = window as unknown as { YT?: YTGlobal & { loaded?: number }; onYouTubeIframeAPIReady?: () => void };
  if (w.YT?.Player) return Promise.resolve(w.YT);
  chargement ??= new Promise((ok, ko) => {
    w.onYouTubeIframeAPIReady = () => ok(w.YT!);
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.onerror = () => {
      chargement = null;
      ko(new Error('youtube'));
    };
    document.head.append(s);
  });
  return chargement;
}

/** Crée le lecteur dans l'élément donné ; la promesse se résout quand il est prêt. */
export async function creerLecteur(el: HTMLElement, videoId: string): Promise<LecteurYT> {
  const YT = await chargerYouTube();
  return new Promise((ok) => {
    const p = new YT.Player(el, {
      videoId,
      playerVars: { playsinline: 1, rel: 0, modestbranding: 1, cc_load_policy: 0, hl: 'ja' },
      events: { onReady: () => ok(p) },
    });
  });
}
