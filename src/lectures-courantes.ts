// Le dictionnaire (kuromoji, IPADIC) se trompe souvent sur des mots de tous les jours : il lit
// 一人 « いちにん », 行った « おこなった », お腹が空く « あく », 雨が降りそう « おりそう ».
// Ces lectures servent aux furigana, au jugement du micro et à l'IA : on corrige ici les cas sûrs,
// d'après les mots voisins. Le reste garde la lecture du dictionnaire.

export interface MotLu {
  surface: string;
  /** Lecture en hiragana, vide si le dictionnaire n'en a pas. */
  lecture: string;
  /** Forme du dictionnaire (行う, 開く). */
  base?: string;
}

/** Une seule bonne lecture courante, quel que soit le voisinage. */
const TOUJOURS: Record<string, [faux: string, juste: string]> = {
  日本: ['にっぽん', 'にほん'],
  日本人: ['にっぽんじん', 'にほんじん'],
  夜中: ['やちゅう', 'よなか'],
  今: ['こん', 'いま'],
  後: ['のち', 'あと'],
  辺: ['あたり', 'へん'],
};

const CHIFFRE = /^[一二三四五六七八九十百千万何〇]+$/;
/** Ce que devient le chiffre devant ces compteurs : 一回 いっかい, 十分 じゅっぷん, 八百 はっぴゃく. */
const DOUBLE: Record<string, string> = { いち: 'いっ', ろく: 'ろっ', はち: 'はっ', じゅう: 'じゅっ' };
const COMPTEURS: Record<string, { apres: RegExp; son?: (avant: string, lecture: string) => string }> = {
  回: { apres: /[一六八十]$/ },
  個: { apres: /[一六八十]$/ },
  か月: { apres: /[一六八十]$/ },
  ヶ月: { apres: /[一六八十]$/ },
  週間: { apres: /[一八十]$/ },
  週: { apres: /[一八十]$/ },
  歳: { apres: /[一八十]$/ },
  歩: { apres: /[一六八十]$/, son: (a) => (/[一六八十]$/.test(a) ? 'ぽ' : 'ほ') },
  泊: { apres: /[一六八十]$/, son: (a) => (/[一三四六八十何]$/.test(a) ? 'ぱく' : 'はく') },
  分: { apres: /[一六八十]$/, son: (a) => (/[一三四六八十百何]$/.test(a) ? 'ぷん' : 'ふん') },
  百: { apres: /[六八]$/, son: (a) => (/[六八]$/.test(a) ? 'ぴゃく' : /[三何]$/.test(a) ? 'びゃく' : 'ひゃく') },
};
const HEURES: Record<string, string> = { 四: 'よ', 七: 'しち', 九: 'く' };
const JOURS: Record<string, string> = { 二: 'ふつ', 三: 'みっ', 四: 'よっ', 五: 'いつ', 六: 'むい', 七: 'なの', 八: 'よう', 九: 'ここの', 十: 'とお' };

