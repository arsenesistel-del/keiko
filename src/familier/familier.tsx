// Le familier vivant : un seul renard pour toute l'appli, dessiné sur une couche transparente
// au-dessus des écrans. Il marche sur un « sol » que chaque écran désigne (l'élément marqué
// data-sol : le 稽古 sur l'accueil, la réponse pendant la séance ; sinon la barre des onglets),
// et se pose de lui-même sur les cartes (data-perchoir). Il cherche toujours une place où il ne
// cache rien ; s'il n'y en a pas, il se baisse derrière le bord et ne laisse voir que ses oreilles.
//
// On peut lui toucher le nez, la tête, la queue ou le ventre (il ne réagit pas pareil), le caresser,
// l'emporter et le lancer, l'appeler (deux touches ailleurs), garder le doigt appuyé pour sa
// garde-robe. Il suit des yeux ce qu'on touche, écoute quand on parle, réagit à la séance.
//
// Son corps : corps.ts (volumes), squelette.ts (mouvements). Ici : ce qu'il décide de faire.

import { useEffect, useRef, useState } from 'preact/hooks';
import { ouvrirPenderie } from './habits';
import { aller } from '../route';
import { etapeDe, rangDe } from '../rang';
import { annoncer, nommer } from '../gacha/annonceur';
import { lotDe } from '../gacha/tirage';
import { dire as direTexte, sonRenard } from '../sons';
import { preparerBruits, sonner } from './bruits';
import { preparerDecor } from './decor';
import { preparer } from './planches';
import { Corps, type Yeux } from './corps';
import { copie, dessinerRenard, estLourd, toileFine, type Boite } from './dessin';
import {
  dessinerBalle,
  dessinerEmote,
  dessinerFeu,
  dessinerFilante,
  dessinerFumee,
  dessinerGrain,
  dessinerOmbre,
  dessinerTrace,
  frequenceDe,
  grainDe,
  vivreGrain,
  type Emote,
  type Grain,
} from './effets';
import { ombreSol } from '../monde/ancien';
import { GRAND, Promeneur, type Scene } from '../monde/promeneur';
import { paysageVif, surTouche, type PaysageVif } from '../monde/vif';
import type { Touche } from '../monde/vie';
import { choisirForme, compagnonActif, etapeForcee, formeVue, sortiesActives } from './formes';
import { choix, decorDe, particuleDe, pelageDe, tenueDe } from './garde-robe';
import { noterMoment } from './kizuna';
import { DIT, type Replique } from './repliques';
import { jouerTechnique, secousse } from './jouer-technique';
import { TECHNIQUES } from './techniques';
import { DUREES, FOULEE, type Mouvement } from './squelette';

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
/** Les écrans où il s'allonge pour lire. */
const LECTURE = new Set(['kata-detail', 'article', 'carnet', 'fautes', 'saga', 'journal']);
export const signaler = (type: Signal, extra: Omit<DetailSignal, 'type'> = {}) =>
  dispatchEvent(new CustomEvent<DetailSignal>('keiko-compagnon', { detail: { type, ...extra } }));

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

/** Un pixel du renard, en px CSS : environ 1,5, arrondi pour tomber juste sur les pixels de l'écran. */
const echelle = () => {
  const d = window.devicePixelRatio || 1;
  return Math.max(1, Math.round(1.5 * d)) / d;
};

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

/** Ce qu'il est en train de faire, et la suite. */
interface Action {
  m: Mouvement;
  /** Durée (ms) ; sinon celle du mouvement. */
  ms?: number;
  yeux?: Yeux;
  emote?: Emote;
  /** Au début de l'action. */
  f?: () => void;
}
interface EnCours extends Action {
  fin: number;
  debut: number;
}

