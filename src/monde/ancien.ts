// Une ancienne forme du renard, qui vit sa vie au loin dans le paysage. Une seule à la fois, et
// jamais celle qu'il porte : on change de compagnon chaque jour.

import { hache } from '../srs';
import { cleJour } from '../temps';
import { Corps } from '../familier/corps';
import { dessinerRenard } from '../familier/dessin';
import { ancienVisible, formeVue } from '../familier/formes';
import { choix, pelageDe } from '../familier/garde-robe';
import { GRAND, Promeneur, type Scene } from './promeneur';
import type { Vie } from './vie';

/** Laquelle se montre ce jour-là : parmi celles déjà vécues, sauf celle qu'il porte. */
export function ancienneDuJour(reelle: number, vue: number, jour: string): number | null {
  const passees = Array.from({ length: reelle + 1 }, (_, i) => i).filter((i) => i > 0 && i !== vue);
  return passees.length ? passees[hache(`ancien ${jour}`) % passees.length] : null;
}

export class Ancien {
  private corps = new Corps();
  private pro: Promeneur;
  private forme: number | null = null;
  private pause = 1500;
  private dernier = -1e9;

  constructor(
    private vie: Vie,
    private reelle: number,
  ) {
    const [a] = vie.m.lieu.promenade;
    // Un peu plus loin que le familier ; au bord de la mer, il reste sur le sable.
    const { rive } = vie.m.lieu;
    this.pro = new Promeneur(vie, undefined, rive ? [rive + 0.05, rive + 0.12] : [Math.max(0.3, a - 0.16), a + 0.02]);
    this.pro.X = -70 + Math.random() * 60;
    this.pro.f = this.pro.zone[0] + 0.06;
    vie.ancien = this.pro;
    this.relire();
  }
  private relire() {
    this.dernier = this.vie.m.t;
    this.forme = ancienVisible() ? ancienneDuJour(this.reelle, formeVue(this.reelle), cleJour(this.vie.m.date)) : null;
    this.vie.ancien = this.forme === null ? null : this.pro;
  }
  vivre(dt: number) {
    if (this.vie.m.t - this.dernier > 1500) this.relire();
    if (this.forme === null) return;
    const p = this.pro;
    // De temps en temps il change d'occupation ; il reste calme, c'est un habitant du lieu.
    if (!p.occupe && (this.pause -= dt) < 0) {
      this.pause = 1200 + Math.random() * 4200;
      p.jouer('vie', this.scene());
    }
    p.avancer(dt);
    const e = p.f * this.vie.m.k.u;
    this.corps.taille = e * GRAND;
    this.corps.avancer(
      dt,
      { mouvement: p.mouvement, allure: { foulee: p.foulee, elan: p.elan }, dir: p.dir, dx: p.dx * e, dy: p.dy * e, yeux: p.yeux },
      this.forme,
    );
    this.vie.hotes = this.vie.hotes.filter((h) => h !== this.acteur);
    this.acteur.f = p.f;
    this.vie.hotes.push(this.acteur);
  }
  private *scene(): Scene {
    const p = this.pro;
    const r = Math.random();
    const { cam } = this.vie.m;
    const [a, b] = p.zone;
    yield { va: [cam + (Math.random() - 0.5) * 300, a + Math.random() * (b - a)], court: r > 0.8 };
    if (r < 0.3) yield { m: 'assis', ms: 5000 + r * 9000 };
    else if (r < 0.45) yield { m: 'dort', ms: 14_000 };
    else if (r < 0.6) yield { m: 'toilette' };
    else if (r < 0.7) yield { m: 'joue', ms: 1200, yeux: 'heureux' };
    else if (r < 0.8) yield { m: 'dos', yeux: 'heureux' };
    else yield { m: 'regarde', ms: 2600 };
  }
  private acteur = {
    f: 0.4,
    peint: (c: CanvasRenderingContext2D) => {
      const p = this.pro;
      const q = this.vie.m.projette(p.X, p.f, p.alt);
      if (q.x < -40 || q.x > this.vie.m.k.w + 40) return;
      ombreSol(c, this.vie, p);
      dessinerRenard(c, this.corps, q.x, q.y, { pelage: pelageDe(choix().pelage), tenue: [], soir: this.vie.m.a.nuit });
    },
  };
}

/** Son ombre, au sol, plus petite quand il saute. */
export function ombreSol(c: CanvasRenderingContext2D, vie: Vie, p: Promeneur) {
  if (p.perche && !p.enLair) return;
  const q = vie.m.projette(p.X, p.f);
  const l = 17 * GRAND * q.e * Math.max(0.35, 1 - p.alt / 160);
  c.fillStyle = vie.m.a.nuit ? 'rgba(18,22,58,.42)' : 'rgba(60,70,110,.26)';
  for (let j = -2; j <= 2; j++) {
    const w = Math.round(l * Math.sqrt(1 - (j / 3) ** 2));
    c.fillRect(Math.round(q.x) - w, Math.round(q.y + j * Math.max(0.5, q.e)), w * 2, 1);
  }
}