export function corrigerLectures<T extends MotLu>(mots: T[]): T[] {
  const r = mots.map((m) => ({ ...m }));
  for (let i = 0; i < r.length; i++) {
    const m = r[i];
    const av = r[i - 1];
    const ap = r[i + 1];
    const avant = av?.surface ?? '';
    const apres = ap?.surface ?? '';
    const toujours = TOUJOURS[m.surface];
    if (toujours && m.lecture === toujours[0]) m.lecture = toujours[1];

    // 一人, 二人 (mais 十一人, 二人前 restent réguliers), 一晩.
    if ((m.surface === '一' || m.surface === '二') && !CHIFFRE.test(avant)) {
      if (apres === '人' && r[i + 2]?.surface !== '前') {
        m.lecture = m.surface === '一' ? 'ひと' : 'ふた';
        ap.lecture = 'り';
      }
      if (apres === '晩') m.lecture = m.surface === '一' ? 'ひと' : 'ふた';
    }
    // 一日中, 一晩中, 今日中 : じゅう.
    if (m.surface === '中' && /[日晩年]$/.test(avant) && m.lecture === 'ちゅう') m.lecture = 'じゅう';
    if (CHIFFRE.test(m.surface)) {
      if (apres === '時' && HEURES[m.surface]) m.lecture = HEURES[m.surface];
      if (apres === '日' && JOURS[m.surface] && !CHIFFRE.test(avant)) {
        m.lecture = JOURS[m.surface];
        ap.lecture = 'か';
        if (m.surface === '十') m.lecture = 'とお';
      }
      const c = COMPTEURS[apres];
      if (c) {
        if (c.apres.test(m.surface)) for (const [k, v] of Object.entries(DOUBLE)) if (m.lecture.endsWith(k)) m.lecture = m.lecture.slice(0, -k.length) + v;
        if (c.son) ap.lecture = c.son(m.surface, ap.lecture);
      }
    }
    // 十分 seul : dix minutes devant une durée, « assez » sinon.
    if (m.surface === '十分' && /^(くらい|ぐらい|おき|だけ|しか|ほど|前|後|間|で|も)$/.test(apres)) m.lecture = 'じゅっぷん';

    // 行った, 行って : aller, sauf avec un objet (試験を行った).
    if (m.base === '行う' && /^行っ$/.test(m.surface) && avant !== 'を') m.lecture = 'いっ';
    // 開く : un magasin ou une porte s'ouvre (あく) ; on ouvre un livre, on tient une réunion (ひらく).
    if (m.base === '開く' && (/^[がはも]$/.test(avant) || (/^開[いか]$/.test(m.surface) && !/^(を|きり|に)$/.test(avant)))) m.lecture = m.lecture.replace(/^ひら/, 'あ');
    // お腹が空く : すく.
    if (m.base === '空く' && r.slice(Math.max(0, i - 2), i).some((x) => /腹|おなか/.test(x.surface))) m.lecture = m.lecture.replace(/^あ/, 'す');
    // 雨や雪が降りそう : ふる. (« descendre » d'un train s'écrit 降りる : 電車を降り…, 駅で降り….)
    if (m.surface === '降り' && !/^(を|で)$/.test(avant) && m.lecture === 'おり' && /^(そう|続け|始め|出し|ます|まし)/.test(apres)) m.lecture = 'ふり';
    // 描く : かく dans la langue de tous les jours.
    if (m.base === '描く') m.lecture = m.lecture.replace(/^えが/, 'か');
    // 辛い料理 : からい ; avec une personne ou un moment, つらい.
    if (/^辛/.test(m.surface) && /^つら/.test(m.lecture) && /料理|カレー|食べ|味|ラーメン/.test(r.map((x) => x.surface).join('')))
      m.lecture = m.lecture.replace(/^つら/, 'から');
    // 何 : なん devant た, だ, な, て, と言う, で(す, も).
    if (m.surface === '何' && m.lecture === 'なに' && /^(だ|です|でし|で|て|と|の|なの|だっ|だろ|でしょ|分|時|人|回|個|番|歳|日|枚|年|月|曜日|番線)/.test(apres)) m.lecture = 'なん';
    // こんな風に : ふう.
    if (m.surface === '風' && /(んな|いう)$/.test(avant)) m.lecture = 'ふう';
    if (m.surface === '薬' && /(風邪|頭痛|胃)$/.test(avant)) m.lecture = 'ぐすり';
    if (m.surface === '後' && avant === 'ずっと') m.lecture = 'あと';
    // 試着 n'est pas dans le dictionnaire : coupé en deux, sans lecture.
    if (m.surface === '試' && !m.lecture && apres === '着') {
      m.lecture = 'し';
      ap.lecture = 'ちゃく';
    }
    // Un seul kanji mal choisi : 日が短い (ひ), 車に乗る (くるま), 声に出す (こえ), 来なさそう (こ).
    if (m.surface === '日' && m.lecture === 'にち' && /^(が|は|に|を|の)$/.test(apres) && !CHIFFRE.test(avant)) m.lecture = 'ひ';
    if (m.surface === '車' && m.lecture === 'しゃ' && !/[一-鿿]$/.test(avant)) m.lecture = 'くるま';
    if (m.surface === '声' && m.lecture === 'ごえ' && !/^[ぁ-ん]*[一-鿿]$/.test(avant)) m.lecture = 'こえ';
  }
  return r;
}
