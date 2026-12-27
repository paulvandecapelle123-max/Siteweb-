// Contrôle des questions, des leçons et des images.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { panneau } from '../js/panneaux.js';
import { dessiner } from '../js/scenes.js';
import { PHOTOS } from '../js/photos.js';
const R = path.resolve(import.meta.dirname, '..'); const lire = (f) => JSON.parse(fs.readFileSync(path.join(R, f), 'utf8'));
const { chapitres } = lire('data/chapitres.json'); const pub = chapitres.filter((c) => c.publie); const nn = (n) => String(n).padStart(2, '0');
const qs = pub.flatMap((c) => lire(`data/questions/${nn(c.id)}.json`)), lecons = pub.flatMap((c) => lire(`data/lecons/${nn(c.id)}.json`)), cartes = lire('data/cartes.json');
const norme = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const OFFICIELS = ['www.codedelaroute.be', 'www.awsr.be', 'www.wallonie.be', 'wallex.wallonie.be', 'mobilit.belgium.be', 'www.ejustice.just.fgov.be', 'www.autosecurite.be', '112.be']; // sources officielles ou parapubliques
const TECHNIQUES = { 'www.idgarages.com': 16 }; // seule source trouvée pour les témoins du tableau de bord (voir A_VERIFIER.md);

