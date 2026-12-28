// 写真 : une photo carrée du renard dans son décor, avec son nom, sa forme, le rang et le 絆,
// à garder ou à partager. Tout est dessiné sur un canvas, pixel net, à l'échelle du décor.

import { useEffect, useRef, useState } from 'preact/hooks';
import type { Donnees } from '../stockage';
import { bilanForce, etapeDe, rangDe } from '../rang';
import { Corps } from './corps';
import { chargerDecor, peindreDecor } from './decor';
import { dessinerRenard, toileFine } from './dessin';
import { dessinerGrain, dessinerOmbre, grainDe } from './effets';
import { FORMES, formeVue } from './formes';
import { choix, decorDe, particuleDe, pelageDe, tenueDe } from './garde-robe';
import { kizuna } from './kizuna';

const COTE = 1080;
const E = 12;
const HAUT = 110;

export async function faireLaPhoto(donnees: Donnees): Promise<HTMLCanvasElement> {
  await document.fonts?.ready;
  const c = choix();
  const force = bilanForce(donnees.cartes).force;
  const rang = rangDe(force);
  const etape = formeVue(etapeDe(rang));
  const k = kizuna(donnees.journal);
  const pelage = pelageDe(c.pelage);

  const toile = document.createElement('canvas');
  toile.width = toile.height = COTE;
  const ctx = toile.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#140d0a';
  ctx.fillRect(0, 0, COTE, COTE);

  // Le décor (ou la nuit du 狐の間), centré.
  const decor = decorDe(c.decor).id;
  await chargerDecor(decor);
  if (!peindreDecor(ctx, decor, COTE / 2, HAUT + 37.5 * E, 1.24)) {
    const g = ctx.createRadialGradient(COTE / 2, HAUT + 360, 20, COTE / 2, HAUT + 360, 520);
    g.addColorStop(0, pelage.aura[0]);
    g.addColorStop(1, '#140d0a');
    ctx.fillStyle = g;
    ctx.fillRect(0, HAUT, COTE, 36 * E);
    ctx.fillStyle = '#2a1d16';
    ctx.fillRect(0, HAUT + 36 * E, COTE, 21 * E);
  }

  // Le renard, dessiné en petit (deux fois plus fin que le décor) puis agrandi sans flou ;
  // quelques grains de sa traînée autour.
  const L = 112;
  const H = 68;
  const petit = document.createElement('canvas');
  const p = toileFine(petit, L, H);
  const corps = new Corps();
  corps.figer('assis', 700, etape, 1);
  corps.yeux = 'heureux';
  dessinerOmbre(p, L / 2, H - 4, 0, true);
  dessinerRenard(p, corps, L / 2, H - 4, {
    pelage,
    tenue: tenueDe(c),
    soir: true,
    aura: etape >= 6 ? 0.5 : 0,
    fin: true,
    contre: { c: pelage.c.Y, force: 0.35 },
  });
  const particule = particuleDe(c);
  if (particule)
    for (let i = 0; i < 14; i++) {
      const g = grainDe(particule, L / 2, H - 22);
      g.vie = g.max * (0.2 + Math.random() * 0.4);
      g.x += g.vx * g.vie;
      g.y += g.vy * g.vie;
      dessinerGrain(p, g);
    }
  ctx.drawImage(petit, Math.round((COTE - (L * E) / 2) / 2), HAUT + 4 * E, (L * E) / 2, (H * E) / 2);

  // Le cadre : bandeau du haut, carton du bas, sceau.
  ctx.fillStyle = '#140d0a';
  ctx.fillRect(0, 0, COTE, HAUT);
  const bas = HAUT + 46 * E;
  const fond = ctx.createLinearGradient(0, bas - 80, 0, bas);
  fond.addColorStop(0, 'rgba(20,13,10,0)');
  fond.addColorStop(1, 'rgba(20,13,10,1)');
  ctx.fillStyle = fond;
  ctx.fillRect(0, bas - 80, COTE, 80);
  ctx.fillStyle = '#140d0a';
  ctx.fillRect(0, bas, COTE, COTE - bas);
  ctx.strokeStyle = '#e5b24a';
  ctx.lineWidth = 6;
  ctx.strokeRect(24, 24, COTE - 48, COTE - 48);

  const serif = "'Noto Serif JP', 'Yu Mincho', serif";
  const sans = "'Noto Sans JP', system-ui, sans-serif";
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#e5b24a';
  ctx.font = `800 54px ${serif}`;
  ctx.textAlign = 'left';
  ctx.fillText('狐の間', 64, 72);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#b9a88f';
  ctx.font = `700 30px ${sans}`;
  const d = new Date();
  ctx.fillText(`${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`, COTE - 64, 72);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#f6ead2';
  ctx.font = `800 64px ${sans}`;
  ctx.fillText(c.nom || 'Kitsune', COTE / 2, bas + 70);
  ctx.font = `700 34px ${serif}`;
  ctx.fillStyle = '#e5b24a';
  ctx.fillText(`${FORMES[etape].ja} ${FORMES[etape].nom} · ${pelage.ja} ${pelage.nom}`, COTE / 2, bas + 140);
  ctx.font = `700 30px ${sans}`;
  ctx.fillStyle = '#b9a88f';
  ctx.fillText(`段位 ${rang.ja} · 絆 ${k.niveau.ja} (niv. ${k.niveau.n}) · ${k.jours} jours ensemble`, COTE / 2, bas + 200);

  // Le sceau 稽古, vermillon, en bas à droite.
  ctx.save();
  ctx.translate(COTE - 120, COTE - 116);
  ctx.rotate(-0.06);
  ctx.fillStyle = '#c4391f';
  ctx.fillRect(-46, -46, 92, 92);
  ctx.fillStyle = '#fbf3e2';
  ctx.font = `800 38px ${serif}`;
  ctx.fillText('稽', 0, -18);
  ctx.fillText('古', 0, 22);
  ctx.restore();
  return toile;
}

