// Vérifie en ligne que l'extrait cité par chaque question figure toujours, mot pour mot, dans la page officielle.
// Lancer depuis le dossier permis :  node tools/verifier-sources.mjs
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
const R = path.resolve(import.meta.dirname, '..', 'data');
const { chapitres } = JSON.parse(fs.readFileSync(path.join(R, 'chapitres.json')));
const qs = chapitres.filter((c) => c.publie).flatMap((c) => JSON.parse(fs.readFileSync(path.join(R, 'questions', String(c.id).padStart(2, '0') + '.json'))));
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ', eacute: 'é', egrave: 'è', agrave: 'à', ecirc: 'ê', ccedil: 'ç', rsquo: "'", laquo: '«', raquo: '»', deg: '°', oelig: 'œ' };
const texte = (h) => h.replace(/<(script|style)[\s\S]*?<\/\1>/gi, '').replace(/<[^>]+>/g, ' ').replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&(\w+);/g, (m, n) => ENT[n] ?? m);
const norme = (s) => s.replace(/[’‘]/g, "'").replace(/[\s\u00a0\u202f]+/g, '').toLowerCase();
const pages = {}; let ko = 0;
for (const u of new Set(qs.map((q) => q.source.lien))) pages[u] = norme(texte(execFileSync('curl', ['-sSfL', '--compressed', '-m', '40', '-A', 'Mozilla/5.0', u], { encoding: 'utf8', maxBuffer: 5e7 })));
for (const q of qs) if (!pages[q.source.lien].includes(norme(q.source.extrait))) { ko++; console.log(`✕ ${q.id} (${q.source.article}) : extrait introuvable`); }
console.log(`${qs.length - ko} extraits retrouvés sur ${qs.length}, dans ${Object.keys(pages).length} pages sources.`);
process.exit(ko ? 1 : 0);
