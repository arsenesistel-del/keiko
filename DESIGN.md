# 稽古 Keiko : document de conception

Version 2, 6 décembre 2026. La version 1 venait du bilan annuel de la méthode de japonais d'Arsène. La version 2 vient de son test de la séance 1 : des cartes Trou et Inverse sur ses phrases Anki, c'est un écho d'Anki, sans intérêt après 45 minutes d'Anki. Keiko devient l'appli ultime pour combler ses trous, pas un deuxième Anki.

稽古, c'est la pratique répétée du dojo : on refait le geste jusqu'à ce qu'il sorte tout seul. 型 (kata), ce sont les formes qu'on y répète. Dans Keiko, les kata sont les structures de la langue.

## 1. Pourquoi cette appli

### Le bilan

Ce qui marche et ne bouge pas : **Anki** (environ 3 800 cartes, 40 à 45 min par jour, à l'oral), **la Saga** (tous les jours), **Seidoku** (mercredi et dimanche), **Riho** (cours de conversation un samedi sur deux). Niveau N3+/N2−, plus de 1 000 heures, objectif JLPT N2 et voyage au Japon.

Les creux, dans l'ordre :
1. **Produire les structures complexes**, à l'oral et à l'écrit. Il comprend presque tout au niveau N2 mais n'improvise pas ～ばよかった, ～わけではない, ～ようにする. Les phrases simples sortent, les structures ne sortent pas.
2. **L'écoute sans sous-titres.**
3. **Les jours creux** (mardi, samedi sans cours).
4. **Les cours avec Riho**, où il ne sent pas de progrès à l'oral.

### La leçon de la séance 1

Reconnaître ou retrouver un mot de ses cartes, Anki le fait déjà. Ce qu'aucun outil ne lui fait faire, c'est **construire** : prendre une idée et la mettre en japonais avec la bonne structure, vite, puis la dire. Keiko est donc construit autour des structures (kata) et de la production libre, jugée avec justesse. Ses phrases Anki restent le matériau (son vocabulaire, ses contextes), plus l'exercice.

### Pourquoi pas Kotodama, pourquoi pas une appli du commerce

Kotodama : trop d'efforts pour lancer, rien qui appelle, un micro qui refusait des phrases justes. Clozemaster : agréable mais néon, générique et 70 € par an. Keiko est sur mesure, sobre, et coûte quelques euros d'API par mois.

## 2. Ce que dit la recherche, et ce qu'on en fait

| Constat | Ce qu'on en fait |
| --- | --- |
| L'automatisation est propre à la compétence pratiquée : comprendre ne rend pas fluide (DeKeyser). | On entraîne la production pour elle-même, structure par structure. |
| Les exercices de transformation et de construction sous contrainte de temps rendent une règle disponible sans réfléchir (pratique procédurale). | Le kata : transformer, construire, répondre, chronométré, jusqu'à démarrer en moins de 3 s. |
| Redire la même chose sous contrainte de temps (4/3/2) améliore la fluidité ; la correction différée y ajoute la justesse (Tran et Saito, 2021). | Raconter l'article de Riho en 2 min, 1 min 30, 1 min, puis correction. Jamais de correction qui coupe la parole. |
| Les blocs tout faits accélèrent la parole. | Kit Japon chronométré. |
| Une récupération réussie avec effort apprend plus qu'un échec ou qu'une relecture. | Indices progressifs avant la réponse. Une faute revient plus loin, puis suit son FSRS. |
| Les dialogues avec une machine améliorent l'oral (g = 0,61), surtout avec un but. | Conversations à mission, à l'oral. |
| Le retour sur ses fautes récurrentes, ciblé, vaut mieux qu'une correction générale. | Le carnet de fautes : chaque faute est classée et redevient un exercice. |
| Le shadowing a des preuves fragiles. | Rôle secondaire, en fin d'écoute. |

## 3. Les règles

1. **Construire, pas reconnaître.** Chaque exercice lui fait produire quelque chose qu'Anki ne lui fait pas produire. Si un exercice ressemble à une carte Anki, il n'a rien à faire là.
2. **Zéro friction.** Un tap pour lancer, la séance commence en moins de 5 secondes, sur téléphone comme sur PC.
3. **Partout.** « Je peux parler » ou « je ne peux pas » : tout se fait aussi au clavier japonais, ce qui entraîne l'écrit.
4. **Le contenu vient de sa vie de japonais** : son vocabulaire Anki, la Saga, l'article de Riho, ses vidéos, ses propres fautes.
5. **La machine juge avec justesse.** En kana, pas en kanji ; les variantes justes acceptées ; une IA tranche les réponses libres et explique.
6. **Le progrès se voit.** Temps de réaction, paliers des structures, minutes parlées : il doit voir d'une semaine à l'autre qu'il avance.
7. **Valoriser la continuité, ne jamais punir.** Pas de série qui casse. Pas de gacha, pas de monnaie.
8. **Anki reste le pilier.** Keiko ne le remplace pas et ne le recopie pas.
9. **Un petit quotidien, pas de plafond.** 10 minutes suffisent ; motivé, il peut y passer des heures.
10. **Une vraie appli**, installée sur le téléphone et le PC, belle, rapide, qui marche hors ligne pour tout ce qui n'a pas besoin de l'IA.

## 4. Les cinq espaces

L'appli a cinq espaces, en barre du bas sur téléphone, en colonne à gauche sur PC.

| Espace | Ce qu'on y fait |
| --- | --- |
| **今日 Aujourd'hui** | Le bouton qui lance le 稽古 du jour, l'anneau, la semaine, les missions. |
| **型 Kata** | La carte des structures et leurs paliers, l'entraînement d'une structure au choix. |
| **聞 Écoute** | Vidéos découpées, dictées, mode trajet. |
| **話 Parole** | Conversations à mission, kit Japon, cycle Riho, journal parlé. |
| **記 Carnet** | Compteurs, courbes, carnet de fautes, bilans, fiche pour Riho, réglages et import. |

## 5. Aujourd'hui

Il répond à une question : qu'est-ce que je fais maintenant ?

**Le 稽古 du jour.** Un seul gros bouton. Il lance une séance d'environ 10 minutes composée par l'appli, comme un entraînement : un échauffement de kata déjà vus, une ou deux structures qui montent de palier, un exercice d'écoute ou de parole selon le jour (article de Riho le lundi, vidéo le jeudi). Après, « encore » relance sans plafond.

**L'anneau** : Anki (coché d'un tap), Saga (coché d'un tap), le 稽古 du jour. Il se ferme avec un son et un sceau.

**La semaine type** est intégrée et modifiable en un geste :

| Jour | Habituel | Ce que Keiko met dans le 稽古 |
| --- | --- | --- |
| Lundi | Anki, Saga, vidéo | Article de Riho (semaine de cours), écoute de la vidéo |
| Mardi | Anki, Saga (creux) | Séance longue proposée : kata, kit Japon, conversation |
| Mercredi | Anki, Saga, Seidoku | Kata |
| Jeudi | Anki, Saga, vidéo | Écoute de la vidéo |
| Vendredi | Anki, Saga si l'énergie | Court ; simulation du cours en semaine de cours |
| Samedi | Cours ou creux | Débrief dicté après le cours, sinon séance longue |
| Dimanche | Anki, Saga, Seidoku | Kata, bilan de la semaine |

**Les missions du jour** (trois, elles ne s'accumulent pas) et **le défi de la semaine** (un 4/3/2 complet, une conversation sans aide, battre son temps de réaction).

## 6. Les kata (le cœur)

Une structure, c'est un kata. L'appli connaît son niveau sur chacune.

### Les paliers

| Palier | Nom | L'exercice |
| --- | --- | --- |
| 1 | 写 Reconnaître en production | La structure en contexte : une phrase où elle manque, le sens en français, il la remet avec la bonne jointure. Phrases du catalogue et de son Anki qui la contiennent. |
| 2 | 変 Transformer | Une phrase simple et une consigne (« tu regrettes de ne pas l'avoir fait »). Il dit ou tape la phrase transformée. |
| 3 | 組 Construire | Une idée en français, sans la phrase japonaise. Il construit la phrase avec la structure, avec son vocabulaire. Réponse libre, jugée par l'IA (ou par une liste de réponses acceptées hors ligne). |
| 4 | 答 Répondre | Une question entendue (voix) qui appelle la structure. Il répond à l'oral, chronométré. |
| 5 | 使 Placer | En conversation libre, mission « place ～ばよかった deux fois ». L'IA amène la conversation là où elle sert. |

Un palier se valide par une série réussie vite et sans indice, sur plusieurs jours. Chaque exercice a son FSRS, mais l'unité qu'il voit, c'est la structure et son palier.

### Le catalogue

Écrit à la main (par Claude), dans le dépôt, sans rien de personnel : pour chaque structure, son sens, ses jointures (V辞書形 + かもしれない…), un exemple, et une dizaine d'exercices des paliers 1 à 3 avec la lecture en kana et les variantes acceptées. Départ : une vingtaine de structures choisies sur ses manques (structures rares de son Anki : はず, まま, ことにする, かどうか, ばよかった, わけ, ように…), puis tout N3 et N2 (environ 150), groupées par familles : supposer, regretter et souhaiter, cause et but, condition, concession, changement, donner et recevoir, rapporter, registre, nuance.

Ses phrases Anki sont étiquetées avec les structures qu'elles contiennent (repérage local, puis l'IA pour les cas douteux) : elles servent au palier 1 et donnent le vocabulaire des paliers 3 à 5.

### Le jugement

- Au clavier et au micro, en kana : chaque bloc de kanji accepté en kanji ou en kana, un homophone écrit autrement accepté (kuromoji, séance 3).
- Les fautes de jointure sont nommées (« il manque の avant はず »), comme dans Kotodama.
- Réponse libre (palier 3 et plus) : d'abord la liste des réponses acceptées ; sinon l'IA tranche (juste, juste mais peu naturel, faux), explique en une ligne, et la réponse est gardée pour la prochaine fois.

### Le carnet de fautes

Chaque faute est classée (jointure, particule, conjugaison, registre, vocabulaire, ordre) et rattachée à sa structure. Les fautes récurrentes deviennent des exercices du 稽古 du jour. La fiche pour Riho en tire ce qui bloque encore.

## 7. Les phrases Anki dans Keiko

Plus de cartes Trou ou Inverse sur le mot cible : c'est le travail d'Anki. Ses phrases servent à :
- donner les exemples réels des kata (palier 1) ;
- fournir le vocabulaire des phrases générées et des conversations ;
- **l'échauffement oral** (séance 3) : dire la phrase entière à voix haute à partir du français, chronométré. C'est de la production orale qu'Anki ne fait pas ; elle reste courte et optionnelle.

Le compteur 読める (phrases importées) reste ; 言える et 書ける comptent désormais les structures et phrases produites.

## 8. Le kit Japon

Konbini, restaurant et izakaya, hôtel, gare, chemin, magasin, pharmacie, problème, petite conversation. Une dizaine de blocs par situation, chronométrés (démarrer en moins de 2 s), puis une conversation à mission où l'IA joue l'employé.

## 9. Le cycle Riho

| Jour | Ce que fait Keiko |
| --- | --- |
| Lundi | Il colle le lien de l'article. L'appli en tire mots, phrases clés, structures et questions probables. Une voix le lit, puis lui le lit à voix haute ; l'appli suit et marque les hésitations. |
| Mardi à jeudi | Phrases clés et structures de l'article en kata ; questions probables à l'oral ; le 4/3/2 corrigé à la fin. |
| Vendredi | Simulation du cours : une IA professeure pose des questions sur l'article et bifurque, comme Riho. Correction à la fin. |
| Samedi, après | Débrief dicté : ce qui a bloqué, les mots qui manquaient, ce qu'elle a corrigé. Ça devient des kata et des fautes à travailler. |

Mesure d'un cours à l'autre : vitesse de lecture, temps parlé et pauses au 4/3/2, blocages au débrief.

## 10. Le journal parlé

Le soir, une minute : il raconte sa journée à voix haute (ou au clavier). L'IA corrige, propose la version naturelle, et les fautes vont au carnet. C'est la production libre la plus proche de la vraie vie.

## 11. L'écoute

- **Ses vidéos** (lundi et jeudi) : il colle le lien, l'appli découpe avec les sous-titres. Écouter sans rien voir (ralenti possible), dire ou taper ce qu'il a compris, voir le texte, la lecture, la traduction, éventuellement répéter. Les phrases ratées deviennent des exercices. Repli : coller la transcription.
- **Dictées** sur des phrases construites avec son vocabulaire et ses structures.
- **Le mode trajet** : mains libres, écouteurs. Une voix pose des questions ou dit une phrase, il répond à l'oral, l'appli juge et enchaîne. Pour le train entre Rouen et Le Havre.

## 12. La Saga en relais

Il colle le texte du jour ; l'IA en tire les structures intéressantes et cinq phrases à construire, qui entrent dans le 稽古 du jour.

Format collé (export de la Saga) : une en-tête « Saga 5 · Épisode NN · titre · date », le texte brut, puis éventuellement les mots et tournures nouveaux. Coller l'épisode coche la Saga dans l'anneau. Trois questions sur l'épisode (palier 4) s'ajoutent aux cinq phrases ; au plus cinq de ces exercices par séance, en plus des kata. Les kata du catalogue présents dans le texte sont signalés, et les mots nouveaux se copient pour Anki (mot, lecture, sens, phrase, épisode, séparés par des tabulations).

## 13. Les bilans

**La semaine** (dimanche ou lundi) : jours, minutes parlées, kata montés d'un palier, temps de réaction moyen et sa courbe, fautes en baisse. **Le cycle Riho** : progrès sur l'article, blocages, et une **fiche pour Riho** à lui montrer en début de cours.

## 14. L'interface

### Le langage visuel

- **Le jour, le carnet de dojo** : papier washi chaud (fond crème, grain très léger), encre sumi brun-noir, traits fins.
- **Le soir, la lanterne** : brun profond, lumière ambrée en halo, encre claire.
- **Le vermillon 朱, seulement pour la réussite** : un sceau (判子) qui se pose quand un kata monte de palier, quand l'anneau se ferme, quand une série est parfaite. Rien d'autre n'est en couleur.
- **Typographie** : Noto Serif JP grande pour le japonais (les phrases sont l'héroïne de l'écran), Noto Sans JP pour l'interface. Chiffres en serif.
- **Mouvement** : court (150 à 300 ms), un trait de pinceau pour les barres de progression, un sceau qui se pose pour la réussite. Jamais bloquant, réduit si le système demande moins d'animations.
- **Son** : bois et clochette, doux. Vibration courte sur Android.

### La mise en page

- **Téléphone** : une colonne, barre de cinq espaces en bas, pouce d'abord : les boutons d'action dans le tiers bas de l'écran.
- **PC** : colonne des espaces à gauche, contenu au centre, panneau de contexte à droite (structure en cours, jointures, compteurs). Raccourcis clavier partout (Entrée, Échap, 1 à 3 pour les indices).
- **Pendant un exercice** : plein écran, la barre disparaît, seule la phrase compte.

### L'écran d'un kata

En haut, la structure (grande, avec son sceau de palier). Au centre, la consigne et la phrase. En bas, la saisie ou le micro. Après la réponse : la bonne phrase, la différence sur sa réponse, la jointure en une ligne, et « suivante » sous le pouce.

### La carte des kata

Une grille par familles. Chaque structure est une case avec son nom en japonais et un sceau qui se remplit en cinq traits, un par palier. On voit d'un coup d'œil ce qu'il sait produire et ce qui reste.

## 15. Technique

- **Appli web installable** (PWA) : Vite, TypeScript, Preact. Installée sur Android (Chrome, icône sur l'écran d'accueil, plein écran, sans barre d'adresse) et sur PC (Chrome ou Edge, fenêtre à part, dans le menu Démarrer). Hors ligne pour tout sauf l'IA. Si la PWA bride quelque chose (notifications, micro), emballage APK (Trusted Web Activity) et application de bureau en plus.
- **Hébergement** : GitHub Pages, dépôt `arsenesistel-del/keiko`, mise en ligne à chaque push sur `main`.
- **Le Worker** (Cloudflare, offre gratuite) : garde la clé d'API, plafonne la dépense, récupère l'article de Riho et les sous-titres, stocke la synchro (D1). Un seul utilisateur, phrase secrète par appareil.
- **Données privées** : Anki, textes, enregistrements jamais dans le dépôt, seulement sur l'appareil et dans la base du Worker. Le catalogue des kata, générique, est dans le dépôt.
- **Micro** : Web Speech API de Chrome (une écoute continue, code de Kotodama), comparaison en kana via kuromoji, diagnostic des jointures repris de Kotodama.
- **Voix** : synthèse de Chrome d'abord ; voix neuronales par le Worker plus tard si ça vaut le coût.
- **Répétition espacée** : FSRS (`ts-fsrs`), une carte par exercice et par canal (oral, écrit).
- **IA** : API Anthropic. Haiku pour le courant (juger une variante, extraire, préparer), Sonnet pour les corrections longues, la simulation et les conversations. 1 à 3 € par mois estimés, plafond dans le Worker et dans la console.

## 16. L'espagnol

Commencé puis débranché le 15/12 (ESPAGNOL_ACTIF = false dans src/langue.ts, code gardé) : le japonais d’abord. Bascule 日本語 / Español en haut de l'accueil (localStorage keiko.langue) : en espagnol, Hoy, ses propres structures (17, de ser/estar au subjonctif) et sa propre leçon du jour, rangée à part (src/es/, clés « es: », journée.es). Le japonais n'est pas touché : sa leçon, son anneau et ses rangs restent les siens. Paliers 1 à 3 (compléter, transformer, dire), correction locale tolérante (pronom sujet facultatif, accents signalés sans pénaliser), IA via /juger langue 'es'. Micro en es-ES. Suite : plus de structures, oral libre, le R roulé.

## 16 bis. Leçon du jour et progression (15/12)

La séance du jour est une leçon numérotée (第n課), de durée réglable (courte, normale, longue). Elle se ferme par un sceau 完 plein écran ; ce qui vient après est du bonus, compté à part. L'accueil montre alors « Leçon N faite » et le chemin : leçons faites, kata maîtrisés, kata en chantier, programme de demain.

## 16 ter. Rester en japonais (15/12)

Problème n°1 en cours : passer au français dès que c'est compliqué. Deux pseudo-kata glissés dans chaque leçon (phrases de secours 逃げ道, dire autrement 言い換え) ; le 組手 et Riho virtuelle arrêtent une phrase en français et proposent de la redire ; objectif du cours : moins de 10 % de français, mesuré par l'audit 録.

## 17. Exclu

Gacha, monnaie, série qui casse, notifications culpabilisantes, contenu générique sans lien avec son japonais, exercices qui recopient Anki.

## 18 ter. 組手 Kumite, l'oral spontané (9/12)

Audit du 9/12 : tout Keiko entraîne des structures une par une, mais rien ne mesurait ni n'entraînait le vrai but, les sortir **toutes seules** en parlant. Le 組手 ferme la boucle.

- **Le round** (#/kumite) : Haruto, un ami japonais de 22 ans (Haiku, rapide), parle avec lui d'un sujet de sa vie (sa journée le soir, l'article de Riho la semaine du cours, sinon voyage, alternance, jeux…). Il amène par ses questions 4 structures que l'apprenant sait construire (`ciblesKumite`), sans jamais les dire. Six phrases de l'apprenant, au micro (appuyer, parler, relire, envoyer) ou au clavier. **Aucune correction pendant.**
- **助け舟 Je bloque** : il écrit en français ce qu'il veut dire, reçoit une phrase simple, et doit la redire lui-même. Le tour est marqué « aidé » et ne compte pas dans les mesures.
- **Le bilan** (Sonnet) : chaque phrase rendue naturelle, les structures **sorties toutes seules** (自 : cibles ou repérées sur place par `cherche`), au plus 3 **occasions manquées** (avec la phrase redite et « Travailler ce kata »), un point fort, une seule chose à travailler. Fautes et occasions vont au carnet.
- **Ce que ça change ailleurs** : un kata sorti tout seul (clé `spontane:<id>`, jours, synchronisée) compte comme une conversation réussie du palier 5 et vaut 3 de 力 ; il porte un sceau 自 sur sa case et sa fiche. Un round remplit la part Keiko de l'anneau. L'accueil et la fin de séance le proposent par défaut (avec l'IA), une fois par jour.
- **La courbe** : temps avant de parler (médiane, du silence de Haruto au premier mot) et caractères par phrase, round après round, avec la tendance des 3 derniers contre les 3 d'avant. C'est la progression visible de l'oral réel.
- Code : `src/kumite.ts`, `src/ecrans/kumite.tsx`, `src/kumite.css`, `worker/src/kumite.ts` (POST /kumite, actions tour, aide, bilan). Vérification : `npm run check:kumite`.

## 18 bis. Simplification (décidée le 7/12 au soir)

Arsène, après un premier essai : trop de cases à l'ouverture, des îlots qui ne se tiennent pas, un mur en production. Ce qui change, dans l'ordre :

1. **Accueil épuré** (fait, PR #31) : le 稽古 du jour, la trace du jour (Anki, Saga, Keiko ; vidéo et texte en plus, pour la trace de l'effort), la semaine, et au plus une proposition selon la semaine type. Le reste va dans **道 Outils**. La Saga sort du 稽古 (elle fait déjà ses cartes Anki).
2. **L'oral d'abord** : le micro par défaut ; on parle, on relit, on envoie soi-même (PR #30). L'écrit vient après.
3. **Les béquilles** (fait, PR #32) : au début d'un kata, l'aide est déjà affichée (jointure, début de la réponse), puis elle tombe à mesure des réussites sans aide ; on voit combien il en reste. Quand une béquille tombe, le verdict le dit (杖). À l'oral, après une faute, Keiko dit la bonne phrase pour que l'oreille garde le modèle avant de redire.
4. **Tout dans la séance du jour** (fait) : l'onglet Outils disparaît (Arsène n'y irait jamais ; il reste joignable depuis le Carnet, « Tous les outils »). Le 稽古 compose lui-même : les kata, deux phrases **聞 Répète** glissées au tiers et aux deux tiers (entendues, puis redites au micro ou tapées), les phrases clés de l'article de Riho pendant 8 jours après son ajout (2 par séance, palier 3), et à la fin une seule proposition **Pour finir** selon la semaine type (vidéo le lundi et le jeudi, l'article, sinon le journal parlé). Code : `src/seance.ts`.
5. **Le compagnon** (fait le 8/12, `src/ui/compagnon.tsx`) : un esprit renard en pixel art, dessiné sur canvas. Huit formes liées au rang : 狐火 étincelle, 子狐 renardeau, puis 2, 3, 4, 5, 7 et 9 queues (pointes en flamme, feux follets, aura, pelage blanc et or au 九尾). Il marche sur le bord du 稽古 à l'accueil (il dort tant que rien n'est fait dans la journée), au-dessus de la réponse pendant la séance (saute quand c'est juste, hoche quand c'est faux, s'enflamme avec la série), en grand sur la page du rang. Masquable dans le Carnet.
6. **La progression visible** (fait le 8/12, `src/rang.ts`) : le rang, de 十級 à 十段, monte avec le 力. Chaque palier acquis donne son numéro (Remettre 1 … Placer 5), double s'il est acquis au micro seul ; le kit Japon donne 1 pour 2 phrases. Rien ne redescend. Bande du rang sur l'accueil et le Carnet, page `#/rang` (échelle, sources du 力, mur des kata), jauge et cérémonie 昇級 en fin de séance.

## 18. Plan des séances

Une séance par fil, sur sa branche, fusionnée dans `main` à la fin. À partir de la séance 3, ses retours passent avant le plan, et une séance sur trois commence par eux.

| Séance | Contenu | Ce qu'Arsène fournit |
| --- | --- | --- |
| 0 | Analyse Anki, dépôt, squelette | Fait |
| 1 | Hub, import Anki, cartes au clavier, FSRS | Fait |
| 2 | **Refonte de l'interface** (cinq espaces, téléphone et PC, sceau, nouveau Aujourd'hui) et **kata** : catalogue de départ, carte des kata, paliers 1 et 2 au clavier, 稽古 du jour | Fait |
| 3 | **Le micro** : tout à l'oral, kuromoji, temps de réaction, diagnostic des jointures, son et vibrations ; interface simplifiée (trois espaces tant que 聞 et 話 sont vides, clavier par défaut) | Fait |
| 4 | **Le Worker et l'IA** : clé, plafond, synchro téléphone et PC ; palier 3 Construire jugé par l'IA ; carnet de fautes | Fait (serveur keiko.keiko-575990.workers.dev, Haiku 5.5, plafond 5 $/mois) |
| 5 | Palier 4 Répondre (questions entendues), catalogue étendu à tout N3, placement initial | Fait : palier 4, placement, 160 kata (10 N3 en 5 bis, 10 au 2e lot : causatif, passif, てもらう, べき… ; 10 au 3e lot : ながら, ずに, しかない, によって, わけだ… ; 10 au 4e lot : ようと思う, かわりに, 最中に, はずがない, ばいい… ; 10 au 5e lot : によると, にとって, として, わりに, っけ… ; 10 au 6e lot : たとたん, てたまらない, にしては, に対して, くせに, につれて… ; 10 au 7e lot : ということだ, はもちろん, に関して, ても構わない, かのように, さえ… ; 10 au 8e lot : そうだ, すぎる, やすい… ; 10 au 9e lot : くらい, こそ, だらけ, なんて, 一方だ, ずにはいられない… ; 10 au 10e lot : 合う, 直す, 込む, 続ける, たて, つつある, て以来, たきり, っこない, ところに ; 10 au 11e lot : としたら, としても, に限る, に限って, を通して, をこめて, にしたがって, に沿って, ばかりか, ものだから ; 10 au 12e lot : ても仕方がない, そうもない, どころか, たらどう, 気がする, ずつ, ふうに, 向け, に加えて, をきっかけに ; 10 au 13e lot : ないことには, によっては, てでも, さ, だって, をもとに, なんか, ことから, からには, にしても ; 10 au 14e lot : ぶり, うえに, おそれがある, たところで, とか, ほうがましだ, ことに, にかかわらず, 限り, ほど～はない). 130 kata : le N3 courant est couvert |
| 6 | Kit Japon | Fait : 9 situations, 90 phrases, conversations à mission (Sonnet 5.5) |
| 7 | Conversations à mission (palier 5) et journal parlé | Fait : palier 5 « Placer » (2 conversations), 日記 journal parlé, dictée au micro |
| 7 bis | **Finition visuelle, niveau vraie appli** : système de design revu (typo, espacements, icônes, couleurs), transitions et micro-animations, états vides et chargements, retours tactiles, écrans revus un par un sur téléphone et PC, comparés à des applis de référence | Fait : piste « encre + vif » choisie le 7/12, 4 passes (couleurs, typo, relief, familles ; exercice ; conversations, article, journal, Carnet, PC ; mouvements, attentes, états vides) |
| 8 | Cycle Riho 1 : article, lecture suivie, phrases clés, 4/3/2 | Fait : articles de meikasensei.com (flux + lien), analyse Sonnet, lecture suivie au micro, phrases clés, questions probables, 4/3/2 corrigé |
| 9 | Cycle Riho 2 : simulation du vendredi, débrief, fiche pour Riho | Une semaine de cours |
| 10 | Écoute des vidéos YouTube | Fait (7/12) : 観 une vidéo, sous-titres japonais cherchés par le serveur (ou transcription collée, ou tranches de 10 s), passages en boucle, vitesse ×0.75 et ×0.5, dictée du passage. À vérifier avec une vraie vidéo |
| 11 | Dictées et mode trajet | Dictées faites (7/12) : 8 phrases (kata, Anki, Riho), correction en kana, bouton plus lent. Mode mains libres fait (7/12) : à voix haute (micro juge) ou discret (réponse après 7 s) |
| 12 | Saga en relais, passerelle vers Anki (étiquettes, AnkiConnect sur PC) | Fait : écran 物 La Saga (coller l’export, coche l’anneau), /saga (Sonnet) : tournures, 5 phrases et 3 questions dans le 稽古, kata repérés, mots copiés pour Anki (TSV). AnkiConnect plus tard |
| 13 | Bilans, courbes, missions, défi de la semaine | En partie (8/12) : 週 Ta semaine (`src/bilan.ts`) : défi de la semaine (6 sortes), écarts à la même période de la semaine d'avant, courbe sur 8 semaines. À régler après deux semaines d'usage |
| 14 | Vraie appli : installation soignée, raccourcis, notifications douces, hors ligne complet, APK si utile | En partie (7/12) : bouton Installer (Carnet), raccourcis de l'icône, raccourcis clavier PC (?), dictionnaire gardé hors ligne, rappel du soir à 20 h (Web Push, cron du Worker, seulement si rien fait). Reste : APK si utile |
| 15 | Catalogue N2 complet, voix de qualité | En cours (9/12) : champ `niveau: 'N2'`, kata N2 après tout le N3 et à part sur la carte (puce N2). 1er lot (`catalogue-n2a.ts`) : ざるを得ない, 次第, にもかかわらず, ものの, かねない, からといって, だけあって, ばかりに, ことなく, に越したことはない. 2e lot (`catalogue-n2b.ts`) : をはじめ, に応じて, に伴って, はともかく, つつも, かねる, 上で, にほかならない, ものなら, といっても. Choix de la voix fait le 8/12 |
| 16 | Revue générale après un mois d'usage | Ses retours |
| 17 à 20 | Espagnol : moteur multilingue, kata espagnols, conversations | Son niveau actuel |
| 21 et plus | Ce que l'usage demande | |

## 19. La voie (21/12) : comment Keiko évolue

Question d'Arsène (19/12) : qu'est-ce que l'appli apporte dans le temps, est-ce que ça diffère de Duolingo ? Réponse : **守破離**. Suivre la forme, s'en détacher, la quitter. Keiko aide de moins en moins, et ça se mesure.

| Étape | Lieu | Pour la passer | 乱取り par leçon |
| --- | --- | --- | --- |
| 1 守 | 里 Le village | 10 structures commencées, 5 au palier 2 | 0 |
| 2 守 | 杉道 Le chemin des cèdres | 20 au palier 3, 150 phrases dites justes sans indice | 1 |
| 3 破 | 峠 Le col | 40 au palier 4, 3 s ou moins avant de parler (meilleure semaine) | 2 |
| 4 破 | 海 La côte | 25 structures sorties seules en 組手, 10 % de français ou moins sur trois rounds | 4 |
| 5 離 | 都 La capitale | (la dernière) | 6 |

- **乱取り** : une phrase déjà réussie revient sans dire quelle structure utiliser. Elle prend la place d'un exercice guidé, la leçon ne s'allonge pas.
- **Les preuves** : une faute du carnet, réussie plus tard sans indice. Une par jour sur l'accueil.
- **La capsule de voix** : une minute par mois, même question, rien de corrigé, à réécouter des mois plus tard.
- **Le paysage** : l'étape donne le lieu, l'heure le ciel, la date la lune et la saison. Pas de nouvelle monnaie ni de nouveau compteur : tout vient des acquis existants, et rien ne redescend.

## 20. Un seul monde (22/12)

Retour d'Arsène : le fond est là, la forme reste brute ; le renard a « un museau chelou » et n'est plus facile d'accès.

- **Le renard.** Deux causes : sur l'accueil il passait à 45 % d'opacité (le paysage est un bouton, il croyait gêner), et sa tête couchée était dessinée à part, sans truffe. Il a maintenant une seule tête (oreilles à pointe sombre, arête droite, truffe au bout, œil de deux pixels), la même dans toutes les poses, une lumière venue d'en haut et un trait d'ombre devant ses queues. Hors séance il reste opaque et touchable, sauf devant le bouton principal et les champs.
- **Ses perchoirs.** `data-perchoir` marque les cartes où il peut se poser. Sur téléphone, sa place est sur « Ta voie », près du pouce ; réveillé, il change de perchoir tout seul. On peut l'emporter (tirer franchement) et le lâcher : il tombe sur la carte du dessous. Vérif : `npm run check:renard`.
- **Le paysage partout.** `src/ui/scene.tsx` : une bande derrière le titre de Kata et Carnet, un horizon pâle au bas des leçons et des outils. Un vol de grues passe le jour, une étoile filante la nuit.
- **Les surfaces.** `src/monde.css`, importé en dernier : ombres chaudes au lieu des filets, barre du bas flottante avec un galet qui glisse, boutons en galets, structures du jour en mots à l'encre, cases de kata teintées par famille.
- **La leçon.** Micro rond sous le pouce, indice à gauche, « Je sèche » à droite ; le clavier est sur la bascule en haut. Tout tient sans défiler sur un petit téléphone.
- **Le Carnet.** Un seul panneau de chiffres, et cinq semaines de pratique en ronds d'encre (plus la journée a compté, plus le rond est grand).

## 21. Le rythme (22/12)

Audit du 22/12. Une simulation de six mois avec le vrai moteur (une leçon normale par jour, à l'oral, 80 % de réussite) montrait que les
révisions prenaient toute la leçon au bout de quelques semaines : 20 structures commencées sur 180 en six mois, 9 à 65 % de réussite.
Après correction : 46 et 40. C'est un modèle (réussite constante, un jour sans exception), pas ses données : l'ordre de grandeur compte, pas le chiffre.

- **引き継ぎ La relève** (`releve`) : un palier acquis fait taire les révisions des paliers d'en dessous. Répondre (palier 4) continue de se réviser.
- **Étalement** (`RYTHME`) : trois révisions par structure et par leçon, une seule si elle est acquise jusqu'à Répondre ; les phrases à côté des
  kata (Riho, secours, 乱取り) prennent au plus un quart de la leçon et sortent après deux jours réussis.
- **Places gardées au neuf** (`neufsMin` dans `lecon.ts`) : 3, 4 ou 6 selon la durée, moitié moins si le retard dépasse trois leçons.
- Les restes d'un palier déjà acquis n'entrent plus dans la leçon ; ils restent sur la page du kata.
- **Besoins** (`besoins` dans `seance.ts`) : les occasions manquées des 組手 des dix derniers jours, puis les structures de l'article de Riho,
  passent devant l'ordre du catalogue. La présentation dit pourquoi.
- Le 力 ne redescend pas : un palier acquis à l'oral entraîne le doublement de ceux d'en dessous.

Cohérence, le même jour : lectures courantes corrigées (`lectures-courantes.ts`, écarts avec le catalogue : 342 → une soixantaine) ; IA injoignable =
« À toi de voir », jamais une faute d'office ; un seul compte d'exercices partout (`leconEtapes`, une rafale vaut une étape) ; défi « Parler librement ».

## 22. Le renard, vraiment (22/12)

Arsène voyait encore « une gueule allongée », absente de l'aperçu. La vraie cause : le **rouleau** à livrer au 型 (après un palier) était tenu dans la gueule. Crème, au ras du museau, il se lisait comme un long bec, et la garde-robe ne le montrait pas.

- **Règle** : rien de ce qu'il porte ne prolonge son museau, et rien ne passe sous ses pattes. `src/familier/familier.test.ts` le vérifie pour chaque accessoire dans chaque pose (exceptions voulues : masque de tengu, tête de lion, lanterne, livre).
- **Ce qu'il porte** : rouleau attaché sur le dos (ruban rouge), pinceau derrière l'oreille, brochette plantée comme une bannière, sabre en travers du dos (il passait sur l'œil), lunettes rondes, capuche lisible le soir. `DOS` donne la place du dos selon la pose, `TETE_DY` celle de la tête.
- **Formes** : assis ou couché, les queues s'ouvrent en éventail au lieu de se confondre en une seule ; debout, l'éventail s'arrête avant la nuque. Pas en quatre temps, pattes du fond dans l'ombre, tête qui suit le pas, respiration.
- **Interactions** : on le lance (élan, gravité, rebonds, bords de l'écran), il se pose sur la carte où il tombe ; trop secoué, il a le tournis. Double toucher loin de lui : il vient. Longue caresse : il se couche en ronronnant. Avec un rouleau : il dit pourquoi, on le retouche, il file le livrer au 型. Il ne se pose plus derrière la barre flottante.
- **Barres d'Android** : l'ambiance est posée dans `index.html` avant le premier affichage (plus d'éclair blanc le soir). La barre du bas d'une appli installée dépend peut-être de la couleur fixe du manifeste : à vérifier sur le téléphone.
- **Le sceau du lieu** est suivi de son nom et de l'étape.

## 23. La leçon tient à l'écran (22/12)

Capture d'Arsène : 誕生日に何がほしい？ en colonne, un morceau par ligne, et l'en-tête coupé.

- **Cause** : `TexteJa` rendait des `<ruby>` et des `<span>` sans enveloppe ; dans une boîte flex, chaque morceau devenait une ligne. Il rend maintenant un seul `<span class="texte-ja">`.
- **Sur téléphone** : l'en-tête, le micro et la feuille du verdict restent à l'écran, chaque exercice commence en haut, la bonne réponse défile au-dessus de la feuille si elle est cachée. Le japonais va à la ligne entre les groupes de mots (`word-break: auto-phrase`).
- **Le renard** attend dans la feuille du verdict (`data-sol="verdict"`), et s'efface devant le texte de l'exercice.
- Vérif : `npm run check:affichage` (13 exercices, trois formats, micro et clavier).

## 24. 基本 Les règles de base, et le retour (22/12)

Demande d'Arsène : il ne voit pas s'il progresse, et des règles simples, connues en lisant, ne sortent pas à l'oral.

- **基本 (`src/kihon.ts`)** : 19 règles, 8 phrases courtes chacune. `regleDeLaFaute` retrouve la règle derrière une faute du carnet, d'où qu'elle vienne (kata, journal, 組手), par l'écart entre ce qu'il a dit et la correction, puis par l'explication de l'IA. Sans certitude, elle se tait.
- Une règle est **en travail** à partir de deux fautes en 30 jours (une seule peut venir du micro). Elle **tient** après 3 jours où la série passe : au plus une faute, la moitié lancée en moins de 3 s. Deux fautes ensuite, et elle revient.
- **Dans la leçon**, la série prend la place de la rafale, sans l'allonger : 4 phrases sur la règle, 2 sur d'autres. Sans règle repérée, elle fait le tour de celles jamais vues. Un jour sur trois, la rafale ordinaire garde sa place ; en bonus aussi.
- État : clé `kihon:<règle>` dans les cartes (`nets` = jours réussis), donc synchronisé et daté.
- **振り返り Le retour (`src/retour.ts`, `ecrans/retour.tsx`)** : sur l'accueil, une phrase d'évolution, ce qui tient, ce qui revient, ce que Keiko fait. La phrase dit aussi quand rien ne bouge. Page `#/retour`.
- **Points à 2, 4 et 6 semaines** du premier jour travaillé : annoncés sur l'accueil une semaine ou jusqu'à la lecture, recalculés aux dates passées (`cartesAu`), chacun face au précédent.
- **Accès de Claude** (`src/acces.ts`, `worker/src/lecture.ts`) : Keiko crée une clé de lecture, le serveur n'en garde que l'empreinte, et elle n'ouvre que `GET /resultats`. À chaque synchro, l'appli y dépose l'export filtré. Fermer l'accès efface clé et copie. La clé va dans les secrets réseau de l'environnement, jamais dans le chat ni le dépôt.
- **Export** : le même contenu en fichier .txt (le partage Android refuse le .json) de chiffres et de fautes d'exercice. Ce qu'il dit librement, ses cours, ses articles et son Anki n'y vont pas (test). Le fichier ne doit jamais entrer dans ce dépôt public.
- Vérif : `npm run check:retour`.

## 25. 準備 Le dossier du cours (22/12)

Demande d'Arsène : pour le prochain article de Riho, une préparation plus poussée que celle que l'appli génère seule. Le cours est à l'oral et il repasse au français dès que l'idée se complique : tout le dossier se dit, rien ne se lit seulement.

- **Un dossier** (`src/dossiers/<id>.ts`, type dans `src/dossier.ts`) est écrit à la main pour un article. Il se reconnaît par le lien, ou par le texte collé. Il remplace mots, phrases, tournures, questions et trame de la préparation automatique (`enrichir`), donc la leçon, l'écran de l'article et la Riho virtuelle en profitent.
- **Le texte de l'article n'est jamais dans ce dépôt public.** Le serveur va le chercher sur le site de Riho. `useDossier` pose le dossier dès l'ouverture de Keiko et demande le texte ; sans IA, le reste se travaille quand même.
- **Cinq étapes** : le texte ; ses tournures (la règle, le piège, des phrases) ; les idées compliquées, 噛み砕く (une idée trop longue, trois petites phrases avec appui, puis d'une traite) ; la conversation (la question s'entend avant de se lire, Riho rebondit, le français est arrêté sans être corrigé) ; la répétition (ses questions pour elle, les vœux, puis la Riho virtuelle).
- **Reprises** : une phrase ratée revient à la fin de l'étape, puis au début de la suivante. L'avancée (`SuiviArticle.dossier`) se synchronise ; la position dans une étape reste sur l'appareil.
- **懐 La feuille de poche** (`#/dossier/feuille`), à garder ouverte pendant le cours : l'article en cinq phrases, ses avis, ses propres réponses corrigées, ses questions, de quoi rester en japonais.
- **Lire d'abord (23/12)** : « Lire l'article » est le bouton principal de la carte d'accueil et du sommaire tant qu'il n'a pas été lu (`faites.lecture`, hors des cinq étapes), puis « J'ai lu » mène à l'étape du jour. Si le texte manque, l'écran va le chercher tout de suite, dit ce qui coince, et propose de réessayer ou de coller.
- **Lu par une voix de femme** : tout l'écran de l'article passe par `parler(…, 'riho')`, la phrase suivante préparée d'avance (`preparerVoix`). Sans voix choisie, le genre passe avant l'accent : jamais Riho avec la voix d'Haruto si le compte a une voix de femme. Les leçons gardent la voix d'homme.
- **Pour un autre article** : écrire `src/dossiers/<id>.ts`, l'ajouter à `DOSSIERS`, donner `debut` et `cours`. Les tests vérifient les lectures, la longueur des morceaux et que chaque modèle est jugé juste.
- Vérif : `npm run check:dossier`. Les autres vérifications s'en passent avec `keiko.dossier = 'non'`.

## 26. Après la première lecture des résultats (22/12)

Leçons tirées des vrais résultats (les chiffres n'ont pas leur place ici, le dépôt est public) :

- **Peu de structures ouvertes.** Une structure presque sue barrait la route aux suivantes. À partir du palier 2 acquis (`RYTHME.presqueSue`), elle ne prend plus l'une des deux places actives : elle finit à raison d'une phrase neuve par leçon. Le palier 1 s'acquiert en trois réussites, sans attendre un deuxième jour. Simulation depuis l'état réel, sur six semaines : environ un quart à un tiers de structures ouvertes en plus, sans retard qui gonfle.
- **Trop de fautes venaient des à-côtés.** Leur part passe d'un quart à un huitième des révisions, une troisième phrase d'une famille n'arrive pas tant que deux ne sont jamais sorties justes, et 言い換え attend l'étape 2 de la voie.
- **Les règles de base** : `regleDeLaFaute` repère aussi les ば qui n'existent pas (出てば, 食べば), の / な devant はず, ください sans verbe en て, et une 19e règle, に pour celui qui agit (～てほしい, ～てもらう).
- **Des verdicts injustes** : une amorce en « … » se juge seule, et le h de ほしい avalé compte juste avec un mot sur la prononciation.

### 活用 L'échauffement (`src/katsuyo.ts`, `src/ui/formes.tsx`)

Une minute au début de chaque leçon : dix verbes, une intention (« si je… », « je peux… »), et la forme à dire. Douze formes, trente-sept verbes avec leur complément. Tout se juge sur place, au son, pendant qu'il parle : dès que la forme est là, la suivante arrive, sans bouton. Ratée, elle montre la règle **sur ce verbe** (« 飲む : む devient め, puis ば »), puis revient une fois à la fin. Deux formes visées à la fois, trois autres pour ne pas répondre machinalement ; une forme tient après trois jours justes et en moins de 3 s (clés `forme:<id>`), puis se revérifie toutes les deux semaines. La particule fautive est signalée sans casser le verdict : ce n'est pas elle qu'on travaille ici. Aussi sur #/formes, depuis « Ton retour ». Vérif : `npm run check:formes`.

### Le français du cours devient un exercice (`exercicesCours`, `src/cours.ts`)

Ce qu'il a dit en français pendant le cours enregistré, que le bilan traduit déjà, entre dans les leçons : deux phrases neuves à la fois, pendant trois semaines, avec leur propre part de révisions. Elles ne figurent pas dans le fichier de résultats.

## 27. 箱庭 Le jardin (23/12)

Demande d'Arsène : un très gros travail, poussé plus loin que d'habitude. Le constat : il connaît les règles en lisant, elles ne sortent pas en parlant, et les phrases sans contexte l'ennuient. Le jardin est un petit monde en 3D qui fait **exactement** ce qu'il dit en japonais. La particule fautive ne reçoit pas une croix : 魚が猫を食べる, et le poisson avale le chat.

- **Une scène** : le jardin la rêve (couleurs passées, sans un mot), puis revient à la réalité. Il la dit, elle arrive. Si la phrase est juste mais dit autre chose, c'est cette autre chose qui arrive, avec « Tu as dit ». Si la phrase est fausse, le renard ne comprend pas et demande (誰に？, ん？) : on le pousse à se corriger, la forme juste n'arrive qu'au deuxième essai.
- **Aides** : un indice, le sens, la phrase. Rien n'est minuté. « C'est dit » envoie, jamais tout seul.
- **Neuf chapitres de six scènes** : て, が・を・に・で, le potentiel (28/12, section 34), ～に～てほしい, ～ば (la règle posée reste vraie dans le monde), ～はず (deviner ce qui est caché), 開ける・開く, puis la nuit et le mélange. Ensuite, des scènes neuves sans fin, centrées sur ce qui a raté.
- **Aucune IA, aucun coût, marche hors ligne.** `phrase.ts` découpe et comprend, `monde.ts` applique (déterministe, testé), `defis.ts` compose et juge, `monde3d/` dessine (three.js, chargé seulement à l'ouverture, 163 Ko compressés). Le jugement compare l'état du monde, pas la phrase : toutes les bonnes façons de le dire comptent.
- **Dans la leçon** : un jour sur deux, à la place de la rafale et sans l'allonger. Il est dû dès qu'il n'y en a eu ni aujourd'hui ni la veille (`jardinDu`), donc un jardin manqué revient le lendemain. Une leçon commencée avant une mise à jour le reçoit en la reprenant (`rattraperJardin`). Sur l'accueil, aucune entrée de plus : il passe par « Pour finir » tant que le premier chapitre n'est pas fini, puis les jours sans jardin. Le jardin libre (`#/jardin`) est aussi dans les outils.
- **Fautes** : au carnet sous `jardin:<scène>`, avec la règle déjà nommée ; elles nourrissent donc 基本 et le retour. Les temps de parole ne sont pas comptés dans la vitesse des points à 2, 4 et 6 semaines, pour rester comparables.
- **Ajouter un mot ou un verbe** : `lexique.ts`, puis sa règle dans `monde.ts` et son geste dans `monde3d/scene.ts`. Les tests vérifient que chaque modèle est compris, faisable et jugé juste.
- Sans WebGL, la leçon garde sa rafale (`webgl.ts`).
- Vérif : `npm run check:jardin` (téléphone jour et soir, PC). `window.keikoFige` arrête l'horloge de la scène pour les captures.

## 28. 覚え書き Les fiches mémo (23/12)

Demande d'Arsène, après une leçon bien plus dure que les autres : « des petites fiches mémo, il faudrait que je révise ».

- **Une fiche** (`src/fiches.ts`) : une idée en une phrase, un petit tableau, le piège. 19 règles de base écrites à la main (`TABLEAUX`), les formes de l'échauffement qui n'ont pas déjà leur règle (tirées de la même conjugaison), et une fiche par structure du catalogue (ses jointures).
- **La pile du jour** vient seulement de ce qui a raté ces quatorze derniers jours : les fautes du carnet (la règle si elle est reconnue, sinon la structure), les « Je sèche », les formes ratées à l'échauffement. Cinq fiches au plus, ce qui revient le plus souvent d'abord.
- **On cherche avant de lire** : la phrase ratée en français, puis on retourne la fiche. « À revoir » la remet à la fin, « Je l'ai » la range. Ni micro, ni chrono, ni note : c'est le moment calme.
- **Elle disparaît** quand elle a été sue du premier coup deux jours différents depuis la dernière faute. Une nouvelle faute la ramène. Clé `fiche:<id>` dans les cartes, donc synchronisée ; elle ne compte ni dans le 力, ni dans les points d'étape.
- **Pas un second Anki** : jamais de vocabulaire, seulement des règles.
- **Dans la leçon (27/12)** : sous le bouton, il les oubliait. Deux fiches (`fichesLecon`) arrivent d'elles-mêmes au milieu, avant la rafale : une pause sans micro d'une minute à peine. Elles sont choisies en y arrivant, donc ce qui vient de coincer peut déjà y être ; celle de la règle expliquée le jour même attend. « À revoir » ne la ramène qu'une fois. Jamais en bonus. Les autres exercices et leur dosage ne changent pas. Journal : `fiches`, `fichesSues`.
- **Sur l'accueil**, une ligne seulement une fois la leçon faite, et s'il en reste à relire. Toutes les fiches, en aide-mémoire : Carnet, sous les fautes, et « Ton retour » (`#/fiches/toutes`).
- **La leçon quittée pendant les reprises** : quand il ne restait que des fautes à reprendre, partir laissait la leçon non comptée. Elle est maintenant faite dès la dernière étape (`etapesFinies`), et l'accueil répare celle du jour.
- Vérif : `npm run check:fiches`.

## 29. 決まり La règle du jour et 先生の言葉 Les phrases de Riho (26/12)

Demande d'Arsène après un cours enregistré : il lit et comprend bien, mais parle au feeling, sans jamais avoir posé les règles, et ne garde rien des phrases que sa professeure lui donne. Il veut ritualiser certaines tournures, quitte à allonger la leçon.

- **決まり** (`src/regles-cours.ts` le contenu, `src/regles.ts` la progression, `src/ui/regle.tsx`) : douze règles écrites à la main, une neuve par jour, en tête de la leçon. Quatre temps, environ cinq minutes : comprendre (deux ou trois pages qu'on touche pour les entendre), vérifier du doigt (le pourquoi à chaque fois), dire (huit questions, la suivante arrive dès que c'est juste, une ratée revient à la fin), puis deux phrases vraies sur sa vie. L'IA y juge le japonais, jamais le contenu ; sans elle, on compare avec l'exemple.
- **Rappel** : les jours suivants, deux questions par règle (quatre au plus avec une règle neuve, six ensuite), jusqu'à trois jours justes, avec au moins une réponse partie en moins de quatre secondes. Le jour de la découverte ne compte pas. Clé `regle:<id>`.
- **Dosage** : la règle neuve prend la place de l'échauffement 活用, qui revient quand les douze sont ouvertes. Une règle par leçon, comptée en règles et non en dates : un jour sauté ne fait rien perdre. Jamais en bonus. Le moteur (section 21) n'est pas touché. Simulé dans les tests : tout tient en moins de trois semaines si tout est réussi, et une règle qui coince n'arrête pas les autres. La leçon normale passe d'environ 14 à 20 minutes.
- **Les nombres** : le micro écrit 6日 même pour une mauvaise lecture. Keiko ne peut donc pas juger la lecture : elle l'affiche et la fait entendre après chaque réponse, et le dit.
- **先生の言葉** (`src/redites.ts`, `src/ui/redites.tsx`, `#/redites`) : au tiers de la leçon, sept phrases au plus, dont trois neuves au plus. Une neuve s'écoute et se redit avec le texte, puis de mémoire en fin de série. Quand Riho avait posé une question, sa voix la repose. Après un premier jour réussi, on demande la même tournure avec une autre idée : c'est la tournure qu'on veut automatique, pas la phrase. Écarts d'un puis deux jours ; trois jours réussis, elle vient seule, puis une vérification quatorze jours plus tard. Une phrase dite autrement est relue par l'IA à la fin. Clé `redite:<id>`.
- **D'où elles viennent** : du bilan d'un cours enregistré (champ `riho`, douze au plus), ou d'un lien fait par `scripts/paquet.mjs` à partir d'un fichier gardé hors du dépôt. Le contenu est dans l'adresse, après le # : l’ouvrir ne l’envoie à aucun serveur. Une fois ajoutées, elles suivent la synchro entre ses appareils, comme le reste. Aucune phrase de cours dans ce dépôt ni dans les résultats exportés.
- `SerieOrale` (`src/ui/serie-orale.tsx`) est la série à voix haute commune à 活用, 決まり et 先生の言葉.
- Accès : « Ton retour », « Ce que tu rends automatique ». Aucune entrée de plus sur l'accueil.
- Vérif : `npm run check:regles`.

### La synchro n'efface plus rien (27/12)

Au retour du serveur, la synchro réécrivait sur l'appareil l'état d'avant son départ : ce qui était arrivé pendant l'attente (phrases ajoutées par le lien, fin de leçon) disparaissait au rechargement. Elle fusionne maintenant avec l'état du moment, et une synchro demandée pendant une autre part juste après. Un lien ouvert dans un navigateur sans leçons le dit, et `#/redites` a « Coller un lien ». Vérif : `npm run check:synchro`.

## 30. Le renard refait (27/12)

Demande d'Arsène : le petit bonhomme était « pas très détaillé », ses animations « basiques » ; tout pouvait être repris, dessin, mouvements et interactions. Et sur sa capture, il cachait le bouton « Lire l'article ».

- **Un corps en volumes, à l'arrivée en pixels** (`src/familier/rendu.ts`, `corps.ts`) : boules, œufs et tubes posés dans l'espace, aplatis sur une grille deux fois plus fine qu'avant, ombrés en cinq tons, avec un trait autour. Il se tourne donc vraiment (demi-tour en passant de face), sa tête suit ce qu'il regarde, ses queues ont du poids. Pas de WebGL ; environ 1 ms par image, 4 ms sur un processeur quatre fois plus lent.
- **41 mouvements** (`squelette.ts`) : une fonction du temps vers une quarantaine d'angles et de distances. On passe de l'un à l'autre sans coupure : l'écart avec la nouvelle posture fond tout seul. Ajouter un mouvement : un nom dans `Mouvement`, un cas dans `posture`, sa durée dans `DUREES`.
- **La tenue** (`parure.ts`) est accrochée au squelette : elle suit la tête, le cou ou le dos. Les 27 objets sont redessinés. Rien ne prolonge le museau (testé).
- **Ce qu'il fait** (`familier.tsx`) : une file de scènes (`jouer`). Le nez le fait éternuer, la tête appelle la caresse, la queue le fait tourner, le ventre le met sur le dos. Il fait sa toilette, s'étire, lit, chasse, attrape un flocon ; l'hiver la neige se pose sur lui et il s'ébroue. En leçon il est plus petit, assis, réfléchit si la réponse tarde, hoche la tête après une faute, danse et salue à la fin.
- **Il ne cache rien** : `obstacles` relève les lignes de texte et les petits boutons au-dessus de son sol ; il se place à côté. Sans place, il change de carte ou passe derrière le bord, où seules ses oreilles dépassent. Quand la page défile, il se baisse derrière la barre.
- **Vitrines** : les vignettes de la garde-robe sont figées et ne bougent que touchées, celles des traînées à douze images par seconde.
- Vérif : `npm run check:renard` (dont « il ne reste jamais devant un texte »), `node scripts/check-familier.mjs`, tests du corps dans `familier.test.ts`.

## 31. Le monde du renard (27/12)

Arsène trouvait le décor « bien, mais un peu plat » et voulait que le renard y vive. Le paysage de la voie est entièrement refait dans la même matière que lui (`src/monde`), même grain de pixel, mêmes volumes.

- **Le relief.** Chaque chose (maison, torii, cèdre, pagode, barque) est un modèle en volume, rendu une fois par angle puis gardé en image. Le sol est peint une fois et posé ligne par ligne, chacune à sa vitesse : c'est ce qui donne la profondeur sans WebGL. Une chose à la profondeur `f` (1 devant, 0 à l'horizon) fait `f` fois sa taille.
- **Les cinq lieux** (`lieux.ts`) : village, chemin des cèdres, col, côte, capitale. L'heure donne la lumière, la date la saison, la lune et le temps du jour (`meteoDu` : neige, pluie, vent, brume, pétales, feuilles). Essais : `?etape=`, `?heure=`, `?saison=`, `?meteo=clair|chute|pluie|vent|brume`.
- **La vie** (`vie.ts`, `betes.ts`) : rafales de vent, fumées, chat, cerf, lapin, hibou, moineaux, grues, crabes, poissons, passants avec ombrelle ou lanterne, feux d'artifice le soir quand la leçon est faite. Tout répond au doigt.
- **Le renard dedans** (`promeneur.ts`) : une scène est une fonction génératrice qui rend des pas (aller, faire, sauter). Il dort sur le toit ou près du feu, passe sous le torii et s'y perche, plonge dans le tas de saison, allume les lanternes, roule un bonhomme de neige de visite en visite. Rien de fait aujourd'hui : on le trouve endormi dans le paysage. Sinon il y part une minute, puis revient sur ses cartes.
- **Toucher.** Glisser fait tourner le regard, une touche fait jouer ce qui est dessous et le renard accourt. De haut en bas, c'est la page qui défile. Le nom du lieu ouvre la voie.
- **Les formes.** 狐の間, onglet 形 : reprendre une forme déjà atteinte. Le rang et l'évolution ne changent pas, et une évolution ramène toujours à la forme du rang. Une seule ancienne forme, différente chaque jour et jamais celle qu'il porte, vit au loin. Deux réglages coupent les promenades et l'ancienne forme.
- **Coût.** 30 images par seconde sur l'accueil, 20 derrière les titres, 11 derrière une leçon, rien quand on ne le voit pas. Peinture par tranches de 7 ms. Mesuré : environ 10 ms par image avec un processeur bridé quatre fois. Avec le réglage « réduire les animations », tout est fixe.
- Vérifs : `npm run check:monde`, `monde.test.ts`. Les autres contrôles coupent les promenades (`lancer({ sorties })`).

## 32. ガチャ et 着替え (28/12)

Demandes d'Arsène : habiller le renard sans aller chercher un menu, et un vrai gacha, bien fourni, alimenté par les leçons. Il lève ainsi l'ancienne règle « pas de monnaie », pour les cosmétiques seulement. La leçon n'est pas touchée.

- **Les règles du jeu.** Rien ne s'achète. Rien de ce qui se gagnait avant (paliers, jours, rang, saisons) n'entre dans la machine, et les formes restent liées au rang. 175 lots nouveaux : 45 pelages, 14 silhouettes (姿 : chat, lapin, kirin…), des accessoires sur sept places dont dos, pattes et queue, 12 auras (後光), 16 traînées, 16 décors animés.
- **Les jetons** (`src/gacha/tirage.ts`) se recalculent du journal, comme le 力 : leçon 3, Anki 1, bonus 1 ou 2, oral libre 2, vidéo ou texte 1, défi 3, cinq jours dans la semaine 5, rang 3 ; un jeton par jour pratiqué avant le 28/12, et 5 offerts. Seuls les tirages sont gardés (`Donnees.gacha`), et la synchro en fait l'union.
- **Les chances** : 並 60 %, 上 28 %, 特上 10 %, 極 2 %. Un 特上 au moins toutes les dix capsules, un 極 au plus tard à la cinquantième. Un lot déjà tiré est retiré une seconde fois avant d'être un double. Un double laisse des éclats, échangeables dans l'album contre le lot voulu. Cinq lots en avant chaque semaine, les mêmes sur tous les appareils. Tout est écrit sur l'écran.
- **La machine** (`src/gacha/machine.tsx`, `ouverture.tsx`, `#/gacha`) : dessinée en pixels, capsules qui se bousculent, manivelle au doigt ou tournée par le renard. Le tirage est enregistré avant l'animation. Une capsule peut changer de couleur quand on la touche. Le nom japonais de l'objet est dit à voix haute.
- **La penderie** (`src/familier/penderie.tsx`) : une feuille par-dessus l'écran, un toucher et c'est porté. Elle s'ouvre par 着 sur le paysage de l'accueil, en gardant le doigt sur le renard, ou par les boutons qui paraissent près de lui quand on le touche. Le bouton retour la ferme. Tenue au hasard, annuler, douze tenues gardées sur l'appareil.
- **狐の間** : l'habiller tout de suite sous la scène, « à lui » d'abord ; lui parler, son nom et les réglages dans « Être avec lui ».
- **Le dessin.** La silhouette et l'aura sont dans la tenue (`s:neko`, `o:nichirin`) : tout ce qui dessine `tenueDe` les suit. Motifs des pelages : `motifs.ts`. Décors et ce qui y bouge : `decor-gacha.ts`. Les vignettes sont des images dessinées une fois, à l'arrivée à l'écran (`vignette.tsx`).
- **Ajouter un lot** : une ligne dans `src/familier/lots/`, son dessin sous le même identifiant ; un test refuse un lot sans dessin ou sans lecture.
- Vérifs : `npm run check:gacha`, `tirage.test.ts`, `familier.test.ts`.

## 33. Le gacha poussé plus loin (28/12, soir)

Retour d'Arsène sur la section 32 : « très bien », à pousser « beaucoup plus loin » (animations du tirage, modèles). 207 lots désormais.

- **Le dessin fin.** Le renard est rendu deux fois plus grand (`GRILLE_FINE`) puis posé à demi-taille sur une toile à deux pixels pour un (`toileFine`) ; le décor garde son grain. Neuf tons, mèches de poil, yeux lisses, jabot, contre-jour (`Tableau.contre`). `repos()` espace les images d'une vitrine sur un appareil lent, `estLourd()` ramène le renard qui se promène au dessin simple. `Corps.tourne` le fait pivoter : plateau du doigt dans les vitrines `tournable`, vue de dos dans la course.
- **28 silhouettes** : les 14 nouvelles dans `silhouettes-rares.ts` (panda, orque, trois têtes, squelette, phénix…).
- **技 Les techniques** (genre `w`, 18 lots) : `techniques.ts` donne à chaque instant sa pose et ce qui se peint derrière puis devant lui ; `jouer-technique.ts` les joue partout (vitrine, promenade, vignette). Une seule à la fois (`Choix.technique`). Bouton 技 près de lui quand on le touche ; il la refait de temps en temps sur l'accueil, et à la fin de l'anneau. Pendant la leçon, jamais.
- **Le tirage.** `plein.tsx` tient les scènes plein écran, qu'un toucher passe. `course.ts` : les mille torii, puis le bond devant la lune ; les lanternes prennent la première couleur de la plus belle capsule, pour qu'une promotion (昇格) reste une surprise. `sommet.ts` : colonne de lumière pour un 特上 ; pour un 極, le kanji au pinceau, ses yeux, son ombre.
- **Les entrées** (`entrees.ts`) : le pelage le repeint de la queue au nez, l'accessoire tombe du ciel (calculé en comparant avec et sans), la silhouette sort de la fumée, l'aura s'allume dans une onde, la traînée le fait galoper, le décor se déroule, la technique se fait.
- Si l'appareil demande moins d'animations : ni course, ni sommet, ni entrée, ni technique.
- **Ajouter une technique** : une ligne dans `lots/techniques.ts`, sa scène sous le même identifiant ; elle doit finir au sol, à sa place et à sa taille (un test le vérifie).

## 34. Le jardin poussé plus loin (28/12, soir)

Demande d'Arsène : pousser les modèles, les animations et le concept « beaucoup plus loin, à peu près partout », le jardin compris. La formule de la leçon ne change pas : même place, même nombre de scènes. Tout ce qui s'ajoute autour vit sur la page du jardin. Toujours sans IA ni coût.

- **Le potentiel (可能形)**, qui lui échappe encore. Il dit 猫は泳げない, et le chat essaie pour de vrai. Le monde compare avec ce qu'il a dit. Chacun a ses limites (`NE_PEUT_PAS`), une porte fermée ou le noir en créent d'autres. Un ordre impossible (犬、木に登って) est essayé aussi, et celui qui échoue le dit au potentiel. Les formes sont tirées de la table des verbes (`potentiels`).
- **物語 Neuf histoires** (`histoires.ts`, `histoire.tsx`) : quelqu'un a un souci, il le règle en parlant, le monde garde tout. Aucune phrase n'est attendue, seule la fin compte. Une histoire est une liste de situations lues de haut en bas, chacune avec sa réplique, sa piste et une phrase qui marche ; un test joue chaque histoire avec ces phrases. Clé `histoire:<id>`.
- **発見帳 Trente-six découvertes** (`decouvertes.ts`) : ce qu'il fait arriver pour la première fois au jardin libre. Le carnet montre une devinette, jamais la phrase. Clé `decouverte:<id>`.
- **Ce qui pousse** (`pousses.ts`) : un chapitre fini fait apparaître quelque chose pour toujours (carillon, lanternes, cerisier, cascade…). Le Nouvel An et les saisons s'y voient aussi, d'après la date.
- **Le monde** : lapin et tortue (ils attendent derrière le torii au jardin libre), source chaude, tambour, livre, thé, bonhomme de neige, feu d'artifice, arc-en-ciel, lune, étoiles, orage. Il pleut ou il neige, jamais les deux.
- **Le dessin.** `sculpture.ts` modèle des volumes fondus (surface nets) avec leurs couleurs, gardés en mémoire. `habiller()` ajoute vent, neige, pluie et nuit à toutes les matières, par des valeurs partagées (`AIR`). `fondre()` réunit ce qui ne bouge pas. `vie.ts` porte ce qu'ils font sans qu'on leur demande, `chemins.ts` les lieux et les trajets, `ciel.ts` le temps et les particules. La nuit tombe aussi sur la page, derrière le plateau (`onCiel`).
- **Toucher** : un doigt tourne le plateau, deux doigts rapprochent, une touche fait réagir. De haut en bas, c'est la page qui défile. À la souris, on bascule aussi.
- **Sons** (`bruits.ts`) : fabriqués sur place, coupés dès que le micro écoute.
- **Fluidité** : environ 300 appels de dessin et 500 000 triangles avec tout le monde et tout ce qui pousse. Un appareil qui peine reçoit moins de points par pouce, une ombre une image sur deux, puis trente images régulières (`mesurer`). Pas mesuré sur son téléphone.
- **Ajouter une histoire** : une entrée dans `HISTOIRES`, toujours à la fin ; ses empêchements dans `FREINS`. **Une découverte** : une ligne dans `DECOUVERTES`.
- Un monde gardé par une vieille leçon peut manquer de champs : `copie()` les complète.
- Vérif : `npm run check:jardin` joue une histoire entière, une découverte et un essai raté.

## 35. 声 L'annonceur, et dix 極 de plus (28/12, nuit)

Arsène, « ultra fan » du gacha, voulait remplacer la voix robotique par une voix grave japonaise de son abonnement ElevenLabs, dans l'esprit des annonceurs de jeux de combat, et de nouveaux gros lots.

- **Les enregistrements** (`public/voix`, moins de 3 Mo) : 16 annonces (`_shoukan`, `_kiwami`…) et le nom de chaque lot, générés une seule fois. Rien ne se génère pendant qu'on joue, donc ni attente ni crédits. Voix `2UGDsJpBJAiAlF0jQQ7x`, modèle `eleven_v4`, texte en `[very deep low voice] [epic announcer] … 。` (un « ！ » la fait monter dans l'aigu) ; ensuite hauteur ramenée vers 100 Hz, compression, basses, écho de salle plus long pour un 極.
- **`src/gacha/annonceur.ts`** : `annoncer('kiwami')`, `nommer(lot)`, `prechauffer`, `taire`. Une réplique chasse la précédente. Il suit le réglage du son. Deux lots qui se lisent pareil partagent un fichier. Sans fichier, la voix du téléphone dit le nom. Six secondes après l'arrivée sur la machine, tout se range dans la réserve `annonceur` du service worker, pour le hors-ligne.
- **Quand il parle** : 召喚, 十連召喚 ou いざ、参る à la manivelle ; 来るぞ, まさか ou 運命の扉 selon les lanternes ; 昇格 ; la rareté ; le nom ; またお前か pour un double ; les résultats ; もう一度だ pour « Encore dix » ; 降臨 pour un échange rare ; 奥義 et le nom quand on demande sa technique (jamais quand le renard la fait de lui-même).
- **217 lots.** Six techniques 極 (`techniques-kiwami.ts` : 満開, 大波, 雷神, 時間停止, 火の鳥, 百鬼夜行), trois silhouettes (鬼, 海龍, 氷狼), un décor (竜宮城). Les pinceaux communs sont dans `pinceaux.ts`.
- **Les anciens 極** : 昇龍 perce les nuages, 九尾 rassemble neuf feux avant l'explosion, 月影 tranche la lune.
- **`sommet.ts`** : après l'ombre, un fond propre au genre du lot, puis son nom frappé caractère par caractère quand l'annonceur le crie (`NOM_KIWAMI`).
- **Ajouter un lot** : en plus du dessin, son enregistrement dans `public/voix/<genre>-<id>.mp3` ; `annonceur.test.ts` le réclame.

## 36. L'interface dans le paysage (28/12, nuit)

Arsène trouvait l'interface bien, mais faite « de gros blocs posés ». De trois pistes, il a choisi « tout dans le paysage », à une condition : que ça reste clair, « où juste on appuie sur un bouton ». Le contenu et la formule des leçons n'ont pas changé, seulement leur habit.

- **Le principe.** Le paysage de la voie remplit l'écran derrière toutes les pages. Ce qui était un bloc devient un objet posé dedans : la semaine est une guirlande de sept lanternes, la leçon un rang de plaquettes pendues à une poutre, Anki et Saga deux lanternes de pierre, un kata un ema, le micro une lanterne de papier, un bouton une planche, une carte un papier suspendu entre deux baguettes, la barre du bas le plancher de la véranda (un pilier sur ordinateur).
- **La clarté passe avant l'effet.** Un seul bouton rouge par écran. Un texte se lit sur du papier, sur du bois clair, ou sur le ciel voilé (`--voile`), jamais directement sur le décor. Le soleil et la lune se tiennent hors du texte (`astre`, `monde.ts`).
- **Les objets** sont des images en pixels, dessinées par `node scripts/objets.mjs` dans `src/objets/` (environ 80 Ko, gardées hors ligne), au même grain que le décor : jour, soir, et neige l'hiver (`data-saison` sur `<html>`). Rien n'est à dessiner pendant l'affichage.
- **`src/village.css`**, importé en dernier : variables des images, matières, puis chaque écran. `src/ui/plaques.tsx` : les plaquettes ; en toucher une la balance et dit ce que c'est.
- **Le renard** se pose sur la poutre (`data-perchoir`) mais n'y reste pas s'il cache le titre. Le titre laisse passer le doigt jusqu'au paysage : `obstacles` le compte quand même.
- **Fluidité**, processeur bridé quatre fois : accueil 47 images par seconde contre 34 avant, leçon 60 contre 45. Pas mesuré sur son téléphone.
- **Ajouter un objet** : une fonction dans `scripts/objets.mjs`, la variable jour et soir en tête de `village.css`, puis `border-image` si sa taille varie. **Ajouter une carte** : sa classe dans la liste « Un papier suspendu ».
- Les pages de nuit (rang, 狐の間, gacha, 組手) gardent leur fond à elles.

## 37. Le gacha en volumes (28/12, nuit)

Avis d'Arsène, une fois tous ses tirages finis : la voix est « franchement très stylée », les pelages, les accessoires et tout ce qui est un peu 3D sont « exceptionnels ». Mais les décors 2D sont « à chier, même les ultimes », plusieurs techniques, auras et formes font « trop vectoriel », et les bruitages sont vite limités. Style laissé au choix de Claude : **des volumes éclairés, ramenés aux pixels fins du renard**. Rien n'est plus dessiné à plat.

- **Décors 景 (23)** : scènes modelées et éclairées dans Blender, rendues en trois plans (`public/decors`, `src/familier/decor.tsx`) qui glissent l'un sur l'autre au doigt et à l'inclinaison du téléphone, avec une couche vivante par-dessus (`decor-vie.ts` : pluie, pétales, bulles, feux d'artifice, lumières). Son ombre se pose au sol.
- **Planches** (`public/planches`, `planches.ts`) : tout ce qui a un corps est sculpté puis rendu image par image (dragon, phénix, dieu du tonnerre, cent démons, cerisier, lune) ; la grande vague, le Fuji, la fumée, la tornade, le feu et l'horloge sont calculés. Le code ne garde que la mise en scène, la lumière (`lueur`, `eclat`, `voile`, sans bord) et l'air.
- **Auras** : 龍神 ne tourne plus devant son visage, il veille au-dessus de lui ; 火輪 est un anneau d'or, petit, cerné en pixels, dont les flammes montent.
- **Silhouettes 極** (`silhouettes-kiwami.ts`) : からくり, 麒麟 et 龍の子 refaits ; 鬼, 海龍 et 氷狼 poussés. Ailes d'ange plume par plume, nuage 筋斗雲 en bouillons.
- **Bruitages 音** (`public/bruits`, `bruits.ts`) : quarante sons enregistrés une fois (ElevenLabs), une **partition** par technique (instant, son, force, hauteur). Aucun crédit pendant le jeu ; hors ligne ou avant chargement, les anciens sons calculés prennent la place.
- **Gardés tels quels** : pelages, voix, accessoires de haut niveau, leçons.
- **Refaire ou ajouter** : l'atelier est dans `scripts/decors` (voir son LISEZMOI). Un décor : sa scène, son rendu, `webp.py`, sa vie. Une planche : sa taille dans `PLANCHES`, son usage dans `PLANCHES_DE`.
- **Le dosage** (avis d'Arsène, 28/12 au soir) : « l'entre-deux », volumes éclairés mais en pixels cernés, comme le renard. La première 火輪, feu 3D réaliste et trop grand, est l'exemple à ne pas refaire. Alterner 2D et 3D lui plaît.
- **Refaire une image ou un son déjà en ligne** : le téléphone garde pour toujours ceux de `bruits`, `decors`, `planches` et `voix`. Lancer `npm run versions` : le fichier change d'adresse (`src/versions.json`), et un test refuse l'oubli. Sans cela, la nouvelle 火輪 s'est affichée avec l'ancienne image découpée de travers.
- **Au lancement** : il n'utilise Keiko que sur son téléphone. Un décor ne s'affiche qu'entier : toutes ses couches sont chargées et décodées (`preparerDecor`), l'ancien reste jusque-là, puis un seul fondu. Au rayon 景, ses autres décors sont rapprochés d'avance.

## 38. On entre dans le village (28/12, nuit ; revu le 29/12)

Idée d'Arsène, après la section 36 : l'accueil est un village et « Commencer » fait entrer dedans. Première version (PR #112) corrigée sur son avis : les yeux passaient au-dessus du portail et on arrivait dans une forêt vide ; Anki et la Saga, en grandes lanternes avec leur enseigne, prenaient trop de place. Il n'utilise Keiko que sur son téléphone.

- **La rue** (`rues.ts`) : derrière chaque portail, une rue habitée (village, hameau sous les cèdres, auberges du col, port au bout d'un ponton, rue marchande de la capitale). Maisons, étals, lanternes tendues, bannières, et des gens (`HABITANTS`). La même rue se voit de l'accueil, au loin, à travers le portail.
- **L'entrée** (1,15 s, puis 0,65 s d'accueil ; une touche l'abrège) : `Monde.regard` dit d'où l'on regarde (avancée en 1/f, horizon, hauteur des yeux). Les yeux descendent de 165 à 74 unités : on passe sous le linteau. Le renard attend assis dans la rue et bondit quand on arrive (`accueil.ts`).
- **Net d'un bout à l'autre** : la rue est peinte de près à l'avance, une chose à la fois, quand l'accueil est posé (`doux`). Pendant l'entrée elle remplace vite la rue vue de loin ; le portail et ce qui est devant restent par-dessus. La leçon reprend ce même monde sans le repeindre (`garderDedans`, `prendreDedans`).
- **Un lieu de plus** demande : un portail dans `places`, `entree` posé dessus, une rue et ses habitants. Un test vérifie que le portail est au milieu, plus haut que les yeux, et le passage libre.
- **Anki et la Saga** : un petit cadre sous la corde de la semaine, deux cases qui se remplissent d'une touche (`.cadre-jour`).
- **Le bouton** : 47 px de haut, à sa largeur, au centre. Sous lui, garder la hauteur du renard debout, sinon il se cache derrière la barre.

## 39. Ne jamais rester devant un mur (1/01)

Arsène est resté bloqué sur une scène du potentiel. Deux causes : « À toi, fais-la arriver » laissait croire qu'il fallait aider le renard, et « Passer » ne montrait jamais la réponse.

- **Dire ce qu'on attend.** Au-dessus de chaque scène, un mot de consigne (`consigne`, defis.ts) : décris, demande, dis ce que tu aimerais, devine, empêche, pose la règle. Dessous, le sens en français : la difficulté est de construire la phrase, pas de deviner la scène.
- **Le plan (plan.ts, plan-vue.tsx).** La phrase en blocs : le mot du dictionnaire, son sens, la place de ce qui manque. Un bloc dit juste s'allume, pendant qu'il parle et après un essai manqué. Cran suivant : les particules et la règle, montrée sur un verbe jumeau (飲む, 飲める, 飲めない) et jamais sur le verbe cherché. Dans はず, ce qui est caché reste un point d'interrogation.
- **L'aide vient seule.** Après douze secondes de silence, à chaque essai manqué, et dès l'entrée dans un chapitre nouveau au milieu d'une série. Elle n'empêche pas une scène d'être juste ; seule la phrase montrée compte comme manquée.
- **« Montre-moi » remplace « Passer ».** La scène se rejoue, la phrase est dite, avec sa construction, puis il la redit ou continue. La scène reviendra dans un prochain jardin.
- **Comprendre plus large.** 暗くて…, 僕は…, だから, ように ne bloquent plus. Une phrase plus longue que la scène se joue, et le jardin dit de n'en garder qu'une idée.
- **Les noms.** Chaque animal porte son nom japonais et un petit nom (コン, トラ, ポチ, ポンタ, ピッピ, ミミ, カメ吉), qui marchent aussi à l'oral. Les objets se nomment avec l'aide, ou quand on les touche.
- Les séances gardées ne changent pas de forme : tout se calcule depuis la scène.
- **« Si » et non « puis ».** Sur une scène en ～ば, il a raconté avec ～て (1/01) : les deux idées y étaient. Le jardin le lui dit, et nomme le « si », au lieu de jouer une autre scène.
- **Le bilan explique.** Sous une scène manquée : ce qu'il a dit, ce que ça raconte, les blocs avec ce qui était déjà juste, et la règle de ce qui manquait. Plus rien de barré.
