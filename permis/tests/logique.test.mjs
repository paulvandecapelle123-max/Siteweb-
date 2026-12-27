import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../js/logique.js';
import { Session } from '../js/session.js';

const rep = (graves, simples, sans = 0, total = 50) => Array.from({ length: total }, (_, i) =>
  i < graves ? { grave: true, juste: false, repondu: true } : i < graves + simples ? { grave: false, juste: false, repondu: true } : i < graves + simples + sans ? { grave: false, juste: false, repondu: false } : { grave: i % 2 === 0, juste: true, repondu: true });

test('1 faute grave + 4 simples = 41, réussi', () => { const r = L.calculerScore(rep(1, 4)); assert.equal(r.score, 41); assert.equal(r.reussi, true); });
test('2 fautes graves = 40, échec', () => { const r = L.calculerScore(rep(2, 0)); assert.equal(r.score, 40); assert.equal(r.reussi, false); });
test('1 grave + 5 simples = 40, échec', () => { const r = L.calculerScore(rep(1, 5)); assert.equal(r.score, 40); assert.equal(r.reussi, false); });
test('9 simples = 41, réussi ; 10 simples = 40, échec', () => { assert.equal(L.calculerScore(rep(0, 9)).reussi, true); assert.equal(L.calculerScore(rep(0, 10)).reussi, false); });
test('sans faute = 50', () => assert.equal(L.calculerScore(rep(0, 0)).score, 50));
test('absence de réponse = -1, même sur une question grave', () => { assert.equal(L.calculerScore(rep(0, 0, 9)).score, 41); assert.equal(L.calculerScore([{ grave: true, juste: false, repondu: false }, ...rep(0, 0, 0, 49)]).score, 49); });
test('le score ne descend jamais sous 0', () => assert.equal(L.calculerScore(rep(20, 0)).score, 0));

const Q = (n, chapitre = 4, grave = false) => Array.from({ length: n }, (_, i) => ({ id: `${chapitre}-${i}`, chapitre, grave, propositions: ['a', 'b', 'c'], bonne: 1 }));
const horloge = () => { let t = 1000; const f = () => t; f.avance = (s) => { t += s * 1000; }; return f; };

test('chrono : 20 s par question, puis passage automatique sans réponse', () => {
  const h = horloge(), s = new Session(Q(2), { parQuestion: 20 }, h);
  assert.equal(s.reste, 20); h.avance(19.5); assert.equal(s.tic(), false); assert.equal(s.reste, 1);
  h.avance(0.5); assert.equal(s.tic(), true); assert.equal(s.i, 1); assert.equal(s.reste, 20);
  h.avance(20); s.tic(); assert.equal(s.finie, true); assert.equal(s.resultat.sans, 2);
});
test('chrono : la réponse choisie avant la fin du temps est comptée', () => { const h = horloge(), s = new Session(Q(1), { parQuestion: 20 }, h); s.choisir(1); h.avance(20); s.tic(); assert.equal(s.resultat.score, 1); });
test('chrono : le temps repart à zéro après une réponse rapide', () => { const h = horloge(), s = new Session(Q(2), { parQuestion: 20 }, h); h.avance(5); s.choisir(1); s.suivante(); assert.equal(s.reste, 20); });
test('express : 5 minutes au total', () => { const h = horloge(), s = new Session(Q(10), { global: 300 }, h); h.avance(120); s.suivante(); assert.equal(s.reste, 180); h.avance(180); assert.equal(s.tic(), true); assert.equal(s.finie, true); });
test('une réponse validée ne change plus', () => { const s = new Session(Q(1), { immediat: true }); s.choisir(0); s.valider(); s.choisir(1); assert.equal(s.reponses[0], 0); });
test('les propositions sont mélangées sans perte', () => { const s = new Session(Q(30)); for (const o of s.ordres) assert.deepEqual([...o].sort(), [0, 1, 2]); assert.ok(new Set(s.ordres.map(String)).size > 1); });

test('répétition espacée : 1, 3, 7, 14 jours puis sortie', () => {
  const e = L.etatVide(), q = Q(1)[0]; let j = '2026-02-27';
  L.enregistrer(e, q, false, j);
  for (const n of [1, 3, 7, 14]) {
    assert.equal(L.ecart(j, e.srs[q.id].due), n);
    assert.equal(L.aRevoir(e, L.ajouter(j, n - 1)).length, 0);
    j = e.srs[q.id].due; assert.equal(L.aRevoir(e, j).length, 1); L.enregistrer(e, q, true, j);
  }
  assert.equal(e.srs[q.id], undefined);
});
test('répétition espacée : une erreur ramène à 1 jour, une réussite en avance ne compte pas', () => {
  const e = L.etatVide(), q = Q(1)[0]; L.enregistrer(e, q, false, '2026-01-01'); L.enregistrer(e, q, true, '2026-01-01'); assert.equal(e.srs[q.id].due, '2026-01-02');
  L.enregistrer(e, q, true, '2026-01-02'); assert.equal(e.srs[q.id].due, '2026-01-05'); L.enregistrer(e, q, false, '2026-01-05'); assert.equal(e.srs[q.id].due, '2026-01-06');
});
test('dates : changements d\'heure et fin d\'année', () => { assert.equal(L.ajouter('2026-12-31', 1), '2027-01-01'); assert.equal(L.ajouter('2027-03-27', 2), '2027-03-29'); assert.equal(L.ecart('2026-10-24', '2026-10-26'), 2); });

