// Le familier vivant : un seul renard pour toute l'appli, dessiné sur une couche transparente
// au-dessus des écrans. Il marche sur un « sol » que chaque écran désigne (l'élément marqué
// data-sol : le 稽古 sur l'accueil, la réponse pendant la séance ; sinon la barre des onglets),
// et bondit de l'un à l'autre quand on change d'écran. On peut le toucher (il réagit et parle),
// le caresser (glisser le doigt dessus), l'emporter ailleurs (tirer franchement, puis lâcher), le garder appuyé pour ouvrir sa garde-robe ; sur PC il
// regarde le curseur. Il réagit à la séance : juste, faux, série, micro, clavier, palier, rang.

import { useEffect, useRef, useState } from 'preact/hooks';
import { aller } from '../route';
import {
  dessinerEmote,
  dessinerFeu,
  dessinerOmbre,
  dessinerTrace,
  dessinerFumee,
  dessinerBalle,
  dessinerGrain,
  dessinerRenard,
  grainDe,
  HAUTEUR,
  LARGEUR,
  type Emote,
  type Grain,
  type Oreilles,
  type Pose,
  type Yeux,
} from './dessin';
import { choix, particuleDe, pelageDe, tenueDe } from './garde-robe';
import { compagnonActif, etapeForcee } from './formes';
import { noterMoment } from './kizuna';
import { etapeDe, rangDe } from '../rang';
import { dire as direTexte } from '../sons';

export type Signal = 'juste' | 'faux' | 'palier' | 'rang' | 'onglet' | 'ecoute' | 'ecoute-fin' | 'frappe' | 'serie' | 'anneau' | 'reveil' | 'defi';
export interface DetailSignal {
  type: Signal;
  x?: number;
  n?: number;
  /** Le kata d'un palier gagné : il en apporte le rouleau au 型. */
  id?: string;
}

/** Les rouleaux qu'il porte, des paliers gagnés en séance jusqu'au 型. */
const CLE_COLIS = 'keiko.familier.colis';
const colis = (): string[] => {
  try {
    return JSON.parse(localStorage.getItem(CLE_COLIS) ?? '[]');
  } catch {
    return [];
  }
};
const garderColis = (ids: string[]) => localStorage.setItem(CLE_COLIS, JSON.stringify(ids.slice(-6)));
/** Les écrans où il s'assoit pour lire. */
const LECTURE = new Set(['kata-detail', 'article', 'carnet', 'fautes', 'saga', 'journal']);
export const signaler = (type: Signal, extra: Omit<DetailSignal, 'type'> = {}) =>
  dispatchEvent(new CustomEvent<DetailSignal>('keiko-compagnon', { detail: { type, ...extra } }));

/** Ce qu'il dit : du japonais simple, la traduction en touchant la bulle. */
type Replique = [string, string];
const DIT: Record<string, Replique[]> = {
  juste: [
    ['いいね！', 'Bien !'],
    ['すごい！', 'Génial !'],
    ['その調子！', 'Continue comme ça !'],
    ['完璧！', 'Parfait !'],
    ['ナイス！', 'Joli !'],
    ['さすが！', 'Comme prévu, bravo !'],
  ],
  serie: [
    ['連続だ！', 'Une série !'],
    ['止まらない！', 'Plus rien ne t’arrête !'],
    ['燃えてる！', 'Tu es en feu !'],
  ],
  faux: [
    ['どんまい！', 'C’est rien !'],
    ['もう一回！', 'Encore une fois !'],
    ['惜しい！', 'Presque !'],
    ['大丈夫、大丈夫', 'Ça va, ça va'],
  ],
  palier: [
    ['強くなった！', 'Tu es devenu plus fort !'],
    ['新しい段階だ！', 'Un nouveau palier !'],
  ],
  evolution: [['進化した！', 'J’ai évolué !']],
  toucher: [
    ['なに？', 'Quoi ?'],
    ['くすぐったい！', 'Ça chatouille !'],
    ['へへっ', 'Héhé'],
    ['稽古しよう！', 'On s’entraîne ?'],
    ['がんばって！', 'Courage !'],
    ['お腹すいた…', 'J’ai faim…'],
    ['元気？', 'Ça va ?'],
    ['一緒にがんばろう！', 'On s’y met ensemble !'],
  ],
  agace: [
    ['もう、やめて！', 'Arrête, enfin !'],
    ['目が回る〜', 'J’ai la tête qui tourne…'],
  ],
  caresse: [
    ['気持ちいい…', 'Que c’est bon…'],
    ['もっと！', 'Encore !'],
    ['ふふっ', 'Hihi'],
  ],
  porte: [
    ['うわっ！', 'Ouah !'],
    ['高い高い！', 'Tout là-haut !'],
    ['どこ行くの？', 'On va où ?'],
  ],
  pose: [
    ['着いた！', 'Arrivé !'],
    ['ここ、いいね', 'On est bien, ici'],
    ['もう一回！', 'Encore !'],
  ],
  reveil: [['おはよう！稽古する？', 'Bonjour ! On s’entraîne ?']],
  ecoute: [['聞いてるよ', 'Je t’écoute']],
  anneau: [['おめでとう！', 'Félicitations !']],
  defi: [
    ['達成！', 'Défi relevé !'],
    ['やったね、今週も！', 'On l’a fait, cette semaine encore !'],
  ],
  fini: [['お疲れさま！', 'Beau travail !']],
  attrape: [
    ['捕まえた！', 'Attrapé !'],
    ['やった、ネズミだ！', 'Ouais, une souris !'],
  ],
  rate: [
    ['逃げられた…', 'Elle m’a échappé…'],
    ['あれ？いない…', 'Hein ? Plus rien…'],
  ],
  kon: [
    ['コンコン！', 'Kon kon ! (le cri du renard)'],
    ['コーン！', 'Kôn ! (il glapit)'],
  ],
  feu: [
    ['狐火だ！', 'Des feux de renard !'],
    ['燃えてきた！', 'Ça s’enflamme !'],
  ],
  eteint: [['あ、消えちゃった…', 'Oh, ils se sont éteints…']],
  rouleau: [
    ['巻物があるよ！型に届けよう！', 'J’ai un rouleau pour toi : un kata a gagné un palier. Retouche-moi, on va le poser au 型.'],
    ['この巻物、型に持っていこう', 'Ce rouleau est à déposer au 型. Retouche-moi et j’y cours.'],
  ],
  lance: [
    ['飛んだ〜！', 'J’ai volé !'],
    ['わーい！', 'Youhou !'],
    ['もっと高く！', 'Plus haut !'],
  ],
  appel: [
    ['来たよ！', 'Me voilà !'],
    ['呼んだ？', 'Tu m’as appelé ?'],
    ['はーい！', 'Oui, oui !'],
  ],
  calin: [
    ['ゴロゴロ…', 'Ronron…'],
    ['ずっとこうしてて…', 'Reste comme ça…'],
  ],
  livre: [
    ['届けたよ！', 'Je te l’ai apporté ! Un palier de plus sur ce kata.'],
    ['巻物、ここに置くね', 'Je pose le rouleau ici.'],
  ],
  filante: [
    ['流れ星だ！', 'Une étoile filante !'],
    ['願い事しよう！', 'Faisons un vœu !'],
  ],
  neige: [
    ['雪だ〜！', 'De la neige〜 !'],
    ['冷たい！', 'C’est froid !'],
  ],
  balle: [
    ['遊ぼう！', 'On joue !'],
    ['それっ！', 'Et hop !'],
  ],
  vertige: [['目が回る〜', 'La tête me tourne〜']],
  lit: [
    ['ふむふむ…', 'Hmm hmm…'],
    ['なるほど', 'Je vois'],
  ],
};
const auHasard = <T,>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)];
function salut(): Replique {
  const h = new Date().getHours();
  if (h < 4) return ['まだ起きてるの？', 'Tu ne dors pas encore ?'];
  if (h < 11) return ['おはよう！', 'Bonjour !'];
  if (h < 18) return ['こんにちは！', 'Salut !'];
  return ['こんばんは！', 'Bonsoir !'];
}

interface Props {
  force: number;
  /** Rien de fait aujourd'hui : il dort sur l'accueil. */
  dort: boolean;
  /** Clé de l'écran : quand elle change, il cherche son nouveau sol. */
  ecran: string;
  /** Quelque chose de neuf l'attend dans sa garde-robe. */
  nouveau?: boolean;
  /** Phrases modèles des kata en cours : il en souffle une quand on le touche. */
  souffle?: Replique[];
  /** Ce qu'il a à annoncer à l'accueil (une saison en cours, une tenue presque gagnée), une fois par jour. */
  annonce?: Replique | null;
}

/** Il souffle une phrase de kata : au premier toucher du jour, puis une fois sur trois. */
const CLE_SOUFFLE = 'keiko.familier.souffle';
function doitSouffler(): boolean {
  const jour = new Date().toDateString();
  if (localStorage.getItem(CLE_SOUFFLE) !== jour) {
    localStorage.setItem(CLE_SOUFFLE, jour);
    return true;
  }
  return Math.random() < 0.33;
}

