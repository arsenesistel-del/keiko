// 箱庭 Le monde lui-même : qui est où, ce qui est ouvert, allumé, ce qui tombe du ciel. On lui donne
// une phrase comprise, il rend ce qui se passe, geste après geste. L'écran ne fait que le jouer.

import { ADJECTIFS, LIEUX_FR, NOM, VERBE_MONDE, type Id, type Lieu } from './lexique';
import { bases, sansLecture } from '../katsuyo';
import type { Acte, Phrase, Souci } from './phrase';

export type Place = Lieu | { tenu: Id };

export interface Regle {
  cond: Acte;
  actes: Acte[];
}
export interface Monde {
  /** Où est chaque être et chaque chose. Absent : pas dans ce monde. */
  la: Partial<Record<Id, Place>>;
  porte: boolean;
  boite: boolean;
  lampe: boolean;
  pluie: boolean;
  neige: boolean;
  vent: boolean;
  nuit: boolean;
  fleurs: boolean;
  niji: boolean;
  tsuki: boolean;
  hoshi: boolean;
  /** Le feu d'artifice a été tiré. */
  hanabi: boolean;
  /** Qui tape sur le tambour, sans s'arrêter. */
  tambour: Id | null;
  /** 化ける : qui a pris l'apparence de qui. */
  forme: Partial<Record<Id, Id>>;
  /** Ceux qui ne sont pas là mais viendront si on les appelle. */
  loin: Id[];
  /** Ce qui retient quelqu'un dans cette histoire (voir FREINS). */
  freins: string[];
  dort: Id[];
  cache: Id[];
  /** Qui est sous le parapluie ouvert. */
  abri: Id | null;
  regles: Regle[];
}

export const MONDE_VIDE: Monde = {
  la: { kitsune: 'niwa' },
  porte: true,
  boite: true,
  lampe: false,
  pluie: false,
  neige: false,
  vent: false,
  nuit: false,
  fleurs: false,
  niji: false,
  tsuki: false,
  hoshi: false,
  hanabi: false,
  tambour: null,
  forme: {},
  loin: [],
  freins: [],
  dort: [],
  cache: [],
  abri: null,
  regles: [],
};

export type Geste =
  | 'danse'
  | 'chante'
  | 'rit'
  | 'attend'
  | 'joue'
  | 'assis'
  | 'dort'
  | 'reveille'
  | 'appelle'
  | 'cache'
  | 'envole'
  | 'non'
  | 'boit'
  | 'lit'
  | 'tape'
  | 'regarde'
  | 'pleure';
export type Allure = 'marche' | 'court' | 'nage' | 'vole' | 'grimpe';
export type Meteo = 'pluie' | 'neige' | 'vent' | 'nuit' | 'fleurs' | 'niji' | 'tsuki' | 'hoshi';

/** Ce que l'écran joue. */
export type Ev =
  | { t: 'va'; qui: Id; vers: Lieu; allure: Allure }
  | { t: 'prend'; qui: Id; quoi: Id }
  | { t: 'mange'; qui: Id; quoi: Id }
  | { t: 'donne'; qui: Id; quoi: Id; a: Id }
  | { t: 'pose'; qui: Id; quoi: Id; ou: Lieu }
  | { t: 'lance'; qui: Id; quoi: Id; ou: Lieu }
  | { t: 'geste'; qui: Id; g: Geste; sur?: Id }
  | { t: 'abri'; qui: Id }
  | { t: 'ciel'; quoi: Meteo; oui: boolean }
  | { t: 'porte'; oui: boolean; qui?: Id }
  | { t: 'boite'; oui: boolean; qui?: Id }
  | { t: 'lampe'; oui: boolean; qui?: Id }
  /** Il essaie : il y arrive, ou pas. `dit` est ce qu'il en dit lui-même. */
  | {
      t: 'essai';
      qui: Id;
      v: string;
      ok: boolean;
      dit: string;
      vers?: Lieu;
      sur?: Id;
    }
  | { t: 'cree'; qui: Id; quoi: Id }
  | { t: 'cesse'; qui: Id }
  | { t: 'forme'; qui: Id; en: Id | null }
  | { t: 'arrive'; qui: Id }
  | { t: 'feux'; qui?: Id }
  | { t: 'foudre' }
  /** Une règle s'écrit dans l'air, puis on la met à l'épreuve. */
  | { t: 'regle' }
  | { t: 'epreuve' };

export interface Suite {
  monde: Monde;
  evs: Ev[];
  souci?: Souci;
}

const lieuDe = (m: Monde, id: Id): Lieu | null => {
  let p = m.la[id];
  for (let i = 0; i < 6 && p && typeof p === 'object'; i++) p = m.la[p.tenu];
  return typeof p === 'string' ? p : null;
};
export { lieuDe };
const tenant = (m: Monde, id: Id): Id | null => {
  const p = m.la[id];
  return typeof p === 'object' ? p.tenu : null;
};
const lui = (id: Id) => NOM.get(id)!.fr;
const maj = (s: string) => s.replace(/^./, (c) => c.toUpperCase());

