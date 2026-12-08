// 狐の間 : la garde-robe du familier. On le voit en grand, on lui donne un nom, on essaie
// pelages et accessoires ; ce qui n'est pas encore débloqué se montre en ombre, avec ce
// qu'il faut faire et où on en est. Toucher une ombre la montre en aperçu, sans l'équiper.

import { useMemo, useState } from 'preact/hooks';
import { ACCESSOIRES, avancee, changerChoix, choix, estDebloque, marquerVus, nouveautes, PELAGES, stats, type Stats } from '../familier/garde-robe';
import { FORMES, compagnonActif, etapeForcee, formeSuivante, reglerCompagnon } from '../familier/formes';
import { estSoir, Vitrine } from '../familier/vitrine';
import { bilanForce, etapeDe, rangDe } from '../rang';
import { aller, retour } from '../route';
import type { Donnees } from '../stockage';

const nb = (n: number) => Math.floor(n).toLocaleString('fr-FR');

type Objet = { id: string; ja: string; nom: string; dit: string; condition: string; cle: keyof Stats; seuil: number };

export function FamilierEcran({ donnees }: { donnees: Donnees }) {
  const s = useMemo(() => stats(donnees), [donnees]);
  const force = useMemo(() => bilanForce(donnees.cartes).force, [donnees.cartes]);
  const rang = rangDe(force);
  const etape = etapeForcee() ?? etapeDe(rang);
  const [c, setC] = useState(choix);
  const [onglet, setOnglet] = useState<'pelages' | 'accessoires'>('pelages');
  const [apercu, setApercu] = useState<{ type: 'p' | 'a'; o: Objet } | null>(null);
  const [essai, setEssai] = useState(0);
  const [nom, setNom] = useState(c.nom);
  const [actif, setActif] = useState(compagnonActif);
  // Les nouveautés pas encore vues gardent leur pastille jusqu'à la visite.
  const [neufs] = useState(() => {
    const n = nouveautes(s);
    marquerVus(n);
    return new Set(n);
  });

  const equiper = (type: 'p' | 'a', id: string) => {
    const nouveau = type === 'p' ? { pelage: id } : { accessoire: id };
    changerChoix(nouveau);
    setC((x) => ({ ...x, ...nouveau }));
    setApercu(null);
    setEssai((k) => k + 1);
    voirScene();
  };
  const voirScene = () => document.querySelector('.scene')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  const pelageVu = apercu?.type === 'p' ? apercu.o.id : c.pelage;
  const accessoireVu = apercu?.type === 'a' ? apercu.o.id : c.accessoire;
  const pVu = PELAGES.find((p) => p.id === pelageVu)!;
  const aVu = ACCESSOIRES.find((a) => a.id === accessoireVu)!;
  const nbP = PELAGES.filter((p) => estDebloque(p, s)).length;
  const nbA = ACCESSOIRES.filter((a) => estDebloque(a, s)).length;
  const suite = formeSuivante(rang);
  const liste: Objet[] = onglet === 'pelages' ? PELAGES : ACCESSOIRES;
  const type = onglet === 'pelages' ? 'p' : 'a';
  // Le prochain à débloquer : le plus avancé de ceux qui restent.
  const prochain = [...PELAGES.map((o) => ({ o, t: 'p' as const })), ...ACCESSOIRES.map((o) => ({ o, t: 'a' as const }))]
    .filter((x) => !estDebloque(x.o, s))
    .sort((a, b) => avancee(b.o, s) - avancee(a.o, s))[0];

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

      <section class={`scene pelage-${pelageVu}`} style={{ '--aura-1': pVu.aura[0], '--aura-2': pVu.aura[1] }}>
        <div class="scene-fond" aria-hidden="true" />
        <Vitrine
          pelage={pelageVu}
          accessoire={accessoireVu}
          etape={etape}
          echelle={6}
          largeur={56}
          hauteur={34}
          soir={estSoir()}
          essai={essai}
          ombre={false}
          class="scene-renard"
        />
        <div class="scene-texte">
          {apercu ? (
            <p class="apercu-bandeau">
              Aperçu · <span lang="ja">{apercu.o.ja}</span> {apercu.o.nom} se débloque avec : <b>{apercu.o.condition.toLowerCase()}</b>
            </p>
          ) : (
            <p class="scene-tenue">
              <span lang="ja">{pVu.ja}</span> {pVu.nom}
              {aVu.id !== 'aucun' && (
                <>
                  {' '}
                  · <span lang="ja">{aVu.ja}</span> {aVu.nom}
                </>
              )}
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

      <label class="nom-familier">
        <span>Son nom</span>
        <input
          value={nom}
          maxLength={14}
          placeholder="Kitsune"
          onInput={(e) => setNom(e.currentTarget.value)}
          onBlur={() => changerChoix({ nom: nom.trim() })}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        />
      </label>

      {prochain && (
        <button
          class="prochain"
          onClick={() => (setOnglet(prochain.t === 'p' ? 'pelages' : 'accessoires'), setApercu({ type: prochain.t, o: prochain.o }))}
        >
          <span class="prochain-ja" lang="ja">
            {prochain.o.ja}
          </span>
          <span>
            <small>Le plus proche</small>
            <b>{prochain.o.nom}</b>
            <span class="jauge">
              <span class="jauge-plein" style={{ width: `${avancee(prochain.o, s) * 100}%` }} />
            </span>
            <small>
              {prochain.o.condition} · {nb(s[prochain.o.cle])} / {nb(prochain.o.seuil)}
            </small>
          </span>
        </button>
      )}

      <div class="onglets-garde" role="tablist">
        <button role="tab" aria-selected={onglet === 'pelages'} onClick={() => (setOnglet('pelages'), setApercu(null))}>
          <span lang="ja">毛並</span> Pelages{' '}
          <small>
            {nbP}/{PELAGES.length}
          </small>
        </button>
        <button role="tab" aria-selected={onglet === 'accessoires'} onClick={() => (setOnglet('accessoires'), setApercu(null))}>
          <span lang="ja">飾</span> Accessoires{' '}
          <small>
            {nbA}/{ACCESSOIRES.length}
          </small>
        </button>
      </div>
      {onglet === 'accessoires' && etape === 0 && (
        <p class="doux petit">Les accessoires se voient dès que l’étincelle devient renardeau (rang 八級). La lanterne, elle, flotte déjà.</p>
      )}

      <ul class="vestiaire">
        {liste.map((o) => {
          const ok = estDebloque(o, s);
          const porte = (type === 'p' ? c.pelage : c.accessoire) === o.id;
          const vu = apercu?.o.id === o.id;
          return (
            <li key={`${type}${o.id}`}>
              <button
                class={`objet${ok ? '' : ' verrou'}${porte ? ' porte' : ''}${vu ? ' vu' : ''}${neufs.has(`${type}:${o.id}`) ? ' neuf' : ''}`}
                onClick={() => (ok ? equiper(type, o.id) : (setApercu(vu ? null : { type, o }), vu || voirScene()))}
                aria-label={`${o.nom}${ok ? (porte ? ', porté' : '') : `, verrouillé : ${o.condition}`}`}
              >
                <Vitrine
                  pelage={type === 'p' ? o.id : c.pelage}
                  accessoire={type === 'a' ? o.id : 'aucun'}
                  etape={type === 'a' ? Math.max(1, etape) : etape}
                  echelle={2}
                  largeur={46}
                  hauteur={30}
                  soir={estSoir()}
                  calme
                  ombre={!ok && !vu}
                />
                <span class="objet-nom">
                  <span lang="ja">{o.ja}</span> {o.nom}
                </span>
                {ok ? (
                  <small class="objet-dit">{porte ? 'Porté' : o.dit}</small>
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
        })}
      </ul>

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
        <p class="doux petit">
          Touche-le pour qu’il réagisse, glisse le doigt dessus pour le caresser, garde le doigt appuyé pour revenir ici. Sa forme suit ton rang :{' '}
          <a href="#/rang" onClick={(e) => (e.preventDefault(), aller({ nom: 'rang' }))}>
            voir le 段位
          </a>
          .
        </p>
      </section>
    </main>
  );
}