test('au moins 500 questions, 17 chapitres publiés', () => { assert.ok(qs.length >= 500, qs.length + ''); assert.equal(pub.length, 17); });
test('17 chapitres déclarés', () => assert.deepEqual(chapitres.map((c) => c.id), Array.from({ length: 17 }, (_, i) => i + 1)));
test('chaque question est complète', () => {
  for (const q of qs) {
    assert.match(q.id, /^\d{2}-\d{3}$/); assert.equal(+q.id.slice(0, 2), q.chapitre, q.id);
    assert.ok([1, 2, 3].includes(q.difficulte), q.id); assert.ok([2, 3].includes(q.propositions.length), q.id);
    assert.ok(Number.isInteger(q.bonne) && q.bonne < q.propositions.length, q.id); assert.ok(q.enonce && q.explication, q.id);
    assert.equal(q.pourquoi_faux.length, q.propositions.length, q.id);
    q.pourquoi_faux.forEach((p, i) => assert.equal(!!p, i !== q.bonne, `${q.id} : justification de la proposition ${i + 1}`));
    assert.equal(typeof q.grave, 'boolean'); assert.equal(!!q.grave_base, q.grave, `${q.id} : base légale de la faute grave`);
    assert.ok(q.source.article && q.source.extrait.length > 15, q.id); { const h = new URL(q.source.lien).host; assert.ok(OFFICIELS.includes(h) || TECHNIQUES[h] === q.chapitre, `${q.id} ${h}`); }
    assert.match(q.date, /^\d{4}-\d{2}-\d{2}$/); assert.equal(new Set(q.propositions).size, q.propositions.length, q.id);
    assert.ok(lecons.some((l) => l.id === q.lecon), `${q.id} : leçon ${q.lecon}`);
  }
});
test('aucun doublon', () => {
  assert.equal(new Set(qs.map((q) => q.id)).size, qs.length);
  const vu = new Map(); // même énoncé + mêmes propositions + même image = doublon
  for (const q of qs) { const k = norme(q.enonce) + JSON.stringify(q.image || ''); assert.ok(!vu.has(k), `${q.id} = ${vu.get(k)}`); vu.set(k, q.id); }
  // énoncés presque identiques avec les mêmes réponses et sans image différente
  for (let i = 0; i < qs.length; i++) for (let j = i + 1; j < qs.length; j++) {
    const a = new Set(norme(qs[i].enonce).split(' ')), b = new Set(norme(qs[j].enonce).split(' ')); const c = [...a].filter((x) => b.has(x)).length / Math.max(a.size, b.size);
    assert.ok(c < .9 || JSON.stringify(qs[i].image) !== JSON.stringify(qs[j].image), `${qs[i].id} ≈ ${qs[j].id}`);
  }
});
test('au moins 60 % des questions ont une image', () => assert.ok(qs.filter((q) => q.image).length / qs.length >= .6));
test('toutes les images se dessinent et ont un texte alternatif', () => {
  for (const x of [...qs, ...lecons.map((l) => ({ id: l.id, image: l.schema.image }))]) if (x.image) { const s = dessiner(x.image); assert.ok(s.startsWith('<svg') && !/NaN|undefined/.test(s), x.id); assert.ok(x.image.alt, x.id); }
});
test('chaque image utilisée existe et chaque photo a son auteur et sa licence libre', () => {
  const vues = new Set(); const voir = (id, im) => { for (const [, f] of dessiner(im).matchAll(/href="(img\/[^"]+)"/g)) { assert.ok(fs.existsSync(path.join(R, f)), `${id} : ${f}`); vues.add(f); } };
  for (const q of qs) if (q.image) voir(q.id, q.image); for (const l of lecons) { voir(l.id, l.schema.image); if (l.photo) { voir(l.id, l.photo.image); assert.ok(l.photo.legende && l.photo.image.alt, l.id); } }
  assert.deepEqual(fs.readdirSync(path.join(R, 'img/photos')).map((f) => f.replace('.webp', '')).sort(), Object.keys(PHOTOS).sort());
  for (const [n, p] of Object.entries(PHOTOS)) { assert.ok(p.f && p.a && p.u.startsWith('https://creativecommons.org/'), n); assert.match(p.l, /^(CC0|CC BY(-SA)? \d\.\d|Domaine public)$/, n); }
});
test('la bonne réponse n\'est ni toujours au même endroit ni toujours la plus longue', () => {
  const trois = qs.filter((q) => q.propositions.length === 3); for (const p of [0, 1, 2]) { const t = trois.filter((q) => q.bonne === p).length / trois.length; assert.ok(t > .2 && t < .47, `position ${p + 1} : ${t}`); }
  const longues = qs.filter((q) => q.propositions.every((p, i) => i === q.bonne || p.length < q.propositions[q.bonne].length)).length; assert.ok(longues / qs.length < .45, longues + '');
});
test('nombre de leçons annoncé et 5 questions par leçon au minimum', () => {
  for (const c of pub) assert.equal(lecons.filter((l) => l.id.startsWith(c.id + '-')).length, c.lecons);
  for (const l of lecons) { assert.ok(qs.filter((q) => q.lecon === l.id).length >= 5, l.id); for (const k of ['regle', 'schema', 'exemple', 'piege', 'retenir', 'sources', 'date']) assert.ok(l[k]?.length || l[k]?.image, `${l.id} ${k}`); }
});
test('chaque question est expliquée dans sa leçon', () => {
  for (const l of lecons) {
    const couvertes = new Set([...l.base, ...l.details.flatMap((d) => d.questions)]);
    assert.deepEqual([...couvertes].sort(), qs.filter((q) => q.lecon === l.id).map((q) => q.id).sort(), l.id);
    for (const d of l.details) { assert.ok(d.texte && d.questions.length, l.id); for (const c of d.codes || []) assert.ok(panneau(...c.split(':')).svg, `${l.id} ${c}`); }
  }
});
test('tout panneau cité par son code a un dessin', () => {
  const routes = /^(A54|E25|E40|E42)$/, textes = [...lecons.flatMap((l) => [...l.regle, l.exemple, l.piege, ...l.retenir, l.schema.legende, ...l.details.map((d) => d.texte)]), ...qs.flatMap((q) => [q.enonce, ...q.propositions, q.explication, ...q.pourquoi_faux.filter(Boolean)]), ...cartes.map((c) => c.verso)];
  for (const x of textes) for (const [c] of x.matchAll(/\b[A-F]\d+[a-z]*\b/g)) if (!routes.test(c)) assert.ok(panneau(c).svg, c);
});
test('flashcards uniques et sourcées', () => { assert.equal(new Set(cartes.map((c) => c.id)).size, cartes.length); for (const c of cartes) assert.ok(c.source.lien && c.date && c.verso, c.id); });

// Solveur indépendant : qui passe avant « VOUS » ? Comparé au champ "cede" de chaque carrefour.
function doitCeder(im) {
  const moi = im.usagers.find((u) => u.moi), droite = { S: 'E', E: 'N', N: 'W', W: 'S' }, face = { S: 'N', N: 'S', E: 'W', W: 'E' };
  const rang = (d) => { const s = im.signaux?.[d]; return s === 'B1' || s === 'B5' ? 0 : s === 'B9' || s === 'B15' ? 2 : 1; };
  return im.usagers.filter((u) => {
    if (u.moi) return false;
    if (u.type === 'pieton') return u.sur === moi.vers;                         // art. 19.5
    if (u.type === 'ambulance' || u.type === 'tram') return true;              // art. 38 et 12.1
    if (u.surPiste && u.de === moi.de) return moi.vers !== face[moi.de];       // art. 19.4
    if (im.terre?.includes(u.de) || im.sensUnique?.[u.de] === 'sortant') return false; // art. 12.3.1
    if (rang(u.de) !== rang(moi.de)) return rang(u.de) > rang(moi.de);         // B1, B5, B15
    if (u.de === droite[moi.de]) return true;                                   // priorité de droite
    return u.de === face[moi.de] && moi.vers === { S: 'W', N: 'E', E: 'S', W: 'N' }[moi.de] && u.vers !== { S: 'W', N: 'E', E: 'S', W: 'N' }[u.de]; // art. 19.3.3°
  }).map((u) => u.id);
}
test('carrefours : le dessin donne bien la priorité annoncée par la réponse', () => {
  const c = qs.filter((q) => q.image?.type === 'carrefour' && q.image.cede); assert.ok(c.length);
  for (const q of c) {
    assert.deepEqual(doitCeder(q.image), q.image.cede, q.id);
    const r = q.propositions[q.bonne]; const jePasse = /^(Moi\.|Non,)/.test(r); if (q.chapitre === 4) assert.equal(jePasse, q.image.cede.length === 0, `${q.id} : « ${r} »`);
  }
});
test('vitesses : la réponse suit la règle wallonne pour la scène dessinée', () => {
  for (const q of qs.filter((q) => q.chapitre === 5 && q.image?.type === 'conducteur' && /km\/h/.test(q.propositions[q.bonne]))) {
    const im = q.image, p = (im.panneaux?.find((x) => !/^A/.test(x)))?.split(':') || [];
    const attendu = p[0] === 'F4a' || p[0] === 'F111' ? 30 : im.route === 'autoroute' || im.route === '2x2-terreplein' ? 120 : im.route === 'voie-centrale' ? 70 : p[0] === 'C43' && !im.carrefour ? +p[1] : im.decor === 'ville' ? 50 : 90;
    assert.equal(parseInt(q.propositions[q.bonne], 10), attendu, q.id);
  }
});