/** Un empêchement. `peut` : c'est une affaire de capacité, le potentiel le dit. */
class Arret extends Error {
  constructor(
    readonly souci: Souci,
    readonly peut = false,
    readonly essai?: { qui: Id; vers?: Lieu; sur?: Id },
  ) {
    super(souci.fr);
  }
}
const arreter = (ja: string, fr: string): never => {
  throw new Arret({ type: 'absurde', ja, fr: maj(fr) });
};
/** Il voudrait bien, mais il ne peut pas : il le dit lui-même, au potentiel. */
const empecher = (qui: Id, ja: string, fr: string, plus: { vers?: Lieu; sur?: Id } = {}): never => {
  throw new Arret({ type: 'absurde', ja, fr: maj(fr) }, true, { qui, ...plus });
};

/** L'oiseau vole, les autres marchent ; dans l'eau, tout le monde nage. */
const allure = (qui: Id, vers: Lieu): Allure =>
  vers === 'ike' ? 'nage' : qui === 'tori' ? 'vole' : vers === 'ki-haut' || vers === 'toit' ? 'grimpe' : 'marche';

/** Qui sait faire quoi. Le renard, lui, sait presque tout faire. */
const NE_PEUT_PAS: Partial<Record<Id, string[]>> = {
  kitsune: ['tobu'],
  neko: ['oyogu', 'tobu', 'bakeru'],
  inu: ['noboru', 'tobu', 'bakeru'],
  tanuki: ['tobu'],
  tori: ['oyogu', 'bakeru'],
  usagi: ['oyogu', 'noboru', 'tobu', 'bakeru'],
  kame: ['hashiru', 'noboru', 'tobu', 'bakeru'],
  sakana: ['aruku', 'hashiru', 'tobu'],
};
const NON: Record<string, [string, string]> = {
  tobu: ['飛べない！', 'n’a pas d’ailes : il essaie, et il retombe'],
  oyogu: ['泳げない！', 'ne sait pas nager'],
  noboru: ['登れない！', 'ne sait pas grimper'],
  hashiru: ['速く走れない！', 'ne sait pas courir'],
  aruku: ['歩けない！', 'ne peut pas marcher'],
  bakeru: ['化けられない！', 'ne sait pas se transformer : ça, c’est l’affaire du tanuki et du renard'],
};
export const saitFaire = (qui: Id, v: string) => !NE_PEUT_PAS[qui]?.includes(v);
const HAUTS: Lieu[] = ['ki-haut', 'toit'];

/** Dans les histoires, ce qui retient quelqu'un tant que rien n'a changé. */
export const FREINS: Record<
  string,
  {
    qui: Id;
    quand: (m: Monde, de: Lieu | null, vers: Lieu) => boolean;
    ja: string;
    fr: string;
  }
> = {
  'neko-inu': {
    qui: 'neko',
    quand: (m, de) => de === 'ki-haut' && lieuDe(m, 'inu') === 'ki',
    ja: '犬がいるから、降りられない！',
    fr: 'le chat n’ose pas descendre tant que le chien est au pied de l’arbre',
  },
  'neko-pluie': {
    qui: 'neko',
    quand: (m, _, vers) => vers === 'hashi' && m.pluie && m.abri !== 'neko',
    ja: '雨だから、渡れない！',
    fr: 'le chat ne veut pas se mouiller : il lui faut de quoi s’abriter, ou un ciel plus clair',
  },
  'usagi-kaminari': {
    qui: 'usagi',
    quand: (m, de) => de === 'ie' && m.pluie,
    ja: '怖くて、出られない！',
    fr: 'le lapin n’ose pas sortir tant que l’orage est là',
  },
};

class Jeu {
  evs: Ev[] = [];
  private profondeur = 0;
  private tirees = new Set<Regle>();
  constructor(readonly m: Monde) {}

