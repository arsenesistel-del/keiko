// 狐の間 : la garde-robe du familier. On le voit en grand dans son décor, on lui donne un nom, on
// compose sa tenue (un accessoire par place : tête, visage, cou, objet), sa traînée et son décor ;
// ce qui n'est pas encore débloqué se montre en ombre, avec ce qu'il faut faire et où on en est.
// Toucher une ombre la montre en aperçu, sans l'équiper.

import { useMemo, useState } from 'preact/hooks';
import {
  ACCESSOIRES,
  avancee,
  changerChoix,
  choix,
  DECORS,
  decorDe,
  estDebloque,
  marquerVus,
  nouveautes,
  particuleDe,
  PELAGES,
  PLACES,
  saisonEnCours,
  stats,
  tenueDe,
  TRAINEES,
  type Accessoire,
  type Choix,
  type CleStat,
  type Saison,
} from '../familier/garde-robe';
import {
  ancienVisible,
  choisirForme,
  compagnonActif,
  etapeForcee,
  FORMES,
  formeSuivante,
  formeVue,
  reglerAncien,
  reglerCompagnon,
  reglerSorties,
  sortiesActives,
} from '../familier/formes';
import { Decor } from '../familier/decor';
import { estSoir, Vitrine } from '../familier/vitrine';
import { Gei, Kizuna } from '../familier/lien';
import { Photo } from '../familier/photo';
import { bilanForce, ETAPES, etapeDe, RANGS, rangDe } from '../rang';
import { aller, retour } from '../route';
import type { Donnees } from '../stockage';

const nb = (n: number) => Math.floor(n).toLocaleString('fr-FR');

type Type = 'p' | 'a' | 't' | 'd';
type Objet = {
  id: string;
  ja: string;
  nom: string;
  dit: string;
  condition: string;
  cle: CleStat;
  seuil: number;
  saison?: Saison;
  pelage?: string;
  place?: string;
};
const ONGLETS: { id: Type; ja: string; nom: string }[] = [
  { id: 'p', ja: '毛並', nom: 'Pelages' },
  { id: 'a', ja: '飾', nom: 'Accessoires' },
  { id: 't', ja: '気', nom: 'Traînées' },
  { id: 'd', ja: '景', nom: 'Décors' },
];
const LISTE: Record<Type, Objet[]> = { p: PELAGES, a: ACCESSOIRES, t: TRAINEES, d: DECORS };

/** La tenue qu'on voit : le choix, avec l'aperçu par-dessus. */
function vue(c: Choix, apercu: { type: Type; o: Objet } | null): Choix {
  if (!apercu) return c;
  const { type, o } = apercu;
  if (type === 'p') return { ...c, pelage: o.id };
  if (type === 'a') return { ...c, tenue: { ...c.tenue, [(o as Accessoire).place]: o.id } };
  if (type === 't') return { ...c, trainee: o.id };
  return { ...c, decor: o.id };
}

