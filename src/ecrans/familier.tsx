// 狐の間 : la chambre du familier. On le voit en grand dans son décor ; juste dessous, on l'habille
// (un rayon par place : tête, visage, cou, dos…), ou on passe un moment avec lui (lui parler, son nom).
// D'abord ce qu'il a déjà ; « Tout » montre aussi le reste en ombre, avec ce qu'il faut faire.
// Toucher une ombre la montre en aperçu, sans l'équiper.

import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import {
  ACCESSOIRES,
  AURAS,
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
  saisonEnCours,
  SILHOUETTES_LOTS,
  stats,
  tenueDe,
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
import { avec, estPorte, mettre, portee, RAYONS, rayonDe, type Habit, type Rayon } from '../familier/habits';
import { Decor, DecorDevant, rapprocherDecors } from '../familier/decor';
import { Vignette } from '../familier/vignette';
import { estSoir, Vitrine } from '../familier/vitrine';
import { Gei, Kizuna } from '../familier/lien';
import { Photo } from '../familier/photo';
import { bourse, neufs as neufsDuGacha, RARETES, retirerNeufs } from '../gacha/tirage';
import { bilanForce, ETAPES, etapeDe, RANGS, rangDe } from '../rang';
import { aller, retour } from '../route';
import type { Donnees } from '../stockage';

const nb = (n: number) => Math.floor(n).toLocaleString('fr-FR');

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
  const [coin, setCoin] = useState<'habiller' | 'vivre'>('habiller');
  const [onglet, setOnglet] = useState('p');
  const [tout, setTout] = useState(false);
  const [apercu, setApercu] = useState<{ r: Rayon; o: Habit } | null>(null);
  const [essai, setEssai] = useState(0);
  const [nom, setNom] = useState(c.nom);
  const [actif, setActif] = useState(compagnonActif);
  const [photo, setPhoto] = useState(false);
  // Les nouveautés pas encore vues gardent leur pastille jusqu'à la visite.
  const [neufs] = useState(() => {
    const n = nouveautes(s);
    marquerVus(n);
    const g = neufsDuGacha();
    retirerNeufs(g);
    return new Set([...n, ...g]);
  });
  const jetons = useMemo(() => bourse(donnees).jetons, [donnees]);
  const barre = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const b = barre.current?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (b) barre.current!.scrollTo({ left: b.offsetLeft - barre.current!.clientWidth / 2 + b.offsetWidth / 2, behavior: 'smooth' });
  }, [onglet, coin]);
  // Au rayon des décors, les siens se rapprochent : il n'y aura rien à attendre.
  useEffect(() => {
    if (onglet === 'd') void rapprocherDecors(DECORS.filter((o) => estDebloque(o, s)).map((o) => o.id));
  }, [onglet]);
  // La penderie rapide a pu le changer.
  useEffect(() => {
    const f = () => setC(choix());
    addEventListener('keiko-familier-choix', f);
    return () => removeEventListener('keiko-familier-choix', f);
  }, []);

  const equiper = (r: Rayon, id: string | null) => {
    setC(mettre(r.genre, id, r.place));
    setApercu(null);
    setEssai((k) => k + 1);
    voirScene();
  };
  const voirScene = () => document.querySelector('.scene')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  const v = apercu ? avec(c, apercu.r.genre, apercu.o.id) : c;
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
  // Le prochain à débloquer par l'effort : le plus avancé de ceux qui restent (hors saisons, hors machine).
  const prochain = RAYONS.flatMap((r) => r.liste.map((o) => ({ o, r })))
    .filter((x) => !x.o.saison && !x.o.lot && !estDebloque(x.o, s))
    .sort((a, b) => avancee(b.o, s) - avancee(a.o, s))[0];
  // Une saison en cours, pas encore gagnée : on la montre en haut.
  const deSaison = [...ACCESSOIRES, ...DECORS].find((o) => o.saison && saisonEnCours(o.saison) && !estDebloque(o, s));
  const ouvrir = (r: Rayon, o: Habit) => (setCoin('habiller'), setOnglet(r.id), setTout(true), setApercu({ r, o }), voirScene());

  const carte = (r: Rayon, o: Habit) => {
    const ok = estDebloque(o, s);
    const p = estPorte(c, r.genre, o.id);
    const vu = apercu?.o.id === o.id && apercu.r.id === r.id;
    const enCours = o.saison && saisonEnCours(o.saison);
    const enlevable = r.genre === 'a' || r.genre === 's' || r.genre === 'o' || r.genre === 'w';
    return (
      <li key={`${r.id}${o.id}`}>
        <button
          class={`objet${ok ? '' : ' verrou'}${p ? ' porte' : ''}${vu ? ' vu' : ''}${neufs.has(o.lot ?? `${r.genre}:${o.id}`) ? ' neuf' : ''}${enCours ? ' de-saison' : ''}${o.rarete ? ' de-machine' : ''}`}
          style={o.rarete ? { '--rar': RARETES[o.rarete].couleur } : undefined}
          onClick={() =>
            ok ? equiper(r, o.id) : (setApercu(vu ? null : { r, o }), vu || voirScene(), !vu && r.genre === 'w' && setEssai((k) => k + 1))
          }
          aria-label={`${o.nom}${ok ? (p ? ', porté' : '') : `, verrouillé : ${o.condition}`}`}
        >
          <span class="objet-vignette">
            <Vignette genre={r.genre} id={o.id} c={c} etape={etape} soir ombre={!ok && !vu && !o.saison} />
          </span>
          <span class="objet-nom">
            <span lang="ja">{o.ja}</span> {o.nom}
          </span>
          {ok ? (
            <small class="objet-dit">{p ? (enlevable ? 'Porté · toucher pour l’ôter' : r.genre === 'd' ? 'Installé' : 'Porté') : o.dit}</small>
          ) : o.saison ? (
            <small class="objet-dit">
              {enCours ? <b class="maintenant">En ce moment ! </b> : null}
              {o.condition}
            </small>
          ) : o.rarete ? (
            <small class="objet-dit">
              <b lang="ja">{RARETES[o.rarete].ja}</b> Dans la machine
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
  const actuel = RAYONS.find((r) => r.id === onglet);
  const nomDe = (id: string) =>
    id.startsWith('s:')
      ? SILHOUETTES_LOTS.find((x) => `s:${x.id}` === id)
      : id.startsWith('o:')
        ? AURAS.find((x) => `o:${x.id}` === id)
        : ACCESSOIRES.find((x) => x.id === id);

  return (
    <main class="page plein rang-page garde-robe">
      <header class="barre-rang">
        <button class="fermer" onClick={() => retour()} aria-label="Retour">
          ✕
        </button>
        <p class="surtitre" lang="ja">
          狐の間
        </p>
        <button class="vers-gacha" onClick={() => aller({ nom: 'gacha' })}>
          <i class="jeton" aria-hidden="true" /> <b>{jetons}</b> <span lang="ja">ガチャ</span>
        </button>
      </header>

      <section
        class={`scene pelage-${v.pelage}${decorVu !== 'yoru' ? ' avec-decor' : ''}`}
        style={{ '--aura-1': pVu.aura[0], '--aura-2': pVu.aura[1] }}
      >
        <Decor id={decorVu} zoom={0.68} pied={252} class="scene-decor" />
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
          technique={(apercu?.r.genre ?? onglet) === 'w' ? v.technique : null}
          tournable
          tours
          class="scene-renard"
        />
        <DecorDevant id={decorVu} zoom={0.68} pied={252} class="scene-decor" />
        <div class="scene-texte">
          {apercu ? (
            <p class="apercu-bandeau">
              Aperçu · <span lang="ja">{apercu.o.ja}</span> {apercu.o.nom}
              {estDebloque(apercu.o, s) ? null : apercu.o.lot ? (
                <>
                  {' '}
                  <button class="apercu-gacha" onClick={() => aller({ nom: 'gacha' })}>
                    est dans la machine ›
                  </button>
                </>
              ) : (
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
                const a = nomDe(id);
                return (
                  a && (
                    <span key={id}>
                      {' '}
                      · <span lang="ja">{a.ja}</span>
                    </span>
                  )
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
      </section>
      {photo && <Photo donnees={donnees} onFin={() => setPhoto(false)} />}

      <div class="coins" role="tablist">
        <button role="tab" aria-selected={coin === 'habiller'} onClick={() => setCoin('habiller')}>
          L’habiller
        </button>
        <button role="tab" aria-selected={coin === 'vivre'} onClick={() => (setCoin('vivre'), setApercu(null))}>
          Être avec lui
        </button>
      </div>

      {coin === 'habiller' ? (
        <>
          <div class="onglets-garde" role="tablist" ref={barre}>
            {RAYONS.map((r) => (
              <button
                key={r.id}
                data-rayon={r.id}
                role="tab"
                aria-selected={onglet === r.id}
                onClick={() => (setOnglet(r.id), setApercu(null), setFormeEssai(null))}
              >
                <span lang="ja">{r.ja}</span>
                <span class="onglet-garde-nom">{r.nom}</span>
                <small>
                  {r.liste.filter((o) => estDebloque(o, s)).length}/{r.liste.length}
                </small>
              </button>
            ))}
            <button data-rayon="f" role="tab" aria-selected={onglet === 'f'} onClick={() => (setOnglet('f'), setApercu(null))}>
              <span lang="ja">形</span>
              <span class="onglet-garde-nom">Formes</span>
              <small>
                {reelle + 1}/{FORMES.length}
              </small>
            </button>
          </div>
          {actuel && (
            <div class="choix filtre-garde" role="radiogroup" aria-label="Ce qu’on montre">
              {(
                [
                  [false, 'À lui'],
                  [true, 'Tout'],
                ] as const
              ).map(([v, l]) => (
                <button
                  key={l}
                  role="radio"
                  aria-checked={tout === v}
                  class={tout === v ? 'actif' : ''}
                  onClick={() => (setTout(v), setApercu(null))}
                >
                  {l}
                </button>
              ))}
            </div>
          )}
          {etape === 0 && actuel && actuel.genre !== 'p' && actuel.genre !== 't' && actuel.genre !== 'd' && (
            <p class="doux petit">Il pourra le porter dès que l’étincelle devient renardeau (rang 八級). La lanterne, elle, flotte déjà.</p>
          )}
          {actuel ? (
            <ul class="vestiaire" key={actuel.id}>
              {actuel.rien && portee(c, actuel.genre, actuel.place) !== null && (
                <li>
                  <button class="objet" onClick={() => equiper(actuel, null)}>
                    <span class="objet-vignette">
                      <Vignette genre={actuel.genre} id={null} c={c} etape={etape} soir />
                    </span>
                    <span class="objet-nom">{actuel.rien}</span>
                    <small class="objet-dit">L’enlever</small>
                  </button>
                </li>
              )}
              {actuel.liste.filter((o) => tout || estDebloque(o, s)).map((o) => carte(actuel, o))}
            </ul>
          ) : (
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
          )}
          {actuel && !tout && !actuel.liste.some((o) => estDebloque(o, s)) && (
            <p class="doux petit">
              Rien ici pour l’instant. <b lang="ja">ガチャ</b> : la machine en a {actuel.liste.filter((o) => o.lot).length} à faire tomber.
            </p>
          )}
        </>
      ) : (
        <>
          <Gei donnees={donnees} etape={etape} />
          <Kizuna donnees={donnees} />
          {deSaison && (
            <button
              class="prochain saison-en-cours"
              onClick={() => ouvrir(rayonDe(ACCESSOIRES.some((a) => a.id === deSaison.id) ? 'a' : 'd', deSaison.id), deSaison)}
            >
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
            <button class="prochain" onClick={() => ouvrir(prochain.r, prochain.o)}>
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
                  <input
                    type="checkbox"
                    checked={ancien}
                    onChange={(e) => (reglerAncien(e.currentTarget.checked), setAncien(e.currentTarget.checked))}
                  />
                  <span>Une de ses anciennes formes vit au loin</span>
                </label>
              </div>
            )}
            <p class="doux petit">
              Touche-le pour qu’il réagise, glisse le doigt dessus pour le caresser, garde le doigt appuyé pour l’habiller sur place. Sa forme suit
              ton rang :{' '}
              <a href="#/rang" onClick={(e) => (e.preventDefault(), aller({ nom: 'rang' }))}>
                voir le 段位
              </a>
              .
            </p>
          </section>
        </>
      )}
    </main>
  );
}