  present(id: Id) {
    if (!lieuDe(this.m, id)) {
      if (this.m.loin.includes(id)) {
        this.m.loin = this.m.loin.filter((x) => x !== id);
        this.m.la[id] = 'torii';
        this.evs.push({ t: 'arrive', qui: id });
        return;
      }
      const x = NOM.get(id)!;
      arreter(`${x.ja}が${x.genre === 'etre' ? 'いない' : 'ない'}！`, `${x.fr} n’est pas là. Regarde ce qu’il y a dans le jardin.`);
    }
  }
  eveille(id: Id) {
    if (this.m.dort.includes(id)) arreter('ぐうぐう……', `${lui(id)} dort. Il faut d’abord le réveiller.`);
  }
  va(qui: Id, vers: Lieu, a?: Allure) {
    const de = lieuDe(this.m, qui);
    if (de === vers) return;
    const vivant = NOM.get(qui)?.genre === 'etre' || qui === 'sakana';
    const bute = (ja: string, fr: string) => empecher(qui, ja, fr, { vers });
    if ((de === 'ie' || vers === 'ie') && !this.m.porte)
      bute(
        `ドアが閉まってて、${vers === 'ie' ? '入れない' : '出られない'}！`,
        `la porte est fermée : on ne peut pas ${vers === 'ie' ? 'entrer' : 'sortir'}. Il faut d’abord l’ouvrir.`,
      );
    if ((de === 'hako' || vers === 'hako') && !this.m.boite)
      bute(`箱が閉まってて、${vers === 'hako' ? '入れない' : '出られない'}！`, 'la boîte est fermée. Il faut d’abord l’ouvrir.');
    if (vivant) {
      if (vers === 'ike') this.sait(qui, 'oyogu', vers);
      if (HAUTS.includes(vers) && a !== 'vole' && qui !== 'tori') this.sait(qui, 'noboru', vers);
      if (a === 'court') this.sait(qui, 'hashiru', vers);
      for (const f of this.m.freins) if (FREINS[f].qui === qui && FREINS[f].quand(this.m, de, vers)) bute(FREINS[f].ja, `${FREINS[f].fr}.`);
    }
    this.cesser(qui);
    this.m.la[qui] = vers;
    this.m.cache = this.m.cache.filter((x) => x !== qui);
    this.evs.push({ t: 'va', qui, vers, allure: a ?? allure(qui, vers) });
  }
  sait(qui: Id, v: string, vers?: Lieu) {
    if (saitFaire(qui, v)) return;
    const [ja, fr] = NON[v];
    empecher(qui, ja, `${lui(qui)} ${fr}.`, { ...(vers ? { vers } : {}) });
  }
  /** Il fait autre chose : le tambour se tait. */
  cesser(qui: Id) {
    if (this.m.tambour !== qui) return;
    this.m.tambour = null;
    this.evs.push({ t: 'cesse', qui });
  }
  rejoint(qui: Id, quoi: Id) {
    const l = lieuDe(this.m, quoi)!;
    this.va(qui, l);
  }
  prend(qui: Id, quoi: Id) {
    if (tenant(this.m, quoi) === qui) return;
    this.rejoint(qui, quoi);
    this.m.la[quoi] = { tenu: qui };
    if (quoi === 'kasa') this.m.abri = null;
    this.evs.push({ t: 'prend', qui, quoi });
  }
  geste(qui: Id, g: Geste, sur?: Id) {
    this.evs.push({ t: 'geste', qui, g, ...(sur ? { sur } : {}) });
  }
  /** Ce qu'il est en train de faire. */
  acte: Acte | null = null;
  ciel(quoi: Meteo, oui: boolean) {
    if (this.m[quoi] === oui) return;
    // Il pleut ou il neige, jamais les deux.
    if (oui && quoi === 'pluie') this.ciel('neige', false);
    if (oui && quoi === 'neige') this.ciel('pluie', false);
    this.m[quoi] = oui;
    // Le matin éteint la lune et les étoiles ; la nuit efface l'arc-en-ciel.
    if (quoi === 'nuit') Object.assign(this.m, oui ? { niji: false } : { tsuki: false, hoshi: false });
    this.evs.push({ t: 'ciel', quoi, oui });
  }
  ouvrir(quoi: Id | undefined, oui: boolean, qui?: Id) {
    const cle = quoi === 'hakofuta' ? 'boite' : 'porte';
    if (this.m[cle] === oui)
      arreter(oui ? 'もう開いてるよ' : 'もう閉まってるよ', `${cle === 'boite' ? 'la boîte' : 'la porte'} est déjà ${oui ? 'ouverte' : 'fermée'}.`);
    this.m[cle] = oui;
    this.evs.push({ t: cle, oui, ...(qui ? { qui } : {}) } as Ev);
  }

  /**
   * 泳げる, 入れない : on ne discute pas, on essaie. Il y arrive ou non, et le monde compare avec
   * ce qui vient d'être dit.
   */
  private essayer(a: Acte) {
    const qui = a.qui ?? 'kitsune';
    const { pot: _, neg, ...acte } = a;
    const seul = new Jeu(copie(this.m));
    let arret: Arret | null = null;
    try {
      seul.faire(acte);
    } catch (e) {
      if (!(e instanceof Arret)) throw e;
      arret = e;
    }
    if (arret && !arret.peut) throw arret;
    const v = VERBE_MONDE.get(a.v)!;
    const vers = arret?.essai?.vers ?? acte.ou;
    const essai = (ok: boolean, dit: string): Ev => ({
      t: 'essai',
      qui,
      v: a.v,
      ok,
      dit,
      ...(!ok && vers ? { vers } : {}),
      ...(a.quoi ? { sur: a.quoi } : {}),
    });
    if (arret) {
      this.evs.push(essai(false, arret.souci.ja));
      if (!neg) throw new Arret({ ...arret.souci, fr: `Il a essayé, et non : ${arret.souci.fr.replace(/^./, (c) => c.toLowerCase())}` });
      return;
    }
    if (neg) {
      const oui = pouvoir(v.id);
      throw new Arret({ type: 'absurde', ja: `え？${oui}よ！`, fr: `Si, ${lui(qui)} peut très bien. Rien ne l’en empêche ici.` });
    }
    Object.assign(this.m, seul.m);
    this.evs.push(...seul.evs, essai(true, `${pouvoir(v.id)}！`));
  }

