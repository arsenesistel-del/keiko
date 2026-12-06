# 稽古 Keiko : document de conception

Version 1, 6 décembre 2026. Issu du bilan annuel de la méthode de japonais d'Arsène et du brainstorm qui a suivi.

稽古, c'est la pratique répétée du dojo ou du théâtre : on refait le même geste jusqu'à ce qu'il sorte tout seul. C'est exactement le but de l'appli.

## 1. Pourquoi cette appli

### Le bilan après un an de méthode

Ce qui marche et ne bouge pas :
- **Anki**, le pilier, environ 3 500 cartes, 40 à 45 minutes par jour, révisées à l'oral (lecture du mot cible en kanji).
- **La Saga**, tous les jours, environ 2 700 caractères, qui nourrit Anki.
- **Seidoku**, analyse de texte le mercredi et le dimanche (et le mardi ou le samedi quand il a le temps).
- **Riho**, cours de conversation toutes les deux semaines, le samedi.
- Niveau estimé N3+/N2−, plus de 1 000 heures, objectif JLPT N2 et voyage au Japon.

Les creux :
1. **La production**, orale et écrite. Arsène comprend presque au niveau N2 mais n'improvise pas les structures compliquées. Les premiers automatismes viennent vite, les structures complexes ne sortent pas.
2. **L'écoute sans sous-titres.** Les vidéos du lundi et du jeudi se regardent avec les sous-titres japonais, en passif.
3. **Les jours creux** : le mardi et le samedi sans cours n'ont qu'Anki et la Saga.
4. **Les cours avec Riho** : depuis plusieurs cours, il ne sent pas de progrès à l'oral.

### Pourquoi pas Kotodama

Kotodama est beau mais Arsène n'y joue pas : trop d'efforts pour lancer, rien qui appelle à revenir, un micro qui refuse des phrases justes écrites avec d'autres kanji. Le monde a été construit avant la boucle courte. Keiko fait l'inverse : la boucle de quelques secondes d'abord, le reste autour. Kotodama est en pause ; on reprend son micro, son diagnostic des fautes et son suivi FSRS.

### Pourquoi pas une appli du commerce

Clozemaster a déclenché l'idée : les cartes à trou sont agréables, comme un Anki ailleurs qu'Anki. Mais l'ambiance néon n'est pas accueillante, le contenu n'est pas le sien, et l'abonnement coûte environ 70 € par an. Keiko est sur mesure et coûte quelques euros par mois d'API au plus.

## 2. Ce que dit la recherche, et ce qu'on en fait

| Constat | Ce qu'on en fait |
| --- | --- |
| L'automatisation est propre à la compétence pratiquée : lire ne rend pas fluide à l'oral (DeKeyser). | La production s'entraîne pour elle-même, sur les phrases qu'il comprend déjà. |
| Redire la même chose plusieurs fois sous une contrainte de temps (4/3/2) améliore nettement la fluidité ; la correction différée y ajoute la justesse (Tran et Saito, 2021). Effet mesuré aussi chez des apprenants japonais. | Raconter l'article de Riho trois fois en 2 min, 1 min 30, 1 min, puis correction de l'IA. Corrections toujours données après, jamais en coupant la parole. |
| Les blocs tout faits accélèrent la parole et réduisent les pauses. | Kit Japon : blocs de situation travaillés jusqu'à l'automatisme, chronométrés. |
| Produire le mot (rappel) entraîne la production mieux que le reconnaître ; une récupération réussie avec effort apprend plus qu'un échec. | Cartes de production avec indices progressifs avant la réponse. Une carte ratée revient plus loin dans la séance, puis selon son FSRS. |
| Les dialogues avec une machine améliorent l'oral (méta-analyse, effet moyen g = 0,61), surtout quand l'échange a un but. | Conversations à mission (réserver, commander, placer une structure), à l'oral. |
| Le shadowing a des preuves plus fragiles qu'on ne le dit. | Rôle secondaire : seulement en fin de passage d'écoute. |

