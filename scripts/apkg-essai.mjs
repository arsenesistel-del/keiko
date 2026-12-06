// Fabrique un petit .apkg d'essai, au format des cartes d'Arsène mais avec des phrases inventées,
// pour vérifier l'import et les séances dans Chrome sans données personnelles.
import { zipSync } from 'fflate';
import initSqlJs from 'sql.js';

const F = '\x1f';
const vocab = [
  ['毎朝、駅まで', '歩き', 'ます。', 'まいあさ、えきまで', 'あるき', 'ます。', '歩く (あるく)', 'Marcher', 'Chaque matin, je marche jusqu’à la gare.'],
  ['窓を', '開けて', 'ください。', 'まどを', 'あけて', 'ください。', '開ける (あける)', 'Ouvrir', 'Ouvre la fenêtre, s’il te plaît.'],
  ['この', '店', 'は安いです。', 'この', 'みせ', 'はやすいです。', '店 (みせ)', 'Magasin', 'Ce magasin est bon marché.'],
  ['明日は', '忙しい', 'と思います。', 'あしたは', 'いそがしい', 'とおもいます。', '忙しい (いそがしい)', 'Occupé', 'Je pense que je serai occupé demain.'],
  ['猫が', '静かに', '寝ています。', 'ねこが', 'しずかに', 'ねています。', '静か (しずか)', 'Calme', 'Le chat dort calmement.'],
  ['', '天気', 'がいいですね。', '', 'てんき', 'がいいですね。', '天気 (てんき)', 'Le temps', 'Il fait beau, hein.'],
  ['友達に手紙を', '送りました', '。', 'ともだちにてがみを', 'おくりました', '。', '送る (おくる)', 'Envoyer', 'J’ai envoyé une lettre à un ami.'],
  ['', 'コーヒー', 'を飲みましょう。', '', 'コーヒー', 'をのみましょう。', 'コーヒー', 'Café', 'Buvons un café.'],
];
const notes = vocab.map(
  ([a, b, c, ka, kb, kc, lem, sens, fr]) =>
    `${a} <b>${b}</b> ${c}<br>${ka} <b>${kb}</b> ${kc}${F}<b>${lem}</b><br>${sens}<br><br><i>Traduction :</i> ${fr}`,
);
notes.push(
  `雨が降る <b>{......}</b> 。<br>あめがふる <b>{......}</b> 。<br><br><i>Indice :</i> <b>[Possibilité]</b>${F}<b>かもしれない</b><br><br><i>Traduction :</i> Il va peut-être pleuvoir.`,
  `Je pense que c’est bien.${F}<b>いいと思います。</b><br>いいとおもいます。`,
);

const SQL = await initSqlJs();
const db = new SQL.Database();
db.run(`create table notes (id integer primary key, guid text, mid integer, mod integer, usn integer, tags text, flds text, sfld integer, csum integer, flags integer, data text);
create table cards (id integer primary key, nid integer, did integer, ord integer, mod integer, usn integer, type integer, queue integer, due integer, ivl integer, factor integer, reps integer, lapses integer, left integer, odue integer, odid integer, flags integer, data text);
create table decks (id integer primary key, name text);
insert into decks values (1, 'Essai');`);
const ajouter = (id, flds, s, tags = '', queue = 2) => {
  db.run('insert into notes values (?, ?, 1, 0, 0, ?, ?, 0, 0, 0, "")', [id, `g${id}`, tags, flds]);
  db.run('insert into cards values (?, ?, 1, 0, 0, 0, 2, ?, 0, 0, 0, 0, 0, 0, 0, 0, 0, ?)', [id, id, queue, JSON.stringify({ s, d: 9.9 })]);
};
notes.forEach((n, i) => ajouter(100 + i, n, 40 + i));
ajouter(200, notes[0].replace('歩き', '走り'), 10); // pas encore mûre
ajouter(201, notes[1].replace('開けて', '閉めて'), 80, ' leech '); // leech
ajouter(202, notes[2].replace('店', '駅'), 80, '', -1); // suspendue

export const apkgEssai = zipSync({ 'collection.anki21': db.export(), media: new TextEncoder().encode('{}') });
export const PHRASES_ESSAI = notes.length;