export function FamilierEcran({ donnees }: { donnees: Donnees }) {
  const s = useMemo(() => stats(donnees), [donnees]);
  const force = useMemo(() => bilanForce(donnees.cartes).force, [donnees.cartes]);
  const rang = rangDe(force);
  /** La forme du rang ; `etape`, celle qu'il porte (une plus ancienne si on l'a choisie). */
  const reelle = etapeForcee() ?? etapeDe(rang);
  const [c, setC] = useState(choix);
  const [formeEssai, setFormeEssai] = useState<number | null>(null);
  const etape = formeEssai ?? (c.forme != null ? Math.min(c.forme, reelle) : etapeForcee() !== null ? reelle : formeVue(reelle));
  const [sorties, setSorties] = useState(sortiesActives);
  const [ancien, setAncien] = useState(ancienVisible);
  const [onglet, setOnglet] = useState<Type | 'f'>('p');
  const [apercu, setApercu] = useState<{ type: Type; o: Objet } | null>(null);
  const [essai, setEssai] = useState(0);
  const [nom, setNom] = useState(c.nom);
  const [actif, setActif] = useState(compagnonActif);
  const [photo, setPhoto] = useState(false);
  // Les nouveautés pas encore vues gardent leur pastille jusqu'à la visite.
  const [neufs] = useState(() => {
    const n = nouveautes(s);
    marquerVus(n);
    return new Set(n);
  });

  const equiper = (type: Type, o: Objet) => {
    const cc = choix();
    const nouveau: Partial<Choix> =
      type === 'p'
        ? { pelage: o.id }
        : type === 'a'
          ? (() => {
              const place = (o as Accessoire).place;
              const t = { ...cc.tenue };
              if (t[place] === o.id) delete t[place];
              else t[place] = o.id;
              return { tenue: t };
            })()
          : type === 't'
            ? { trainee: o.id }
            : { decor: o.id };
    changerChoix(nouveau);
    setC({ ...cc, ...nouveau });
    setApercu(null);
    setEssai((k) => k + 1);
    voirScene();
  };
  const voirScene = () => document.querySelector('.scene')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  const v = vue(c, apercu);
  const pVu = PELAGES.find((p) => p.id === v.pelage) ?? PELAGES[0];
  const tenueVue = tenueDe(v);
  const decorVu = decorDe(v.decor).id;
  const reprendre = (n: number) => {
    setFormeEssai(null);
    choisirForme(n, reelle);
    setC(choix());
    setEssai((k) => k + 1);
    voirScene();
  };
  const suite = formeSuivante(rang);
  const total = (t: Type) => LISTE[t].filter((o) => estDebloque(o, s)).length;
  // Le prochain à débloquer : le plus avancé de ceux qui restent (hors saisons).
  const prochain = (['p', 'a', 't', 'd'] as Type[])
    .flatMap((t) => LISTE[t].map((o) => ({ o, t })))
    .filter((x) => !x.o.saison && !estDebloque(x.o, s))
    .sort((a, b) => avancee(b.o, s) - avancee(a.o, s))[0];
  // Une saison en cours, pas encore gagnée : on la montre en haut.
  const deSaison = [...ACCESSOIRES, ...DECORS].find((o) => o.saison && saisonEnCours(o.saison) && !estDebloque(o, s));
  const porte = (type: Type, o: Objet) =>
    type === 'p' ? c.pelage === o.id : type === 'a' ? tenueDe(c).includes(o.id) : type === 't' ? c.trainee === o.id : decorDe(c.decor).id === o.id;
  const ouvrir = (t: Type, o: Objet) => (setOnglet(t), setApercu({ type: t, o }), voirScene());

  const carte = (type: Type, o: Objet) => {
    const ok = estDebloque(o, s);
    const p = porte(type, o);
    const vu = apercu?.o.id === o.id && apercu.type === type;
    const enCours = o.saison && saisonEnCours(o.saison);
    const essaiC: Choix = vue({ ...c, tenue: type === 'a' ? {} : c.tenue }, { type, o });
    return (
      <li key={`${type}${o.id}`}>
        <button
          class={`objet${ok ? '' : ' verrou'}${p ? ' porte' : ''}${vu ? ' vu' : ''}${neufs.has(`${type}:${o.id}`) ? ' neuf' : ''}${enCours ? ' de-saison' : ''}${type === 'd' ? ' objet-decor' : ''}`}
          onClick={() => (ok ? equiper(type, o) : (setApercu(vu ? null : { type, o }), vu || voirScene()))}
          aria-label={`${o.nom}${ok ? (p ? ', porté' : '') : `, verrouillé : ${o.condition}`}`}
        >
          <span class="objet-vignette">
            {type === 'd' && (ok || vu) && <Decor id={o.id} echelle={2} class="vignette-decor" />}
            <Vitrine
              pelage={essaiC.pelage}
              tenue={type === 'a' ? [o.id] : type === 'p' ? [] : tenueDe(c)}
              particule={type === 't' ? particuleDe(essaiC) : type === 'p' ? undefined : null}
              etape={type === 'a' ? (etape === 0 ? 1 : Math.min(etape, 2)) : etape}
              echelle={2}
              largeur={46}
              hauteur={30}
              soir={estSoir()}
              calme={type !== 't'}
              ombre={!ok && !vu && !o.saison}
            />
          </span>
          <span class="objet-nom">
            <span lang="ja">{o.ja}</span> {o.nom}
          </span>
          {ok ? (
            <small class="objet-dit">{p ? (type === 'a' ? 'Porté · toucher pour l’ôter' : type === 'd' ? 'Installé' : 'Porté') : o.dit}</small>
          ) : o.saison ? (
            <small class="objet-dit">
              {enCours ? <b class="maintenant">En ce moment ! </b> : null}
              {o.condition}
            </small>
          ) : (
            <>
              <small class="objet-dit">{o.condition}</small>
              <span class="jauge petite">
                <span class="jauge-plein" style={{ width: `${avancee(o, s) * 100}%` }} />
              </span>
            </>
          )}
        </button>
      </li>
    );
  };

  return (
    <main class="page plein rang-page garde-robe">
      <header class="barre-rang">
        <button class="fermer" onClick={() => retour()} aria-label="Retour">
          ✕
        </button>
        <p class="surtitre" lang="ja">
          狐の間
        </p>
      </header>

      <section
        class={`scene pelage-${v.pelage}${decorVu !== 'yoru' ? ' avec-decor' : ''}`}
        style={{ '--aura-1': pVu.aura[0], '--aura-2': pVu.aura[1] }}
      >
        <Decor id={decorVu} echelle={6} class="scene-decor" />
        <button class="bouton-photo" onClick={() => setPhoto(true)} aria-label="Prendre une photo">
          <span lang="ja">写真</span>
        </button>
        <div class="scene-fond" aria-hidden="true" />
        <Vitrine
          pelage={v.pelage}
          tenue={tenueVue}
          particule={particuleDe(v)}
          etape={etape}
          echelle={6}
          largeur={56}
          hauteur={34}
          soir={estSoir()}
          essai={essai}
          ombre={false}
          tours
          class="scene-renard"
        />
        <div class="scene-texte">
          {apercu ? (
            <p class="apercu-bandeau">
              Aperçu · <span lang="ja">{apercu.o.ja}</span> {apercu.o.nom}
              {estDebloque(apercu.o, s) ? null : (
                <>
                  {' '}
                  se gagne avec : <b>{apercu.o.condition.toLowerCase()}</b>
                </>
              )}
            </p>
          ) : (
            <p class="scene-tenue">
              {c.nom ? <b class="scene-nom">{c.nom} · </b> : null}
              <span lang="ja">{pVu.ja}</span> {pVu.nom}
              {tenueVue.map((id) => {
                const a = ACCESSOIRES.find((x) => x.id === id)!;
                return (
                  <span key={id}>
                    {' '}
                    · <span lang="ja">{a.ja}</span>
                  </span>
                );
              })}
            </p>
          )}
          <p class="scene-forme">
            <span lang="ja">{FORMES[etape].ja}</span> {FORMES[etape].nom}
            {suite ? (
              <small>
                {' '}
                · prochaine forme au rang <span lang="ja">{suite.rang.ja}</span>
              </small>
            ) : null}
          </p>
        </div>
        <Gei donnees={donnees} etape={etape} />
      </section>

      <Kizuna donnees={donnees} />
      {photo && <Photo donnees={donnees} onFin={() => setPhoto(false)} />}

      <label class="nom-familier">
        <span>Son nom</span>
        <input
          value={nom}
          maxLength={14}
          placeholder="Kitsune"
          onInput={(e) => setNom(e.currentTarget.value)}
          onBlur={() => (changerChoix({ nom: nom.trim() }), setC(choix()))}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        />
      </label>

      {deSaison && (
        <button class="prochain saison-en-cours" onClick={() => ouvrir(ACCESSOIRES.includes(deSaison as Accessoire) ? 'a' : 'd', deSaison)}>
          <span class="prochain-ja" lang="ja">
            {deSaison.saison!.fete.slice(0, 2)}
          </span>
          <span>
            <small>De saison, en ce moment</small>
            <b>
              <span lang="ja">{deSaison.ja}</span> {deSaison.nom}
            </b>
            <small>Une séance d’ici le {deSaison.condition.split(' et le ')[1]} et il est à lui pour toujours.</small>
          </span>
        </button>
      )}

      {prochain && (
        <button class="prochain" onClick={() => ouvrir(prochain.t, prochain.o)}>
          <span class="prochain-ja" lang="ja">
            {prochain.o.ja.slice(0, 2)}
          </span>
          <span>
            <small>Le plus proche</small>
            <b>{prochain.o.nom}</b>
            <span class="jauge">
              <span class="jauge-plein" style={{ width: `${avancee(prochain.o, s) * 100}%` }} />
            </span>
            <small>
              {prochain.o.condition}
              {prochain.o.pelage ? '' : ` · ${nb(s[prochain.o.cle])} / ${nb(prochain.o.seuil)}`}
            </small>
          </span>
        </button>
      )}

      <div class="onglets-garde" role="tablist">
        <button role="tab" aria-selected={onglet === 'f'} onClick={() => (setOnglet('f'), setApercu(null))}>
          <span lang="ja">形</span>
          <span class="onglet-garde-nom">Formes</span>
          <small>
            {reelle + 1}/{FORMES.length}
          </small>
        </button>
        {ONGLETS.map((o) => (
          <button key={o.id} role="tab" aria-selected={onglet === o.id} onClick={() => (setOnglet(o.id), setApercu(null), setFormeEssai(null))}>
            <span lang="ja">{o.ja}</span>
            <span class="onglet-garde-nom">{o.nom}</span>
            <small>
              {total(o.id)}/{LISTE[o.id].length}
            </small>
          </button>
        ))}
      </div>
      {onglet === 'a' && etape === 0 && (
        <p class="doux petit">Les accessoires se voient dès que l’étincelle devient renardeau (rang 八級). La lanterne, elle, flotte déjà.</p>
      )}
      {onglet === 'a' && (
        <p class="doux petit">Un accessoire par place : il peut porter en même temps quelque chose sur la tête, sur le visage, au cou et un objet.</p>
      )}

      {onglet === 'f' ? (
        <>
          <p class="doux petit">Reprends une forme que tu as déjà atteinte, quand tu veux. Ton rang et son évolution continuent comme avant.</p>
          <ul class="vestiaire">
            {FORMES.map((f, n) => {
              const ok = n <= reelle;
              const p = ok && n === (c.forme != null ? Math.min(c.forme, reelle) : reelle);
              const vu = formeEssai === n;
              return (
                <li key={f.ja}>
                  <button
                    class={`objet${ok ? '' : ' verrou'}${p ? ' porte' : ''}${vu ? ' vu' : ''}`}
                    onClick={() => (ok ? reprendre(n) : (setFormeEssai(vu ? null : n), vu || voirScene()))}
                    aria-label={`${f.nom}${ok ? (p ? ', sa forme en ce moment' : '') : `, au rang ${RANGS[ETAPES[n]].ja}`}`}
                  >
                    <span class="objet-vignette">
                      <Vitrine
                        pelage={c.pelage}
                        tenue={n > 0 ? tenueDe(c) : []}
                        particule={null}
                        etape={n}
                        echelle={2}
                        largeur={46}
                        hauteur={30}
                        soir={estSoir()}
                        calme
                        ombre={!ok && !vu}
                      />
                    </span>
                    <span class="objet-nom">
                      <span lang="ja">{f.ja}</span> {f.nom}
                    </span>
                    <small class="objet-dit">
                      {ok ? (
                        p ? (
                          'En ce moment'
                        ) : n === reelle ? (
                          'Celle de ton rang'
                        ) : (
                          f.dit
                        )
                      ) : (
                        <>
                          Au rang <span lang="ja">{RANGS[ETAPES[n]].ja}</span>
                        </>
                      )}
                    </small>
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      ) : onglet === 'a' ? (
        <>
          {PLACES.map((pl) => (
            <section key={pl.id} class="rayon">
              <h3>
                <span lang="ja">{pl.ja}</span> {pl.nom}
              </h3>
              <ul class="vestiaire">{ACCESSOIRES.filter((a) => a.place === pl.id && !a.saison).map((a) => carte('a', a))}</ul>
            </section>
          ))}
          <section class="rayon">
            <h3>
              <span lang="ja">季節</span> De saison
            </h3>
            <p class="doux petit">Ils reviennent chaque année. Un seul jour de pratique pendant la fête suffit, et c’est gagné pour toujours.</p>
            <ul class="vestiaire">{ACCESSOIRES.filter((a) => a.saison).map((a) => carte('a', a))}</ul>
          </section>
        </>
      ) : (
        <ul class="vestiaire">{LISTE[onglet].map((o) => carte(onglet, o))}</ul>
      )}

      <section class="familier-reglages">
        <div class="choix" role="radiogroup" aria-label="Le familier dans l'appli">
          {(
            [
              [true, 'Il se promène'],
              [false, 'Il reste ici'],
            ] as const
          ).map(([v, l]) => (
            <button
              key={l}
              role="radio"
              aria-checked={actif === v}
              class={actif === v ? 'actif' : ''}
              onClick={() => {
                reglerCompagnon(v);
                setActif(v);
              }}
            >
              {l}
            </button>
          ))}
        </div>
        {actif && (
          <div class="reglages-monde">
            <label class="case-reglage">
              <input
                type="checkbox"
                checked={sorties}
                onChange={(e) => (reglerSorties(e.currentTarget.checked), setSorties(e.currentTarget.checked))}
              />
              <span>Il part se promener dans le paysage de l’accueil</span>
            </label>
            <label class="case-reglage">
              <input type="checkbox" checked={ancien} onChange={(e) => (reglerAncien(e.currentTarget.checked), setAncien(e.currentTarget.checked))} />
              <span>Une de ses anciennes formes vit au loin</span>
            </label>
          </div>
        )}
        <p class="doux petit">
          Touche-le pour qu’il réagise, glisse le doigt dessus pour le caresser, garde le doigt appuyé pour revenir ici. Sa forme suit ton rang :{' '}
          <a href="#/rang" onClick={(e) => (e.preventDefault(), aller({ nom: 'rang' }))}>
            voir le 段位
          </a>
          .
        </p>
      </section>
    </main>
  );
}
