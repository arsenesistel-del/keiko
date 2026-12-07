// 聞 Écouter une vidéo : la vidéo YouTube, découpée en passages de quelques secondes. On écoute
// un passage (en boucle, plus lentement s'il faut), on tape ce qu'on entend ou on dit si on a
// compris, puis on découvre le texte. Sans sous-titres, on peut coller la transcription.

import { useEffect, useRef, useState } from 'preact/hooks';
import { corrigerDictee, type Corrige } from '../ecoute';
import { iaActive, sousTitresVideo } from '../ia';
import { chargerLecteur, lecteur, type Lecteur } from '../lecture';
import { sonFaux, sonJuste } from '../sons';
import { creerLecteur, type LecteurYT } from '../ui/youtube';
import { garderVideo, idVideo, lireTranscription, regrouper, tranches, videosSuivies, type VideoSuivie } from '../video';

const VITESSES = [1, 0.75, 0.5];

export function EcouteVideo({ onFin }: { onFin: () => void }) {
  const [video, setVideo] = useState<VideoSuivie | null>(null);
  return video ? <Lecture video={video} setVideo={setVideo} onFin={() => setVideo(null)} /> : <ChoixVideo onFin={onFin} onChoisi={setVideo} />;
}

function ChoixVideo({ onFin, onChoisi }: { onFin: () => void; onChoisi: (v: VideoSuivie) => void }) {
  const [lien, setLien] = useState('');
  const [transcription, setTranscription] = useState('');
  const [attente, setAttente] = useState(false);
  const [sansTexte, setSansTexte] = useState<string | null>(null);
  const [echec, setEchec] = useState<string | null>(null);
  const suivies = videosSuivies();

  async function ouvrir(e: Event) {
    e.preventDefault();
    const id = idVideo(lien);
    if (!id) return setEchec('Ce lien n’a pas l’air d’être une vidéo YouTube.');
    setEchec(null);
    const deja = suivies.find((v) => v.id === id);
    if (deja?.passages.some((p) => p.texte)) return onChoisi(deja);
    setAttente(true);
    const st = iaActive() ? await sousTitresVideo(id) : 'sans-ia';
    setAttente(false);
    if (typeof st !== 'string') {
      const v: VideoSuivie = { id, titre: st.titre, passages: regrouper(st.lignes), compris: [], position: 0, ajoute: new Date().toISOString() };
      garderVideo(v);
      return onChoisi(v);
    }
    setSansTexte(id);
  }

  function avecTranscription(id: string) {
    const lignes = lireTranscription(transcription);
    if (!lignes.length) return setEchec('Je ne trouve pas d’horodatages (comme « 0:05 ») dans ce texte.');
    const v: VideoSuivie = { id, titre: '', passages: regrouper(lignes), compris: [], position: 0, ajoute: new Date().toISOString() };
    garderVideo(v);
    onChoisi(v);
  }

  return (
    <main class="page plein video-ecran">
      <header class="barre">
        <button class="fermer" onClick={onFin} aria-label="Fermer">
          ✕
        </button>
        <span class="mission-titre">
          <span lang="ja">聞</span> Écouter une vidéo
        </span>
        <span />
      </header>

      {sansTexte ? (
        <section class="carte mission-consigne">
          <p class="surtitre">Pas de sous-titres trouvés</p>
          <p>Sur YouTube, ouvre la description de la vidéo, appuie sur « Afficher la transcription », sélectionne tout et copie. Colle ici :</p>
          <textarea class="champ zone" lang="ja" rows={5} value={transcription} placeholder="0:00 みなさん、こんにちは…" onInput={(e) => setTranscription(e.currentTarget.value)} />
          {echec && <p class="note">{echec}</p>}
          <button class="principal plein-large" disabled={!transcription.trim()} onClick={() => avecTranscription(sansTexte)}>
            Découper avec ce texte
          </button>
          <button
            class="discret"
            onClick={() => {
              const v: VideoSuivie = { id: sansTexte, titre: '', passages: [], compris: [], position: 0, ajoute: new Date().toISOString() };
              onChoisi(v);
            }}
          >
            Écouter sans texte, par tranches de 10 secondes
          </button>
        </section>
      ) : (
        <>
          <form class="carte mission-consigne" onSubmit={ouvrir}>
            <p class="surtitre">Le lien de la vidéo</p>
            <p class="doux">Copie le lien depuis YouTube (Partager, puis Copier le lien) et colle-le ici.</p>
            <input class="champ" value={lien} placeholder="https://youtu.be/…" onInput={(e) => setLien(e.currentTarget.value)} autocomplete="off" />
            {echec && <p class="note">{echec}</p>}
            <button type="submit" class="lancer" disabled={!lien.trim() || attente}>
              <small>{attente ? 'Keiko cherche les sous-titres…' : 'Écouter'}</small>
            </button>
          </form>
          {suivies.length > 0 && (
            <section class="bloc">
              <p class="surtitre">Tes vidéos</p>
              <ul class="liste-articles">
                {suivies.map((v) => (
                  <li key={v.id}>
                    <button class="carte article-choix video-choix" onClick={() => onChoisi(v)}>
                      <span lang="ja">{v.titre || v.id}</span>
                      <small class="doux">
                        {v.passages.length ? `${v.compris.length} / ${v.passages.length} passages compris` : 'sans texte'}
                      </small>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </main>
  );
}

function Lecture({ video, setVideo, onFin }: { video: VideoSuivie; setVideo: (v: VideoSuivie) => void; onFin: () => void }) {
  const cadre = useRef<HTMLDivElement>(null);
  const yt = useRef<LecteurYT | null>(null);
  const arret = useRef<number | null>(null);
  const [pret, setPret] = useState(false);
  const [vitesse, setVitesse] = useState(1);
  const [voirTexte, setVoirTexte] = useState(false);
  const [saisie, setSaisie] = useState('');
  const [corrige, setCorrige] = useState<Corrige | null>(null);
  const [lire, setLire] = useState<Lecteur | null>(lecteur);
  const [erreur, setErreur] = useState(false);
  const passages = video.passages;
  const n = Math.min(video.position, Math.max(0, passages.length - 1));
  const p = passages[n];

  useEffect(() => {
    if (!lire) chargerLecteur().then((l) => setLire(() => l), () => setLire(() => (s: string) => s));
    let fini = false;
    creerLecteur(cadre.current!, video.id).then(
      (l) => {
        if (fini) return l.destroy();
        yt.current = l;
        setPret(true);
        // Le titre, et sans texte, des tranches sur toute la durée.
        const titre = video.titre || l.getVideoData?.().title || '';
        const passages = video.passages.length ? video.passages : tranches(l.getDuration() || 600);
        if (titre !== video.titre || passages !== video.passages) changer({ ...video, titre, passages });
      },
      () => setErreur(true),
    );
    return () => {
      fini = true;
      if (arret.current) clearInterval(arret.current);
      yt.current?.destroy();
    };
  }, [video.id]);

  function changer(v: VideoSuivie) {
    setVideo(v);
    garderVideo(v);
  }

  function jouer(debut = p?.debut ?? 0, fin = p?.fin ?? debut + 10) {
    const l = yt.current;
    if (!l) return;
    if (arret.current) clearInterval(arret.current);
    l.setPlaybackRate(vitesse);
    l.seekTo(debut, true);
    l.playVideo();
    arret.current = window.setInterval(() => {
      if (l.getCurrentTime() >= fin) {
        l.pauseVideo();
        if (arret.current) clearInterval(arret.current);
      }
    }, 100);
  }

  function aller(m: number) {
    const k = Math.max(0, Math.min(passages.length - 1, m));
    changer({ ...video, position: k });
    setVoirTexte(false);
    setSaisie('');
    setCorrige(null);
    const q = passages[k];
    if (q) jouer(q.debut, q.fin);
  }

  function marquer(compris: boolean) {
    const s = new Set(video.compris);
    if (compris) s.add(n);
    else s.delete(n);
    changer({ ...video, compris: [...s].sort((a, b) => a - b) });
    setVoirTexte(true);
  }

  function verifier(e: Event) {
    e.preventDefault();
    if (!p?.texte || !saisie.trim()) return;
    const c = corrigerDictee({ ja: p.texte, source: '聞' }, saisie, lire ?? ((s) => s));
    setCorrige(c);
    if (c.note === 'faux') sonFaux();
    else sonJuste();
    if (c.note !== 'faux') marquer(true);
    setVoirTexte(true);
  }

  useEffect(() => {
    const touche = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === 'INPUT') return;
      if (e.key === 'r' || e.key === ' ') {
        e.preventDefault();
        jouer();
      } else if (e.key === 'ArrowRight') aller(n + 1);
      else if (e.key === 'ArrowLeft') aller(n - 1);
    };
    addEventListener('keydown', touche);
    return () => removeEventListener('keydown', touche);
  });

  return (
    <main class="page plein video-ecran lecture-video">
      <header class="barre">
        <button class="fermer" onClick={onFin} aria-label="Fermer">
          ✕
        </button>
        <span class="mission-titre" lang="ja">
          {video.titre || 'Vidéo'}
        </span>
        <span class="compte">{passages.length ? `${n + 1} / ${passages.length}` : ''}</span>
      </header>

      <div class="cadre-video">
        <div ref={cadre} />
        {!pret && !erreur && <p class="doux attente-video">Chargement de la vidéo…</p>}
        {erreur && <p class="note">La vidéo ne se charge pas (hors ligne ?).</p>}
      </div>

      {p && (
        <section class={`carte passage${corrige ? ` ${corrige.note}` : ''}`}>
          <div class="passage-commandes">
            <button type="button" class="haut-parleur" onClick={() => jouer()} disabled={!pret} aria-label="Écouter le passage">
              ♪
            </button>
            <div class="choix vitesses" role="group" aria-label="Vitesse">
              {VITESSES.map((v) => (
                <button
                  key={v}
                  class={vitesse === v ? 'actif' : undefined}
                  onClick={() => {
                    setVitesse(v);
                    yt.current?.setPlaybackRate(v);
                  }}
                >
                  {v === 1 ? '×1' : `×${v}`}
                </button>
              ))}
            </div>
          </div>
          <p class="doux petit">
            Passage de {Math.round(p.fin - p.debut)} s. Touche R ou Espace pour réécouter, flèches pour avancer.
          </p>

          {p.texte && !voirTexte && (
            <form class="saisie" onSubmit={verifier}>
              <input lang="ja" class="champ" value={saisie} placeholder="Ce que tu entends" autocomplete="off" spellcheck={false} onInput={(e) => setSaisie(e.currentTarget.value)} onKeyDown={(e) => e.key === 'Enter' && (e.isComposing || e.keyCode === 229) && e.preventDefault()} />
              <div class="petites-actions">
                <button type="submit" class="principal" disabled={!saisie.trim()}>
                  Vérifier
                </button>
                <button type="button" onClick={() => marquer(true)}>
                  J’ai compris
                </button>
                <button type="button" onClick={() => marquer(false)}>
                  Pas compris
                </button>
              </div>
            </form>
          )}

          {p.texte && voirTexte && (
            <div class="verdict-dictee">
              {corrige && <p class={`verdict-mot ${corrige.note}`}>{corrige.note === 'juste' ? 'Juste' : corrige.note === 'presque' ? 'Presque' : 'Pas encore'}</p>}
              <p lang="ja" class="dictee-phrase">
                {p.texte}
              </p>
              {corrige && corrige.note !== 'juste' && (
                <p lang="ja" class="dictee-lecture">
                  {corrige.morceaux
                    .filter((m) => m.etat !== 'enTrop')
                    .map((m, k) => (
                      <span key={k} class={m.etat === 'manque' ? 'manque' : undefined}>
                        {m.texte}
                      </span>
                    ))}
                </p>
              )}
            </div>
          )}

          {!p.texte && (
            <div class="petites-actions">
              <button type="button" onClick={() => marquer(true)}>
                J’ai compris
              </button>
              <button type="button" onClick={() => marquer(false)}>
                Pas compris
              </button>
            </div>
          )}
        </section>
      )}

      <div class="actions bas passage-nav">
        <button class="secondaire" onClick={() => aller(n - 1)} disabled={n === 0}>
          ← Avant
        </button>
        <button class="principal" onClick={() => aller(n + 1)} disabled={n >= passages.length - 1}>
          Suivant →
        </button>
      </div>
    </main>
  );
}