const ECHELLE = 3;
const PAS: Pose[] = ['marche', 'marche2', 'marche3', 'marche4'];

/** La saison qui tombe autour de lui : neige l'hiver, pétales au printemps, feuilles à l'automne. */
export function saisonDe(d: Date): 'neige' | 'petales' | 'feuilles' | null {
  const m = d.getMonth() + 1;
  const j = d.getDate();
  if (m === 12 || m <= 2) return 'neige';
  if ((m === 3 && j >= 20) || (m === 4 && j <= 25)) return 'petales';
  if (m === 10 || m === 11) return 'feuilles';
  return null;
}

/** À quelle hauteur ses pattes se posent : le bord de la carte, son bas (`bas`), ou dans la feuille du verdict. */
function solDe(el: Element, r: DOMRect): number {
  const genre = (el as HTMLElement).dataset.sol;
  return genre === 'bas' ? r.bottom - 2 : genre === 'verdict' ? r.top + 62 : r.top + 1;
}

export function Familier({ force, dort, ecran, nouveau = false, souffle = [], annonce = null }: Props) {
  const toile = useRef<HTMLCanvasElement>(null);
  const touche = useRef<HTMLDivElement>(null);
  const bulle = useRef<HTMLDivElement>(null);
  const [replique, setReplique] = useState<{ r: Replique; fr: boolean; k: number; phrase?: boolean } | null>(null);
  const [actif, setActif] = useState(compagnonActif);
  const vivant = useRef({ force, dort, ecran, nouveau, souffle, annonce });
  vivant.current = { force, dort, ecran, nouveau, souffle, annonce };
  const parler = useRef<(r: Replique, ms?: number, phrase?: boolean) => void>(() => {});

  useEffect(() => {
    const f = () => setActif(compagnonActif());
    addEventListener('keiko-familier-choix', f);
    return () => removeEventListener('keiko-familier-choix', f);
  }, []);

  useEffect(() => {
    if (!actif) return;
    const c = toile.current!;
    const ctx = c.getContext('2d')!;
    const immobile = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let W = 0;
    let H = 0;
    const taille = () => {
      W = Math.ceil(innerWidth / ECHELLE);
      H = Math.ceil(innerHeight / ECHELLE);
      c.width = W;
      c.height = H;
      c.style.width = `${W * ECHELLE}px`;
      c.style.height = `${H * ECHELLE}px`;
    };
    taille();
    addEventListener('resize', taille);

    let pelage = pelageDe(choix().pelage);
    const saison = saisonDe(new Date());
    let tenue = tenueDe(choix());
    let particule = particuleDe(choix());
    const surChoix = () => {
      pelage = pelageDe(choix().pelage);
      tenue = tenueDe(choix());
      particule = particuleDe(choix());
    };
    addEventListener('keiko-familier-choix', surChoix);

    // ——— L'état du renard (en px CSS) ———
    const s = {
      x: innerWidth * 0.74,
      y: -1,
      dir: 1 as 1 | -1,
      cible: innerWidth * 0.5,
      vitesse: 0,
      pose: 'debout' as Pose,
      action: null as null | { nom: string; fin: number },
      pause: 1200,
      t: 0,
      saut: 0,
      sautMax: 1,
      hautSaut: 9,
      hoche: 0,
      flocons: 0,
      joie: 0,
      serie: 0,
      ecoute: false,
      frappe: 0,
      eveil: 0,
      etape: -1,
      flash: 0,
      emote: null as null | { e: Emote; fin: number },
      sol: null as Element | null,
      bond: null as null | { x0: number; y0: number; debut: number; duree: number; arc: number },
      /** Le perchoir où il s'est posé (ou où on l'a déposé) ; null : le sol de l'écran. */
      perche: null as Element | null,
      prochainPerchoir: 14_000,
      /** On le tient : où est le doigt (px CSS), et son balancement. */
      porte: null as null | { x: number; y: number; vx: number },
      /** On l'a lancé : il vole, retombe, rebondit (px CSS et px/ms). x, y : sous ses pattes. */
      vol: null as null | { x: number; y: number; vx: number; vy: number; rebonds: number; fort: boolean },
      /** Combien on l'a secoué en le tenant : trop, et il a le tournis. */
      secoue: 0,
      /** Il a dit qu'il a un rouleau à livrer : le retoucher avant ce moment l'y emmène. */
      rouleauDit: -1e9,
      calins: 0,
      /** ドロン : caché dans sa fumée jusqu'à ce moment, le temps que l'écran change. */
      cache: 0,
      revient: false,
      fumees: [] as { x: number; y: number; debut: number; graine: number }[],
      /** Salto en cours (ms restantes) et atterrissage écrasé. */
      salto: 0,
      atterrit: 0,
      /** Le bond du renard qui chasse (on touche deux fois le sol) : il court, guette, plonge. */
      mulot: null as null | { x: number; phase: 'court' | 'guette' | 'vole'; t: number },
      etaitEnLair: false,
      solY: 0,
      oreille: 0,
      /** Il est devant un bouton (sur la barre des onglets) : il s'efface et laisse passer le doigt. */
      gene: false,
      geneVu: 0,
      calme: 0,
      touches: [] as number[],
      regard: null as null | { x: number; jusqua: number },
      grains: [] as Grain[],
      ongletX: null as number | null,
      salue: false,
      forceMin: 0,
      /** 狐火 : les feux follets qui tournent autour de lui (date d'apparition de chacun). */
      feux: [] as number[],
      feuxEclat: 0,
      enSeance: false,
      seanceVu: -1000,
      /** Les empreintes dans la neige. */
      traces: [] as { x: number; y: number; t: number }[],
      traceSol: 0,
      dernierPas: 0,
      /** Les images rémanentes quand il fonce, saute en salto ou plonge sur la souris. */
      echos: [] as { ox: number; oy: number; pose: Pose; dir: 1 | -1; tourne: number; ne: number }[],
      echoVu: 0,
      /** La temari : il la pousse, elle roule, il lui court après. */
      balle: null as null | { x: number; vx: number; angle: number; fin: number },
      /** Une étoile filante qui traverse le ciel du soir. */
      filante: null as null | { x: number; y: number; t: number },
      colis: colis(),
      arrive: 0,
      livraisonVue: 0,
      livre: false,
      defileVers: false,
    };
    const emote = (e: Emote, ms = 1200) => (s.emote = { e, fin: s.t + ms });
    const sauter = (ms = 520, haut = 9) => {
      if (immobile) return;
      s.saut = s.sautMax = ms;
      s.hautSaut = haut;
    };
    const eclats = (n: number, couleurs: string[], force = 1) => {
      if (immobile) return;
      for (let k = 0; k < n; k++) {
        const a = Math.random() * Math.PI * 2;
        const v = (0.012 + Math.random() * 0.016) * force;
        s.grains.push({
          x: s.x / ECHELLE,
          y: s.y / ECHELLE - 8,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v - 0.012,
          vie: 0,
          max: 600 + Math.random() * 500,
          c: couleurs[k % couleurs.length],
          forme: Math.random() < 0.3 ? 'plus' : 'point',
        });
      }
    };
    /** ドロン : une bouffée de fumée et une feuille, comme les renards des contes. */
    const fumee = (px: number, py: number) => {
      if (immobile) return;
      const x = px / ECHELLE;
      const y = py / ECHELLE - 8;
      s.fumees.push({ x, y, debut: s.t, graine: Math.random() * 100 });
      for (let k = 0; k < 5; k++) {
        const a = Math.random() * Math.PI * 2;
        s.grains.push({
          x: x + Math.cos(a) * 9,
          y: y + Math.sin(a) * 6,
          vx: Math.cos(a) * 0.012,
          vy: Math.sin(a) * 0.008 - 0.006,
          vie: 0,
          max: 520,
          c: pelage.c.Y,
          forme: 'plus',
        });
      }
      s.grains.push({ x: x + 2, y: y - 6, vx: (Math.random() - 0.5) * 0.02, vy: -0.022, vie: 0, max: 950, c: '#6f9a3a', forme: 'carre' });
    };
    /** De la poussière sous les pattes (atterrissage, galop). */
    const poussiere = (n: number, sens = 0) => {
      if (immobile) return;
      const soir = document.documentElement.dataset.ambiance === 'soir';
      for (let k = 0; k < n; k++)
        s.grains.push({
          x: s.x / ECHELLE + (Math.random() - 0.5) * 14 - sens * 6,
          y: s.solY / ECHELLE - 1,
          vx: (Math.random() - 0.5) * 0.02 - sens * 0.012,
          vy: -0.006 - Math.random() * 0.008,
          vie: 0,
          max: 380 + Math.random() * 200,
          c: soir ? '#8f8578' : '#cdbfa8',
          forme: 'point',
        });
    };
    parler.current = (r, ms = 2400, phrase = false) => {
      setReplique({ r, fr: false, k: Math.random(), phrase });
      clearTimeout(minuterieBulle);
      minuterieBulle = setTimeout(() => setReplique(null), ms);
    };
    let minuterieBulle: ReturnType<typeof setTimeout> | undefined;
    const dire = (cle: string, proba = 1) => Math.random() < proba && parler.current(auHasard(DIT[cle]));

    const surSignal = (ev: Event) => {
      const d = (ev as CustomEvent<DetailSignal>).detail;
      s.calme = 0;
      switch (d.type) {
        case 'juste':
          sauter();
          s.joie = 1600;
          s.action = null;
          eclats(10, [pelage.c.Y, pelage.c.O, '#d0452b']);
          if (s.serie < 4) dire('juste', 0.45);
          break;
        case 'faux':
          s.hoche = 500;
          s.pause = 1400;
          s.action = { nom: 'triste', fin: s.t + 1400 };
          emote('goutte', 1200);
          dire('faux', 0.5);
          break;
        case 'palier':
          if (d.id && !s.colis.includes(d.id)) {
            s.colis = [...s.colis, d.id];
            garderColis(s.colis);
          }
          s.feuxEclat = 900;
          faireSalto(720);
          eclats(28, ['#ffd36a', '#e5b24a', '#d0452b', '#ffffff'], 1.6);
          emote('etoile', 1500);
          dire('palier');
          break;
        case 'rang':
          if (d.n != null) s.forceMin = d.n;
          faireSalto(760);
          s.feuxEclat = 1400;
          setTimeout(() => faireSalto(700), 820);
          s.flash = 700;
          eclats(50, ['#ffd36a', '#e5b24a', '#d0452b', '#ffffff'], 2);
          break;
        case 'serie':
          s.serie = d.n ?? 0;
          if (s.serie === 5 || s.serie === 10 || s.serie === 15 || s.serie === 20) {
            if (s.serie === 5 || s.serie === 15) dire('serie');
            else dire('feu');
            emote('etoile', 1200);
            s.feuxEclat = 900;
            faireSalto();
          }
          break;
        case 'onglet':
          if (d.x != null) {
            s.ongletX = d.x;
            s.cible = d.x;
            s.joie = 1200;
            s.pause = 0;
            s.action = null;
          }
          break;
        case 'ecoute':
          s.ecoute = true;
          s.action = { nom: 'ecoute', fin: s.t + 60_000 };
          emote('exclam', 700);
          break;
        case 'ecoute-fin':
          s.ecoute = false;
          s.action = null;
          break;
        case 'frappe':
          s.frappe = 700;
          if (Math.random() < 0.12 && s.saut <= 0) sauter(300, 4);
          break;
        case 'anneau':
          faireSalto(700);
          setTimeout(() => sauter(600, 10), 780);
          eclats(30, ['#ffd36a', '#d0452b', '#ffffff'], 1.6);
          dire('anneau');
          break;
        case 'reveil':
          s.eveil = 60_000;
          break;
        case 'defi':
          // Trois bonds, un salto au milieu, une pluie d'or.
          sauter(420, 8);
          setTimeout(() => faireSalto(700), 480);
          setTimeout(() => sauter(420, 8), 1260);
          s.flash = 600;
          eclats(44, ['#ffd36a', '#e5b24a', '#ffffff', pelage.c.O], 1.8);
          emote('etoile', 2200);
          dire('defi');
          break;
      }
    };
    addEventListener('keiko-compagnon', surSignal);

    // ——— Le toucher ———
    let appui: { x: number; y: number; debut: number; bouge: number; vers: number; long: ReturnType<typeof setTimeout> } | null = null;
    const hit = touche.current!;
    /** Les dernières positions du doigt quand on le tient, pour l'élan au lâcher. */
    let elan: { t: number; x: number; y: number }[] = [];
    const down = (e: PointerEvent) => {
      e.preventDefault();
      hit.setPointerCapture(e.pointerId);
      appui = {
        x: e.clientX,
        y: e.clientY,
        debut: performance.now(),
        bouge: 0,
        vers: 0,
        long: setTimeout(() => {
          if (appui && appui.bouge < 30) {
            appui = null;
            emote('coeur', 900);
            aller({ nom: 'familier' });
          }
        }, 650),
      };
    };
    const move = (e: PointerEvent) => {
      if (!appui) return;
      // On l'emporte : le doigt s'éloigne franchement (une caresse, elle, va et vient sur place).
      if (s.porte) {
        const dx = e.clientX - s.porte.x;
        if (dx * s.porte.vx < -20) s.secoue += Math.abs(dx);
        s.porte.vx += dx * 0.5;
        const t = performance.now();
        elan = [...elan.filter((p) => t - p.t < 90), { t, x: e.clientX, y: e.clientY }];
        s.porte.x = e.clientX;
        s.porte.y = e.clientY;
        return;
      }
      if (!vivant.current.ecran.startsWith('keiko') && (Math.abs(e.clientY - appui.y) > 38 || Math.abs(e.clientX - appui.x) > 62)) {
        clearTimeout(appui.long);
        s.porte = { x: e.clientX, y: e.clientY, vx: 0 };
        elan = [];
        s.secoue = 0;
        s.vol = null;
        s.action = s.bond = s.mulot = s.balle = null;
        s.eveil = 60_000;
        s.calme = 0;
        emote('exclam', 700);
        dire('porte', 0.7);
        return;
      }
      appui.bouge += Math.abs(e.movementX) + Math.abs(e.movementY);
      if (appui.bouge > 30) {
        clearTimeout(appui.long);
        // Caresse.
        if (s.action?.nom === 'calin') s.action.fin = Math.max(s.action.fin, s.t + 1600);
        else s.action = { nom: 'caresse', fin: s.t + 900 };
        if (Math.random() < 0.08)
          s.grains.push({
            x: s.x / ECHELLE + (Math.random() - 0.5) * 10,
            y: s.y / ECHELLE - 18,
            vx: 0,
            vy: -0.01,
            vie: 0,
            max: 900,
            c: '#ff8fa8',
            forme: 'plus',
          });
        if (appui.bouge > 400 && !s.emote) {
          emote('coeur', 1000);
          noterMoment('caresse');
          if (++s.calins >= 3) {
            // On insiste : il se couche en ronronnant.
            s.calins = 0;
            s.action = { nom: 'calin', fin: s.t + 3200 };
            dire('calin');
          } else dire('caresse', 0.6);
          appui.bouge = 31;
        }
      }
    };
    const up = () => {
      if (!appui) return;
      clearTimeout(appui.long);
      if (s.porte) {
        appui = null;
        lacher();
        return;
      }
      const court = performance.now() - appui.debut < 400 && appui.bouge < 30;
      appui = null;
      if (!court) return;
      s.calme = 0;
      const { dort } = vivant.current;
      if (dort && s.eveil <= 0 && s.pose === 'couche') {
        s.eveil = 60_000;
        sauter(600, 10);
        emote('exclam', 800);
        dire('reveil');
        return;
      }
      if (vivant.current.nouveau) {
        sauter(500, 10);
        emote('etoile', 900);
        parler.current(['新しい衣装！', 'Une nouvelle tenue !'], 1400);
        setTimeout(() => aller({ nom: 'familier' }), 900);
        return;
      }
      if (s.colis.length && vivant.current.ecran !== 'kata' && !vivant.current.ecran.startsWith('keiko')) {
        // Il a un rouleau sur le dos : il dit pourquoi ; on le retouche, et il file le livrer.
        if (s.t < s.rouleauDit) {
          s.rouleauDit = -1e9;
          s.joie = 1600;
          sauter(420, 9);
          emote('note', 900);
          setTimeout(() => aller({ nom: 'kata' }), 420);
          return;
        }
        // Il le redit de temps en temps ; entre-temps, il réagit comme d'habitude.
        if (s.t > s.rouleauDit + 45_000) {
          s.rouleauDit = s.t + 7000;
          sauter(420, 7);
          emote('exclam', 1000);
          parler.current(auHasard(DIT.rouleau), 6500);
          return;
        }
      }
      s.touches = [...s.touches.filter((t) => s.t - t < 2500), s.t];
      if (s.touches.length >= 5) {
        s.action = { nom: 'tourne', fin: s.t + 1400 };
        emote('colere', 1400);
        dire('agace');
        s.touches = [];
      } else if (s.touches.length === 3) {
        // Trois touches rapides : un salto.
        faireSalto();
        emote('etoile', 900);
      } else if (vivant.current.souffle.length && vivant.current.ecran !== 'keiko' && doitSouffler()) {
        // Il souffle une phrase d'un kata en cours : la toucher la traduit et la fait entendre.
        sauter(450, 8);
        emote('note', 1200);
        parler.current(auHasard(vivant.current.souffle), 6500, true);
      } else {
        sauter(450, 8);
        emote(Math.random() < 0.5 ? 'coeur' : 'note', 1000);
        dire('toucher', 0.7);
      }
    };
    hit.addEventListener('pointerdown', down);
    hit.addEventListener('pointermove', move);
    hit.addEventListener('pointerup', up);
    hit.addEventListener('pointercancel', () => {
      if (s.porte) lacher();
      appui = null;
    });
    // Sur PC : il tourne la tête vers le curseur quand il passe près.
    const curseur = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const dx = e.clientX - s.x;
      const dy = e.clientY - s.y;
      if (dx * dx + dy * dy < 220 * 220) s.regard = { x: e.clientX, jusqua: s.t + 1500 };
    };
    addEventListener('pointermove', curseur);
    // Partout ailleurs : il regarde où on touche, et parfois il y court.
    const TOUCHABLE = 'button, a, input, textarea, select, label';
    let dernierAppui = { t: 0, x: 0, y: 0 };
    const ailleurs = (e: PointerEvent) => {
      if ((e.target as Element | null)?.closest?.('.familier')) return;
      // Deux touches rapides au même endroit, près de lui et pas sur un bouton : il y chasse la souris.
      const maintenant = performance.now();
      const double = maintenant - dernierAppui.t < 450 && Math.hypot(e.clientX - dernierAppui.x, e.clientY - dernierAppui.y) < 40;
      dernierAppui = { t: maintenant, x: e.clientX, y: e.clientY };
      if (double && !immobile && !s.mulot && !s.bond && Math.abs(e.clientY - s.y) < 300 && !(e.target as Element | null)?.closest?.(TOUCHABLE)) {
        s.mulot = { x: e.clientX, phase: 'court', t: 0 };
        s.cible = e.clientX;
        s.joie = 1400;
        s.pause = 0;
        s.action = null;
        s.regard = null;
        emote('exclam', 600);
        return;
      }
      // Plus loin : on l'appelle, et il saute sur le perchoir le plus proche du doigt.
      if (double && !immobile && !s.mulot && !s.bond && !s.vol && !s.enSeance && !(e.target as Element | null)?.closest?.(TOUCHABLE)) {
        const ici = perchoirs()
          .map((el) => ({ el, d: Math.abs(el.getBoundingClientRect().top - e.clientY) }))
          .sort((a, b) => a.d - b.d)[0];
        if (ici && ici.el !== s.sol) {
          s.eveil = 60_000;
          s.prochainPerchoir = s.t + 22_000;
          passerSur(ici.el, e.clientX, s.x, s.solY, 70);
          emote('note', 1200);
          dire('appel', 0.8);
          return;
        }
      }
      s.calme = 0;
      if (s.action?.nom === 'sieste') s.action = null;
      s.regard = { x: e.clientX, jusqua: s.t + 1200 };
      s.oreille = 300;
      if (Math.random() < 0.18 && !s.action && Math.abs(e.clientY - s.y) < 260) {
        s.cible = e.clientX;
        s.joie = 900;
        s.pause = 0;
      }
    };
    addEventListener('pointerdown', ailleurs, { passive: true });
    // On fait défiler vite : il s'accroche, les oreilles en arrière.
    let dernierDefil = scrollY;
    const defile = () => {
      const d = Math.abs(scrollY - dernierDefil);
      dernierDefil = scrollY;
      if (d > 40 && !immobile && s.saut <= 0) {
        s.atterrit = 160;
        s.oreille = 0;
        s.action = s.action?.nom === 'sieste' ? s.action : { nom: 'triste', fin: s.t + 250 };
      }
    };
    addEventListener('scroll', defile, { passive: true });

    // ——— Le sol de l'écran ———
    /** Où il peut se poser en ce moment : le bord des cartes marquées, la barre du bas. */
    /** Le haut de la barre flottante du téléphone : ce qui passe derrière ne compte pas. */
    const plancher = () => {
      const r = document.querySelector('[data-sol-nav]')?.getBoundingClientRect();
      return innerWidth < 900 && r && r.width > 0 && r.height > 0 ? r.top - 6 : innerHeight - 20;
    };
    const estBarre = (el: Element) => el.hasAttribute('data-sol-nav');
    const perchoirs = () => {
      const bas = plancher();
      return [...document.querySelectorAll('[data-sol], [data-perchoir], [data-sol-nav], [data-sol-pc]')].filter((el) => {
        const r = el.getBoundingClientRect();
        return r.width > 90 && r.top > 84 && r.top < (estBarre(el) ? innerHeight - 20 : bas);
      });
    };
    const tient = (el: Element) => {
      const r = el.getBoundingClientRect();
      return el.isConnected && r.width > 0 && r.top > 70 && r.top < (estBarre(el) ? innerHeight - 10 : plancher() + 2);
    };
    /** Il passe sur un autre perchoir : d'un bond (arc) ou en tombant (arc 0). */
    const passerSur = (el: Element, x: number, x0: number, y0: number, arc: number) => {
      const r = el.getBoundingClientRect();
      const chute = Math.abs(r.top - y0);
      s.perche = s.sol = el;
      s.x = s.cible = Math.min(r.right - 26, Math.max(r.left + 26, x));
      s.dir = s.x >= x0 ? 1 : -1;
      s.bond = immobile ? null : { x0, y0, debut: s.t, duree: arc ? 520 + chute * 0.5 : Math.min(620, 120 + chute * 1.3), arc };
      s.pause = 700;
      s.action = null;
      s.traces = [];
    };
    /** On le lâche : il part avec l'élan du doigt, et retombe sur la première carte en dessous. */
    function lacher() {
      const p = s.porte!;
      s.porte = null;
      s.prochainPerchoir = s.t + 22_000;
      const x = p.x;
      const y = p.y + 34;
      if (immobile) {
        const tous = perchoirs().sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);
        const el = tous.find((e) => e.getBoundingClientRect().top >= p.y - 6) ?? tous[tous.length - 1];
        if (el) passerSur(el, x, x, y, 0);
        return;
      }
      const t = performance.now();
      const recents = elan.filter((q) => t - q.t < 90);
      const a = recents[0];
      const b = recents[recents.length - 1];
      const duree = a && b ? Math.max(16, b.t - a.t) : 1;
      const borne = (v: number, m: number) => Math.max(-m, Math.min(m, v));
      const vx = a && b ? borne((b.x - a.x) / duree, 1.5) : 0;
      const vy = a && b ? borne((b.y - a.y) / duree, 1.7) : 0;
      s.vol = { x, y, vx, vy, rebonds: 0, fort: Math.hypot(vx, vy) > 0.7 };
    }
    /** Un instant de vol : la gravité, les bords de l'écran, puis la première carte sous ses pattes. */
    function voler(dt: number) {
      const v = s.vol!;
      const avantY = v.y;
      v.vy = Math.min(2.2, v.vy + 0.0032 * dt);
      v.x += v.vx * dt;
      v.y += v.vy * dt;
      if (v.x < 26 || v.x > innerWidth - 26) {
        v.x = Math.max(26, Math.min(innerWidth - 26, v.x));
        v.vx *= -0.6;
      }
      if (v.y < 60) {
        v.y = 60;
        v.vy = Math.abs(v.vy) * 0.3;
      }
      if (Math.abs(v.vx) > 0.05) s.dir = v.vx > 0 ? 1 : -1;
      s.x = v.x;
      if (v.vy <= 0) return;
      const tous = perchoirs();
      let el: Element | undefined = tous.find((e) => {
        const r = e.getBoundingClientRect();
        const haut = solDe(e, r);
        return haut >= avantY - 8 && haut <= v.y && v.x > r.left - 10 && v.x < r.right + 10;
      });
      // Plus rien en dessous : la carte la plus basse le rattrape.
      if (!el && v.y > innerHeight - 24)
        el = tous.sort((a, b) => b.getBoundingClientRect().top - a.getBoundingClientRect().top)[0] ?? s.sol ?? undefined;
      if (!el) return;
      const r = el.getBoundingClientRect();
      if (v.vy > 0.8 && v.rebonds < 2) {
        // Il rebondit.
        v.rebonds++;
        v.y = solDe(el, r);
        v.vy *= -0.38;
        v.vx *= 0.55;
        s.y = s.solY = v.y;
        poussiere(5);
        return;
      }
      const { fort } = v;
      s.vol = null;
      s.perche = s.sol = el;
      s.x = s.cible = Math.min(r.right - 26, Math.max(r.left + 26, v.x));
      s.y = s.solY = solDe(el, r);
      s.pause = 900;
      s.atterrit = 200;
      s.traces = [];
      poussiere(6);
      if (s.secoue > 900) {
        // Trop secoué : la tête lui tourne.
        s.action = { nom: 'tourne', fin: s.t + 1100 };
        emote('question', 1500);
        dire('vertige');
      } else if (fort) {
        s.joie = 1200;
        emote('etoile', 1200);
        dire('lance', 0.8);
      } else {
        emote('note', 1200);
        dire('pose', 0.6);
      }
      s.secoue = 0;
    }
    const trouverSol = (): Element | null => {
      if (s.perche) {
        if (tient(s.perche)) return s.perche;
        s.perche = null;
      }
      const marque = document.querySelector('[data-sol]');
      // Sur l'accueil du téléphone, sa place est en bas, près du pouce : sur la carte de la voie,
      // sinon sur la barre. Il monte de lui-même.
      if (vivant.current.ecran === 'aujourdhui' && innerWidth < 900 && marque) {
        const bas = document.querySelector('[data-perchoir]');
        if (bas && tient(bas)) return bas;
      } else if (marque) return marque;
      if (innerWidth >= 900) return document.querySelector('[data-sol-pc]');
      return document.querySelector('[data-sol-nav]');
    };

    function dessinerFumees() {
      const soir = document.documentElement.dataset.ambiance === 'soir';
      s.fumees = s.fumees.filter((f) => s.t - f.debut < 560);
      for (const f of s.fumees) dessinerFumee(ctx, Math.round(f.x), Math.round(f.y), (s.t - f.debut) / 560, f.graine, soir);
    }
    /** Le rouleau s'envole de son dos jusqu'à la case du kata, qui s'illumine. */
    const livrer = (depX: number, depY: number) => {
      const id = s.colis[0];
      const cas = document.querySelector<HTMLElement>(`.case-kata[href="#/kata/${CSS.escape(id)}"]`);
      const r = cas?.getBoundingClientRect();
      const visibleCase = r && r.width > 0 && r.bottom > 60 && r.top < innerHeight - 60;
      if (!visibleCase && cas && !s.defileVers) {
        // La case est plus bas : on y va.
        s.defileVers = true;
        cas.scrollIntoView({ block: 'center', behavior: immobile ? 'auto' : 'smooth' });
        return;
      }
      if (!visibleCase && s.t - s.arrive < 2600) return;
      s.defileVers = false;
      s.livre = true;
      const fin = () => {
        s.colis = s.colis.slice(1);
        garderColis(s.colis);
        s.livre = false;
      };
      sauter(450, 9);
      emote('etoile', 1200);
      dire('livre');
      if (!cas || !visibleCase || immobile) {
        cas?.classList.add('livre');
        setTimeout(() => cas?.classList.remove('livre'), 2400);
        fin();
        return;
      }
      const vol = document.createElement('div');
      vol.className = 'rouleau-vol';
      document.body.append(vol);
      const ax = r.left + r.width / 2 - depX;
      const ay = r.top + r.height / 2 - depY;
      vol.style.left = `${depX - 14}px`;
      vol.style.top = `${depY - 5}px`;
      const anim = vol.animate(
        [
          { transform: 'translate(0, 0) rotate(0deg) scale(0.8)' },
          { transform: `translate(${ax * 0.5}px, ${ay * 0.5 - 90}px) rotate(200deg) scale(1.3)`, offset: 0.5 },
          { transform: `translate(${ax}px, ${ay}px) rotate(360deg) scale(1)` },
        ],
        { duration: 750, easing: 'cubic-bezier(.3,.7,.4,1)' },
      );
      anim.onfinish = () => {
        vol.remove();
        cas.classList.add('livre');
        setTimeout(() => cas.classList.remove('livre'), 2400);
      };
      fin();
    };
    const faireSalto = (ms = 620) => {
      if (immobile) return;
      s.salto = ms;
      sauter(ms, 15);
    };

    function choisirAction() {
      const { dort } = vivant.current;
      if (dort && s.eveil <= 0) return;
      const enSeance = !!document.querySelector('.keiko, .fin');
      const r = Math.random();
      if (s.calme > 25_000 && !enSeance) {
        s.action = { nom: 'sieste', fin: s.t + 15_000 };
        return;
      }
      // Ce qui dépend de l'écran et du moment.
      const { ecran } = vivant.current;
      const r2 = Math.random();
      const soirIci = document.documentElement.dataset.ambiance === 'soir';
      if (LECTURE.has(ecran) && r2 < 0.4) {
        s.action = { nom: 'lit', fin: s.t + 5000 + Math.random() * 5000 };
        dire('lit', 0.15);
        return;
      }
      if (!enSeance && !immobile) {
        if (ecran === 'aujourdhui' && r2 > 0.86 && !s.balle) {
          s.balle = { x: s.x + s.dir * 30, vx: s.dir * 0.12, angle: 0, fin: s.t + 9000 };
          emote('note', 800);
          dire('balle', 0.5);
          return;
        }
        if (r2 > 0.8 && r2 <= 0.84) {
          s.action = { nom: 'queue', fin: s.t + 1700 };
          return;
        }
        if (soirIci && r2 > 0.6 && r2 <= 0.64 && !s.filante) {
          s.filante = { x: s.x - 160 + Math.random() * 320, y: s.y - 170 - Math.random() * 80, t: 0 };
          s.action = { nom: 'regarde', fin: s.t + 1800 };
          setTimeout(() => (emote('etoile', 1200), dire('filante', 0.8)), 500);
          return;
        }
        if (saison === 'neige' && r2 > 0.7 && r2 <= 0.74) {
          s.action = { nom: 'creuse', fin: s.t + 1800 };
          return;
        }
      }
      const heure = new Date().getHours();
      if (heure >= 22 && r < 0.12) {
        s.action = { nom: 'baille', fin: s.t + 1300 };
        return;
      }
      if (r > 0.9 && !enSeance) {
        // On joue ? La courbette, puis un petit bond.
        s.action = { nom: 'courbette', fin: s.t + 900 };
        emote('note', 800);
        return;
      }
      if (r < 0.22) s.action = { nom: 'assis', fin: s.t + 2500 + Math.random() * 3500 };
      else if (r < 0.34) s.action = { nom: 'renifle', fin: s.t + 1300 };
      else if (r < 0.42) {
        s.action = { nom: 'baille', fin: s.t + 1100 };
      } else if (r < 0.48 && !enSeance) s.action = { nom: 'tourne', fin: s.t + 1100 };
      else if (r < 0.51 && !enSeance) {
        // Il glapit, le museau levé : コンコン.
        s.action = { nom: 'kon', fin: s.t + 1500 };
        sauter(260, 3);
        dire('kon');
      } else if (r < 0.54) {
        s.action = { nom: 'regarde', fin: s.t + 1600 };
        emote(Math.random() < 0.5 ? 'note' : 'question', 900);
      } else {
        s.action = null;
        s.pause = 0;
      }
    }

    let avant = performance.now();
    let id = 0;
    let dernierSol: DOMRect | null = null;
    function pas(maintenant: number) {
      const dt = Math.min(64, maintenant - avant);
      avant = maintenant;
      s.t += dt;
      s.calme += dt;
      const { force, dort } = vivant.current;
      const etapeVraie = etapeForcee() ?? etapeDe(rangDe(Math.max(force, s.forceMin)));
      if (s.etape >= 0 && etapeVraie > s.etape) {
        // Il évolue sous nos yeux.
        s.flash = 900;
        sauter(900, 16);
        eclats(50, ['#ffd36a', '#e5b24a', '#ffffff', pelage.c.O], 2);
        parler.current(DIT.evolution[0], 3000);
      }
      s.etape = etapeVraie;
      for (const k of ['saut', 'hoche', 'joie', 'frappe', 'eveil', 'flash', 'salto', 'atterrit', 'oreille', 'feuxEclat'] as const)
        if (s[k] > 0) s[k] = Math.max(0, s[k] - dt);

      // Une nouveauté l'attend : il le signale de temps en temps.
      if (vivant.current.nouveau && !s.emote && !dort && s.t % 5000 < dt) {
        emote('exclam', 1400);
        sauter(380, 5);
      }

      // Le sol.
      // De temps en temps, il change de perchoir tout seul.
      if (s.t > s.prochainPerchoir) {
        s.prochainPerchoir = s.t + 16_000 + Math.random() * 22_000;
        const libre =
          !immobile &&
          !(dort && s.eveil <= 0) &&
          !s.porte &&
          !s.vol &&
          !s.bond &&
          !s.action &&
          !s.mulot &&
          !s.balle &&
          !document.querySelector('.keiko');
        // Occupé : il réessaie dans un instant, au lieu de sauter son tour.
        if (!libre) s.prochainPerchoir = s.t + 2500;
        const autres = libre ? perchoirs().filter((el) => el !== s.sol) : [];
        if (autres.length && s.sol) {
          const el = auHasard(autres);
          const r = el.getBoundingClientRect();
          passerSur(el, Math.min(r.right - 30, Math.max(r.left + 30, s.x + (Math.random() - 0.5) * 160)), s.x, s.solY, 60);
        }
      }
      if (s.vol) voler(dt);
      const sol = trouverSol();
      const rect = sol?.getBoundingClientRect();
      const visible = !!rect && rect.width > 0 && rect.top > 30 && rect.top < innerHeight + 4;
      if (sol !== s.sol && !s.porte && !s.vol) {
        const ancien = s.sol;
        s.sol = sol;
        // Le même sol (la barre des onglets) : il court. Un autre : ドロン, il disparaît dans sa fumée
        // et réapparaît sur le nouveau sol une fois l'écran arrivé, au lieu de traverser le passage.
        if (ancien && rect && s.y > 0 && !immobile && s.t > s.cache) {
          fumee(s.x, s.y);
          s.cache = s.t + 400;
          s.revient = true;
          s.action = null;
        }
        s.ecoute = false;
        s.arrive = s.t;
        s.balle = null;
        if (s.action?.nom === 'ecoute' || s.action?.nom === 'lit') s.action = null;
        if (rect && s.ongletX != null && sol?.hasAttribute('data-sol-nav')) s.cible = s.ongletX;
        else if (rect) s.cible = Math.min(rect.right - 30, Math.max(rect.left + 30, s.x));
        if (s.revient && rect) s.x = s.ongletX ?? rect.left + rect.width * (0.3 + Math.random() * 0.4);
        s.ongletX = null;
        if (!s.salue && sol && vivant.current.ecran === 'aujourdhui') {
          s.salue = true;
          if (!vivant.current.dort) setTimeout(() => parler.current(salut()), 900);
          // Puis, une fois par jour, ce qu'il a à annoncer (une saison, une tenue presque gagnée).
          const a = vivant.current.annonce;
          const jourA = new Date().toDateString();
          if (a && !vivant.current.dort && localStorage.getItem('keiko.familier.annonce') !== jourA) {
            localStorage.setItem('keiko.familier.annonce', jourA);
            setTimeout(() => {
              emote('exclam', 900);
              sauter(420, 7);
              parler.current(a, 5200);
            }, 3800);
          }
          // Le matin, la première fois : il s'étire.
          const jour = new Date().toDateString();
          if (new Date().getHours() < 11 && localStorage.getItem('keiko.familier.etire') !== jour && !vivant.current.dort) {
            localStorage.setItem('keiko.familier.etire', jour);
            setTimeout(() => {
              s.action = { nom: 'courbette', fin: s.t + 1500 };
              setTimeout(() => (s.action = { nom: 'baille', fin: s.t + 1200 }), 1700);
            }, 600);
          }
        }
      }
      ctx.clearRect(0, 0, W, H);
      const cache = s.t < s.cache;
      if (!rect || !visible || cache) {
        for (const g of s.grains) {
          g.vie += dt;
          g.x += g.vx * dt;
          g.y += g.vy * dt;
        }
        s.grains = s.grains.filter((g) => g.vie < g.max);
        for (const g of s.grains) dessinerGrain(ctx, g);
        dessinerFumees();
        hit.style.display = 'none';
        if (bulle.current) bulle.current.style.opacity = '0';
        dernierSol = rect ?? null;
        id = requestAnimationFrame(pas);
        return;
      }
      // Au verdict, il attend dans la feuille, à droite : la réponse au-dessus reste lisible.
      const xmin = (sol as HTMLElement).dataset.sol === 'verdict' ? rect.right - 62 : rect.left + 24;
      const xmax = Math.max(xmin + 1, rect.right - 24);
      const solY = solDe(sol!, rect);
      if (s.y < 0) {
        s.y = solY;
        s.x = Math.min(xmax, Math.max(xmin, s.x));
      }
      if (s.revient) {
        // Il réapparaît : bouffée de fumée et petit saut.
        s.revient = false;
        s.x = Math.min(xmax, Math.max(xmin, s.x));
        fumee(s.x, solY);
        sauter(420, 7);
        s.pause = 500;
      }
      dernierSol = rect;
      void dernierSol;

      // Ce qu'il fait.
      const endormi = (dort && s.eveil <= 0) || s.action?.nom === 'sieste';
      if (s.action && s.t > s.action.fin) {
        if (s.action.nom === 'courbette') sauter(420, 8);
        s.action = null;
        s.pause = 600 + Math.random() * 1800;
      }
      // La chasse : arrivé, il guette un instant, puis plonge le nez en avant.
      if (s.mulot) {
        const m = s.mulot;
        if (endormi) s.mulot = null;
        else if (m.phase === 'court' && s.pause > 0) {
          m.phase = 'guette';
          m.t = s.t + 650;
          s.action = { nom: 'renifle', fin: s.t + 650 };
          s.oreille = 650;
        } else if (m.phase === 'guette' && s.t >= m.t) {
          m.phase = 'vole';
          s.action = null;
          sauter(760, 24);
        } else if (m.phase === 'vole' && s.saut <= 0) {
          const hiver = saison === 'neige';
          for (let i = 0; i < 12; i++) {
            const a = Math.PI + Math.random() * Math.PI;
            s.grains.push({
              x: s.x / ECHELLE + (Math.random() - 0.5) * 6,
              y: s.y / ECHELLE - 2,
              vx: Math.cos(a) * 0.02,
              vy: Math.sin(a) * 0.03,
              vie: 0,
              max: 700,
              c: hiver ? '#ffffff' : '#c9b69a',
              forme: hiver ? 'point' : 'carre',
            });
          }
          const pris = Math.random() < 0.5;
          emote(pris ? 'etoile' : 'question', 1200);
          dire(pris ? 'attrape' : 'rate');
          if (pris) {
            s.joie = 1500;
            noterMoment('mulot');
          }
          s.pause = 900;
          s.mulot = null;
        }
      }
      // La temari : elle roule, rebondit sur les bords ; il la rattrape et la repousse du museau.
      if (s.balle) {
        const b = s.balle;
        b.x += b.vx * dt;
        b.vx *= Math.pow(0.9985, dt);
        b.angle += (b.vx * dt) / 8;
        if (b.x < xmin - 10 || b.x > xmax + 10) {
          b.x = Math.min(xmax + 10, Math.max(xmin - 10, b.x));
          b.vx = -b.vx * 0.7;
        }
        if (endormi || s.t > b.fin) s.balle = null;
        else if (!s.action && !s.mulot) {
          const cote = b.x >= s.x ? 1 : -1;
          s.cible = b.x - cote * 22;
          s.pause = 0;
          s.joie = Math.max(s.joie, 300);
          if (Math.abs(s.x - (b.x - cote * 22)) < 8 && Math.abs(b.vx) < 0.06) {
            b.vx = cote * (0.16 + Math.random() * 0.14);
            s.dir = cote as 1 | -1;
            if (Math.random() < 0.3) sauter(300, 5);
            if (Math.random() < 0.15) emote('note', 600);
          }
        }
      }
      let vitesse = 0;
      if (!endormi && !s.bond && !s.porte && !s.vol && !immobile) {
        if (s.action) {
          if (s.action.nom === 'tourne' && Math.floor(s.t / 110) % 2) s.dir = (s.dir * -1) as 1 | -1;
          // Il court après sa queue : demi-tours rapides et petits bonds, puis le vertige.
          if (s.action.nom === 'queue') {
            if (Math.floor(s.t / 85) % 2) s.dir = (s.dir * -1) as 1 | -1;
            if (s.saut <= 0 && Math.random() < dt / 350) sauter(220, 3);
            if (s.action.fin - s.t < dt * 1.5) {
              emote('question', 1200);
              dire('vertige', 0.6);
            }
          }
          // Il creuse la neige : des flocons volent derrière lui.
          if (s.action.nom === 'creuse' && Math.random() < dt / 90) {
            const g = grainDe('neige', Math.round(s.x / ECHELLE) - s.dir * 4, Math.round(s.solY / ECHELLE) - 2);
            g.vx = -s.dir * (0.01 + Math.random() * 0.02);
            g.vy = -0.025 - Math.random() * 0.015;
            g.max = 700;
            s.grains.push(g);
            if (s.action.fin - s.t < dt * 1.5) dire('neige', 0.6);
          }
        } else if (s.pause > 0) {
          s.pause -= dt;
          if (s.pause <= 0 && Math.random() < 0.55) choisirAction();
        } else {
          const v = (s.joie > 0 ? 0.16 : 0.045) * dt;
          const d = s.cible - s.x;
          if (Math.abs(d) <= v) {
            s.x = s.cible;
            s.pause = s.joie > 0 ? 150 : 700 + Math.random() * 2600;
            s.cible = xmin + Math.random() * (xmax - xmin);
          } else {
            s.dir = d > 0 ? 1 : -1;
            s.x += Math.sign(d) * v;
            vitesse = v / dt;
          }
        }
      }
      s.cible = Math.min(xmax, Math.max(xmin, s.cible));
      if (!s.porte && !s.vol) s.x = Math.min(xmax, Math.max(xmin, s.x));
      s.vitesse = vitesse;

      // Le bond d'un sol à l'autre.
      let x = s.x;
      let y = solY;
      if (s.bond) {
        const k = Math.min(1, (s.t - s.bond.debut) / s.bond.duree);
        x = s.bond.x0 + (s.x - s.bond.x0) * k;
        y = s.bond.y0 + (solY - s.bond.y0) * (s.bond.arc ? k : k * k) - Math.sin(k * Math.PI) * s.bond.arc;
        if (k >= 1) {
          s.sautMax = s.bond.arc ? 420 : 620;
          s.bond = null;
          eclats(6, ['#ffffff', pelage.c.Y]);
        }
      }
      if (s.regard && s.t < s.regard.jusqua && !s.bond && s.pause > 0) s.dir = s.regard.x >= s.x ? 1 : -1;
      else if (s.regard && s.t >= s.regard.jusqua) s.regard = null;
      if (s.saut > 0) y -= Math.sin((1 - s.saut / s.sautMax) * Math.PI) * s.hautSaut * ECHELLE;
      if (s.porte) {
        // Tenu par la peau du cou : il pend sous le doigt et se balance.
        s.porte.vx *= Math.pow(0.992, dt);
        x = s.x = s.porte.x;
        y = s.porte.y + 34;
        if (Math.abs(s.porte.vx) > 5) s.dir = s.porte.vx > 0 ? 1 : -1;
      }
      if (s.vol) y = s.vol.y;
      s.y = y;
      s.solY = solY;
      // L'atterrissage : un instant écrasé, un peu de poussière.
      const enLair = s.saut > 0 || !!s.bond || !!s.vol;
      if (s.etaitEnLair && !enLair && !immobile) {
        s.atterrit = s.sautMax >= 500 ? 130 : 80;
        poussiere(s.sautMax >= 500 ? 6 : 3);
      }
      s.etaitEnLair = enLair;

      const galope = vitesse > 0 && s.joie > 0;
      const pose: Pose = s.porte
        ? Math.floor(s.t / 180) % 2
          ? 'leve'
          : 'porte'
        : endormi || s.action?.nom === 'calin'
          ? 'couche'
          : s.atterrit > 0
            ? 'accroupi'
            : s.vol || s.bond || s.saut > 0
              ? 'saut'
              : s.action?.nom === 'courbette'
                ? 'courbette'
                : s.action?.nom === 'assis' ||
                    s.action?.nom === 'baille' ||
                    s.action?.nom === 'triste' ||
                    s.action?.nom === 'ecoute' ||
                    s.action?.nom === 'kon' ||
                    s.action?.nom === 'lit'
                  ? 'assis'
                  : s.action?.nom === 'renifle' || s.action?.nom === 'creuse'
                    ? 'renifle'
                    : galope
                      ? Math.floor(s.t / 85) % 2
                        ? 'galop1'
                        : 'galop2'
                      : vitesse > 0
                        ? PAS[Math.floor(s.t / 130) % 4]
                        : 'debout';
      if (galope && Math.random() < 0.15) poussiere(1, s.dir);
      s.pose = pose;
      const yeux: Yeux =
        endormi || s.action?.nom === 'baille'
          ? 'fermes'
          : s.action?.nom === 'lit' && Math.floor(s.t / 2400) % 3 === 2
            ? 'heureux'
            : s.action?.nom === 'caresse' || s.action?.nom === 'calin' || s.joie > 1000
              ? 'heureux'
              : 'ouverts';
      if (!endormi && Math.random() < dt / 4000) s.oreille = 160;
      const oreilles: Oreilles =
        s.ecoute || s.frappe > 0 || s.regard || s.oreille > 0 ? 'dressees' : s.action?.nom === 'triste' ? 'basses' : 'normales';
      // La tête suit le pas ; au repos, il respire.
      const tete =
        !immobile &&
        (pose === 'marche' || pose === 'marche3' || ((pose === 'debout' || pose === 'assis') && vitesse === 0 && Math.sin(s.t / 640) > 0.55));
      const aura = (s.etape >= 6 ? 0.45 : 0) + Math.min(0.8, Math.max(0, s.serie - 1) * 0.16) + (s.joie > 0 ? 0.12 : 0) + (s.flash > 0 ? 0.8 : 0);

      const ox = Math.round(x / ECHELLE - LARGEUR / 2) + (s.hoche > 0 && !immobile ? Math.round(Math.sin(s.t / 40)) : 0);
      const oy = Math.round(y / ECHELLE) - HAUTEUR;
      const soir = document.documentElement.dataset.ambiance === 'soir';

      // Les particules du pelage.
      if (!immobile && particule) {
        const marche = vitesse > 0;
        const freq = {
          neige: marche ? 0.25 : 0.05,
          petales: marche ? 0.2 : 0.03,
          feuilles: marche ? 0.15 : 0.02,
          etoiles: 0.05,
          eclairs: 0.05,
          fumee: 0.12,
          braises: 0.14,
          paillettes: 0.08,
          lucioles: 0.02,
          nuages: marche ? 0.06 : 0.015,
          bulles: marche ? 0.18 : 0.04,
          lune: 0.05,
          arcenciel: marche ? 0.6 : 0.04,
          encre: marche ? 0.14 : 0.03,
          rayons: 0.1,
          notes: marche ? 0.06 : 0.025,
          coeurs: marche ? 0.05 : 0.02,
        }[particule];
        if (Math.random() < freq * (dt / 16)) s.grains.push(grainDe(particule, ox + 2, oy + 4));
      }
      // La saison : quelques flocons, pétales ou feuilles tombent autour de lui ; l'hiver, il s'ébroue.
      if (!immobile && saison && saison !== particule && Math.random() < 0.045 * (dt / 16)) {
        const g = grainDe(saison, ox + 2 + (Math.random() - 0.5) * 60, oy - 14 - Math.random() * 20);
        g.max *= 1.6;
        s.grains.push(g);
        if (saison === 'neige' && ++s.flocons > 40 && !s.action && vitesse === 0) {
          s.flocons = 0;
          s.hoche = 420;
          for (let i = 0; i < 6; i++) s.grains.push(grainDe('neige', ox + 2, oy + 2));
        }
      }
      for (const g of s.grains) {
        g.vie += dt;
        g.x += g.vx * dt;
        g.y += g.vy * dt;
        if (g.forme === 'point' && g.c.startsWith('#') && g.vy < 0 && particule !== 'braises' && particule !== 'rayons') g.vy += 0.00003 * dt;
      }
      s.grains = s.grains.filter((g) => g.vie < g.max);

      // Les feux follets : combien, selon la série en séance, ou le soir quand il a grandi.
      if (s.t - s.seanceVu > 500) {
        s.seanceVu = s.t;
        s.enSeance = !!document.querySelector('.keiko, .fin');
      }
      const voulus = immobile || endormi ? 0 : s.enSeance ? Math.min(6, Math.floor(s.serie / 3)) : soir && s.etape >= 4 ? (s.etape >= 6 ? 2 : 1) : 0;
      const cx = ox + LARGEUR / 2;
      const cy = oy + HAUTEUR * 0.45;
      const n = s.feux.length;
      const rx = 15 + (s.feuxEclat > 0 ? Math.sin((s.feuxEclat / 900) * Math.PI) * 12 : 0) + n;
      const ry = 4 + (s.feuxEclat > 0 ? Math.sin((s.feuxEclat / 900) * Math.PI) * 5 : 0);
      const feuxPos = s.feux.map((ne, i) => {
        const a = s.t / (1300 - n * 80) + (i * Math.PI * 2) / Math.max(1, n);
        return { x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry - Math.sin(s.t / 300 + i) * 1.5, devant: Math.sin(a) > 0, ne, i };
      });
      if (voulus > n) {
        s.feux.push(s.t);
        for (let k = 0; k < 5; k++)
          s.grains.push({
            x: cx + rx,
            y: cy,
            vx: (Math.random() - 0.5) * 0.03,
            vy: (Math.random() - 0.5) * 0.03,
            vie: 0,
            max: 450,
            c: '#8fd8ff',
            forme: 'point',
          });
      } else if (voulus < n) {
        // Une faute : ils s'éteignent tous, en fumée.
        for (const f of feuxPos)
          for (let k = 0; k < 3; k++)
            s.grains.push({
              x: f.x,
              y: f.y,
              vx: (Math.random() - 0.5) * 0.01,
              vy: -0.012,
              vie: 0,
              max: 600,
              c: soir ? '#7d8796' : '#b8b2a8',
              forme: 'point',
            });
        if (s.enSeance && n >= 3) dire('eteint', 0.5);
        s.feux = s.feux.slice(0, voulus);
      }
      const or = s.serie >= 15;
      const dessinerFeux = (devant: boolean) => {
        for (const f of feuxPos)
          if (f.devant === devant && f.i < s.feux.length) dessinerFeu(ctx, f.x, f.y, s.t, f.i * 7, Math.min(1, (s.t - f.ne) / 400), or);
      };
      // Une étincelle bleue qui traîne derrière les feux.
      for (const f of feuxPos)
        if (Math.random() < 0.02 * (dt / 16))
          s.grains.push({ x: f.x, y: f.y + 1, vx: 0, vy: 0.004, vie: 0, max: 500, c: or ? '#ffd36a' : '#8fd8ff', forme: 'point' });

      // Les empreintes, l'hiver.
      const sy = Math.round(s.solY / ECHELLE);
      if (Math.abs(sy - s.traceSol) > 1 || s.bond) s.traces = [];
      s.traceSol = sy;
      if (!immobile && saison === 'neige' && vitesse > 0 && s.saut <= 0 && !s.bond && Math.abs(s.x - s.dernierPas) > 9 * ECHELLE) {
        s.dernierPas = s.x;
        s.traces.push({ x: s.x / ECHELLE - 1 + (s.traces.length % 2) * 2, y: sy - 1, t: s.t });
      }
      s.traces = s.traces.filter((tr) => s.t - tr.t < 5000).slice(-40);
      for (const tr of s.traces) dessinerTrace(ctx, tr.x, tr.y, s.t - tr.t, soir);
      if (!s.bond && !s.porte && !s.vol) dessinerOmbre(ctx, cx, sy, (s.solY - y) / ECHELLE, soir);
      dessinerFeux(false);

      if (s.flash > 0) {
        ctx.fillStyle = `rgba(255,240,200,${(s.flash / 900) * 0.5})`;
        ctx.beginPath();
        ctx.arc(ox + LARGEUR / 2, oy + 8, 14 + (1 - s.flash / 900) * 10, 0, Math.PI * 2);
        ctx.fill();
      }
      // Ce qu'il porte : sa tenue, plus le rouleau à livrer, sur le dos (à la place d'un autre objet), ou le livre qu'il lit.
      const tenueVue = s.colis.length
        ? ['makimono', ...tenue.filter((a) => a !== 'katana' && a !== 'dango' && a !== 'tanzaku' && a !== 'koinobori')]
        : s.action?.nom === 'lit'
          ? [...tenue, 'livre']
          : tenue;
      // Au 型 : il dépose le rouleau sur la case du kata qui a gagné un palier.
      if (s.colis.length && vivant.current.ecran === 'kata' && !s.vol && !s.porte && s.t - s.arrive > 900 && s.t - s.livraisonVue > 400 && !s.livre) {
        s.livraisonVue = s.t;
        livrer(x, oy * ECHELLE + 18);
      }
      const tourne = s.salto > 0 ? Math.min(3, Math.floor((1 - s.salto / 620) * 4.4)) : s.vol?.fort ? Math.floor(s.t / 90) % 4 : 0;
      const fonce = !immobile && ((galope && (s.feux.length >= 2 || s.etape >= 5)) || s.salto > 0 || s.vol?.fort || s.mulot?.phase === 'vole');
      if (fonce && s.t - s.echoVu > 50) {
        s.echoVu = s.t;
        s.echos.push({ ox, oy, pose, dir: s.dir, tourne, ne: s.t });
      }
      s.echos = s.echos.filter((e) => s.t - e.ne < 260);
      for (const e of s.echos) {
        ctx.globalAlpha = 0.32 * (1 - (s.t - e.ne) / 260);
        dessinerRenard({
          ctx,
          ox: e.ox,
          oy: e.oy,
          dir: e.dir,
          t: s.t,
          pose: e.pose,
          etape: s.etape,
          pelage,
          tenue,
          soir,
          aura: 0,
          yeux,
          oreilles,
          vitesse,
          tourne: e.tourne,
        });
      }
      ctx.globalAlpha = 1;
      // La balle, derrière ou devant lui selon le côté.
      if (s.balle) dessinerBalle(ctx, s.balle.x / ECHELLE, s.solY / ECHELLE, s.balle.angle, soir);
      // L'étoile filante : une tête blanche et sa traîne, en diagonale.
      if (s.filante) {
        const f = s.filante;
        f.t += dt;
        const k = f.t / 900;
        if (k >= 1) s.filante = null;
        else {
          const fx = f.x / ECHELLE + k * 60;
          const fy = f.y / ECHELLE + k * 22;
          for (let i = 0; i < 9; i++) {
            ctx.globalAlpha = (1 - i / 9) * Math.sin(k * Math.PI);
            ctx.fillStyle = i === 0 ? '#ffffff' : '#ffe9a8';
            ctx.fillRect(Math.round(fx - i * 2.6), Math.round(fy - i), 1, 1);
          }
          ctx.globalAlpha = 1;
        }
      }
      const boite = dessinerRenard({
        ctx,
        ox,
        oy,
        dir: s.dir,
        t: immobile ? 0 : s.t,
        pose,
        etape: s.etape,
        pelage,
        tenue: tenueVue,
        soir,
        aura,
        yeux,
        oreilles,
        vitesse,
        tete,
        tourne,
      });
      dessinerFeux(true);
      for (const g of s.grains) dessinerGrain(ctx, g);
      dessinerFumees();
      if (endormi) dessinerEmote(ctx, ox + (s.dir === 1 ? 19 : 0), oy + 2, 'zz', s.t, soir);
      else if (s.emote && s.t < s.emote.fin)
        dessinerEmote(ctx, ox + (s.dir === 1 ? 16 : 3), oy - 9 - Math.round(((s.emote.fin - s.t) / 1200) * 2), s.emote.e, s.t, soir);
      else s.emote = null;

      // Devant un bouton ou un lien ? Alors il ne doit pas gêner : transparent au toucher.
      if (s.t - s.geneVu > 300) {
        s.geneVu = s.t;
        hit.style.pointerEvents = 'none';
        const cx = (boite.x + boite.w / 2) * ECHELLE;
        const points: [number, number][] = [
          [cx, (boite.y + boite.h * 0.7) * ECHELLE],
          [(boite.x + 4) * ECHELLE, (boite.y + boite.h * 0.8) * ECHELLE],
          [(boite.x + boite.w - 4) * ECHELLE, (boite.y + boite.h * 0.5) * ECHELLE],
        ];
        // En séance, il s'efface devant tout ce qui se touche. Ailleurs, on peut toujours l'attraper,
        // sauf devant le bouton principal et les champs.
        const devant = (sel: string) =>
          points.some(([px, py]) => {
            const el = document.elementFromPoint(px, py);
            return !!el && !el.closest('.familier, [data-sol-nav], [data-sol-pc]') && !!el.closest(sel);
          });
        const masque = devant('button:not(.vue), a, input, textarea, select, label');
        s.gene =
          !s.porte &&
          !s.vol &&
          (s.enSeance ? masque || devant('.phrase, .bequilles-aide, .solution, .idee') : devant('.lancer, .principal, input, textarea, select'));
        hit.style.pointerEvents = '';
        // Et il va voir plus loin s'il trouve une place libre.
        if (masque && !s.action && s.pause > 0 && rect) {
          s.pause = 0;
          s.cible = xmin + Math.random() * (xmax - xmin);
        }
      }
      c.style.opacity = s.gene ? '0.6' : '1';

      // La zone qu'on peut toucher, et la bulle.
      hit.style.display = s.gene ? 'none' : 'block';
      hit.style.transform = `translate(${(boite.x + 2) * ECHELLE}px, ${(boite.y + 2) * ECHELLE}px)`;
      hit.style.width = `${(boite.w - 4) * ECHELLE}px`;
      hit.style.height = `${(boite.h - 2) * ECHELLE}px`;
      if (bulle.current) {
        const bw = bulle.current.offsetWidth;
        const bx = Math.min(innerWidth - bw - 8, Math.max(8, x - bw / 2));
        bulle.current.style.transform = `translate(${bx}px, ${oy * ECHELLE - bulle.current.offsetHeight - 14}px)`;
        bulle.current.style.opacity = '1';
        bulle.current.style.setProperty('--pointe', `${Math.min(bw - 16, Math.max(16, x - bx))}px`);
      }
      id = requestAnimationFrame(pas);
    }
    id = requestAnimationFrame(pas);
    const visibilite = () => {
      cancelAnimationFrame(id);
      if (document.visibilityState === 'visible') {
        avant = performance.now();
        id = requestAnimationFrame(pas);
      }
    };
    document.addEventListener('visibilitychange', visibilite);
    function nettoyer() {
      cancelAnimationFrame(id);
      removeEventListener('resize', taille);
      removeEventListener('keiko-compagnon', surSignal);
      removeEventListener('keiko-familier-choix', surChoix);
      removeEventListener('pointermove', curseur);
      removeEventListener('pointerdown', ailleurs);
      removeEventListener('scroll', defile);
      document.removeEventListener('visibilitychange', visibilite);
      hit.removeEventListener('pointerdown', down);
      hit.removeEventListener('pointermove', move);
      hit.removeEventListener('pointerup', up);
      clearTimeout(minuterieBulle);
    }
    return nettoyer;
  }, [actif]);

  // Quand rien n'est fait mais qu'on revient sur l'accueil plus tard : il se rendort.
  useEffect(() => {
    if (ecran !== 'aujourdhui') setReplique(null);
  }, [ecran]);

  if (!actif) return null;
  return (
    <div class="familier" aria-hidden="true">
      <canvas ref={toile} class="familier-toile" />
      <div ref={touche} class="familier-touche" title="Touche-le, caresse-le, lance-le, ou garde le doigt appuyé pour sa garde-robe" />
      {replique && (
        <div
          ref={bulle}
          key={replique.k}
          class={`familier-bulle${replique.phrase ? ' phrase' : ''}`}
          style={{ opacity: 0 }}
          onClick={() => {
            if (replique.phrase && !replique.fr) void direTexte(replique.r[0]);
            setReplique((r) => r && { ...r, fr: !r.fr });
          }}
        >
          <span lang="ja">{replique.r[0]}</span>
          {replique.fr && <small>{replique.r[1]}</small>}
        </div>
      )}
    </div>
  );
}