## 3. Les règles

1. **Zéro friction.** Un tap pour lancer. Une séance commence en moins de 5 secondes, sur téléphone comme sur PC.
2. **Partout.** Au lancement : « je peux parler » ou « je ne peux pas ». Sans voix, tout se fait au clavier japonais (12 touches sur Android), ce qui entraîne aussi l'écrit.
3. **Le contenu vient de sa vie de japonais** : son Anki, sa Saga, l'article de Riho, ses vidéos. On ne cherche jamais quoi dire.
4. **La machine juge, avec justesse.** Comparaison en kana, pas en kanji : un homophone écrit autrement n'est pas une faute ; une jointure fausse en est une.
5. **Valoriser la continuité, ne jamais punir.** Pas de série qui casse. Rater un jour ne fait perdre que ce jour.
6. **Pas d'artifice.** Pas de gacha, pas de monnaie à dépenser pour rien. Ce qu'on accumule, c'est son propre japonais.
7. **Anki reste le pilier.** Keiko travaille à côté, avec le même matériau, et peut lui renvoyer des cartes. Il ne le remplace jamais.
8. **Un petit quotidien, pas de plafond.** 5 à 10 minutes suffisent ; s'il est motivé, il peut y passer des heures.

## 4. Le hub

L'écran d'accueil. Il répond à une question : qu'est-ce que j'ai à faire aujourd'hui ?

