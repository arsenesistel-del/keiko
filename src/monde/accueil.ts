// Le renard qui attend de l'autre côté du portail : assis dans la rue, il se lève d'un bond quand on arrive.

import { Corps } from '../familier/corps';
import { dessinerRenard } from '../familier/dessin';
import { formeVue } from '../familier/formes';
import { choix, pelageDe, tenueDe } from '../familier/garde-robe';
import { ombreSol } from './ancien';
import { GRAND, Promeneur, type Scene } from './promeneur';
import type { Vie } from './vie';

export class Accueil {
  private corps = new Corps();
  private pro: Promeneur;
  private forme: number;
  constructor(
    private vie: Vie,
    reelle: number,
  ) {
    this.forme = formeVue(reelle);
    this.pro = new Promeneur(vie, undefined, [0.5, 1]);
    Object.assign(this.pro, { X: 12, f: 1 / 1.34, dir: -1 });
    this.pro.jouer('attend', this.attendre());
    this.corps.taille = this.pro.f * vie.m.k.u * GRAND;
  }
  private *attendre(): Scene {
    yield { m: 'assis', ms: 60_000, dir: -1 };
  }
  /** On est là : deux bonds de joie, et il salue. */
  feter() {
    const p = this.pro;
    const { vie } = this;
    p.jouer(
      'accueille',
      (function* (): Scene {
        yield { saute: [2, p.f, 0], arc: 34, ms: 330, f: () => vie.etincelles(p.X, p.f, 60, ['#ffe2a0', '#ffb7c5', '#ffffff'], 14) };
        yield { saute: [-6, p.f, 0], arc: 20, ms: 260 };
        yield { m: 'joue', ms: 4000, yeux: 'heureux' };
      })(),
    );
  }
  vivre(dt: number) {
    const p = this.pro;
    p.avancer(dt);
    const e = p.f * this.vie.m.k.u;
    this.corps.avancer(
      dt,
      { mouvement: p.mouvement, allure: { foulee: p.foulee, elan: p.elan }, dir: p.dir, dx: p.dx * e, dy: p.dy * e, yeux: p.yeux },
      this.forme,
    );
    this.vie.hotes = [this.acteur];
  }
  private acteur = {
    f: 1 / 1.34,
    peint: (c: CanvasRenderingContext2D) => {
      const p = this.pro;
      const q = this.vie.m.projette(p.X, p.f, p.alt);
      ombreSol(c, this.vie, p);
      const ch = choix();
      dessinerRenard(c, this.corps, q.x, q.y, { pelage: pelageDe(ch.pelage), tenue: tenueDe(ch), soir: this.vie.m.a.nuit });
    },
  };
}