  /** Une action, geste après geste ; puis les règles qu'elle réveille. */
  faire(a: Acte) {
    const { m } = this;
    this.acte = a;
    const qui = a.qui ?? 'kitsune';
    if (a.pot) {
      this.present(qui);
      this.essayer(a);
      return this.reveiller(a);
    }
    const vivant = NOM.get(qui)!.genre !== 'nature';
    if (vivant) this.present(qui);
    if (a.quoi && NOM.get(a.quoi)!.genre !== 'nature' && a.v !== 'tsukuru') this.present(a.quoi);
    if (a.a && a.v !== 'bakeru') this.present(a.a);
    if (a.neg) {
      if (vivant) this.geste(qui, 'non');
      return this.reveiller(a);
    }
    if (vivant && a.v !== 'okiru' && a.v !== 'neru') this.eveille(qui);
    const quoi = a.quoi!;
    const ici = lieuDe(m, qui) ?? 'niwa';
    const dehors: Lieu = ici === 'ie' ? 'ie-devant' : 'niwa';
    if (vivant && a.v !== 'tataku') this.cesser(qui);
    switch (a.v) {
      case 'kuru':
      case 'aruku':
        if (a.v === 'aruku') this.sait(qui, 'aruku');
        this.va(qui, a.ou ?? (ici === 'niwa' ? 'ike-bord' : 'niwa'));
        if (a.v === 'kuru' && !a.ou && ici === 'niwa') this.va(qui, 'niwa');
        break;
      case 'iku':
      case 'hairu':
      case 'noru':
      case 'noboru':
      case 'kaeru':
        this.va(qui, a.ou!);
        break;
      case 'iru':
      case 'aru':
        if (a.ou) {
          if (vivant && a.v === 'iru') this.va(qui, a.ou);
          else m.la[qui] = a.ou;
        }
        break;
      case 'deru':
        if (!vivant) {
          // La lune et les étoiles ne se montrent que la nuit, l'arc-en-ciel que le jour.
          this.ciel('nuit', qui !== 'niji');
          if (qui !== 'niji') this.ciel('pluie', false);
          this.ciel(qui as 'niji' | 'tsuki' | 'hoshi', true);
          break;
        }
        this.va(qui, a.ou ?? dehors);
        break;
      case 'wataru':
        // De l'autre côté : l'arbre est sur la rive d'en face.
        this.va(qui, 'hashi');
        this.va(qui, ici === 'ki' || ici === 'ki-haut' ? 'niwa' : 'ki');
        break;
      case 'hashiru':
        this.va(qui, a.ou ?? (ici === 'niwa' ? 'ike-bord' : 'niwa'), 'court');
        break;
      case 'tobu':
        this.sait(qui, 'tobu', a.ou);
        if (qui === 'tori') this.va(qui, a.ou && a.ou !== ici ? a.ou : ici === 'ki-haut' ? 'toit' : 'ki-haut', 'vole');
        else this.geste(qui, 'envole');
        break;
      case 'oyogu':
        this.sait(qui, 'oyogu', 'ike');
        this.va(qui, 'ike');
        this.geste(qui, 'joue');
        break;
      case 'suwaru':
        if (a.ou) this.va(qui, a.ou);
        this.geste(qui, 'assis');
        break;
      case 'kakureru':
        this.va(qui, a.ou ?? 'hako');
        m.cache.push(qui);
        this.geste(qui, 'cache');
        break;
      case 'neru':
        if (m.dort.includes(qui)) break;
        if (m.tambour && m.tambour !== qui)
          empecher(qui, '太鼓がうるさくて、寝られない！', `${lui(m.tambour)} tape sur le tambour : impossible de dormir avec ce bruit.`);
        if (a.ou) this.va(qui, a.ou);
        m.dort.push(qui);
        this.geste(qui, 'dort');
        break;
      case 'okiru':
        m.dort = m.dort.filter((x) => x !== qui);
        this.geste(qui, 'reveille');
        break;
      case 'okosu':
        this.rejoint(qui, quoi);
        m.dort = m.dort.filter((x) => x !== quoi);
        this.geste(quoi, 'reveille', qui);
        break;
      case 'odoru':
      case 'utau':
      case 'warau':
      case 'matsu':
      case 'asobu':
        if (a.ou) this.va(qui, a.ou);
        this.geste(
          qui,
          (
            {
              odoru: 'danse',
              utau: 'chante',
              warau: 'rit',
              matsu: 'attend',
              asobu: 'joue',
            } as const
          )[a.v],
        );
        break;
      case 'oriru':
        if (!HAUTS.includes(ici) && !['iwa', 'hako-haut', 'hashi'].includes(ici)) arreter('え？', `${lui(qui)} n’est perché nulle part.`);
        this.va(qui, a.ou ?? (ici === 'ki-haut' ? 'ki' : ici === 'toit' ? 'ie-devant' : ici === 'hashi' ? 'ike-bord' : 'niwa'));
        break;
      case 'modoru':
        if (m.forme[qui] && !a.ou) {
          delete m.forme[qui];
          this.evs.push({ t: 'forme', qui, en: null });
        } else this.va(qui, a.ou ?? (ici === 'niwa' ? 'ie-devant' : 'niwa'));
        break;
      case 'bakeru':
        this.sait(qui, 'bakeru');
        m.forme[qui] = a.a!;
        this.evs.push({ t: 'forme', qui, en: a.a! });
        break;
      case 'nomu':
      case 'yomu':
        this.prend(qui, quoi);
        if (a.ou) this.va(qui, a.ou);
        if (a.v === 'yomu' && m.nuit && !m.lampe)
          empecher(qui, '暗くて、読めない！', 'il fait trop sombre pour lire. Il manque de la lumière.', { sur: quoi });
        this.geste(qui, a.v === 'nomu' ? 'boit' : 'lit', quoi);
        break;
      case 'tataku':
        this.rejoint(qui, quoi);
        if (tenant(m, quoi)) m.la[quoi] = lieuDe(m, quoi)!;
        m.tambour = qui;
        this.geste(qui, 'tape', quoi);
        break;
      case 'tsukuru':
        if (lieuDe(m, quoi)) arreter('もうあるよ', `${lui(quoi)} est déjà là.`);
        if (quoi === 'yukidaruma') {
          if (!m.neige) empecher(qui, '雪がなくて、作れない！', 'sans neige, pas de bonhomme de neige.');
          if (ici !== 'niwa') this.va(qui, 'niwa');
        }
        if (a.ou) this.va(qui, a.ou);
        m.la[quoi] = quoi === 'yukidaruma' ? 'niwa' : { tenu: qui };
        this.evs.push({ t: 'cree', qui, quoi });
        break;
      case 'miru': {
        const ciel = NOM.get(quoi)!.genre === 'nature';
        const l = ciel ? null : lieuDe(m, quoi);
        const nuitee = quoi === 'tsuki' || quoi === 'hoshi' || quoi === 'hanabi';
        if (nuitee && !m.nuit) empecher(qui, `明るくて、${NOM.get(quoi)!.ja}が見えない！`, 'il fait encore jour : on n’y voit rien là-haut.');
        if ((quoi === 'tsuki' || quoi === 'hoshi') && !m[quoi]) this.ciel(quoi, true);
        if (quoi === 'niji' && !m.niji) empecher(qui, '虹が見えない！', 'il n’y a pas d’arc-en-ciel pour l’instant.');
        if (m.cache.includes(quoi) || (l === 'hako' && !m.boite) || (l === 'ie' && !m.porte && ici !== 'ie'))
          empecher(qui, `${NOM.get(quoi)!.ja}が見えない！`, `${lui(quoi)} n’est pas visible d’ici.`);
        this.geste(qui, 'regarde', quoi);
        break;
      }
      case 'naku':
        if (a.ou) this.va(qui, a.ou);
        this.geste(qui, 'pleure');
        break;
      case 'agaru':
      case 'uchiageru':
        this.ciel('nuit', true);
        this.ciel('pluie', false);
        m.hanabi = true;
        this.evs.push({ t: 'feux', ...(a.v === 'uchiageru' ? { qui } : {}) });
        break;
      case 'yobu':
        this.geste(qui, 'appelle', quoi);
        this.eveille(quoi);
        this.va(quoi, ici);
        break;
      case 'taberu':
        this.prend(qui, quoi);
        if (a.ou) this.va(qui, a.ou);
        delete m.la[quoi];
        this.evs.push({ t: 'mange', qui, quoi });
        break;
      case 'toru':
      case 'motsu':
        this.prend(qui, quoi);
        break;
      case 'mottekuru':
        this.prend(qui, quoi);
        this.va(qui, a.ou ?? 'niwa');
        if (a.a) this.donne(qui, quoi, a.a);
        break;
      case 'motteiku':
        this.prend(qui, quoi);
        if (a.a) this.donne(qui, quoi, a.a);
        else this.va(qui, a.ou ?? 'ie');
        break;
      case 'ageru':
      case 'watasu':
        this.donne(qui, quoi, a.a!);
        break;
      case 'oku':
      case 'ireru':
        this.prend(qui, quoi);
        if (a.ou === 'hako' && !m.boite) arreter('箱が閉まってる！', 'la boîte est fermée. Il faut d’abord l’ouvrir.');
        // On s'approche : on ne saute pas soi-même dans la boîte.
        this.va(qui, a.ou === 'hako' || a.ou === 'hako-haut' ? 'niwa' : a.ou === 'ike' ? 'ike-bord' : a.ou!);
        m.la[quoi] = a.ou!;
        this.evs.push({ t: 'pose', qui, quoi, ou: a.ou! });
        break;
      case 'nageru': {
        this.prend(qui, quoi);
        const ou = a.ou ?? (a.a ? lieuDe(m, a.a)! : 'ike-bord');
        m.la[quoi] = a.a ? { tenu: a.a } : ou;
        this.evs.push({ t: 'lance', qui, quoi, ou });
        break;
      }
      case 'dasu': {
        const de = lieuDe(m, quoi);
        if (de === 'hako' && !m.boite) arreter('箱が閉まってる！', 'la boîte est fermée. Il faut d’abord l’ouvrir.');
        const ou = a.ou ?? (de === 'ie' ? 'ie-devant' : 'niwa');
        this.prend(qui, quoi);
        this.va(qui, ou);
        m.la[quoi] = ou;
        this.evs.push({ t: 'pose', qui, quoi, ou });
        break;
      }
      case 'sasu':
        this.prend(qui, 'kasa');
        m.abri = qui;
        this.evs.push({ t: 'abri', qui });
        break;
      case 'akeru':
      case 'shimeru':
        if (quoi === 'doa' && ici !== 'ie') this.va(qui, 'ie-devant');
        else if (quoi === 'hakofuta') this.va(qui, 'niwa');
        this.ouvrir(quoi, a.v === 'akeru', qui);
        break;
      case 'aku':
      case 'shimaru':
        this.ouvrir(qui, a.v === 'aku');
        break;
      case 'tsukeru':
      case 'kesu':
      case 'tsuku':
      case 'kieru': {
        if (qui === 'niji') {
          this.ciel('niji', false);
          break;
        }
        const oui = a.v === 'tsukeru' || a.v === 'tsuku';
        if (m.lampe === oui) arreter(oui ? 'もうついてるよ' : 'もう消えてるよ', `la lumière est déjà ${oui ? 'allumée' : 'éteinte'}.`);
        const seul = a.v === 'tsuku' || a.v === 'kieru';
        if (!seul && ici !== 'ie') this.va(qui, 'ie-devant');
        m.lampe = oui;
        this.evs.push({ t: 'lampe', oui, ...(seul ? {} : { qui }) });
        break;
      }
      case 'furu':
        this.ciel(qui === 'yuki' ? 'neige' : 'pluie', true);
        break;
      case 'yamu':
        this.ciel(qui === 'yuki' ? 'neige' : qui === 'kaze' ? 'vent' : 'pluie', false);
        break;
      case 'fuku':
        this.ciel('vent', true);
        break;
      case 'saku':
        this.ciel('fleurs', true);
        break;
      case 'naru':
        if (qui === 'kaminari') {
          this.evs.push({ t: 'foudre' });
          break;
        }
        this.ciel('nuit', qui === 'yoru');
        break;
    }
    this.reveiller(a);
  }
  private donne(qui: Id, quoi: Id, a: Id) {
    this.prend(qui, quoi);
    this.rejoint(qui, a);
    this.m.la[quoi] = { tenu: a };
    this.evs.push({ t: 'donne', qui, quoi, a });
  }