**L'anneau du jour.** Il se remplit avec Anki (coché d'un tap), la Saga (coché d'un tap) et le minimum de Keiko. Journée complète : l'anneau se ferme avec un son. Anki et la Saga ne rapportent rien de plus : c'est un suivi, pas un jeu en plus.

**La semaine type, intégrée.** Le hub connaît le planning :

| Jour | Habituel | Ce que Keiko propose en plus |
| --- | --- | --- |
| Lundi | Anki, Saga, vidéo | Article de Riho (semaine de cours), écoute de la vidéo |
| Mardi | Anki, Saga (creux) | Séance longue : structures ou kit Japon |
| Mercredi | Anki, Saga, Seidoku | Quotidien |
| Jeudi | Anki, Saga, vidéo | Écoute de la vidéo |
| Vendredi | Anki (et Saga si l'énergie) | Quotidien court ; simulation du cours en semaine de cours |
| Samedi | Cours ou creux | Après le cours : débrief dicté. Sinon séance longue |
| Dimanche | Anki, Saga, Seidoku | Quotidien |

Les jours restent modifiables en un geste (fatigue, congés).

**Les missions du jour.** Trois missions tirées de ce qui est utile aujourd'hui (« 20 phrases à l'oral », « 3 structures au palier 2 », « une vidéo à l'aveugle »). Elles changent chaque jour et ne s'accumulent pas.

**Le défi de la semaine.** Une épreuve plus grosse, comme un boss hebdo : un 4/3/2 complet, une conversation à mission sans aide, battre son temps de réaction moyen de la semaine passée.

**Les compteurs qui ne redescendent jamais.**
- 読める · 言える · 書ける : ses cartes Anki, celles qu'il sait dire, celles qu'il sait écrire. Le chiffre central de l'appli.
- Jours de pratique (cumul, jamais remis à zéro), objectif de 5 jours sur 7 par semaine.
- Minutes parlées, phrases dites, caractères tapés, à vie.

**La saison = le cycle Riho.** Deux semaines, d'un cours au suivant. Bilan à la fin de chaque cycle (section 11).

## 5. Les cartes de production (le cœur)

Anki fait reconnaître, Keiko fait produire, avec les mêmes phrases.

**Ce qui entre.** Les cartes d'Anki qu'il connaît déjà bien en lecture (seuil de stabilité Anki à fixer en session 0 avec les données réelles). Chaque carte de Keiko a sa propre maîtrise de production, de 0 à 100 %, et son propre FSRS, séparé d'Anki. Une carte apparaît deux fois : à l'oral (言える) et à l'écrit (書ける).

**Les formes.**
- **穴 Trou** : la phrase avec le mot cible masqué, le français en dessous. Il dit la phrase entière, ou tape le mot.
- **逆 Inverse** : le français seul. Il dit ou tape la phrase japonaise. Jugée sur la structure et le mot cible ; les variantes justes sont acceptées (une IA vérifie les cas douteux, une fois, et le résultat est gardé).
- **変 Transforme** : la phrase et une consigne (passé, négatif, と思う, ～たら, poli → familier). Il dit la phrase transformée.

La forme dépend de la maîtrise : Trou d'abord, puis Inverse, puis Transforme.

**Les indices progressifs.** Avant de montrer la réponse : la première more, puis le nombre de mores, puis la lecture en kana sans le mot cible. Chaque indice baisse un peu la note mais permet une récupération réussie.

**Un raté** revient trois à cinq cartes plus loin dans la même séance, puis suit son FSRS. Un raté ne compte qu'une fois par jour (comme dans Kotodama).

**Le score d'une carte** : justesse, temps avant de commencer à parler (moins de 3 s, c'est un automatisme), indices utilisés. Un combo monte avec les cartes justes sans indice.

**Le retour vers Anki.** Les cartes qu'il ne parvient pas à produire après plusieurs jours peuvent recevoir une étiquette (`keiko::dur`) à retrouver dans Anki. Optionnel.

## 6. L'échelle des structures

Son blocage : improviser les structures complexes. Chaque structure a son échelle et l'appli sait où il en est sur chacune.

1. **Produire** la structure dans des phrases de son Anki qui la contiennent.
2. **Varier** : la même structure avec d'autres mots, dans d'autres situations (phrases générées à son niveau, à partir de son vocabulaire Anki).
3. **Répondre** à une question qui l'appelle naturellement.
4. **Placer** en conversation libre : mission « utilise ～ばよかった deux fois », l'IA amène la conversation là où elle sert.

Catalogue de départ : les quatre fins de Kotodama (と思う, かもしれない, そうだ, んだ), puis ses points faibles connus (paires 自他動詞, はずの, に過ぎない, ～ていく / ～てくる), puis la courbe de Kotodama chapitre par chapitre (cause, condition, donner et recevoir, rapporter et supposer, registre, nuance). À l'import, chaque phrase Anki est étiquetée avec ses structures (IA, une fois).

## 7. Le kit Japon

Pour le voyage : des blocs de situation à sortir sans réfléchir.

- Situations : konbini, restaurant et izakaya, hôtel, gare et billets, demander son chemin, magasin, pharmacie, problème (perdu, chambre, commande fausse), petite conversation (d'où tu viens, ce que tu fais).
- Pour chaque situation, une dizaine de blocs, puis des variantes.
- Entraînement chronométré : l'objectif est de démarrer en moins de 2 secondes.
- Dernier palier : une conversation à mission dans la situation, à l'oral, avec une IA qui joue l'employé.

## 8. Le cycle Riho

Riho envoie un article sur son site le lundi de la semaine de cours ; le cours a lieu le samedi, toutes les deux semaines. Il doit pouvoir lire l'article de façon fluide avec elle et en parler.

| Jour | Ce que fait Keiko |
| --- | --- |
| Lundi | Il colle le lien. L'appli récupère l'article (repli : coller le texte), en tire mots, phrases clés et questions probables. Une voix le lit, puis lui le lit à voix haute ; l'appli suit sa lecture et marque les hésitations. |
| Mardi à jeudi | Phrases clés en production, questions probables à l'oral, et le 4/3/2 : raconter l'article en 2 min, 1 min 30, 1 min, correction de l'IA à la fin. Relecture à voix haute chronométrée. |
| Vendredi | Simulation du cours : une IA dans le rôle d'une professeure qui pose des questions sur l'article et bifurque, comme Riho. Correction à la fin. |
| Samedi, après le cours | Débrief dicté (en français ou en japonais) : ce qui a bloqué, les mots qui manquaient, ce qu'elle a corrigé. Ça devient des cartes et des structures à travailler. |

La semaine sans cours : structures, kit Japon, écoute.

**Mesure du progrès d'un cours à l'autre** : vitesse de lecture de l'article, temps parlé et pauses au 4/3/2, nombre de blocages notés au débrief. Si rien ne bouge après trois cycles, on change la préparation.

## 9. La Saga en relais

La Saga reste dans son chat et continue de nourrir Anki. Après la séance, il colle le texte du jour dans Keiko ; l'IA en tire cinq phrases à produire (avec lecture et traduction) qui entrent dans le quotidien du jour. Zéro effort de plus.

## 10. L'écoute

**Les vidéos du lundi et du jeudi** (YouTube, sous-titres japonais activables, très précis). Il colle le lien. Keiko lit la vidéo dans l'appli et utilise les sous-titres pour la découper en phrases :
1. Écouter la phrase sans rien voir (réécoutable, ralentie).
2. Dire si c'est compris, ou taper ce qu'il a entendu.
3. Voir le texte, la lecture, la traduction.
4. Optionnel : répéter la phrase (shadowing).

Les phrases mal comprises peuvent devenir des cartes. Récupérer les sous-titres passe par le petit serveur (section 13) et peut casser si YouTube change ; repli : copier la transcription de YouTube et la coller.

**L'écoute de ses phrases.** Sur ses phrases Anki connues : il entend, il dit ou tape ce qu'il a entendu. Puis des phrases nouvelles construites avec son vocabulaire.

**Plus tard, le mode radio** : une suite de phrases à écouter en marchant.

## 11. Les conversations avec l'IA

Ce qui la rend sur mesure : elle connaît son vocabulaire (Anki), l'article de la semaine, ses fautes récurrentes et les structures à placer. Elle parle à son niveau, un peu au-dessus.

- **À l'oral** : reconnaissance vocale et voix de Chrome, gratuites. L'IA ne reçoit que du texte.
- **Toujours une mission** : une situation (kit Japon), un sujet (article de Riho), des structures à placer.
- **Pas d'interruption** : il parle, elle répond. Les corrections arrivent à la fin, triées : ce qui gêne la compréhension d'abord, puis les jointures, puis le naturel.
- Les fautes deviennent des cartes et alimentent l'échelle des structures.

## 12. Les bilans

**La semaine** (ouvert le lundi) : jours de pratique, minutes parlées, cartes passées en 言える et 書ける, structures montées d'un palier, temps de réaction moyen et sa tendance.

**Le cycle Riho** (après chaque cours) : progrès sur l'article, blocages, et une **fiche pour Riho** à lui montrer en début de cours (ce qu'il a travaillé, ce qui bloque encore).

## 13. Technique

- **Une appli web installable** (PWA) : Vite, TypeScript, Preact. La même sur Android (Chrome, ajoutée à l'écran d'accueil) et sur PC. Fonctionne hors ligne pour les cartes ; l'IA et la synchro demandent du réseau.
- **Hébergement** : GitHub Pages, dépôt `keiko` sur le compte `arsenesistel-del`, mise en ligne à chaque push par GitHub Actions, comme Kotodama.
- **Le petit serveur** : un Cloudflare Worker (offre gratuite). Il garde la clé d'API secrète, plafonne la dépense, récupère l'article de Riho et les sous-titres YouTube, et stocke la synchro.
- **Synchro** entre téléphone et PC : base de données du Worker (D1), un seul utilisateur, accès par une phrase secrète saisie une fois par appareil.
- **Données privées** : son Anki, ses textes et ses enregistrements ne vont jamais dans le dépôt public, seulement sur l'appareil et dans la base du Worker.
- **Micro** : Web Speech API de Chrome en japonais, une écoute continue (code de `src/mic.js` de Kotodama). Comparaison en kana : la transcription passe par un découpeur japonais (kuromoji) et est comparée à la lecture en kana de la phrase (la ligne kana de ses cartes, sinon générée). Diagnostic des fautes de jointure repris de Kotodama.
- **Clavier** : saisie japonaise du système (Gboard 12 touches sur Android, IME sur PC), comparée de la même façon en kana.
- **Voix** : synthèse vocale de Chrome (voix japonaise Google sur Android). Voix plus belles possibles plus tard si ça vaut le coût.
- **Anki** : import d'un export `.apkg` (option de compatibilité avec les anciennes versions cochée, planification incluse), lu dans le navigateur. Sur PC, lien direct optionnel avec l'extension AnkiConnect pour récupérer les nouvelles cartes quand Anki est ouvert.
- **Répétition espacée** : FSRS (bibliothèque `ts-fsrs`), une carte par phrase et par canal (oral, écrit), une carte par structure.
- **IA** : API Anthropic. Haiku pour les tâches courantes (extraire les phrases de la Saga, préparer l'article, vérifier une variante), Sonnet pour les corrections, la simulation du vendredi et les conversations longues. Estimation : 1 à 3 € par mois. Plafond mensuel dans le Worker et limite de dépense dans la console Anthropic.
- **Son et vibrations** : sons doux (bois, clochette), vibration courte sur une réussite (Android).

## 14. L'ambiance

Accueillant, jamais néon. Un mélange :
- **le jour**, papier et encre chaude, comme un carnet ;
- **le soir**, lumière de lanterne, tons sombres et chauds (bascule automatique selon l'heure) ;
- **la couleur** ne vient qu'avec la réussite : combo, journée complète, carte qui passe en 言える.

Typographie japonaise lisible et grande (Noto Serif JP pour les phrases, une sans-serif pour l'interface). Animations courtes, jamais bloquantes.

## 15. L'espagnol, plus tard

Même moteur, langue en paramètre, progression séparée. La reconnaissance vocale espagnole est plus fiable. Départ : les bases qu'il reprend avec Duolingo, puis du contenu sur mesure. On s'y met une fois le japonais solide dans l'appli.

## 16. Exclu, ou plus tard

- Exclu : gacha, monnaie, série qui casse, notifications culpabilisantes, contenu générique sans lien avec son japonais.
- Plus tard : mode radio, voix de synthèse payantes, nombres et compteurs (si la reconnaissance suit), lien avec Kanban (katakana) dans le hub, espagnol.

## 17. Plan des séances

Chaque séance se fait dans un nouveau chat du projet, part de `PASSATION.md` et le met à jour à la fin.

| Séance | Contenu | Ce qu'Arsène fournit |
| --- | --- | --- |
| 0 | Analyse de son export Anki (champs, nombre, cartes mûres, structures présentes), choix du seuil d'entrée, création du dépôt et de la mise en ligne, squelette de l'appli | L'export `.apkg`, la création du dépôt |
| 1 | Hub, import Anki, cartes de production au clavier (Trou, Inverse), FSRS, ambiance jour et soir | Rien |
| 2 | Le micro : écoute, comparaison en kana, indices, temps de réaction, combo, son et vibrations. **Première version à utiliser chaque jour.** | Un essai sur son téléphone et son PC |
| 3 | Le Worker : synchro, clé d'API, plafond, Saga en relais | Comptes Cloudflare et Anthropic, crédit de 5 à 10 € |
| 4 | Échelle des structures et kit Japon, forme Transforme | Rien |
| 5 | Cycle Riho : article, lecture suivie, 4/3/2 corrigé, débrief | Un lien d'article réel |
| 6 | Conversations à mission, simulation du vendredi | Une semaine de cours pour tester |
| 7 | Écoute des vidéos YouTube | Un lien de vidéo |
| 8 | Bilans, fiche pour Riho, missions, défi de la semaine, finitions | Ses retours après deux semaines d'usage |

Après la séance 2, il l'utilise chaque jour et ses retours passent avant le plan.