test('tirage : aucun doublon, questions nouvelles d\'abord, poids respectés', () => {
  const qs = [...Q(60, 4), ...Q(60, 5)]; const vues = Object.fromEntries(Q(40, 4).map((q) => [q.id, { n: 1 }]));
  const t = L.tirer(qs, 50, { 4: 3, 5: 2 }, vues);
  assert.equal(new Set(t.map((q) => q.id)).size, 50); assert.equal(t.filter((q) => q.chapitre === 4).length, 30);
  assert.equal(t.filter((q) => q.chapitre === 4 && !vues[q.id]).length, 20);
  assert.equal(L.tirer(Q(7), 50, {}).length, 7);
});

test('sauvegarde : export puis import redonne le même état', () => {
  const e = L.etatVide(); L.enregistrer(e, Q(1)[0], false, '2026-01-01'); L.finirLecon(e, '4-1', '2026-01-01'); L.noterExamen(e, L.calculerScore(rep(1, 4)), 50, '2026-01-02'); L.noterCarte(e, 'p-b1', true, '2026-01-02'); e.examen = '2026-02-01'; e.reglages.voix = true;
  assert.deepEqual(L.normaliser(JSON.parse(JSON.stringify(e))), e);
});
test('sauvegarde : refuse un fichier étranger, nettoie les valeurs abîmées', () => {
  for (const x of [null, 3, [], {}, { v: 2 }]) assert.throws(() => L.normaliser(x));
  const e = L.normaliser({ v: 1, examens: [{ score: 'x' }], chap: { 4: 'non' }, q: { a: 3 }, examen: 'demain', reglages: { duree: 9999, theme: 'rose' } });
  assert.deepEqual(e, L.etatVide());
});
test('série de jours', () => {
  const e = L.etatVide(); for (const j of ['2026-03-01', '2026-03-02', '2026-03-03']) L.enregistrer(e, Q(1)[0], true, j);
  assert.equal(L.serie(e, '2026-03-03'), 3); assert.equal(L.serie(e, '2026-03-04'), 3); assert.equal(L.serie(e, '2026-03-05'), 0);
});

const CH = [4, 5].map((id) => ({ id, titre: 'C' + id, poids: 5, publie: true, lecons: 5 }));
function etatPret() {
  const e = L.etatVide();
  for (const c of CH) { for (let i = 1; i <= 5; i++) L.finirLecon(e, `${c.id}-${i}`, '2026-01-01'); for (let i = 0; i < 20; i++) L.enregistrer(e, Q(20, c.id)[i], i >= 4, '2026-01-01'); }
  for (let i = 0; i < 5; i++) L.noterExamen(e, L.calculerScore(rep(1, 0)), 30, '2026-01-02');
  return e;
}
test('« Prêt » : vert seulement si les trois conditions sont remplies', () => {
  assert.equal(L.pret(etatPret(), CH).pret, true);
  let e = etatPret(); delete e.lecons['5-3']; assert.equal(L.pret(e, CH).pret, false);
  e = etatPret(); L.enregistrer(e, Q(1, 5)[0], false, '2026-01-03'); L.enregistrer(e, Q(9, 5)[8], false, '2026-01-03'); L.enregistrer(e, Q(9, 5)[7], false, '2026-01-03'); L.enregistrer(e, Q(9, 5)[6], false, '2026-01-03'); L.enregistrer(e, Q(9, 5)[5], false, '2026-01-03'); assert.equal(L.pret(e, CH).pret, false, 'chapitre sous 80 %');
  e = etatPret(); L.noterExamen(e, L.calculerScore(rep(0, 6)), 50, '2026-01-03'); assert.equal(L.pret(e, CH).pret, false, 'dernier examen à 44');
  e = etatPret(); e.examens[2].nouvelles = 25; assert.equal(L.pret(e, CH).pret, false, 'pas surtout des questions nouvelles');
  assert.equal(L.pret(etatPret(), [...CH, { id: 6, publie: false, lecons: 0 }]).pret, false, 'un chapitre pas encore écrit bloque le vert');
});

test('planning : répartit les leçons avant l\'examen et s\'adapte', () => {
  const e = L.etatVide(); e.examen = '2026-01-04'; e.diag = { d: '2026-01-01', parChapitre: { 4: 90, 5: 20 } };
  let p = L.planning(e, CH, '2026-01-01'); const lec = () => p.taches.filter((t) => t.type === 'lecon');
  assert.equal(p.restants, 3); assert.equal(lec().length, 5); assert.equal(lec()[0].id, '5-1', 'chapitre faible en premier');
  for (const t of lec()) L.finirLecon(e, t.id, '2026-01-01');
  p = L.planning(e, CH, '2026-01-01'); assert.equal(lec().length, 5, 'pas de leçons en plus une fois le quota du jour fait'); assert.ok(lec().every((t) => t.fait));
  assert.ok(L.planning(e, CH, '2026-01-05').passe);
  assert.equal(L.planning(e, CH, '2026-01-04').restants, 0);
});
test('planning : examen blanc quand toutes les leçons sont vues', () => { const e = etatPret(); assert.ok(L.planning(e, CH, '2026-01-03').taches.some((t) => t.type === 'examen')); });