/** L'aperçu de la photo, avec Partager (si le téléphone sait) et Enregistrer. */
export function Photo({ donnees, onFin }: { donnees: Donnees; onFin: () => void }) {
  const [url, setUrl] = useState<string | null>(null);
  const blob = useRef<Blob | null>(null);
  useEffect(() => {
    let fini = false;
    void faireLaPhoto(donnees).then((t) =>
      t.toBlob((b) => {
        if (fini || !b) return;
        blob.current = b;
        setUrl(URL.createObjectURL(b));
      }, 'image/png'),
    );
    return () => {
      fini = true;
    };
  }, []);
  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url]);
  const nomFichier = `keiko-${choix().nom || 'kitsune'}-${new Date().toISOString().slice(0, 10)}.png`;
  const fichier = () => (blob.current ? new File([blob.current], nomFichier, { type: 'image/png' }) : null);
  const peutPartager = () => {
    const f = fichier();
    return !!f && !!navigator.canShare?.({ files: [f] });
  };

  return (
    <div class="promotion photo" role="dialog" aria-label="Photo du familier">
      <p class="promotion-titre" lang="ja">
        写真
      </p>
      {url ? <img class="photo-image" src={url} alt="Le renard dans son décor" /> : <p class="evolution-attente">Il prend la pose…</p>}
      <div class="deblocage-actions">
        {url && peutPartager() && (
          <button class="lancer" onClick={() => void navigator.share({ files: [fichier()!] }).catch(() => {})}>
            <span lang="ja">共有</span>
            <small>Partager</small>
          </button>
        )}
        {url && (
          <a class={peutPartager() ? 'discret' : 'lancer'} href={url} download={nomFichier}>
            {peutPartager() ? (
              'Enregistrer'
            ) : (
              <>
                <span lang="ja">保存</span>
                <small>Enregistrer</small>
              </>
            )}
          </a>
        )}
        <button class="discret" onClick={onFin}>
          Fermer
        </button>
      </div>
    </div>
  );
}
