// Español : les structures de la reprise. Arsène a eu un bon niveau au collège, un B1 sur le
// papier au lycée, puis plus rien : les bases sont à retrouver, vite, puis à faire sortir à l'oral.
// Même idée que les kata japonais, en trois paliers :
//   1 Completar : la forme qui manque dans une phrase (le verbe à conjuguer est donné).
//   2 Transformar : changer la personne, le temps, la tournure.
//   3 Construir : une idée en français, à dire en espagnol.
// Les phrases parlent de sa vie : alternance, Rouen et Le Havre, jeux, séries, le Japon.
// Ne jamais retirer ni réordonner un exercice, seulement en ajouter (les ids en dépendent).
// Plusieurs réponses justes : séparées par « / ». Le sujet (yo, tú…) est toujours facultatif.

export interface Estructura {
  id: string;
  /** Ce qu'on affiche : « ser », « me gusta »… */
  es: string;
  /** Ce que c'est, en une phrase. */
  sens: string;
  /** La règle, courte, en français ; les formes à connaître. */
  regle: string;
  formes: string;
  exemple: [string, string];
  /** « Yo ___ francés.|soy|ser » : la phrase, la réponse, l'indice (verbe à l'infinitif). */
  p1: string[];
  /** [consigne, phrase de départ, réponses] */
  p2: [string, string, string][];
  /** [idée en français, réponses] */
  p3: [string, string][];
}