  /** Les règles posées avant : 雨が降れば… se déclenche quand la pluie tombe. */
  private reveiller(a: Acte) {
    if (this.profondeur > 5) return;
    for (const r of this.m.regles) {
      if (this.tirees.has(r) || !faits(a).some((f) => couvre(r.cond, f))) continue;
      this.tirees.add(r);
      this.profondeur++;
      for (const x of r.actes) this.faire(x);
      this.profondeur--;
    }
  }
}

/** 開ける fait aussi que la porte s'ouvre : un geste peut en réaliser un autre. */
function faits(a: Acte): Acte[] {
  const seul: Record<string, string> = { akeru: 'aku', shimeru: 'shimaru', tsukeru: 'tsuku', kesu: 'kieru', okosu: 'okiru' };
  const r = [a];
  if (seul[a.v] && a.quoi) r.push({ v: seul[a.v], qui: a.quoi });
  if (a.v === 'hairu' || a.v === 'iku' || a.v === 'kaeru' || a.v === 'kuru')
    for (const v of ['hairu', 'iku', 'kuru', 'kaeru']) if (v !== a.v) r.push({ ...a, v });
  return r;
}
const couvre = (cond: Acte, fait: Acte) =>
  cond.v === fait.v &&
  !!cond.neg === !!fait.neg &&
  (['qui', 'quoi', 'a', 'ou'] as const).every((k) => cond[k] === undefined || fait[k] === undefined || cond[k] === fait[k]);