export function Familier({ force, dort, ecran, nouveau = false, souffle = [], annonce = null }: Props) {
  const toile = useRef<HTMLCanvasElement>(null);
  const touche = useRef<HTMLDivElement>(null);
  const bulle = useRef<HTMLDivElement>(null);
  const [replique, setReplique] = useState<{ r: Replique; fr: boolean; k: number; phrase?: boolean } | null>(null);
  const [actif, setActif] = useState(compagnonActif);
  /** 技 : ce qu'il sait faire en ce moment, et comment le lui demander. */
  const [technique, setTechnique] = useState(() => choix().technique);
  // Ses images et ses sons, avant qu'il en ait besoin.
  useEffect(() => {
    if (technique) (void preparer(`w:${technique}`), preparerBruits(technique));
  }, [technique]);
  // Son décor aussi, une fois l'accueil tranquille : la penderie s'ouvre sans attendre.
  useEffect(() => {
    const id = setTimeout(() => void preparerDecor(decorDe(choix().decor).id), 2500);
    return () => clearTimeout(id);
  }, []);
  const demander = useRef<(criee?: boolean) => void>(() => {});
  /** Les deux gestes proposés à côté de lui quand on vient de le toucher : l'habiller, la machine. */
  const gestes = useRef<HTMLDivElement>(null);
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
    const ctx = toileFine(c, 1, 1);
    const immobile = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let E = echelle();
    let W = 0;
    let H = 0;
    const taille = () => {
      E = echelle();
      W = Math.ceil(innerWidth / E);
      H = Math.ceil(innerHeight / E);
      // Deux pixels de toile pour un : son dessin fin s'y pose tel quel, le reste garde son grain.
      toileFine(c, W, H);
      c.style.width = `${W * E}px`;
      c.style.height = `${H * E}px`;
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
      setTechnique(choix().technique);
    };
    addEventListener('keiko-familier-choix', surChoix);

    const corps = new Corps();
    const soirActuel = () => document.documentElement.dataset.ambiance === 'soir';

    // ——— L'état du renard (en px CSS ; x, y : sous ses pattes) ———
    const s = {
      x: innerWidth * 0.74,
      y: -1,
      dir: 1 as 1 | -1,
      cible: innerWidth * 0.5,
      vitesse: 0,
      foulee: 0,
      action: null as null | EnCours,
      /** Ce qu'il fera ensuite, dans l'ordre. */
      file: [] as Action[],
      pause: 1200,
      t: 0,
      saut: 0,
      sautMax: 1,
      hautSaut: 27,
      neige: 0,
      joie: 0,
      serie: 0,
      ecoute: false,
      /** Quand il a commencé à attendre une réponse, en séance. */
      attente: 0,
      frappe: 0,
      eveil: 0,
      etape: -1,
      /** La forme du rang, même quand il en porte une plus ancienne. */
      reelle: -1,
      flash: 0,
      emote: null as null | { e: Emote; debut: number; fin: number },
      sol: null as Element | null,
      /** Il est dans le paysage de l'accueil : où il s'y promène, et jusqu'à quand. */
      dehors: null as null | { p: PaysageVif; pro: Promeneur; phase: 'entre' | 'la' | 'sort'; jusqua: number; vers: number; apres: Touche | null },
      prochaineSortie: 4500,
      premiere: true,
      bond: null as null | { x0: number; y0: number; debut: number; duree: number; arc: number },
      /** Le perchoir où il s'est posé (ou où on l'a déposé) ; null : le sol de l'écran. */
      perche: null as Element | null,
      prochainPerchoir: 14_000,
      /** On le tient : où est le doigt (px CSS), et son balancement. */
      porte: null as null | { x: number; y: number; vx: number; angle: number; va: number },
      /** On l'a lancé : il vole, retombe, rebondit (px CSS et px/ms). */
      vol: null as null | { x: number; y: number; vx: number; vy: number; rebonds: number; fort: boolean; angle: number },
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
      saltoMax: 1,
      atterrit: 0,
      /**
       * Derrière le bord : 0 debout dessus, 1 tout à fait caché. `but` : où il veut être ;
       * `jusqua` : quand il ressort (Infinity : quand la place se libère).
       */
      derriere: { k: 0, but: 0, jusqua: 0, coucou: false },
      /** Le bond du renard qui chasse (deux touches près de lui) : il court, guette, plonge. */
      mulot: null as null | { x: number; phase: 'court' | 'guette' | 'vole'; t: number },
      etaitEnLair: false,
      solY: 0,
      /** Il est devant un texte ou un bouton. */
      gene: false,
      geneVu: 0,
      geneDepuis: 0,
      calme: 0,
      touches: [] as number[],
      regard: null as null | { x: number; y: number; jusqua: number },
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
      echos: [] as { c: HTMLCanvasElement; x: number; y: number; w: number; h: number; ne: number }[],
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
      boite: null as Boite | null,
      px: 0,
      py: 0,
      /** La technique en cours, et quand il a envie d'en refaire une tout seul. */
      tech: null as null | { id: string; debut: number },
      prochaineTech: 40_000,
    };
    /** 技 : il la fait, là où il est. */
    const faireTechnique = (criee = false) => {
      const id = choix().technique;
      if (immobile || !id || !TECHNIQUES[id] || s.tech || s.porte || s.vol || s.bond || s.mulot || s.etape === 0) return;
      s.file = [];
      s.action = s.emote = s.balle = null;
      s.saut = s.salto = 0;
      s.eveil = Math.max(s.eveil, 60_000);
      s.derriere.but = s.derriere.k = 0;
      s.calme = 0;
      setReplique(null);
      s.prochaineTech = s.t + 50_000 + Math.random() * 60_000;
      s.tech = { id, debut: s.t };
      // Demandée au bouton, elle s'annonce ; quand l'envie lui en prend tout seul, il la fait en silence.
      const l = criee && lotDe(`w:${id}`);
      if (l) (annoncer('ougi'), setTimeout(() => void nommer(l), 720));
    };
    demander.current = faireTechnique;
    /** Un instant de sa technique ; vrai tant qu'elle dure. */
    const vivreTechnique = (dt: number, x: number, y: number): boolean => {
      if (!s.tech) return false;
      const { id, debut } = s.tech;
      const t = s.t - debut;
      const q = secousse(id, t);
      ctx.save();
      if (q) ctx.translate(Math.round(Math.sin(s.t / 11) * q * 5) / 2, Math.round(Math.cos(s.t / 13) * q * 4) / 2);
      const b = jouerTechnique(
        ctx,
        corps,
        id,
        t,
        { x, y, dir: s.dir, etape: s.etape, dt, taille: Math.max(0.75, corps.taille) },
        { pelage, tenue, soir: soirActuel(), fin: !estLourd() },
      );
      ctx.restore();
      sonner(id, t - dt, t);
      if (!b) {
        s.tech = null;
        s.pause = 600;
        return false;
      }
      s.boite = b;
      s.echos = [];
      c.style.opacity = '1';
      return true;
    };

    const emote = (e: Emote, ms = 1300) => (s.emote = { e, debut: s.t, fin: s.t + ms });
    /** Enchaîne des mouvements ; ce qui était prévu est oublié. */
    const jouer = (...suite: Action[]) => {
      s.action = null;
      s.file = suite;
      s.pause = Math.max(s.pause, 300);
    };
    const sauter = (ms = 520, haut = 9) => {
      if (immobile) return;
      s.saut = s.sautMax = ms;
      s.hautSaut = haut * 3;
    };
    const faireSalto = (ms = 680) => {
      if (immobile) return;
      s.salto = s.saltoMax = ms;
      sauter(ms, 20);
    };
    const eclats = (n: number, couleurs: string[], f = 1) => {
      if (immobile) return;
      for (let k = 0; k < n; k++) {
        const a = Math.random() * Math.PI * 2;
        const v = (0.03 + Math.random() * 0.045) * f;
        s.grains.push({
          x: s.x / E,
          y: s.y / E - 18,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v - 0.03,
          vie: 0,
          max: 650 + Math.random() * 550,
          c: couleurs[k % couleurs.length],
          forme: Math.random() < 0.3 ? 'plus' : Math.random() < 0.4 ? 'gros' : 'point',
          poids: 0.00006,
        });
      }
    };
    /** ドロン : une bouffée de fumée et une feuille, comme les renards des contes. */
    const fumee = (px: number, py: number) => {
      if (immobile) return;
      const x = px / E;
      const y = py / E - 18;
      s.fumees.push({ x, y, debut: s.t, graine: Math.random() * 100 });
      for (let k = 0; k < 3; k++)
        s.grains.push({
          x: x + (Math.random() - 0.5) * 16,
          y: y - 8,
          vx: (Math.random() - 0.5) * 0.04,
          vy: -0.04 - Math.random() * 0.02,
          vie: 0,
          max: 1300,
          c: '#6f9a3a',
          forme: 'feuille',
          g: k * 2,
          poids: 0.00006,
        });
    };
    /** De la poussière sous les pattes (atterrissage, galop). */
    const poussiere = (n: number, sens = 0) => {
      if (immobile) return;
      const col = saison === 'neige' ? (soirActuel() ? '#c8d2e6' : '#aab6c8') : soirActuel() ? '#8f8578' : '#cdbfa8';
      for (let k = 0; k < n; k++)
        s.grains.push({
          x: s.x / E + (Math.random() - 0.5) * 28 - sens * 12,
          y: s.solY / E - 2,
          vx: (Math.random() - 0.5) * 0.05 - sens * 0.03,
          vy: -0.014 - Math.random() * 0.018,
          vie: 0,
          max: 360 + Math.random() * 240,
          c: col,
          forme: Math.random() < 0.4 ? 'gros' : 'point',
          poids: 0.00004,
        });
    };
    let minuterieBulle: ReturnType<typeof setTimeout> | undefined;
    parler.current = (r, ms = 2400, phrase = false) => {
      setReplique({ r, fr: false, k: Math.random(), phrase });
      clearTimeout(minuterieBulle);
      minuterieBulle = setTimeout(() => setReplique(null), ms);
    };
    const dire = (cle: string, proba = 1) => Math.random() < proba && parler.current(auHasard(DIT[cle]));
    /** Il se redresse s'il était caché derrière un bord. */
    const sortir = () => {
      if (s.derriere.but) {
        s.derriere.but = 0;
        s.derriere.coucou = false;
        sauter(360, 6);
      }
    };

    const surSignal = (ev: Event) => {
      const d = (ev as CustomEvent<DetailSignal>).detail;
      s.calme = 0;
      s.attente = s.t;
      if (d.type !== 'frappe' && d.type !== 'serie') sortir();
      switch (d.type) {
        case 'juste': {
          s.joie = 1600;
          eclats(12, [pelage.c.Y, pelage.c.O, '#d0452b']);
          if (s.serie < 4) dire('juste', 0.45);
          // Jamais deux fois la même joie d'affilée.
          const r = Math.random();
          if (r < 0.4) {
            jouer();
            sauter();
          } else if (r < 0.62) jouer({ m: 'fier', ms: 1300, yeux: 'heureux' });
          else if (r < 0.82) jouer({ m: 'leve', ms: 1200, yeux: 'heureux', f: () => sauter(300, 4) });
          else jouer({ m: 'queue', ms: 900, yeux: 'heureux' });
          break;
        }
        case 'faux':
          emote('goutte', 1300);
          dire('faux', 0.5);
          // Déçu une seconde, puis il encourage : jamais de reproche.
          jouer({ m: 'triste', ms: 1200, yeux: 'tristes' }, { m: 'acquiesce', yeux: 'ouverts', f: () => dire('encourage', 0.25) });
          break;
        case 'palier':
          if (d.id && !s.colis.includes(d.id)) {
            s.colis = [...s.colis, d.id];
            garderColis(s.colis);
          }
          s.feuxEclat = 900;
          jouer({ m: 'debout', ms: 740, yeux: 'etoiles', f: () => faireSalto(720) }, { m: 'fier', ms: 1600, yeux: 'etoiles' });
          eclats(34, ['#ffd36a', '#e5b24a', '#d0452b', '#ffffff'], 1.5);
          emote('etoile', 1600);
          dire('palier');
          break;
        case 'rang':
          if (d.n != null) s.forceMin = d.n;
          s.feuxEclat = 1400;
          s.flash = 700;
          jouer(
            { m: 'debout', ms: 800, f: () => faireSalto(760) },
            { m: 'debout', ms: 740, f: () => faireSalto(700) },
            { m: 'danse', ms: 2200, yeux: 'heureux' },
            { m: 'salue' },
          );
          eclats(56, ['#ffd36a', '#e5b24a', '#d0452b', '#ffffff'], 1.9);
          break;
        case 'serie':
          s.serie = d.n ?? 0;
          if (s.serie > 0 && s.serie % 5 === 0 && s.serie <= 20) {
            dire(s.serie % 10 ? 'serie' : 'feu');
            emote('etoile', 1300);
            s.feuxEclat = 900;
            jouer({ m: 'debout', ms: 700, yeux: 'etoiles', f: () => faireSalto() }, { m: 'fier', ms: 900, yeux: 'etoiles' });
          }
          break;
        case 'onglet':
          if (d.x != null) {
            s.ongletX = d.x;
            s.cible = d.x;
            s.joie = 1200;
            s.pause = 0;
            jouer();
            s.pause = 0;
          }
          break;
        case 'ecoute':
          s.ecoute = true;
          jouer();
          emote('exclam', 700);
          break;
        case 'ecoute-fin':
          // Il a bien entendu : un hochement, puis il attend le verdict.
          if (s.ecoute) jouer({ m: 'acquiesce' });
          s.ecoute = false;
          break;
        case 'frappe':
          s.frappe = 900;
          break;
        case 'anneau':
          jouer(
            { m: 'debout', ms: 720, yeux: 'heureux', f: () => faireSalto(700) },
            { m: 'danse', ms: 2160, yeux: 'heureux' },
            { m: 'salue', f: () => parler.current(DIT.fini[0]) },
            { m: 'fier', ms: 1800, yeux: 'heureux' },
          );
          eclats(34, ['#ffd36a', '#d0452b', '#ffffff'], 1.6);
          dire('anneau');
          setTimeout(faireTechnique, 7600);
          break;
        case 'reveil':
          s.eveil = 60_000;
          break;
        case 'defi':
          s.flash = 600;
          jouer(
            { m: 'debout', ms: 720, f: () => faireSalto(700) },
            { m: 'danse', ms: 2160, yeux: 'etoiles' },
            { m: 'fier', ms: 1200, yeux: 'heureux' },
          );
          eclats(48, ['#ffd36a', '#e5b24a', '#ffffff', pelage.c.O], 1.8);
          emote('etoile', 2200);
          dire('defi');
          break;
      }
    };
    addEventListener('keiko-compagnon', surSignal);

    // ——— Le toucher ———
    type Zone = 'nez' | 'tete' | 'queue' | 'ventre';
    let appui: { x: number; y: number; debut: number; bouge: number; zone: Zone; long: ReturnType<typeof setTimeout> } | null = null;
    const hit = touche.current!;
    /** Les dernières positions du doigt quand on le tient, pour l'élan au lâcher. */
    let elan: { t: number; x: number; y: number }[] = [];
    /** Quelle partie de lui est sous le doigt. */
    const zoneDe = (px: number, py: number): Zone => {
      const b = s.boite;
      if (!b || s.etape === 0) return 'tete';
      const [x, y] = [px / E, py / E];
      if (Math.hypot(x - b.museau.x, y - b.museau.y) < 6.5) return 'nez';
      if (Math.hypot(x - b.tete.x, (y - b.tete.y) * 0.8) < 17) return 'tete';
      const k = Math.cos(corps.cap()) >= 0 ? 1 : -1;
      return (x - s.x / E) * k < -11 ? 'queue' : 'ventre';
    };
    let finGestes: ReturnType<typeof setTimeout> | undefined;
    const montrerGestes = () => {
      clearTimeout(finGestes);
      gestes.current?.classList.add('la');
      finGestes = setTimeout(() => gestes.current?.classList.remove('la'), 4200);
    };
    const down = (e: PointerEvent) => {
      e.preventDefault();
      if (s.tech) return;
      hit.setPointerCapture(e.pointerId);
      s.regard = { x: e.clientX, y: e.clientY, jusqua: s.t + 1500 };
      appui = {
        x: e.clientX,
        y: e.clientY,
        debut: performance.now(),
        bouge: 0,
        zone: zoneDe(e.clientX, e.clientY),
        long: setTimeout(() => {
          if (appui && appui.bouge < 30) {
            appui = null;
            emote('coeur', 900);
            ouvrirPenderie();
          }
        }, 650),
      };
    };
    const move = (e: PointerEvent) => {
      if (!appui) return;
      s.regard = { x: e.clientX, y: e.clientY, jusqua: s.t + 900 };
      // On l'emporte : le doigt s'éloigne franchement (une caresse, elle, va et vient sur place).
      if (s.porte) {
        const dx = e.clientX - s.porte.x;
        if (dx * s.porte.vx < -20) s.secoue += Math.abs(dx);
        s.porte.vx += dx * 0.5;
        s.porte.va -= dx * 0.00042;
        const t = performance.now();
        elan = [...elan.filter((p) => t - p.t < 90), { t, x: e.clientX, y: e.clientY }];
        s.porte.x = e.clientX;
        s.porte.y = e.clientY;
        return;
      }
      if (!vivant.current.ecran.startsWith('keiko') && (Math.abs(e.clientY - appui.y) > 38 || Math.abs(e.clientX - appui.x) > 62)) {
        clearTimeout(appui.long);
        s.porte = { x: e.clientX, y: e.clientY, vx: 0, angle: 0, va: 0 };
        elan = [];
        s.secoue = 0;
        s.vol = null;
        s.file = [];
        if (s.dehors) quitter();
        s.action = s.bond = s.mulot = s.balle = null;
        s.derriere.but = s.derriere.k = 0;
        s.eveil = 60_000;
        s.calme = 0;
        emote('exclam', 700);
        sonRenard('pouik');
        dire('porte', 0.7);
        return;
      }
      appui.bouge += Math.abs(e.movementX) + Math.abs(e.movementY);
      if (appui.bouge > 30) {
        clearTimeout(appui.long);
        s.derriere.but = 0;
        // La caresse : il ferme les yeux et pousse sa tête contre le doigt.
        s.file = [];
        if (s.action?.m === 'calin') s.action.fin = Math.max(s.action.fin, s.t + 900);
        else s.action = { m: 'calin', yeux: 'heureux', debut: s.t, fin: s.t + 1200 };
        if (Math.random() < 0.06)
          s.grains.push({
            x: s.x / E + (Math.random() - 0.5) * 24,
            y: s.y / E - 36,
            vx: (Math.random() - 0.5) * 0.01,
            vy: -0.02,
            vie: 0,
            max: 1100,
            c: '#ff8fa8',
            forme: 'coeur',
          });
        if (appui.bouge > 400) {
          appui.bouge = 31;
          sonRenard('ronron');
          noterMoment('caresse');
          if (++s.calins >= 3) {
            s.calins = 0;
            s.action.fin = s.t + 3000;
            emote('coeurs', 2400);
            dire('calin');
          } else {
            emote('coeur', 1000);
            dire('caresse', 0.6);
          }
        }
      }
    };
    /** Un toucher simple : il réagit selon l'endroit. */
    const reagir = (zone: Zone) => {
      if (zone === 'nez') {
        jouer({ m: 'eternue', yeux: 'ronds' }, { m: 'non' });
        setTimeout(() => {
          sonRenard('pouik');
          const b = s.boite;
          if (b)
            for (let i = 0; i < 7; i++)
              s.grains.push({
                x: b.museau.x,
                y: b.museau.y,
                vx: s.dir * (0.03 + Math.random() * 0.05),
                vy: (Math.random() - 0.6) * 0.04,
                vie: 0,
                max: 420,
                c: soirActuel() ? '#d6e6ff' : '#8fb4dc',
                forme: 'point',
                poids: 0.0001,
              });
          dire('nez');
        }, 610);
      } else if (zone === 'queue') {
        // Surpris, il se retourne, puis se met à courir après sa queue.
        emote('exclam', 700);
        sonRenard('pouik');
        dire('queue', 0.8);
        sauter(340, 7);
        s.dir = -s.dir as 1 | -1;
        jouer({ m: 'debout', ms: 420, yeux: 'ronds' }, { m: 'queue', ms: 1500 }, { m: 'vertige', ms: 900, yeux: 'spirale' });
      } else if (zone === 'ventre' && Math.random() < 0.55) {
        jouer({ m: 'dos', yeux: 'heureux' });
        emote('coeurs', 2200);
        dire('ventre', 0.8);
      } else if (zone === 'tete' && Math.random() < 0.5) {
        jouer({ m: 'calin', ms: 1100, yeux: 'heureux' });
        emote('coeur', 1000);
        dire('tete', 0.7);
      } else {
        const r = Math.random();
        sonRenard('pouik');
        if (r < 0.4) {
          jouer();
          sauter(450, 8);
        } else if (r < 0.7) jouer({ m: 'patte', ms: 1500, yeux: 'heureux' });
        else jouer({ m: 'joue', ms: 1100, yeux: 'heureux', f: () => setTimeout(() => sauter(420, 9), 1100) });
        emote(Math.random() < 0.5 ? 'coeur' : 'note', 1000);
        dire('toucher', 0.7);
      }
    };
    const up = () => {
      if (!appui) return;
      clearTimeout(appui.long);
      const { zone } = appui;
      if (s.porte) {
        appui = null;
        lacher();
        return;
      }
      const court = performance.now() - appui.debut < 400 && appui.bouge < 30;
      appui = null;
      if (!court) return;
      if (!vivant.current.ecran.startsWith('keiko')) montrerGestes();
      s.calme = 0;
      const { dort } = vivant.current;
      if (s.dehors && corps.mouvement === 'dort') {
        // Il dormait au chaud : il s'étire, et la promenade reprend.
        s.dehors.pro.arreter();
        s.eveil = 60_000;
        jouer({ m: 'debout', ms: 420, yeux: 'ronds' }, { m: 'etire' });
        emote('exclam', 800);
        dire('reveil');
        return;
      }
      if (s.derriere.k > 0.3) {
        // On l'a trouvé.
        s.derriere.but = 0;
        sauter(520, 11);
        emote('note', 1000);
        parler.current(DIT.cachette[1]);
        s.eveil = Math.max(s.eveil, 60_000);
        return;
      }
      if (dort && s.eveil <= 0) {
        s.eveil = 60_000;
        jouer({ m: 'debout', ms: 420, yeux: 'ronds', f: () => sauter(400, 7) }, { m: 'etire' }, { m: 'assis', ms: 1500 });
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
        jouer({ m: 'queue', ms: 700 }, { m: 'vertige', ms: 1500, yeux: 'spirale' });
        emote('colere', 1400);
        dire('agace');
        s.touches = [];
      } else if (s.touches.length === 3) {
        // Trois touches rapides : un salto.
        jouer({ m: 'debout', ms: 700, yeux: 'heureux', f: () => faireSalto() });
        emote('etoile', 900);
      } else if (vivant.current.souffle.length && vivant.current.ecran !== 'keiko' && doitSouffler()) {
        // Il souffle une phrase d'un kata en cours : la toucher la traduit et la fait entendre.
        jouer({ m: 'ecoute', ms: 4200 });
        emote('note', 1200);
        parler.current(auHasard(vivant.current.souffle), 6500, true);
      } else reagir(zone);
    };
    hit.addEventListener('pointerdown', down);
    hit.addEventListener('pointermove', move);
    hit.addEventListener('pointerup', up);
    const annule = () => {
      if (appui) clearTimeout(appui.long);
      if (s.porte) lacher();
      appui = null;
    };
    hit.addEventListener('pointercancel', annule);
    // Sur PC : il suit le curseur des yeux quand il passe près.
    const curseur = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      if (Math.hypot(e.clientX - s.x, e.clientY - s.y) < 260) s.regard = { x: e.clientX, y: e.clientY, jusqua: s.t + 1200 };
    };
    addEventListener('pointermove', curseur);
    // Partout ailleurs : il regarde ce qu'on touche, et parfois il y court.
    const TOUCHABLE = 'button, a, input, textarea, select, label';
    let dernierAppui = { t: 0, x: 0, y: 0 };
    const ailleurs = (e: PointerEvent) => {
      const el = e.target as Element | null;
      if (el?.closest?.('.familier')) return;
      // Dans le paysage, c'est surPaysage qui répond.
      if (el?.closest?.('[data-monde]')) return;
      const maintenant = performance.now();
      const double = maintenant - dernierAppui.t < 450 && Math.hypot(e.clientX - dernierAppui.x, e.clientY - dernierAppui.y) < 40;
      dernierAppui = { t: maintenant, x: e.clientX, y: e.clientY };
      const libre = !immobile && !s.mulot && !s.bond && !s.vol && !el?.closest?.(TOUCHABLE);
      // Deux touches rapides près de lui : il y chasse la souris.
      if (double && libre && Math.abs(e.clientY - s.y) < 300) {
        sortir();
        s.eveil = Math.max(s.eveil, 30_000);
        s.mulot = { x: e.clientX, phase: 'court', t: 0 };
        s.cible = e.clientX;
        s.joie = 1400;
        jouer();
        s.pause = 0;
        s.regard = null;
        emote('exclam', 600);
        return;
      }
      // Plus loin : on l'appelle, et il saute sur le perchoir le plus proche du doigt.
      if (double && libre && !s.enSeance) {
        const ici = perchoirs()
          .map((p) => ({ p, d: Math.abs(p.getBoundingClientRect().top - e.clientY) }))
          .sort((a, b) => a.d - b.d)[0];
        if (ici && ici.p !== s.sol) {
          s.eveil = 60_000;
          s.prochainPerchoir = s.t + 22_000;
          passerSur(ici.p, e.clientX, s.x, s.solY, 70);
          emote('note', 1200);
          dire('appel', 0.8);
          return;
        }
      }
      s.calme = 0;
      if (s.action?.m === 'dort') jouer({ m: 'etire' });
      s.regard = { x: e.clientX, y: e.clientY, jusqua: s.t + 1300 };
      if (Math.random() < 0.18 && !s.action && Math.abs(e.clientY - s.y) < 260) {
        s.cible = e.clientX;
        s.joie = 900;
        s.pause = 0;
      }
    };
    addEventListener('pointerdown', ailleurs, { passive: true });
    // On fait défiler : il se baisse derrière le bord où il est posé, et ressort quand ça s'arrête.
    let dernierDefil = scrollY;
    let defileDepuis = 0;
    const defile = () => {
      const d = Math.abs(scrollY - dernierDefil);
      dernierDefil = scrollY;
      if (performance.now() - defileDepuis > 400) defileDepuis = performance.now();
      if (immobile || (vivant.current.dort && s.eveil <= 0) || s.enSeance || s.porte || s.vol || s.bond || s.saut > 0 || !s.sol) return;
      if (s.sol.hasAttribute('data-sol-nav') && d > 3) {
        s.derriere.but = 1;
        s.derriere.jusqua = s.t + 500;
        s.geneVu = 0;
        jouer();
      } else if (d > 40) s.atterrit = 180;
    };
    addEventListener('scroll', defile, { passive: true });

    // ——— Le sol de l'écran ———
    /** Le haut de la barre flottante du téléphone : ce qui passe derrière ne compte pas. */
    const plancher = () => {
      const r = document.querySelector('[data-sol-nav]')?.getBoundingClientRect();
      return innerWidth < 900 && r && r.width > 0 && r.height > 0 ? r.top - 6 : innerHeight - 20;
    };
    const estBarre = (el: Element) => el.hasAttribute('data-sol-nav');
    /** Où il peut se poser en ce moment : le bord des cartes marquées, la barre du bas. */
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
    /**
     * Ce qu'il ne doit pas cacher juste au-dessus d'un sol : les lignes de texte telles qu'elles sont
     * écrites (pas leur bloc, souvent plus large) et les petits boutons. Gardé un instant en mémoire.
     */
    let releve = { y: -1, haut: 0, t: -1e9, rects: [] as { g: number; d: number }[] };
    const obstacles = (y: number, haut: number) => {
      if (Math.abs(releve.y - y) < 2 && releve.haut === haut && s.t - releve.t < 400) return releve.rects;
      const rects: { g: number; d: number }[] = [];
      const noter = (r: DOMRect, el: Element) => {
        const [h, b] = [Math.max(r.top, y - haut), Math.min(r.bottom, y - 3)];
        if (b - h < 3 || r.width < 3 || r.right < 0 || r.left > innerWidth) return;
        // Seulement ce qu'on voit vraiment, pas ce qui est sous une feuille ou sous la barre.
        const dessus = document
          .elementsFromPoint(Math.max(1, Math.min(innerWidth - 1, (r.left + r.right) / 2)), (h + b) / 2)
          .find((e) => !e.closest('.familier'));
        // Le titre de l'accueil laisse passer le doigt jusqu'au paysage : il se voit quand même.
        const traverse = getComputedStyle(el).pointerEvents === 'none' && !el.closest('[aria-hidden=true]');
        if ((traverse || (dessus && (el.contains(dessus) || dessus.contains(el)))) && !el.closest('[data-sol-nav], [data-sol-pc]'))
          rects.push({ g: r.left, d: r.right });
      };
      const textes = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      const plage = document.createRange();
      while (textes.nextNode()) {
        const n = textes.currentNode;
        const el = n.parentElement;
        if (!el || !n.textContent!.trim() || el.closest('.familier, script, style')) continue;
        const bloc = el.getBoundingClientRect();
        if (bloc.bottom < y - haut || bloc.top > y) continue;
        plage.selectNodeContents(n);
        for (const r of plage.getClientRects()) noter(r, el);
      }
      for (const el of document.querySelectorAll('button, a, input, textarea, select')) {
        const r = el.getBoundingClientRect();
        if (r.height < 96 && r.bottom > y - haut && r.top < y) noter(r, el);
      }
      releve = { y, haut, t: s.t, rects };
      return rects;
    };
    /** Cacherait-il quelque chose, posé là ? `tapi` : derrière le bord, seules les oreilles et les yeux dépassent. */
    const cacherait = (x: number, y: number, tapi = false) => {
      const l = (tapi ? 14 : 23) * E * corps.taille;
      const haut = (tapi ? 18 : vivant.current.dort && s.eveil <= 0 ? 24 : 44) * E * corps.taille;
      return obstacles(y, haut).some((r) => r.g < x + l && r.d > x - l);
    };
    /** La place libre la plus proche sur ce sol ; null s'il n'y en a pas. */
    const placeLibre = (rect: DOMRect, y: number, pres: number, tapi = false): number | null => {
      const m = 24 * E;
      let mieux: number | null = null;
      for (let x = rect.left + m; x <= rect.right - m; x += 9)
        if (!cacherait(x, y, tapi) && (mieux === null || Math.abs(x - pres) < Math.abs(mieux - pres))) mieux = x;
      return mieux;
    };
    /** Il passe sur un autre perchoir : d'un bond (arc) ou en tombant (arc 0). */
    const passerSur = (el: Element, x: number, x0: number, y0: number, arc: number) => {
      const r = el.getBoundingClientRect();
      const chute = Math.abs(r.top - y0);
      s.perche = s.sol = el;
      const vise = Math.min(r.right - 26, Math.max(r.left + 26, x));
      s.x = s.cible = placeLibre(r, solDe(el, r), vise) ?? vise;
      s.dir = s.x >= x0 ? 1 : -1;
      s.derriere.but = s.derriere.k = 0;
      s.bond = immobile ? null : { x0, y0, debut: s.t, duree: arc ? 520 + chute * 0.5 : Math.min(620, 120 + chute * 1.3), arc };
      s.pause = 700;
      jouer();
      s.traces = [];
    };
    /** On le lâche : il part avec l'élan du doigt, et retombe sur la première carte en dessous. */
    function lacher() {
      const p = s.porte!;
      s.porte = null;
      s.prochainPerchoir = s.t + 22_000;
      const x = p.x;
      const y = p.y + PENDU * E;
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
      const fort = Math.hypot(vx, vy) > 0.7;
      if (!fort && deposer(x, y)) return;
      s.vol = { x, y, vx, vy, rebonds: 0, fort, angle: 0 };
    }
    /** Un instant de vol : la gravité, les bords de l'écran, puis la première carte sous ses pattes. */
    function voler(dt: number) {
      const v = s.vol!;
      const avantY = v.y;
      v.vy = Math.min(2.2, v.vy + 0.0032 * dt);
      v.x += v.vx * dt;
      v.y += v.vy * dt;
      if (v.fort) v.angle -= dt * 0.013;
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
      // Lancé dans le paysage : il y retombe, à mi-chemin du fond.
      const pv = auPaysage();
      if (pv) {
        const m = pv.vie.m;
        const sol = m.projette(0, (m.lieu.promenade[0] + m.lieu.promenade[1]) / 2).y * E + pv.cadre.getBoundingClientRect().top;
        if (avantY <= sol && v.y > sol && deposer(v.x, sol)) {
          s.vol = null;
          s.joie = 1200;
          emote('etoile', 1200);
          dire('lance', 0.8);
          return;
        }
      }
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
        poussiere(6);
        sonRenard('pas');
        return;
      }
      const { fort } = v;
      s.vol = null;
      s.perche = s.sol = el;
      s.x = s.cible = Math.min(r.right - 26, Math.max(r.left + 26, v.x));
      s.y = s.solY = solDe(el, r);
      s.pause = 1200;
      s.geneDepuis = s.t + 900;
      s.atterrit = 260;
      s.traces = [];
      poussiere(8);
      if (s.secoue > 900) {
        // Trop secoué : la tête lui tourne.
        jouer({ m: 'vertige', ms: 1700, yeux: 'spirale' }, { m: 'ebroue' });
        dire('vertige');
      } else if (fort) {
        s.joie = 1200;
        jouer({ m: 'debout', ms: 260 }, { m: 'leve', ms: 1100, yeux: 'etoiles' });
        emote('etoile', 1200);
        dire('lance', 0.8);
      } else {
        jouer({ m: 'debout', ms: 260 }, { m: 'ebroue' });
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
      // Sur l'accueil du téléphone, sa place est en bas, près du pouce : sur la première carte,
      // sinon sur la barre. Il monte de lui-même.
      if (vivant.current.ecran === 'aujourdhui' && innerWidth < 900 && marque) {
        // La poutre des plaquettes est sous le titre : il peut y monter, il n'y habite pas.
        const bas = document.querySelector('[data-perchoir]:not(.poutre)');
        if (bas && tient(bas)) return bas;
      } else if (marque) return marque;
      if (innerWidth >= 900) return document.querySelector('[data-sol-pc]');
      return document.querySelector('[data-sol-nav]');
    };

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
      s.regard = { x: r.left + r.width / 2, y: r.top, jusqua: s.t + 2400 };
      jouer({ m: 'debout', ms: 500 }, { m: 'salue' });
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

    /** Rien ne presse : à quoi s'occupe-t-il ? */
    function choisirAction() {
      const { dort, ecran } = vivant.current;
      if (dort && s.eveil <= 0) return;
      const r = Math.random();
      if (s.enSeance) {
        // En leçon, il reste discret : assis, il pense, il écoute.
        if (r < 0.55) jouer({ m: 'assis', ms: 4000 + Math.random() * 4000 });
        else if (r < 0.7) jouer({ m: 'toilette' });
        else if (r < 0.8) jouer({ m: 'gratte' });
        else s.pause = 0;
        return;
      }
      if (s.calme > 25_000) {
        jouer({ m: 'baille' }, { m: 'dort', ms: 15_000, yeux: 'fermes' }, { m: 'etire' });
        return;
      }
      if (s.t > s.prochaineTech && choix().technique && ecran === 'aujourdhui') return faireTechnique();
      const soir = soirActuel();
      if (LECTURE.has(ecran) && Math.random() < 0.4) {
        jouer({ m: 'lit', ms: 6000 + Math.random() * 6000 });
        dire('lit', 0.15);
        return;
      }
      if (ecran === 'aujourdhui' && !s.balle && Math.random() < 0.12) {
        s.balle = { x: s.x + s.dir * 40, vx: s.dir * 0.12, angle: 0, fin: s.t + 10_000 };
        emote('note', 800);
        dire('balle', 0.5);
        return;
      }
      if (soir && !s.filante && Math.random() < 0.06) {
        s.filante = { x: s.x - 160 + Math.random() * 200, y: s.y - 190 - Math.random() * 80, t: 0 };
        s.regard = { x: s.x + 40, y: s.y - 200, jusqua: s.t + 1800 };
        jouer({ m: 'regarde', ms: 2200, yeux: 'ronds' });
        setTimeout(() => (emote('etoile', 1200), dire('filante', 0.8)), 600);
        return;
      }
      if (saison === 'neige' && Math.random() < 0.14) {
        if (Math.random() < 0.55) {
          jouer({ m: 'flocon', f: () => setTimeout(() => dire('flocon', 0.6), 1500) });
          const b = s.boite;
          if (b)
            s.grains.push({ x: b.tete.x + s.dir * 14, y: b.tete.y - 44, vx: 0, vy: 0.026, vie: 0, max: 1330, c: '#ffffff', forme: 'flocon', g: 0 });
        } else {
          jouer({ m: 'creuse', ms: 1900 }, { m: 'eternue' });
          dire('neige', 0.5);
        }
        return;
      }
      if (new Date().getHours() >= 22 && r < 0.14) jouer({ m: 'baille' });
      else if (r < 0.14) jouer({ m: 'assis', ms: 2500 + Math.random() * 3500 });
      else if (r < 0.21) jouer({ m: 'couche', ms: 3500 + Math.random() * 4000 });
      else if (r < 0.31) jouer({ m: 'toilette' });
      else if (r < 0.38) jouer({ m: 'gratte' });
      else if (r < 0.45) jouer({ m: 'renifle', ms: 1700 });
      else if (r < 0.5) jouer({ m: 'etire' });
      else if (r < 0.55) jouer({ m: 'dos', yeux: 'heureux' });
      else if (r < 0.6) {
        jouer({ m: 'joue', ms: 1100, yeux: 'heureux' }, { m: 'debout', ms: 460, f: () => sauter(440, 9) });
        emote('note', 800);
      } else if (r < 0.63) jouer({ m: 'queue', ms: 1700 }, { m: 'vertige', ms: 1100, yeux: 'spirale' });
      else if (r < 0.66) {
        // Il glapit, le museau levé : コンコン.
        jouer({ m: 'kon' });
        dire('kon');
      } else if (r < 0.71) {
        // Il se cache derrière le bord, pour voir si on le cherche.
        s.derriere = { k: s.derriere.k, but: 1, jusqua: s.t + 4200, coucou: true };
        setTimeout(() => s.derriere.but > 0 && parler.current(DIT.cachette[0], 1800), 1400);
      } else s.pause = 0;
    }

    /** Ce qu'il y a autour de lui et qui continue même quand il est caché. */
    function dessinerAlentour(dt: number) {
      s.grains = s.grains.filter((g) => vivreGrain(g, dt));
      for (const g of s.grains) dessinerGrain(ctx, g);
      s.fumees = s.fumees.filter((f) => s.t - f.debut < 620);
      for (const f of s.fumees) dessinerFumee(ctx, f.x, f.y, (s.t - f.debut) / 620, f.graine, soirActuel());
    }

    // ——— Dehors, dans le paysage de l'accueil ———
    const acteur = { f: 0.8, peint: (c2: CanvasRenderingContext2D) => peindreDehors(c2) };
    const auPaysage = () => {
      const p = paysageVif();
      return !immobile && p && vivant.current.ecran === 'aujourdhui' && scrollY < 130 && !document.querySelector('.passage-voie') ? p : null;
    };
    const peutSortir = () => {
      // Rien de fait aujourd'hui : on le trouve endormi dans le paysage, tout de suite.
      const attend = s.premiere && vivant.current.dort ? 0 : s.prochaineSortie;
      if (s.t < attend || s.porte || s.vol || s.bond || s.action || s.file.length || s.mulot || s.balle || s.saut > 0 || s.y < 0) return false;
      if (s.colis.length && s.t < s.rouleauDit) return false;
      return sortiesActives() && !!auPaysage();
    };
    /** Un point de l'écran, vu comme un point du paysage à cette profondeur. */
    const versMonde = (p: PaysageVif, x: number, y: number, f: number): [number, number, number] => {
      const r = p.cadre.getBoundingClientRect();
      const m = p.vie.m;
      const X = m.versX((x - r.left) / p.E, f);
      const sol = m.projette(X, f);
      return [X, f, (sol.y - (y - r.top) / p.E) / sol.e];
    };
    const voix = {
      emote,
      dit: (cle: string, proba = 1) => {
        if (DIT[cle]) dire(cle, proba * 0.6);
      },
    };
    /** Il descend de sa carte d'un bond ; la première fois, on le trouve déjà là-bas. */
    function sortirDehors(t: Touche | null) {
      const p = auPaysage();
      if (!p) return;
      const pro = new Promeneur(p.vie, voix);
      const dormait = vivant.current.dort && s.eveil <= 0;
      s.derriere.but = s.derriere.k = 0;
      s.traces = [];
      jouer();
      s.dehors = { p, pro, phase: 'entre', jusqua: s.t + 50_000 + Math.random() * 35_000, vers: 0, apres: t };
      const [a, b] = p.vie.m.lieu.promenade;
      if (s.premiere && dormait && !t) {
        // Rien de fait aujourd'hui : il dort au chaud, dehors.
        const feu = p.vie.m.objet('feu');
        const toit = p.vie.m.objet('maison');
        if (feu) Object.assign(pro, { X: feu.X + 46, f: feu.f + 0.012, dir: -1 });
        else if (toit) Object.assign(pro, { X: toit.X, f: toit.f + 0.002, alt: toit.perchoir?.[0] ?? 100 });
        else Object.assign(pro, { X: 48, f: b - 0.12 });
        pro.scene = dodo();
        s.dehors.phase = 'la';
      } else {
        const f = b;
        [pro.X, pro.f, pro.alt] = versMonde(p, s.x, s.y, f);
        const X = Math.max(-190, Math.min(190, pro.X + (Math.random() - 0.5) * 60));
        pro.dir = s.dir;
        pro.scene = entree(X, a + (b - a) * 0.8);
        if (!t) dire('dehors', 0.5);
      }
      s.premiere = false;
    }
    function* dodo(): Scene {
      yield { m: 'dort', ms: 14_000 };
      yield { m: 'baille' };
      yield { m: 'etire' };
    }
    function* entree(X: number, f: number): Scene {
      yield { m: 'guette', ms: 260 };
      yield { saute: [X, f, 0], arc: 70, ms: 760 };
      yield { m: 'atterrit', ms: 240 };
    }
    /** Il n'est plus dans le paysage (on l'emporte, l'écran change). */
    function quitter() {
      const d = s.dehors;
      if (!d) return;
      d.p.vie.hotes = d.p.vie.hotes.filter((h) => h !== acteur);
      d.p.vie.renard = null;
      d.p.suivre = null;
      s.dehors = null;
      s.prochaineSortie = s.t + 22_000 + Math.random() * 16_000;
    }
    /** Il rentre : il vient devant, et saute sur sa carte. */
    function rentrer() {
      const d = s.dehors!;
      const sol = trouverSol();
      const r = sol?.getBoundingClientRect();
      if (!sol || !r || r.width <= 0 || r.top > innerHeight - 4) {
        d.jusqua = s.t + 15_000;
        return;
      }
      const y = solDe(sol, r);
      const vise = Math.min(r.right - 26, Math.max(r.left + 26, s.x));
      const x = placeLibre(r, y, vise) ?? vise;
      const f = d.p.vie.m.lieu.promenade[1];
      d.phase = 'sort';
      d.vers = x;
      const [X] = versMonde(d.p, x, y, f);
      d.pro.jouer('retour', retour(d.p, X, f, x, y));
    }
    function* retour(p: PaysageVif, X: number, f: number, x: number, y: number): Scene {
      yield { va: [X, f - 0.02], court: true };
      yield { m: 'guette', ms: 240 };
      yield { saute: versMonde(p, x, y, f), arc: 46, ms: 620 };
    }
    /** On l'a lâché au-dessus du paysage : il y retombe. */
    function deposer(x: number, y: number) {
      const p = auPaysage();
      if (!p || !sortiesActives()) return false;
      const r = p.cadre.getBoundingClientRect();
      const m = p.vie.m;
      const f0 = m.versF((y - r.top) / p.E);
      const [a, b] = m.lieu.promenade;
      if (x < r.left || x > r.right || f0 > b + 0.05) return false;
      const f = Math.max(a, Math.min(b, f0));
      const pro = new Promeneur(p.vie, voix);
      [pro.X, pro.f, pro.alt] = versMonde(p, x, y, f);
      pro.dir = s.dir;
      s.dehors = { p, pro, phase: 'la', jusqua: s.t + 60_000, vers: 0, apres: null };
      pro.scene = chute(pro.X, f, pro.alt);
      emote('note', 1200);
      s.secoue = 0;
      return true;
    }
    function* chute(X: number, f: number, alt: number): Scene {
      yield { saute: [X, f, 0], arc: 0, ms: 200 + Math.sqrt(Math.max(0, alt)) * 26 };
      yield { m: 'atterrit', ms: 260 };
      yield { m: 'ebroue' };
      dire('pose', 0.6);
    }
    /** On a touché le paysage : il accourt voir, et joue avec ce qu'il y a là. */
    const allerVoir = (t: Touche) => {
      const { pro, p } = s.dehors!;
      const o = t.genre === 'objet' ? p.vie.m.objet(t.id!) : undefined;
      const f = o && pro.sceneAvec(o);
      if (o && f) pro.jouer(o.id!, f());
      else if (t.genre === 'bete' && t.bete && t.bete.alt < 30) pro.jouer('ami', pro.ami(t.bete));
      else if (t.genre === 'eau') pro.jouer('rive', pro.rive());
      else if (t.genre === 'ciel') pro.jouer('ciel', regarderCiel());
      else pro.jouer('la', pro.accourir(t.X, t.f));
    };
    function* regarderCiel(): Scene {
      yield { m: 'regarde', ms: 1800, yeux: 'ronds' };
      emote('etoile', 1000);
    }
    const surPaysage = (t: Touche) => {
      s.calme = 0;
      if (s.dehors) {
        if (s.dehors.phase === 'la') {
          s.dehors.jusqua = Math.max(s.dehors.jusqua, s.t + 26_000);
          s.action = null;
          s.file = [];
          allerVoir(t);
        }
        return;
      }
      if (s.porte || s.vol || s.bond || !sortiesActives()) return;
      s.eveil = Math.max(s.eveil, 60_000);
      s.mulot = s.balle = null;
      emote('exclam', 700);
      sortirDehors(t);
    };
    const finTouche = surTouche(surPaysage);

    /** Le dessin du renard dans le paysage, appelé par lui à la bonne profondeur. */
    function peindreDehors(c2: CanvasRenderingContext2D) {
      const d = s.dehors;
      if (!d || d.phase !== 'la') return;
      const { pro, p } = d;
      const m = p.vie.m;
      const saute = s.saut > 0 ? 4 * (1 - s.saut / s.sautMax) * (s.saut / s.sautMax) * s.hautSaut : 0;
      const q = m.projette(pro.X, pro.f, pro.alt + saute - pro.enfoui * 4);
      if (!pro.enfoui) ombreSol(c2, p.vie, pro);
      const b = dessinerRenard(c2, corps, q.x, q.y, {
        pelage,
        tenue: tenueVue(corps.mouvement),
        soir: soirActuel(),
        aura: s.flash > 0 ? 0.7 : 0,
        fin: !estLourd(),
      });
      poserBoite(p, b);
    }
    /** Ses contours, ramenés sur la couche du dessus (toucher, bulle, émotions). */
    function poserBoite(p: PaysageVif, b: Boite) {
      const r = p.cadre.getBoundingClientRect();
      const [ox, oy] = [r.left / E, r.top / E];
      const v = (q: { x: number; y: number }) => ({ x: q.x + ox, y: q.y + oy });
      s.boite = { ...b, x: b.x + ox, y: b.y + oy, gx: b.gx + ox, gy: b.gy + oy, tete: v(b.tete), museau: v(b.museau) };
    }
    const tenueVue = (m: Mouvement) =>
      s.colis.length
        ? ['makimono', ...tenue.filter((a) => a !== 'katana' && a !== 'dango' && a !== 'tanzaku' && a !== 'koinobori')]
        : m === 'lit'
          ? [...tenue, 'livre']
          : m === 'epie'
            ? // Il ne montre que le bout du nez : son aura se cache avec lui.
              tenue.filter((a) => !a.startsWith('o:'))
            : tenue;

    /** Un instant de sa vie là-bas. */
    function vivreDehors(dt: number) {
      const d = s.dehors!;
      const { pro } = d;
      const p = auPaysage();
      ctx.clearRect(0, 0, W, H);
      if (p !== d.p) {
        // L'écran a changé, ou on est descendu lire plus bas : il disparaît dans sa fumée.
        if (s.y > 0 && s.y < innerHeight) fumee(s.x, s.y);
        quitter();
        s.cache = s.t + 400;
        s.revient = true;
        return;
      }
      const m = p.vie.m;
      p.vie.renard = pro;
      if (s.tech) {
        const q = m.projette(pro.X, pro.f, pro.alt);
        const r = p.cadre.getBoundingClientRect();
        s.x = r.left + q.x * E;
        s.y = s.solY = r.top + q.y * E;
        p.vie.hotes = p.vie.hotes.filter((h) => h !== acteur);
        if (vivreTechnique(dt, s.x / E, s.y / E)) return dessinerAlentour(dt);
      }
      // Ce qu'on lui fait faire en le touchant passe avant sa promenade.
      if (s.action && s.t > s.action.fin) s.action = null;
      if (!s.action && s.file.length && !pro.enLair) {
        const a = s.file.shift()!;
        s.action = { ...a, debut: s.t, fin: s.t + (a.ms ?? DUREES[a.m] ?? 1500) };
        if (a.emote) emote(a.emote);
        if (a.m === 'kon') sonRenard('kon');
        a.f?.();
      }
      const geste = s.action && !pro.enLair ? s.action : null;
      if (!geste || pro.enLair) {
        if (!pro.occupe) {
          if (d.phase === 'entre') {
            d.phase = 'la';
            if (d.apres) allerVoir(d.apres);
            d.apres = null;
          } else if (d.phase === 'sort') {
            // Il s'est reçu sur sa carte.
            quitter();
            s.x = s.cible = d.vers;
            s.y = -1;
            s.perche = null;
            s.sol = trouverSol();
            s.atterrit = 260;
            s.pause = 900;
            corps.taille = 1;
            dire('rentre', 0.25);
            return;
          } else if (s.t > d.jusqua && !(vivant.current.dort && s.eveil <= 0)) rentrer();
          else pro.jouer(...pro.choisir());
        }
        const avant = pro.mouvement;
        if (pro.occupe) pro.avancer(dt);
        if (pro.mouvement === 'kon' && avant !== 'kon') sonRenard('kon');
      }
      const enBond = d.phase !== 'la';
      const saute = s.saut > 0;
      const mv: Mouvement = geste ? (saute ? 'saut' : geste.m) : saute ? 'saut' : pro.mouvement;
      const e = pro.f * m.k.u;
      corps.taille = e * GRAND;
      const r = p.cadre.getBoundingClientRect();
      const q = m.projette(pro.X, pro.f, pro.alt);
      s.x = r.left + q.x * E;
      s.y = s.solY = r.top + q.y * E;
      s.px = s.x;
      s.py = s.y;
      s.dir = pro.dir;
      if (s.regard && s.t >= s.regard.jusqua) s.regard = null;
      const tb = s.boite?.tete;
      const salto = s.salto > 0 ? 1 - s.salto / s.saltoMax : 0;
      corps.avancer(
        dt,
        {
          mouvement: mv,
          allure: { foulee: pro.foulee, elan: saute ? 2 * (s.saut / s.sautMax) - 1 : pro.elan },
          dir: pro.dir,
          regard: s.regard && tb && mv !== 'dort' && !pro.enLair ? { x: s.regard.x / E - tb.x, y: tb.y - s.regard.y / E } : null,
          dx: geste ? 0 : pro.dx * e,
          dy: geste ? 0 : pro.dy * e,
          bascule: salto > 0 ? Math.PI * 2 * (salto - Math.sin(salto * Math.PI * 2) / (Math.PI * 2)) : 0,
          yeux: mv === 'dort' ? 'fermes' : (geste?.yeux ?? pro.yeux),
        },
        s.etape,
      );
      if (!s.regard && pro.mouvement !== 'dort') {
        // Le regard de la caméra le suit s'il s'éloigne du milieu.
        const ecart = q.x - m.k.w / 2;
        p.suivre = Math.abs(ecart) > m.k.w * 0.28 ? pro.X - (Math.sign(ecart) * m.k.w * 0.2) / e : null;
      }
      acteur.f = pro.enfoui ? pro.f - 0.004 : pro.f;
      p.vie.hotes = [...p.vie.hotes.filter((h) => h !== acteur), acteur];
      // Le bond entre la carte et le paysage se voit par-dessus tout.
      if (enBond)
        s.boite = dessinerRenard(ctx, corps, s.x / E, s.y / E, { pelage, tenue: tenueVue(mv), soir: soirActuel(), aura: 0, fin: !estLourd() });
      dessinerAlentour(dt);
      const b = s.boite;
      c.style.opacity = '1';
      if (!b) return;
      const haut = b.y + 4;
      if (mv === 'dort') dessinerEmote(ctx, b.tete.x + s.dir * 6, b.tete.y - 14, 'zz', s.t, soirActuel());
      else if (s.emote && s.t < s.emote.fin)
        dessinerEmote(ctx, b.tete.x + (s.dir === 1 ? 4 : -12), haut - 8, s.emote.e, s.t, soirActuel(), s.t - s.emote.debut, s.emote.fin - s.t);
      else if (s.emote) s.emote = null;
      // Au loin il est petit : la zone à toucher, elle, reste assez grande pour un doigt.
      const l = Math.max(44, (b.w - 4) * E);
      const h = Math.max(44, (b.h - 4) * E);
      hit.style.display = pro.enfoui ? 'none' : 'block';
      hit.style.transform = `translate(${(b.x + b.w / 2) * E - l / 2}px, ${(b.y + b.h / 2) * E - h / 2}px)`;
      hit.style.width = `${l}px`;
      hit.style.height = `${h}px`;
      poserBulle(b.tete.x * E, haut);
      poserGestes(b.x * E, (b.x + b.w) * E, (b.y + b.h) * E);
    }
    /** Les gestes, du côté où il y a de la place, à hauteur de ses pattes. */
    function poserGestes(gauche: number, droite: number, bas: number) {
      const g = gestes.current;
      if (!g?.classList.contains('la')) return;
      const l = g.offsetWidth;
      const x = droite + l + 10 < innerWidth ? droite + 6 : Math.max(6, gauche - l - 6);
      g.style.transform = `translate(${x}px, ${Math.max(8, bas - g.offsetHeight)}px)`;
    }
    /** La bulle au-dessus de sa tête, sans sortir de l'écran. */
    function poserBulle(tx: number, haut: number) {
      if (!bulle.current) return;
      const bw = bulle.current.offsetWidth;
      const bx = Math.min(innerWidth - bw - 8, Math.max(8, tx - bw / 2));
      bulle.current.style.transform = `translate(${bx}px, ${Math.max(8, (haut - 2) * E - bulle.current.offsetHeight - 6)}px)`;
      bulle.current.style.opacity = '1';
      bulle.current.style.setProperty('--pointe', `${Math.min(bw - 16, Math.max(16, tx - bx))}px`);
    }

    let avant = performance.now();
    let id = 0;
    let retenu = 0;
    function pas(maintenant: number) {
      id = requestAnimationFrame(pas);
      // Endormi et seul, une image sur quatre suffit : la batterie d'abord.
      const calmeTotal = corps.mouvement === 'dort' && corps.t > 1200 && !s.porte && !s.vol && !s.bond && s.saut <= 0;
      if (calmeTotal && ++retenu % 4) return;
      const dt = Math.min(80, maintenant - avant);
      avant = maintenant;
      s.t += dt;
      s.calme += dt;
      const { force, dort, ecran } = vivant.current;
      const reelle = etapeForcee() ?? etapeDe(rangDe(Math.max(force, s.forceMin)));
      const evolue = s.reelle >= 0 && reelle > s.reelle;
      s.reelle = reelle;
      // Une évolution se voit toujours : il quitte l'ancienne forme qu'il avait reprise.
      if (evolue && choix().forme != null) choisirForme(reelle, reelle);
      const etapeVraie = formeVue(reelle);
      if (evolue) {
        // Il évolue sous nos yeux.
        s.flash = 900;
        sauter(900, 16);
        eclats(50, ['#ffd36a', '#e5b24a', '#ffffff', pelage.c.O], 2);
        parler.current(DIT.evolution[0], 3000);
      }
      s.etape = etapeVraie;
      for (const k of ['saut', 'joie', 'frappe', 'eveil', 'flash', 'salto', 'atterrit', 'feuxEclat'] as const)
        if (s[k] > 0) s[k] = Math.max(0, s[k] - dt);
      if (s.t - s.seanceVu > 500) {
        s.seanceVu = s.t;
        const avantS = s.enSeance;
        s.enSeance = !!document.querySelector('.keiko, .fin');
        if (s.enSeance && !avantS) s.attente = s.t;
        corps.taille = s.enSeance && !document.querySelector('.compagnon-fin') ? 0.8 : 1;
      }

      // Une nouveauté l'attend : il le signale de temps en temps.
      if (vivant.current.nouveau && !s.emote && !dort && s.t % 5000 < dt) {
        emote('exclam', 1400);
        sauter(380, 5);
      }

      if (s.dehors || peutSortir()) {
        if (!s.dehors) sortirDehors(null);
        if (s.dehors) {
          vivreDehors(dt);
          return;
        }
      }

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
          !s.file.length &&
          !s.mulot &&
          !s.balle &&
          !document.querySelector('.keiko');
        // Occupé : il réessaie dans un instant, au lieu de sauter son tour.
        if (!libre) s.prochainPerchoir = s.t + 2500;
        const autres = libre
          ? perchoirs()
              .filter((el) => el !== s.sol)
              .map((el) => ({ el, r: el.getBoundingClientRect() }))
              .filter(({ el, r }) => placeLibre(r, solDe(el, r), s.x) !== null)
          : [];
        if (autres.length && s.sol) passerSur(auHasard(autres).el, s.x + (Math.random() - 0.5) * 160, s.x, s.solY, 60);
      }
      if (s.vol) voler(dt);
      const sol = trouverSol();
      const rect = sol?.getBoundingClientRect();
      const visible = !!rect && rect.width > 0 && rect.top > 30 && rect.top < innerHeight + 4;
      if (sol !== s.sol && !s.porte && !s.vol) {
        const ancien = s.sol;
        s.sol = sol;
        // Un autre sol : ドロン, il disparaît dans sa fumée et réapparaît une fois l'écran arrivé,
        // au lieu de traverser le passage.
        if (ancien && rect && s.y > 0 && !immobile && s.t > s.cache) {
          if (s.derriere.k < 0.5) fumee(s.x, s.y);
          s.cache = s.t + 400;
          s.revient = true;
          jouer();
        }
        s.ecoute = false;
        s.arrive = s.attente = s.t;
        s.balle = null;
        s.derriere.but = 0;
        if (rect && s.ongletX != null && sol?.hasAttribute('data-sol-nav')) s.cible = s.ongletX;
        else if (rect) s.cible = Math.min(rect.right - 30, Math.max(rect.left + 30, s.x));
        if (s.revient && rect) s.x = s.ongletX ?? rect.left + rect.width * (0.3 + Math.random() * 0.4);
        s.ongletX = null;
        if (!s.salue && sol && ecran === 'aujourdhui') {
          s.salue = true;
          if (!dort) setTimeout(() => (jouer({ m: 'salue', yeux: 'heureux' }), parler.current(salut())), 900);
          // Puis, une fois par jour, ce qu'il a à annoncer (une saison, une tenue presque gagnée).
          const a = vivant.current.annonce;
          const jour = new Date().toDateString();
          if (a && !dort && localStorage.getItem('keiko.familier.annonce') !== jour) {
            localStorage.setItem('keiko.familier.annonce', jour);
            setTimeout(() => {
              emote('ampoule', 1300);
              sauter(420, 7);
              parler.current(a, 5200);
            }, 4200);
          }
          // Le matin, la première fois : il s'étire.
          if (new Date().getHours() < 11 && localStorage.getItem('keiko.familier.etire') !== jour && !dort) {
            localStorage.setItem('keiko.familier.etire', jour);
            setTimeout(() => jouer({ m: 'etire' }, { m: 'baille' }), 2800);
          }
        }
      }
      ctx.clearRect(0, 0, W, H);
      const cache = s.t < s.cache;
      if (!rect || !visible || cache) {
        dessinerAlentour(dt);
        hit.style.display = 'none';
        if (bulle.current) bulle.current.style.opacity = '0';
        return;
      }
      // Au verdict, il attend dans la feuille, à droite : la réponse au-dessus reste lisible.
      const marge = 17 * E * corps.taille;
      const xmin = (sol as HTMLElement).dataset.sol === 'verdict' ? rect.right - 66 : rect.left + marge;
      const xmax = Math.max(xmin + 1, rect.right - marge);
      const solY = solDe(sol!, rect);
      if (s.y < 0) {
        s.y = solY;
        s.x = Math.min(xmax, Math.max(xmin, s.x));
        s.x = s.cible = placeLibre(rect, solY, s.x) ?? s.x;
        s.px = s.x;
        s.py = s.y;
      }
      if (s.revient) {
        // Il réapparaît : dans sa fumée, ou en sortant la tête derrière le bord.
        s.revient = false;
        s.x = Math.min(xmax, Math.max(xmin, s.x));
        if (!s.enSeance) s.x = placeLibre(rect, solY, s.x) ?? s.x;
        s.cible = s.x;
        s.px = s.x;
        s.py = solY;
        s.pause = 600;
        if (!s.enSeance && !(dort && s.eveil <= 0) && Math.random() < 0.4) s.derriere = { k: 1.6, but: 1, jusqua: s.t + 2100, coucou: true };
        else {
          fumee(s.x, solY);
          sauter(420, 7);
        }
      }

      // 技 : sa technique passe avant tout le reste.
      if (s.tech && vivreTechnique(dt, s.x / E, solY / E)) {
        s.y = s.solY = s.py = solY;
        s.px = s.x;
        dessinerAlentour(dt);
        return;
      }

      // Ce qu'il fait.
      const endormi = dort && s.eveil <= 0;
      if (s.action && s.t > s.action.fin) {
        s.action = null;
        if (!s.file.length) s.pause = 500 + Math.random() * 1700;
      }
      if (!s.action && s.file.length && !s.porte && !s.vol && !s.bond) {
        const a = s.file.shift()!;
        s.action = { ...a, debut: s.t, fin: s.t + (a.ms ?? DUREES[a.m] ?? 1500) };
        if (a.emote) emote(a.emote);
        if (a.m === 'kon') sonRenard('kon');
        a.f?.();
      }
      // En leçon, s'il ne se passe rien pendant un moment : il réfléchit avec toi.
      if (s.enSeance && !s.action && !s.ecoute && s.frappe <= 0 && s.t - s.attente > 9000 && document.querySelector('.keiko .saisie:not(.tranche)')) {
        s.attente = s.t + 14_000;
        jouer({ m: 'pense', ms: 5200, f: () => emote('points', 4600) });
      }
      // La chasse : arrivé, il guette un instant, puis plonge le nez en avant.
      if (s.mulot) {
        const m = s.mulot;
        if (endormi) s.mulot = null;
        else if (m.phase === 'court' && s.pause > 0 && !s.action) {
          m.phase = 'guette';
          m.t = s.t + 750;
          s.action = { m: 'guette', yeux: 'malins', debut: s.t, fin: s.t + 760 };
        } else if (m.phase === 'guette' && s.t >= m.t) {
          m.phase = 'vole';
          s.action = null;
          sauter(780, 26);
        } else if (m.phase === 'vole' && s.saut <= 0) {
          const hiver = saison === 'neige';
          for (let i = 0; i < 22; i++) {
            const a = Math.PI + Math.random() * Math.PI;
            s.grains.push({
              x: s.x / E + (Math.random() - 0.5) * 14 + s.dir * 10,
              y: s.solY / E - 3,
              vx: Math.cos(a) * 0.05,
              vy: Math.sin(a) * 0.08,
              vie: 0,
              max: 760,
              c: hiver ? (soirActuel() ? '#ffffff' : '#b9c6da') : '#c9b69a',
              forme: i % 3 ? 'point' : 'gros',
              poids: 0.00016,
            });
          }
          const pris = Math.random() < 0.5;
          emote(pris ? 'etoile' : 'question', 1200);
          dire(pris ? 'attrape' : 'rate');
          if (pris) {
            noterMoment('mulot');
            jouer({ m: 'renifle', ms: 420 }, { m: 'fier', ms: 1500, yeux: 'heureux' });
          } else jouer({ m: 'creuse', ms: 900 }, { m: 'pense', ms: 1300 });
          s.pause = 900;
          s.mulot = null;
        }
      }
      // La temari : elle roule, rebondit sur les bords ; il la rattrape et la repousse du museau.
      if (s.balle) {
        const b = s.balle;
        b.x += b.vx * dt;
        b.vx *= Math.pow(0.9985, dt);
        b.angle += (b.vx * dt) / (5.5 * E);
        if (b.x < xmin - 10 || b.x > xmax + 10) {
          b.x = Math.min(xmax + 10, Math.max(xmin - 10, b.x));
          b.vx = -b.vx * 0.7;
        }
        if (endormi || s.t > b.fin) {
          s.balle = null;
          fumee(b.x, s.solY + 14);
        } else if (!s.action && !s.mulot && !s.file.length) {
          const cote = b.x >= s.x ? 1 : -1;
          const place = b.x - cote * 21 * E;
          s.regard = { x: b.x, y: s.solY, jusqua: s.t + 200 };
          s.cible = place;
          s.pause = 0;
          s.joie = Math.max(s.joie, 300);
          if (Math.abs(s.x - Math.min(xmax, Math.max(xmin, place))) < 9 && Math.abs(b.vx) < 0.07) {
            s.dir = cote as 1 | -1;
            jouer({
              m: 'pousse',
              f: () => setTimeout(() => s.balle && ((s.balle.vx = cote * (0.2 + Math.random() * 0.16)), sonRenard('pas')), 90),
            });
            if (Math.random() < 0.2) emote('note', 600);
          }
        }
      }
      // Se déplacer : il accélère et ralentit, ses pattes suivent le sol.
      let veut = 0;
      const pose = !s.porte && !s.vol && !s.bond && !immobile && !endormi && s.derriere.but === 0 && s.derriere.k < 0.05;
      if (pose && !s.ecoute) {
        if (s.action) {
          if (s.action.m === 'creuse' && Math.random() < dt / 60) {
            const n = saison === 'neige';
            s.grains.push({
              x: s.x / E + s.dir * 6,
              y: s.solY / E - 3,
              vx: -s.dir * (0.03 + Math.random() * 0.05),
              vy: -0.05 - Math.random() * 0.04,
              vie: 0,
              max: 700,
              c: n ? (soirActuel() ? '#ffffff' : '#b9c6da') : '#b9a283',
              forme: Math.random() < 0.4 ? 'gros' : 'point',
              poids: 0.00016,
            });
          }
        } else if (s.pause > 0) {
          s.pause -= dt;
          if (s.pause <= 0 && !s.file.length && !s.mulot && !s.balle && Math.random() < 0.62) choisirAction();
        } else if (!s.file.length) {
          const d = s.cible - s.x;
          const vmax = (s.joie > 0 || s.mulot ? 0.125 : 0.031) * E * corps.taille;
          // Il freine en arrivant.
          veut = Math.sign(d) * Math.min(vmax, Math.max(0.012 * E, Math.abs(d) * 0.0065));
          if (Math.abs(d) < 1.5) {
            s.x = s.cible;
            veut = 0;
            s.vitesse = 0;
            s.pause = s.joie > 0 ? 150 : 700 + Math.random() * 2600;
            const vise = xmin + Math.random() * (xmax - xmin);
            s.cible = s.enSeance ? vise : (placeLibre(rect, solY, vise) ?? s.x);
          } else s.dir = d > 0 ? 1 : -1;
        }
      }
      s.vitesse += (veut - s.vitesse) * (1 - Math.exp(-dt / 70));
      if (Math.abs(s.vitesse) < 0.004) s.vitesse = 0;
      if (pose) s.x += s.vitesse * dt;
      s.cible = Math.min(xmax, Math.max(xmin, s.cible));
      if (!s.porte && !s.vol) s.x = Math.min(xmax, Math.max(xmin, s.x));
      const allure = Math.abs(s.vitesse);
      const galope = allure > 0.055 * E * corps.taille;
      s.foulee += (allure * dt) / E / corps.taille / (galope ? FOULEE.galop : FOULEE.marche);

      // Le bond d'un sol à l'autre, le saut sur place, le doigt qui le tient, le vol.
      let x = s.x;
      let y = solY;
      let elanV = 0;
      if (s.bond) {
        const k = Math.min(1, (s.t - s.bond.debut) / s.bond.duree);
        x = s.bond.x0 + (s.x - s.bond.x0) * k;
        y = s.bond.y0 + (solY - s.bond.y0) * (s.bond.arc ? k : k * k) - Math.sin(k * Math.PI) * s.bond.arc;
        elanV = s.bond.arc ? Math.cos(k * Math.PI) - ((solY - s.bond.y0) / 400) * k : -k;
        if (k >= 1) {
          s.sautMax = s.bond.arc ? 520 : 620;
          s.bond = null;
          s.pause = 700;
          s.geneDepuis = s.t;
        }
      }
      if (s.saut > 0) {
        const k = 1 - s.saut / s.sautMax;
        y -= 4 * k * (1 - k) * s.hautSaut;
        elanV = 1 - 2 * k;
      }
      if (s.porte) {
        // Tenu par la peau du cou : il pend sous le doigt et se balance comme un pendule.
        const p = s.porte;
        p.vx *= Math.pow(0.992, dt);
        p.va += (-p.angle * 0.00009 - p.va * 0.0035) * dt;
        p.angle = Math.max(-0.65, Math.min(0.65, p.angle + p.va * dt));
        x = s.x = p.x;
        y = p.y + PENDU * E;
        if (Math.abs(p.vx) > 5) s.dir = p.vx > 0 ? 1 : -1;
      }
      if (s.vol) {
        y = s.vol.y;
        elanV = -s.vol.vy;
      }
      elanV = Math.max(-1, Math.min(1, elanV));
      s.y = y;
      s.solY = solY;
      const enLair = s.saut > 0 || !!s.bond || !!s.vol || !!s.porte;
      if (s.etaitEnLair && !enLair && !immobile) {
        // Il se reçoit : écrasé un instant, un peu de poussière.
        if (s.sautMax >= 400) s.atterrit = 260;
        poussiere(s.sautMax >= 500 ? 8 : 4);
      }
      s.etaitEnLair = enLair;

      // Derrière le bord : il monte ou descend, coupé net par la ligne du sol.
      const cd = s.derriere;
      // Endormi, il reste sur le bord : roulé en boule, on ne le verrait plus.
      if (endormi) cd.but = 0;
      if (cd.but && s.t > cd.jusqua && !(s.gene && !cd.coucou)) {
        cd.but = 0;
        cd.coucou = false;
        sauter(420, 8);
      }
      cd.k += Math.max(-dt / 190, Math.min(dt / 210, cd.but - cd.k));
      const cachee = cd.k > 0.02;
      if (cachee && !enLair) y += cd.k * 23 * E * corps.taille;

      // ——— Son corps ———
      const plonge = s.mulot?.phase === 'vole';
      let m: Mouvement = s.porte
        ? 'porte'
        : s.vol
          ? s.vol.fort
            ? 'vol'
            : 'saut'
          : endormi && !s.bond && s.saut <= 0
            ? 'dort'
            : s.bond || s.saut > 0
              ? plonge
                ? 'plonge'
                : 'saut'
              : s.atterrit > 0
                ? 'atterrit'
                : cachee
                  ? 'epie'
                  : s.action
                    ? s.action.m
                    : galope
                      ? 'galop'
                      : allure > 0
                        ? 'marche'
                        : s.ecoute || s.frappe > 0
                          ? 'ecoute'
                          : s.enSeance
                            ? 'assis'
                            : 'debout';
      if (immobile && !endormi) m = s.ecoute ? 'ecoute' : 'assis';
      let yeux: Yeux = m === 'dort' ? 'fermes' : (s.action?.yeux ?? (s.joie > 1000 ? 'heureux' : 'ouverts'));
      if (m === 'porte' || m === 'vol') yeux = 'ronds';
      if (m === 'saut' && !s.action?.yeux) yeux = 'heureux';
      if (m === 'lit' && Math.floor(s.t / 2400) % 4 === 2) yeux = 'heureux';
      if (s.regard && s.t >= s.regard.jusqua) s.regard = null;
      // Ce qu'on touche derrière lui : il se retourne pour voir.
      if (s.regard && allure === 0 && !s.action && !s.balle && Math.abs(s.regard.x - x) > 60) s.dir = s.regard.x > x ? 1 : -1;
      const tb = s.boite?.tete;
      const regard =
        s.regard && tb && m !== 'dort' && m !== 'flocon'
          ? { x: s.regard.x / E - tb.x, y: tb.y - s.regard.y / E }
          : s.frappe > 0
            ? { x: 0, y: 34 }
            : null;
      const salto = s.salto > 0 ? 1 - s.salto / s.saltoMax : 0;
      // Le salto part doucement et finit doucement, tout tourne au sommet.
      const tour = salto > 0 ? Math.PI * 2 * (salto - Math.sin(salto * Math.PI * 2) / (Math.PI * 2)) : 0;
      if (immobile) corps.figer(m, 600, s.etape, s.dir);
      else
        corps.avancer(
          dt,
          {
            mouvement: m,
            allure: { foulee: s.foulee, elan: elanV },
            dir: s.dir,
            regard,
            dx: (x - s.px) / E,
            dy: -(y - s.py) / E,
            bascule: tour + (s.vol?.angle ?? 0),
            roule: s.porte ? s.porte.angle * s.dir : 0,
            yeux,
          },
          s.etape,
        );
      s.px = x;
      s.py = y;

      const lx = x / E;
      const ly = y / E;
      const sy = Math.round(solY / E);
      const soir = soirActuel();
      const marche = allure > 0;

      // Les particules du pelage.
      if (!immobile && particule && !cachee) {
        if (Math.random() < frequenceDe(particule, marche) * (dt / 16)) s.grains.push(grainDe(particule, lx, ly - 18));
      }
      // La saison tombe autour de lui ; l'hiver, la neige se pose sur lui, et il finit par s'ébrouer.
      if (!immobile && saison && saison !== particule && Math.random() < 0.05 * (dt / 16)) {
        const g = grainDe(saison, lx + (Math.random() - 0.5) * 90, ly - 34);
        g.max *= 1.6;
        s.grains.push(g);
      }
      if (saison === 'neige') {
        const dehors = !s.enSeance && !marche && !enLair && !cachee;
        s.neige = dehors ? Math.min(1, s.neige + dt / 34_000) : Math.max(0, s.neige - dt / (enLair ? 250 : 2500));
        if (m === 'ebroue' || m === 'eternue') {
          if (s.neige > 0.12)
            for (let i = 0; i < 3; i++)
              s.grains.push({
                x: lx + (Math.random() - 0.5) * 22,
                y: ly - 22 - Math.random() * 18,
                vx: (Math.random() - 0.5) * 0.14,
                vy: -0.03 - Math.random() * 0.05,
                vie: 0,
                max: 700,
                c: soir ? '#ffffff' : '#b9c6da',
                forme: Math.random() < 0.4 ? 'gros' : 'point',
                poids: 0.00014,
              });
          s.neige = Math.max(0, s.neige - dt / 350);
        } else if (s.neige >= 1 && !s.action && !endormi) jouer({ m: 'ebroue' });
        corps.neige = s.neige;
      }

      // Les feux follets : combien, selon la série en séance.
      const voulus = immobile || endormi || !s.enSeance ? 0 : Math.min(6, Math.floor(s.serie / 3));
      const cy = ly - 20 * corps.taille;
      const n = s.feux.length;
      const pousse = s.feuxEclat > 0 ? Math.sin((s.feuxEclat / 900) * Math.PI) : 0;
      const rx = 29 + pousse * 20 + n * 1.5;
      const ry = 8 + pousse * 9;
      const feuxPos = s.feux.map((ne, i) => {
        const a = s.t / (1300 - n * 80) + (i * Math.PI * 2) / Math.max(1, n);
        return { x: lx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry - Math.sin(s.t / 300 + i) * 2.5, devant: Math.sin(a) > 0, ne, i };
      });
      if (voulus > n) {
        s.feux.push(s.t);
        for (let k = 0; k < 8; k++)
          s.grains.push({
            x: lx + rx,
            y: cy,
            vx: (Math.random() - 0.5) * 0.07,
            vy: (Math.random() - 0.5) * 0.07,
            vie: 0,
            max: 480,
            c: '#8fd8ff',
            forme: k % 3 ? 'point' : 'plus',
          });
      } else if (voulus < n) {
        // Une faute : ils s'éteignent tous, en fumée.
        for (const f of feuxPos)
          for (let k = 0; k < 3; k++)
            s.grains.push({
              x: f.x,
              y: f.y,
              vx: (Math.random() - 0.5) * 0.02,
              vy: -0.024,
              vie: 0,
              max: 800,
              c: soir ? '#8d97a6' : '#a8a298',
              forme: 'volute',
            });
        if (s.enSeance && n >= 3) dire('eteint', 0.5);
        s.feux = s.feux.slice(0, voulus);
      }
      const or = s.serie >= 15;
      const dessinerFeux = (devant: boolean) => {
        for (const f of feuxPos)
          if (f.devant === devant && f.i < s.feux.length) dessinerFeu(ctx, f.x, f.y, s.t, f.i * 7, Math.min(1, (s.t - f.ne) / 400) * 0.8, or);
      };

      // Les empreintes, l'hiver.
      if (Math.abs(sy - s.traceSol) > 1 || s.bond) s.traces = [];
      s.traceSol = sy;
      if (!immobile && saison === 'neige' && marche && s.saut <= 0 && !s.bond && Math.abs(s.x - s.dernierPas) > 11 * E) {
        s.dernierPas = s.x;
        s.traces.push({ x: s.x / E - s.dir * 6, y: sy - 1 + (s.traces.length % 2), t: s.t });
      }
      s.traces = s.traces.filter((tr) => s.t - tr.t < 5000).slice(-40);
      for (const tr of s.traces) dessinerTrace(ctx, tr.x, tr.y, s.t - tr.t, soir);
      if (!s.bond && !s.porte && !s.vol && !cachee)
        dessinerOmbre(ctx, lx, sy, (solY - y) / E, soir, m === 'dort' || m === 'couche' || m === 'dos' ? 1.15 : 1);
      dessinerFeux(false);

      // L'étoile filante.
      if (s.filante) {
        s.filante.t += dt;
        if (s.filante.t >= 1100) s.filante = null;
        else dessinerFilante(ctx, s.filante.x / E, s.filante.y / E, s.filante.t / 1100);
      }
      if (s.flash > 0) {
        const k = 1 - s.flash / 900;
        for (const [r, a] of [
          [1, 0.18],
          [0.7, 0.22],
          [0.4, 0.3],
        ]) {
          ctx.fillStyle = `rgba(255,240,200,${a * (1 - k)})`;
          ctx.beginPath();
          ctx.arc(lx, ly - 20, (26 + k * 34) * r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // Ce qu'il porte : sa tenue, plus le rouleau à livrer, sur le dos (à la place d'un autre objet), ou le livre qu'il lit.
      // Au 型 : il dépose le rouleau sur la case du kata qui a gagné un palier.
      if (s.colis.length && ecran === 'kata' && !s.vol && !s.porte && s.t - s.arrive > 900 && s.t - s.livraisonVue > 400 && !s.livre) {
        s.livraisonVue = s.t;
        livrer(x, y - 24 * E);
      }
      // Les images rémanentes : il fonce, il tourne, il vole.
      s.echos = s.echos.filter((e) => s.t - e.ne < 280);
      for (const e of s.echos) {
        ctx.globalAlpha = 0.3 * (1 - (s.t - e.ne) / 280);
        ctx.drawImage(e.c, e.x, e.y, e.w, e.h);
      }
      ctx.globalAlpha = 1;
      if (s.balle) dessinerBalle(ctx, s.balle.x / E, sy, s.balle.angle, soir);

      const aura = immobile ? 0 : (s.etape >= 6 ? 0.4 : 0) + Math.min(0.7, Math.max(0, s.serie - 2) * 0.12) + (s.flash > 0 ? 0.7 : 0);
      const boite = dessinerRenard(ctx, corps, lx, ly, { pelage, tenue: tenueVue(m), soir, aura, fin: !estLourd() });
      if (cachee && !enLair) {
        // Coupé par le bord : on efface ce qui dépasse sous la ligne, puis ses deux pattes posées dessus.
        ctx.clearRect(boite.x - 2, sy, boite.w + 4, H - sy);
        if (cd.k > 0.6) pattesAuBord(ctx, lx, sy, pelage.c.D, pelage.c.B);
      }
      s.boite = boite;
      const fonce = !immobile && !cachee && ((galope && (s.feux.length >= 2 || s.etape >= 5)) || s.salto > 0 || s.vol?.fort || plonge);
      if (fonce && s.t - s.echoVu > 55) {
        s.echoVu = s.t;
        s.echos.push({ c: copie(boite), x: boite.x, y: boite.y, w: boite.w, h: boite.h, ne: s.t });
      }
      dessinerFeux(true);
      if (galope && Math.random() < 0.18) poussiere(1, s.dir);
      if (m === 'danse' && Math.random() < dt / 260) s.grains.push(grainDe('notes', lx, ly - 34));
      dessinerAlentour(dt);
      const haut = Math.min(boite.tete.y - 25 * corps.taille, boite.y + 6);
      if (m === 'dort') dessinerEmote(ctx, boite.tete.x + s.dir * 8, boite.tete.y - 20, 'zz', s.t, soir);
      else if (s.emote && s.t < s.emote.fin && !cachee)
        dessinerEmote(ctx, boite.tete.x + (s.dir === 1 ? 6 : -14), haut - 8, s.emote.e, s.t, soir, s.t - s.emote.debut, s.emote.fin - s.t);
      else if (s.emote && s.t >= s.emote.fin) s.emote = null;

      // Cache-t-il quelque chose ? Il va à la première place libre ; sinon, derrière le bord.
      if (s.t - s.geneVu > 280 && !s.porte && !s.vol && !s.bond) {
        s.geneVu = s.t;
        const avantGene = s.gene;
        s.gene = cacherait(s.x, solY);
        if (s.gene && !avantGene && s.t > s.geneDepuis) s.geneDepuis = s.t;
        if (s.gene && !s.enSeance && !immobile && !endormi && !appui) {
          const occupe = s.t < s.geneDepuis + 250 || s.saut > 0 || allure > 0;
          if (!occupe) {
            const place = placeLibre(rect, solY, s.x);
            if (place !== null && Math.abs(place - s.x) > 4) {
              s.cible = place;
              s.joie = Math.max(s.joie, 700);
              if (cd.k > 0.5) s.x = place;
              if (!cd.coucou) cd.but = 0;
              jouer();
              s.pause = 0;
            } else if (cd.k > 0.9 && !cd.coucou && cacherait(s.x, solY, true)) {
              // Caché, mais ses oreilles gênent encore : il se décale sous le bord.
              const coin = placeLibre(rect, solY, s.x, true);
              if (coin !== null) s.x = s.cible = coin;
              cd.but = coin === null ? 1.5 : 1;
            } else if (cd.k < 0.5) {
              const autre = perchoirs()
                .filter((el) => el !== sol)
                .map((el) => ({ el, x: placeLibre(el.getBoundingClientRect(), solDe(el, el.getBoundingClientRect()), s.x) }))
                .find((o) => o.x !== null);
              if (autre && Math.random() < 0.6) passerSur(autre.el, autre.x!, s.x, solY, 60);
              else {
                // Même ses oreilles évitent les mots ; sinon il n'en laisse voir que la pointe.
                const coin = placeLibre(rect, solY, s.x, true);
                if (coin !== null) s.x = s.cible = coin;
                cd.but = coin === null ? 1.5 : 1;
                cd.jusqua = s.t + 1200;
                cd.coucou = false;
                jouer();
              }
            }
          }
        }
        // En séance, on ne prend jamais le doigt à la place d'un bouton.
        if (s.enSeance && s.gene && !s.action && s.pause > 0) {
          s.pause = 0;
          s.cible = placeLibre(rect, solY, s.x) ?? xmin + Math.random() * (xmax - xmin);
        }
      }
      const efface = s.gene && !cachee && (s.enSeance || s.t - s.geneDepuis > 500 || endormi) && !s.porte && !s.vol && !s.bond;
      c.style.opacity = efface ? '0.45' : '1';

      // La zone qu'on peut toucher, et la bulle.
      hit.style.display = efface ? 'none' : 'block';
      const bas = cachee ? sy : boite.y + boite.h;
      hit.style.transform = `translate(${(boite.x + 3) * E}px, ${(boite.y + 4) * E}px)`;
      hit.style.width = `${Math.max(12, boite.w - 6) * E}px`;
      hit.style.height = `${Math.max(12, bas - boite.y - 4) * E}px`;
      poserBulle(boite.tete.x * E, Math.min(haut, boite.y));
      poserGestes(boite.x * E, (boite.x + boite.w) * E, bas * E);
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
    return () => {
      cancelAnimationFrame(id);
      removeEventListener('resize', taille);
      removeEventListener('keiko-compagnon', surSignal);
      finTouche();
      quitter();
      removeEventListener('keiko-familier-choix', surChoix);
      removeEventListener('pointermove', curseur);
      removeEventListener('pointerdown', ailleurs);
      removeEventListener('scroll', defile);
      document.removeEventListener('visibilitychange', visibilite);
      hit.removeEventListener('pointerdown', down);
      hit.removeEventListener('pointermove', move);
      hit.removeEventListener('pointerup', up);
      hit.removeEventListener('pointercancel', annule);
      clearTimeout(minuterieBulle);
      clearTimeout(finGestes);
    };
  }, [actif]);

  // Quand rien n'est fait mais qu'on revient sur l'accueil plus tard : il se rendort.
  useEffect(() => {
    if (ecran !== 'aujourdhui') setReplique(null);
  }, [ecran]);

  if (!actif) return null;
  return (
    <div class="familier" aria-hidden="true">
      <canvas ref={toile} class="familier-toile" />
      <div
        ref={touche}
        class="familier-touche"
        title="Touche-lui le nez, la tête, la queue ou le ventre, caresse-le, lance-le, ou garde le doigt appuyé pour l’habiller"
      />
      <div ref={gestes} class="familier-gestes">
        {technique && (
          <button
            tabIndex={-1}
            class="geste-technique"
            onClick={() => (gestes.current?.classList.remove('la'), demander.current(true))}
            title="Sa technique"
          >
            <span lang="ja">技</span>
          </button>
        )}
        <button tabIndex={-1} onClick={() => ouvrirPenderie()} title="L’habiller">
          <span lang="ja">着</span>
        </button>
        <button tabIndex={-1} onClick={() => aller({ nom: 'gacha' })} title="La machine à capsules">
          <i class="jeton" />
        </button>
      </div>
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

/** Du doigt à ses pattes, quand on le tient (en pixels du renard). */
const PENDU = 27;

/** Ses deux pattes posées sur le bord, quand il regarde par-dessus. */
function pattesAuBord(ctx: CanvasRenderingContext2D, x: number, y: number, sombre: string, clair: string) {
  for (const s of [-1, 1]) {
    const X = Math.round(x + s * 10) - 3;
    ctx.fillStyle = '#1a0e0c';
    ctx.fillRect(X - 1, y - 3, 8, 5);
    ctx.fillRect(X, y - 4, 6, 7);
    ctx.fillStyle = sombre;
    ctx.fillRect(X, y - 3, 6, 5);
    ctx.fillStyle = clair;
    ctx.fillRect(X + 1, y - 3, 4, 1);
    ctx.fillStyle = '#1a0e0c';
    ctx.fillRect(X + 2, y, 1, 2);
    ctx.fillRect(X + 4, y, 1, 2);
  }
}