export const ESTRUCTURAS: Estructura[] = [
  {
    id: 'ser',
    es: 'ser',
    sens: 'Être : ce qu’on est (identité, origine, métier, caractère).',
    regle: 'Ser pour ce qui définit : qui, d’où, quel métier, comment on est de nature.',
    formes: 'soy · eres · es · somos · sois · son',
    exemple: ['Soy francés y soy estudiante.', 'Je suis français et je suis étudiant.'],
    p1: [
      'Yo ___ francés.|soy|ser',
      'Mi hermana ___ muy simpática.|es|ser',
      'Nosotros ___ de Rouen.|somos|ser',
      '¿Tú ___ estudiante?|eres|ser',
      'Mis compañeros ___ muy jóvenes.|son|ser',
    ],
    p2: [
      ['Avec « nosotros »', 'Soy de Normandía.', 'Somos de Normandía.'],
      ['Avec « ella »', 'Soy ingeniero.', 'Es ingeniera.'],
      ['À la question (tú)', 'Soy alto.', '¿Eres alto?'],
      ['Avec « ellos »', 'Es un juego difícil.', 'Son juegos difíciles.'],
    ],
    p3: [
      ['Je suis français.', 'Soy francés.'],
      [
        'Je suis en alternance dans une entreprise.',
        'Soy aprendiz en una empresa. / Soy alternante en una empresa. / Estoy en alternancia en una empresa.',
      ],
      ['Mon chef est très sympa.', 'Mi jefe es muy simpático. / Mi jefe es muy majo.'],
      [
        'Le Havre est une ville au bord de la mer.',
        'Le Havre es una ciudad junto al mar. / Le Havre es una ciudad al lado del mar. / Le Havre es una ciudad en la costa.',
      ],
      ['C’est un jeu très difficile.', 'Es un juego muy difícil.'],
    ],
  },
  {
    id: 'estar',
    es: 'estar',
    sens: 'Être : où on est, comment on va en ce moment.',
    regle: 'Estar pour un état passager (fatigué, content, malade) et pour un lieu.',
    formes: 'estoy · estás · está · estamos · estáis · están',
    exemple: ['Hoy estoy muy cansado.', 'Aujourd’hui je suis très fatigué.'],
    p1: [
      'Hoy ___ muy cansado.|estoy|estar',
      '¿Dónde ___ tú ahora?|estás|estar',
      'Mi madre ___ en casa.|está|estar',
      'Nosotros ___ en el tren.|estamos|estar',
      'Mis amigos ___ contentos.|están|estar',
    ],
    p2: [
      ['Avec « nosotros »', 'Estoy en Le Havre.', 'Estamos en Le Havre.'],
      ['À la question (tú)', 'Estoy enfermo.', '¿Estás enfermo?'],
      ['Ser ou estar ? Remplace « cansado » par « simpático »', 'Estoy cansado.', 'Soy simpático.'],
      ['Avec « ella »', 'Estoy en la oficina.', 'Está en la oficina.'],
    ],
    p3: [
      ['Je suis fatigué aujourd’hui.', 'Estoy cansado hoy. / Hoy estoy cansado.'],
      ['Je suis dans le train.', 'Estoy en el tren.'],
      ['Tu es où ?', '¿Dónde estás?'],
      ['Mes amis sont contents.', 'Mis amigos están contentos.'],
      ['Le bureau est loin de chez moi.', 'La oficina está lejos de mi casa. / La oficina está lejos de casa.'],
    ],
  },
  {
    id: 'gustar',
    es: 'me gusta',
    sens: 'Aimer : ce qui me plaît (le verbe s’accorde avec la chose aimée).',
    regle: 'Me / te / le / nos / os / les gusta + une chose ou un verbe ; gustan + plusieurs choses.',
    formes: 'me gusta · te gusta · le gusta · nos gusta · les gusta · me gustan',
    exemple: ['Me gustan los videojuegos.', 'J’aime les jeux vidéo.'],
    p1: [
      'Me ___ el café.|gusta|gustar',
      'Me ___ los videojuegos.|gustan|gustar',
      '¿Te ___ viajar?|gusta|gustar',
      'A mi hermano le ___ las series.|gustan|gustar',
      'No me ___ madrugar.|gusta|gustar',
    ],
    p2: [
      ['Au pluriel', 'Me gusta la serie.', 'Me gustan las series.'],
      ['Pour « nous »', 'Me gusta el sushi.', 'Nos gusta el sushi.'],
      ['À la négation', 'Me gusta trabajar los lunes.', 'No me gusta trabajar los lunes.'],
      ['À la question (tú)', 'Me gusta Japón.', '¿Te gusta Japón?'],
    ],
    p3: [
      ['J’aime les jeux vidéo.', 'Me gustan los videojuegos.'],
      ['Je n’aime pas me lever tôt.', 'No me gusta madrugar. / No me gusta levantarme temprano. / No me gusta levantarme pronto.'],
      ['Tu aimes la cuisine japonaise ?', '¿Te gusta la comida japonesa? / ¿Te gusta la cocina japonesa?'],
      ['Mes amis aiment les séries.', 'A mis amigos les gustan las series.'],
      ['J’adore le Japon.', 'Me encanta Japón.'],
    ],
  },
  {
    id: 'presente',
    es: 'presente',
    sens: 'Le présent des verbes réguliers : -ar, -er, -ir.',
    regle: '-ar : o, as, a, amos, áis, an · -er : o, es, e, emos, éis, en · -ir : o, es, e, imos, ís, en.',
    formes: 'hablo · comes · vive · trabajamos · leen',
    exemple: ['Trabajo en una empresa y estudio en Le Havre.', 'Je travaille dans une entreprise et j’étudie au Havre.'],
    p1: [
      'Yo ___ en una empresa.|trabajo|trabajar',
      '¿Tú ___ español?|hablas|hablar',
      'Mi padre ___ en Rouen.|vive|vivir',
      'Nosotros ___ a las ocho.|comemos|comer',
      'Ellos ___ mucho.|leen|leer',
    ],
    p2: [
      ['Avec « nosotros »', 'Estudio japonés.', 'Estudiamos japonés.'],
      ['Avec « ella »', 'Vivo en Normandía.', 'Vive en Normandía.'],
      ['À la négation', 'Trabajo los sábados.', 'No trabajo los sábados.'],
      ['Avec « tú », à la question', 'Escucho podcasts.', '¿Escuchas podcasts?'],
    ],
    p3: [
      ['Je travaille dans une entreprise.', 'Trabajo en una empresa.'],
      ['J’étudie le japonais tous les jours.', 'Estudio japonés todos los días. / Estudio japonés cada día.'],
      ['On mange à midi.', 'Comemos a mediodía. / Comemos al mediodía.'],
      ['Tu habites où ?', '¿Dónde vives?'],
      ['Je regarde une série le soir.', 'Veo una serie por la noche. / Miro una serie por la noche.'],
    ],
  },
  {
    id: 'irregulares',
    es: 'voy, hago, puedo',
    sens: 'Les présents irréguliers qui reviennent tout le temps.',
    regle: 'Ir : voy, vas, va · hacer : hago · poder : puedo, puedes · querer : quiero · tener : tengo · salir : salgo · saber : sé.',
    formes: 'voy · hago · puedo · quiero · tengo · salgo · sé',
    exemple: ['Hoy no puedo, tengo mucho trabajo.', 'Aujourd’hui je ne peux pas, j’ai beaucoup de travail.'],
    p1: [
      'Hoy ___ al trabajo en tren.|voy|ir',
      'No ___ salir esta noche.|puedo|poder',
      '___ mucho trabajo esta semana.|tengo|tener',
      '¿Qué ___ tú el fin de semana?|haces|hacer',
      'No ___ qué decir.|sé|saber',
    ],
    p2: [
      ['Avec « yo »', '¿Puedes venir?', 'Puedo venir.'],
      ['Avec « yo »', 'Quiere un café.', 'Quiero un café.'],
      ['Avec « nosotros »', 'Voy al cine.', 'Vamos al cine.'],
      ['Avec « yo »', 'Sale a las seis.', 'Salgo a las seis.'],
    ],
    p3: [
      ['Je vais au travail en train.', 'Voy al trabajo en tren.'],
      ['Je ne peux pas ce soir.', 'No puedo esta noche. / Esta noche no puedo.'],
      ['J’ai beaucoup de travail.', 'Tengo mucho trabajo.'],
      ['Je veux aller au Japon.', 'Quiero ir a Japón.'],
      ['Je ne sais pas.', 'No sé. / No lo sé.'],
    ],
  },
  {
    id: 'tener-que',
    es: 'tener que',
    sens: 'Devoir : ce qu’il faut faire.',
    regle: 'Tener (conjugué) + que + infinitif. Hay que + infinitif : il faut (en général).',
    formes: 'tengo que · tienes que · tiene que · hay que',
    exemple: ['Mañana tengo que trabajar.', 'Demain je dois travailler.'],
    p1: [
      'Mañana ___ que trabajar.|tengo|tener',
      '¿___ que estudiar esta noche?|Tienes|tener',
      'Mi hermano ___ que ir al médico.|tiene|tener',
      '___ que practicar cada día.|Hay|haber',
      'Nosotros ___ que salir pronto.|tenemos|tener',
    ],
    p2: [
      ['Avec « tener que »', 'Trabajo mañana.', 'Tengo que trabajar mañana.'],
      ['Avec « nosotros »', 'Tengo que estudiar.', 'Tenemos que estudiar.'],
      ['En général, avec « hay que »', 'Tienes que practicar.', 'Hay que practicar.'],
      ['À la négation', 'Tengo que ir.', 'No tengo que ir.'],
    ],
    p3: [
      ['Je dois travailler demain.', 'Tengo que trabajar mañana. / Mañana tengo que trabajar.'],
      ['Il faut pratiquer tous les jours.', 'Hay que practicar todos los días. / Hay que practicar cada día.'],
      ['Tu dois te reposer.', 'Tienes que descansar.'],
      ['Je dois me lever à six heures.', 'Tengo que levantarme a las seis.'],
      ['On doit prendre le train.', 'Tenemos que coger el tren. / Tenemos que tomar el tren.'],
    ],
  },
  {
    id: 'ir-a',
    es: 'ir a + infinitivo',
    sens: 'Le futur proche : ce qu’on va faire.',
    regle: 'Ir (voy, vas, va, vamos, van) + a + infinitif.',
    formes: 'voy a · vas a · va a · vamos a · van a',
    exemple: ['Este verano voy a viajar a Japón.', 'Cet été je vais voyager au Japon.'],
    p1: [
      'Este verano ___ a viajar a Japón.|voy|ir',
      '¿Qué ___ a hacer mañana?|vas|ir',
      'Esta noche ___ a jugar con amigos.|voy|ir',
      'Mis padres ___ a venir el domingo.|van|ir',
      'Nosotros ___ a comer fuera.|vamos|ir',
    ],
    p2: [
      ['Au futur proche', 'Estudio esta noche.', 'Voy a estudiar esta noche.'],
      ['Avec « nosotros »', 'Voy a ver una película.', 'Vamos a ver una película.'],
      ['À la question (tú)', 'Voy a salir.', '¿Vas a salir?'],
      ['À la négation', 'Voy a trabajar el sábado.', 'No voy a trabajar el sábado.'],
    ],
    p3: [
      ['Cet été, je vais voyager au Japon.', 'Este verano voy a viajar a Japón.'],
      ['Ce soir je vais jouer avec mes amis.', 'Esta noche voy a jugar con mis amigos.'],
      ['Qu’est-ce que tu vas faire ce week-end ?', '¿Qué vas a hacer este fin de semana?'],
      ['Il va pleuvoir.', 'Va a llover.'],
      ['Je ne vais pas sortir.', 'No voy a salir.'],
    ],
  },
  {
    id: 'hay',
    es: 'hay · está',
    sens: 'Il y a (hay) ou c’est situé (está).',
    regle: 'Hay + un, una, des choses non définies. Está / están + la chose précise et un lieu.',
    formes: 'hay un… · hay muchos… · el… está · los… están',
    exemple: ['Hay un konbini cerca, está al lado de la estación.', 'Il y a un konbini près d’ici, il est à côté de la gare.'],
    p1: [
      '___ mucha gente en el tren.|Hay|haber',
      'La estación ___ cerca.|está|estar',
      'En mi ciudad ___ un puerto.|hay|haber',
      'Mis llaves ___ en la mesa.|están|estar',
      '¿___ un supermercado por aquí?|Hay|haber',
    ],
    p2: [
      ['Avec « mucha gente »', 'Hay poca gente.', 'Hay mucha gente.'],
      ['À la question', 'Hay wifi.', '¿Hay wifi?'],
      ['Avec « el baño »', '¿Dónde está la estación?', '¿Dónde está el baño?'],
      ['À la négation', 'Hay tiempo.', 'No hay tiempo.'],
    ],
    p3: [
      ['Il y a beaucoup de monde dans le train.', 'Hay mucha gente en el tren.'],
      ['Où sont les toilettes ?', '¿Dónde está el baño? / ¿Dónde están los baños? / ¿Dónde están los servicios?'],
      ['Il y a un grand port au Havre.', 'Hay un gran puerto en Le Havre. / En Le Havre hay un puerto grande. / En Le Havre hay un gran puerto.'],
      ['Il n’y a pas de temps.', 'No hay tiempo.'],
      ['La gare est près d’ici.', 'La estación está cerca. / La estación está cerca de aquí.'],
    ],
  },
  {
    id: 'progresivo',
    es: 'estar + gerundio',
    sens: 'En train de : ce qui se passe maintenant.',
    regle: 'Estar + gérondif : -ar → -ando, -er/-ir → -iendo (leer → leyendo).',
    formes: 'estoy jugando · está comiendo · estamos viendo',
    exemple: ['Ahora estoy estudiando japonés.', 'En ce moment j’étudie le japonais.'],
    p1: [
      'Ahora estoy ___ japonés.|estudiando|estudiar',
      'Mi hermano está ___ a Valorant.|jugando|jugar',
      '¿Qué estás ___?|haciendo|hacer',
      'Estamos ___ una serie.|viendo|ver',
      'Está ___ un libro.|leyendo|leer',
    ],
    p2: [
      ['En ce moment', 'Trabajo.', 'Estoy trabajando.'],
      ['Avec « nosotros »', 'Estoy comiendo.', 'Estamos comiendo.'],
      ['À la question (tú)', 'Estoy escuchando.', '¿Estás escuchando?'],
      ['Avec « ellos »', 'Está jugando.', 'Están jugando.'],
    ],
    p3: [
      ['Je suis en train d’étudier.', 'Estoy estudiando.'],
      ['Qu’est-ce que tu fais ?', '¿Qué estás haciendo? / ¿Qué haces?'],
      ['On regarde une série.', 'Estamos viendo una serie.'],
      ['Mon frère joue à Valorant en ce moment.', 'Mi hermano está jugando a Valorant ahora. / Ahora mi hermano está jugando a Valorant.'],
      ['Il pleut.', 'Está lloviendo. / Llueve.'],
    ],
  },
  {
    id: 'indefinido',
    es: 'pretérito indefinido',
    sens: 'Le passé d’une action finie (hier, la semaine dernière).',
    regle: '-ar : é, aste, ó, amos, asteis, aron · -er/-ir : í, iste, ió, imos, isteis, ieron.',
    formes: 'hablé · comí · viviste · trabajó · salimos',
    exemple: ['Ayer trabajé mucho y cené tarde.', 'Hier j’ai beaucoup travaillé et j’ai dîné tard.'],
    p1: [
      'Ayer ___ mucho.|trabajé|trabajar',
      '¿___ bien anoche?|Dormiste|dormir',
      'Mi jefe me ___ ayer.|llamó|llamar',
      'El sábado ___ con amigos.|salí|salir',
      'Nosotros ___ sushi.|comimos|comer',
    ],
    p2: [
      ['Au passé (ayer)', 'Hoy juego a Valorant.', 'Ayer jugué a Valorant.'],
      ['Au passé (ayer)', 'Hoy como en casa.', 'Ayer comí en casa.'],
      ['Avec « ella »', 'Estudié mucho.', 'Estudió mucho.'],
      ['À la question (tú)', 'Viste la película.', '¿Viste la película?'],
    ],
    p3: [
      ['Hier j’ai beaucoup travaillé.', 'Ayer trabajé mucho.'],
      ['J’ai joué avec mes amis samedi.', 'Jugué con mis amigos el sábado. / El sábado jugué con mis amigos.'],
      ['Tu as bien dormi ?', '¿Dormiste bien? / ¿Has dormido bien?'],
      ['On a mangé des sushis.', 'Comimos sushi.'],
      ['Mon chef m’a appelé hier.', 'Mi jefe me llamó ayer. / Ayer me llamó mi jefe.'],
    ],
  },
  {
    id: 'indefinido-irr',
    es: 'fui, hice, tuve',
    sens: 'Les passés irréguliers les plus courants.',
    regle: 'Ir / ser : fui, fue · hacer : hice, hizo · tener : tuve · estar : estuve · poder : pude · decir : dije · ver : vi.',
    formes: 'fui · hice · tuve · estuve · pude · dije · vi',
    exemple: ['El año pasado fui a Japón y tuve mucha suerte.', 'L’an dernier je suis allé au Japon et j’ai eu beaucoup de chance.'],
    p1: [
      'El sábado ___ al cine.|fui|ir',
      'Ayer no ___ nada.|hice|hacer',
      '___ mucho trabajo la semana pasada.|Tuve|tener',
      'No ___ venir, lo siento.|pude|poder',
      'Mi profesora me ___ que hablo bien.|dijo|decir',
    ],
    p2: [
      ['Au passé (ayer)', 'Hoy voy a la playa.', 'Ayer fui a la playa.'],
      ['Au passé (ayer)', 'Hoy hago deporte.', 'Ayer hice deporte.'],
      ['Avec « yo »', 'Estuvo en casa.', 'Estuve en casa.'],
      ['Avec « nosotros »', 'Fui a Madrid.', 'Fuimos a Madrid.'],
    ],
    p3: [
      ['Je suis allé au cinéma samedi.', 'Fui al cine el sábado. / El sábado fui al cine.'],
      ['Je n’ai rien fait hier.', 'Ayer no hice nada. / No hice nada ayer.'],
      ['J’ai eu beaucoup de travail.', 'Tuve mucho trabajo.'],
      ['Je n’ai pas pu venir.', 'No pude venir.'],
      ['Elle m’a dit que c’était facile.', 'Me dijo que era fácil.'],
    ],
  },
  {
    id: 'imperfecto',
    es: 'pretérito imperfecto',
    sens: 'Le passé qui dure ou se répète (avant, quand j’étais petit).',
    regle: '-ar : aba, abas, aba, ábamos · -er/-ir : ía, ías, ía, íamos · ser : era · ir : iba · ver : veía.',
    formes: 'jugaba · tenía · era · iba · vivíamos',
    exemple: ['Cuando era pequeño, jugaba mucho a Pokémon.', 'Quand j’étais petit, je jouais beaucoup à Pokémon.'],
    p1: [
      'Cuando ___ pequeño, vivía en el campo.|era|ser',
      'Antes ___ a Genshin cada día.|jugaba|jugar',
      'En el colegio ___ español.|estudiaba|estudiar',
      'Mi abuela ___ un perro.|tenía|tener',
      'Siempre ___ en bici al instituto.|iba|ir',
    ],
    p2: [
      ['Avant (antes)', 'Ahora trabajo mucho.', 'Antes trabajaba mucho.'],
      ['Avant (antes)', 'Ahora tengo tiempo.', 'Antes tenía tiempo.'],
      ['Avec « nosotros »', 'Vivía en Rouen.', 'Vivíamos en Rouen.'],
      ['Avant (antes)', 'Ahora voy en tren.', 'Antes iba en tren.'],
    ],
    p3: [
      ['Quand j’étais petit, je jouais beaucoup.', 'Cuando era pequeño, jugaba mucho. / Cuando era niño, jugaba mucho.'],
      ['Avant, je parlais mieux espagnol.', 'Antes hablaba mejor español.'],
      ['Au collège, j’étudiais l’espagnol.', 'En el colegio estudiaba español.'],
      ['Il faisait froid.', 'Hacía frío.'],
      ['J’allais au lycée en bus.', 'Iba al instituto en autobús. / Iba al instituto en bus.'],
    ],
  },
  {
    id: 'perfecto',
    es: 'he hecho',
    sens: 'Le passé encore lié à aujourd’hui (aujourd’hui, cette semaine, déjà, jamais).',
    regle: 'Haber (he, has, ha, hemos, han) + participe : -ado, -ido. Irréguliers : hecho, visto, dicho, escrito, puesto, vuelto.',
    formes: 'he trabajado · has comido · ha visto · hemos hecho',
    exemple: ['Esta semana he estudiado mucho.', 'Cette semaine j’ai beaucoup étudié.'],
    p1: [
      'Hoy ___ trabajado mucho.|he|haber',
      '¿___ estado en Japón?|Has|haber',
      'Esta semana he ___ tres series.|visto|ver',
      'Todavía no he ___ los deberes.|hecho|hacer',
      'Nunca ___ comido paella.|he|haber',
    ],
    p2: [
      ['Avec « esta semana »', 'La semana pasada trabajé mucho.', 'Esta semana he trabajado mucho.'],
      ['Avec « tú », à la question', 'He visto la película.', '¿Has visto la película?'],
      ['Avec « nunca »', 'He estado en España.', 'Nunca he estado en España.'],
      ['Avec « nosotros »', 'He hecho la compra.', 'Hemos hecho la compra.'],
    ],
    p3: [
      ['Aujourd’hui j’ai beaucoup travaillé.', 'Hoy he trabajado mucho.'],
      ['Tu es déjà allé en Espagne ?', '¿Has estado en España? / ¿Ya has estado en España? / ¿Has ido a España?'],
      ['Je n’ai jamais mangé de paella.', 'Nunca he comido paella.'],
      ['Cette semaine j’ai vu trois séries.', 'Esta semana he visto tres series.'],
      ['Je n’ai pas encore fini.', 'Todavía no he terminado. / Aún no he terminado. / Todavía no he acabado.'],
    ],
  },
  {
    id: 'pronombres',
    es: 'lo, la, le, se lo',
    sens: 'Les pronoms : le, la, lui, le lui.',
    regle:
      'Lo / la / los / las = le, la, les (chose ou personne). Le / les = lui, leur. Le + lo → se lo. Avant le verbe conjugué, ou collé à l’infinitif.',
    formes: 'lo veo · la compro · le digo · se lo doy · voy a verlo',
    exemple: ['¿El libro? Se lo di a mi hermano.', 'Le livre ? Je l’ai donné à mon frère.'],
    p1: [
      '¿La película? Ya ___ he visto.|la|la película',
      '¿El juego? ___ compré ayer.|Lo|el juego',
      'A mi madre ___ escribo cada semana.|le|a mi madre',
      '¿El libro? ___ lo di a Pablo.|Se|le + lo',
      '¿Las llaves? No ___ encuentro.|las|las llaves',
    ],
    p2: [
      ['Avec un pronom', 'Veo la serie.', 'La veo.'],
      ['Avec un pronom', 'Compro el billete.', 'Lo compro.'],
      ['Avec deux pronoms', 'Le doy el regalo.', 'Se lo doy.'],
      ['Pronom collé à l’infinitif', 'Voy a ver la película.', 'Voy a verla.'],
    ],
    p3: [
      ['Je le connais.', 'Lo conozco.'],
      ['Je l’ai acheté hier (le jeu).', 'Lo compré ayer.'],
      ['Je lui écris (à ma mère).', 'Le escribo.'],
      ['Je le lui ai donné.', 'Se lo di.'],
      ['Je vais la regarder ce soir (la série).', 'Voy a verla esta noche. / La voy a ver esta noche.'],
    ],
  },
  {
    id: 'comparar',
    es: 'más… que',
    sens: 'Comparer : plus, moins, aussi, mieux.',
    regle: 'Más / menos + adjectif + que · tan + adjectif + como · mejor, peor, mayor, menor.',
    formes: 'más fácil que · menos caro que · tan bueno como · mejor que',
    exemple: ['El español es más fácil que el japonés.', 'L’espagnol est plus facile que le japonais.'],
    p1: [
      'El español es ___ fácil que el japonés.|más|plus',
      'El tren es ___ caro que el avión.|menos|moins',
      'Mi hermano es tan alto ___ yo.|como|aussi… que',
      'Este juego es ___ que el otro.|mejor|meilleur',
      'Rouen es más grande ___ Le Havre.|que|que',
    ],
    p2: [
      ['Avec « menos »', 'Es más caro.', 'Es menos caro.'],
      ['Avec « tan… como »', 'Es más rápido que yo.', 'Es tan rápido como yo.'],
      ['Avec « mejor »', 'Es más bueno que el otro.', 'Es mejor que el otro.'],
      ['Avec « peor »', 'Es mejor que antes.', 'Es peor que antes.'],
    ],
    p3: [
      ['L’espagnol est plus facile que le japonais.', 'El español es más fácil que el japonés.'],
      ['Ce jeu est meilleur que l’autre.', 'Este juego es mejor que el otro.'],
      ['Je suis aussi fatigué que toi.', 'Estoy tan cansado como tú.'],
      ['Le train est moins cher que l’avion.', 'El tren es menos caro que el avión. / El tren es más barato que el avión.'],
      ['C’est pire qu’avant.', 'Es peor que antes.'],
    ],
  },
  {
    id: 'condicional',
    es: 'me gustaría',
    sens: 'Le conditionnel : j’aimerais, je pourrais, je devrais.',
    regle: 'Infinitif + ía, ías, ía, íamos, ían. Irréguliers : podría, querría, tendría, haría, diría.',
    formes: 'me gustaría · podría · debería · tendría · haría',
    exemple: ['Me gustaría vivir en Japón un año.', 'J’aimerais vivre au Japon un an.'],
    p1: [
      'Me ___ vivir en Japón.|gustaría|gustar',
      '¿___ ayudarme, por favor?|Podrías|poder',
      '___ dormir más.|Debería|deber',
      'Con más tiempo, ___ más deporte.|haría|hacer',
      'Yo en tu lugar no lo ___.|haría|hacer',
    ],
    p2: [
      ['Plus poli', 'Quiero un café.', 'Me gustaría un café. / Querría un café.'],
      ['Plus poli (tú)', '¿Puedes repetir?', '¿Podrías repetir?'],
      ['Conseil (deber)', 'Tienes que descansar.', 'Deberías descansar.'],
      ['Avec « nosotros »', 'Me gustaría viajar.', 'Nos gustaría viajar.'],
    ],
    p3: [
      ['J’aimerais vivre au Japon.', 'Me gustaría vivir en Japón.'],
      ['Tu pourrais répéter, s’il te plaît ?', '¿Podrías repetir, por favor?'],
      ['Je devrais dormir plus.', 'Debería dormir más.'],
      ['À ta place, je ne le ferais pas.', 'Yo en tu lugar no lo haría. / En tu lugar, no lo haría.'],
      ['Ce serait génial.', 'Sería genial.'],
    ],
  },
  {
    id: 'subjuntivo',
    es: 'quiero que + subjuntivo',
    sens: 'Vouloir que, espérer que : le subjonctif après un souhait.',
    regle: 'Quiero que, espero que, ojalá + subjonctif : -ar → e (hable), -er/-ir → a (coma, viva). Irréguliers : vaya, haga, tenga, sea, pueda.',
    formes: 'quiero que vengas · espero que tengas · ojalá haga sol',
    exemple: ['Espero que tengas un buen día.', 'J’espère que tu passes une bonne journée.'],
    p1: [
      'Espero que ___ un buen día.|tengas|tener',
      'Quiero que ___ conmigo.|vengas|venir',
      'Ojalá ___ sol mañana.|haga|hacer',
      'Mi jefe quiere que ___ más.|trabaje|trabajar',
      'Espero que todo ___ bien.|vaya|ir',
    ],
    p2: [
      ['Avec « espero que » (tú)', 'Descansas bien.', 'Espero que descanses bien.'],
      ['Avec « quiero que » (tú)', 'Me ayudas.', 'Quiero que me ayudes.'],
      ['Avec « ojalá »', 'Llueve.', 'Ojalá llueva.'],
      ['Avec « es importante que » (yo)', 'Practico cada día.', 'Es importante que practique cada día.'],
    ],
    p3: [
      ['J’espère que tu vas bien.', 'Espero que estés bien.'],
      ['Je veux que tu viennes.', 'Quiero que vengas.'],
      ['Pourvu qu’il fasse beau demain.', 'Ojalá haga buen tiempo mañana. / Ojalá haga sol mañana.'],
      ['Mon chef veut que je travaille samedi.', 'Mi jefe quiere que trabaje el sábado.'],
      ['J’espère que tout se passera bien.', 'Espero que todo vaya bien. / Espero que todo salga bien.'],
    ],
  },
];

export const estructuraParId = new Map(ESTRUCTURAS.map((e) => [e.id, e]));