/** Une leçon commencée avant une mise à jour peut porter un monde d'avant : il se complète. */
const copie = (m: Monde): Monde => structuredClone({ ...MONDE_VIDE, ...m });

/** Pour que la règle se voie : un monde où la condition n'est pas encore remplie. */
function avant(m: Monde, c: Acte) {
  if (c.neg) return;
  if (c.v === 'furu') m[c.qui === 'yuki' ? 'neige' : 'pluie'] = false;
  if (c.v === 'yamu') m[c.qui === 'yuki' ? 'neige' : c.qui === 'kaze' ? 'vent' : 'pluie'] = true;
  if (c.v === 'fuku') m.vent = false;
  if (c.v === 'saku') m.fleurs = false;
  if (c.v === 'naru') m.nuit = c.qui === 'asa';
  if (c.v === 'aku' || c.v === 'akeru') m[(c.quoi ?? c.qui) === 'hakofuta' ? 'boite' : 'porte'] = false;
  if (c.v === 'shimaru' || c.v === 'shimeru') m[(c.quoi ?? c.qui) === 'hakofuta' ? 'boite' : 'porte'] = true;
  if (c.v === 'tsuku' || c.v === 'tsukeru') m.lampe = false;
  if (c.v === 'kieru' || c.v === 'kesu') m.lampe = true;
}

