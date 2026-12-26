// 先生の言葉 Fait le lien qui ajoute des phrases de Riho aux leçons, à partir d'un fichier privé
// gardé hors du dépôt : node scripts/paquet.mjs <fichier.json> [adresse]
// { "le": "AAAA-MM-JJ", "phrases": [{ ja, kana, fr, question?: { ja, fr }, aussi?: [], variantes: [{ ja, kana, fr }] }] }
// Le contenu est dans l'adresse, après le # : le navigateur ne l'envoie à aucun serveur.

import { readFileSync } from 'node:fs';
import { deflateSync } from 'fflate';

const [fichier, base = 'https://arsenesistel-del.github.io/keiko/'] = process.argv.slice(2);
if (!fichier) throw new Error('Donne le fichier des phrases.');
const paquet = JSON.parse(readFileSync(fichier, 'utf8'));
// Même format que emballer() dans src/redites.ts (vérifié par redites.test.ts).
const octets = deflateSync(new TextEncoder().encode(JSON.stringify(paquet)), { level: 9 });
console.log(`${base}#/redites/${Buffer.from(octets).toString('base64url')}`);