/** Le monde fait ce que dit la phrase. Le monde de départ n'est jamais modifié. */
export function jouer(depart: Monde, p: Phrase): Suite {
  const m = copie(depart);
  const j = new Jeu(m);
  try {
    if (p.genre === 'hazu') return { monde: m, evs: [] };
    if (p.genre === 'interdit') {
      for (const a of p.actes) {
        j.present(a.qui!);
        if (a.v === 'tataku' && m.tambour === a.qui) {
          j.cesser(a.qui!);
          continue;
        }
        j.geste(a.qui!, 'non');
      }
      return { monde: m, evs: j.evs };
    }
    if (p.genre === 'regle') {
      m.regles.push({ cond: p.cond!, actes: p.actes });
      avant(m, p.cond!);
      j.evs.push({ t: 'regle' }, { t: 'epreuve' });
      j.faire(p.cond!);
      return { monde: m, evs: j.evs };
    }
    for (const a of p.actes) j.faire(a);
    return { monde: m, evs: j.evs };
  } catch (e) {
    if (!(e instanceof Arret)) throw e;
    // Même sans potentiel, 猫、降りて : il essaie, et on le voit ne pas y arriver.
    if (e.peut && e.essai && j.acte && !j.evs.some((x) => x.t === 'essai'))
      j.evs.push({ t: 'essai', v: j.acte.v, ok: false, dit: e.souci.ja, ...e.essai });
    return { monde: m, evs: j.evs, souci: e.souci };
  }
}

/** 泳ぐ → 泳げる, tel que le monde le dit. */
function pouvoir(id: string): string {
  const v = VERBE_MONDE.get(id)!;
  if (id === 'miru') return '見える';
  return id === 'mottekuru' ? '持ってこられる' : sansLecture(bases(v).pot[0]);
}

/** Ce qui compte dans ce qui vient de se passer : l'état final et les gestes, pas les trajets. */
export function empreinte(s: Suite, p: Phrase): string {
  const { regles, ...etat } = s.monde;
  const la = Object.entries(etat.la).sort(([a], [b]) => (a < b ? -1 : 1));
  const gestes = s.evs
    .filter((e) => !['va', 'prend', 'pose', 'cesse', 'arrive'].includes(e.t))
    .map((e) => JSON.stringify(e.t === 'feux' ? { t: 'feux' } : e));
  const cond = p.cond
    ? faits(p.cond)
        .map((f) => JSON.stringify([f.v, f.qui, f.quoi, f.a, f.ou, !!f.neg]))
        .sort()
    : [];
  const non = p.genre === 'interdit' ? p.actes.map((a) => [a.v, a.qui, a.quoi]) : [];
  void regles;
  return JSON.stringify([
    la,
    {
      ...etat,
      la: 0,
      dort: [...etat.dort].sort(),
      cache: [...etat.cache].sort(),
    },
    gestes,
    cond,
    non,
  ]);
}

// ——— Redire en français ce qui a été compris ———

const INFINITIF: Record<string, string> = {
  vient: 'venir',
  va: 'aller',
  entre: 'entrer',
  sort: 'sortir',
  rentre: 'rentrer',
  monte: 'monter',
  grimpe: 'grimper',
  traverse: 'traverser',
  's’assoit': 's’asseoir',
  cache: 'cacher',
  marche: 'marcher',
  court: 'courir',
  's’envole': 'voler',
  nage: 'nager',
  dort: 'dormir',
  réveille: 'réveiller',
  danse: 'danser',
  chante: 'chanter',
  rit: 'rire',
  attend: 'attendre',
  joue: 'jouer',
  mange: 'manger',
  prend: 'prendre',
  apporte: 'apporter',
  emporte: 'emporter',
  donne: 'donner',
  pose: 'poser',
  lance: 'lancer',
  ouvre: 'ouvrir',
  met: 'mettre',
  appelle: 'appeler',
  ferme: 'fermer',
  allume: 'allumer',
  éteint: 'éteindre',
  boit: 'boire',
  lit: 'lire',
  tape: 'taper',
  fabrique: 'fabriquer',
  prépare: 'préparer',
  regarde: 'regarder',
  descend: 'descendre',
  revient: 'revenir',
  change: 'changer',
  pleure: 'pleurer',
};

/** « se cache dans la boîte » → « se cacher dans la boîte ». */
export const infinitif = (il: string) => il.replace(/^(se )?(\S+)/, (tout, se = '', mot) => (INFINITIF[mot] ? se + INFINITIF[mot] : tout));

export function decrire(a: Acte): string {
  const v = VERBE_MONDE.get(a.v)!;
  const s = a.qui ? NOM.get(a.qui)! : { fr: 'il' };
  const ou = a.ou ? LIEUX_FR[a.ou] : '';
  const nature = a.qui === 'yoru' ? 'la nuit tombe' : a.qui === 'asa' ? 'le matin arrive' : null;
  if (nature) return nature;
  const il = (a.v === 'tsukuru' && a.quoi === 'ocha' ? 'prépare {o}' : v.il)
    .replace('{o}', a.quoi ? lui(a.quoi) : '')
    .replace('{a}', a.a && a.v === 'bakeru' ? `en ${lui(a.a).replace(/^(le |la |les |l’)/, '')}` : a.a ? `à ${lui(a.a)}`.replace('à le ', 'au ') : '')
    .replace('{l}', ou)
    .trim();
  const dit = v.il.includes('{l}') || !ou || ['kaeru', 'wataru', 'oyogu'].includes(a.v) ? il : `${il} ${ou}`;
  if (a.pot) {
    return a.v === 'miru' && !a.neg
      ? `${s.fr} peut voir ${lui(a.quoi!)}`
      : `${s.fr} ${a.neg ? 'ne peut pas' : 'peut'} ${a.v === 'miru' ? `voir ${lui(a.quoi!)}` : infinitif(dit)}`;
  }
  if (a.v === 'agaru' && !a.neg) return 'le feu d’artifice éclate dans le ciel';
  if (a.qui === 'kaminari' && !a.neg) return 'le tonnerre gronde';
  if (!a.neg) return `${s.fr} ${dit}`;
  const [mot, ...suite] = dit.split(' ');
  // « se cache » → « ne se cache pas »
  const pronom = /^(se|s’.*)$/.test(mot);
  return /^s’/.test(mot)
    ? `${s.fr} ne ${dit} pas`
    : pronom
      ? `${s.fr} ne ${mot} ${suite[0]} pas ${suite.slice(1).join(' ')}`.trim()
      : `${s.fr} ne ${mot} pas ${suite.join(' ')}`.trim().replace(/ne ([aeiouéh])/, 'n’$1');
}

/** « Tu as dit : le poisson mange le chat. » */
export function redire(p: Phrase): string {
  const actes = p.actes
    .map((a, i) => {
      const s = decrire(a);
      const avant = p.actes[i - 1];
      // Le même qui enchaîne : « prend le poisson, puis le donne » se redit avec « il ».
      return avant && avant.qui === a.qui && a.qui ? s.replace(NOM.get(a.qui)!.fr, a.qui === 'ame' || a.qui === 'yuki' ? 'elle' : 'il') : s;
    })
    .join(', puis ');
  if (p.genre === 'regle') return `si ${decrire(p.cond!)}, ${actes}`.replace(/^si il/, 's’il');
  if (p.genre === 'interdit') return `tu empêches ça : ${actes}`;
  if (p.genre === 'hazu') {
    const h = p.hazu!;
    if ('nom' in h) return `ça doit être ${lui(h.nom)}`;
    if ('acte' in h) return `normalement, ${decrire(h.acte)}`;
    return `ça doit être ${ADJECTIFS.find((x) => x.id === h.adj)!.fr}`;
  }
  return actes;
}
