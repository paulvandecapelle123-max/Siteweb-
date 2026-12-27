// Toute la logique sans affichage : score, tirage, répétition espacée, maîtrise, planning.
// Aucune dépendance au navigateur : ces fonctions sont testées par tests/logique.test.mjs.

export const REGLES = { total: 50, reussite: 41, pointsGrave: 5, gravesMax: 1, seuilPret: 45, examensPret: 5, seuilChapitre: 80, fenetre: 20, minReponses: 10 };
export const ETAPES = [1, 3, 7, 14];

/* ---------- Dates locales au format AAAA-MM-JJ ---------- */
export const jour = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function ajouter(j, n) { const [a, m, d] = j.split('-').map(Number); return jour(new Date(a, m - 1, d + n, 12)); }
export function ecart(a, b) { const t = (j) => { const [y, m, d] = j.split('-').map(Number); return Date.UTC(y, m - 1, d); }; return Math.round((t(b) - t(a)) / 864e5); }

/* ---------- Score ---------- */
// reponses : [{ grave, juste, repondu }]. Une absence de réponse coûte 1 point, comme une erreur simple.
export function calculerScore(reponses) {
  let graves = 0, simples = 0, sans = 0;
  for (const r of reponses) {
    if (r.juste) continue;
    if (!r.repondu) sans++;
    else if (r.grave) graves++;
    else simples++;
  }
  const total = reponses.length;
  const score = Math.max(0, total - simples - sans - graves * REGLES.pointsGrave);
  const seuil = Math.ceil(total * REGLES.reussite / REGLES.total);
  return { total, score, graves, simples, sans, seuil, reussi: score >= seuil && graves <= REGLES.gravesMax };
}

/* ---------- Tirage ---------- */
export function melanger(liste, hasard = Math.random) {
  const t = [...liste];
  for (let i = t.length - 1; i > 0; i--) { const j = Math.floor(hasard() * (i + 1)); [t[i], t[j]] = [t[j], t[i]]; }
  return t;
}
/** Répartit n questions entre les chapitres selon leur poids, en prenant d'abord les questions jamais vues. */
export function tirer(questions, n, poids, vues = {}, hasard = Math.random) {
  const pile = {};
  for (const q of melanger(questions, hasard)) (pile[q.chapitre] ||= []).push(q);
  for (const c in pile) pile[c].sort((a, b) => (vues[a.id]?.n ? 1 : 0) - (vues[b.id]?.n ? 1 : 0) || (vues[a.id]?.n || 0) - (vues[b.id]?.n || 0));
  const pris = Object.fromEntries(Object.keys(pile).map((c) => [c, 0])), res = [];
  while (res.length < Math.min(n, questions.length)) {
    // chapitre le plus en retard par rapport à son poids, parmi ceux qui ont encore des questions
    const c = Object.keys(pile).filter((k) => pris[k] < pile[k].length).sort((a, b) => (pris[a] + 1) / (poids[a] || 1) - (pris[b] + 1) / (poids[b] || 1))[0];
    res.push(pile[c][pris[c]++]);
  }
  return melanger(res, hasard);
}

/* ---------- Progression ---------- */
export const etatVide = () => ({ v: 1, reglages: { theme: 'auto', duree: 20, voix: false }, examen: null, lecons: {}, q: {}, srs: {}, chap: {}, examens: [], diag: null, jours: {}, cartes: {} });

/** Vérifie et complète un état lu sur l'appareil ou importé d'un fichier. Lève une erreur s'il est inutilisable. */
export function normaliser(brut) {
  if (!brut || typeof brut !== 'object' || Array.isArray(brut) || brut.v !== 1) throw new Error('Ce fichier ne contient pas une sauvegarde de cette application.');
  const e = etatVide(); const objet = (x) => x && typeof x === 'object' && !Array.isArray(x);
  for (const k of ['lecons', 'q', 'srs', 'chap', 'jours', 'cartes']) if (objet(brut[k])) e[k] = brut[k];
  for (const k in e.chap) if (!Array.isArray(e.chap[k])) delete e.chap[k];
  for (const k of ['q', 'srs', 'jours', 'cartes']) for (const i in e[k]) if (!objet(e[k][i])) delete e[k][i];
  if (Array.isArray(brut.examens)) e.examens = brut.examens.filter((x) => objet(x) && Number.isFinite(x.score) && Number.isFinite(x.total) && estDate(x.d));
  if (objet(brut.diag) && objet(brut.diag.parChapitre)) e.diag = brut.diag;
  if (estDate(brut.examen)) e.examen = brut.examen;
  const r = brut.reglages || {};
  if (['auto', 'clair', 'sombre'].includes(r.theme)) e.reglages.theme = r.theme;
  if (Number(r.duree) >= 10 && Number(r.duree) <= 60) e.reglages.duree = Number(r.duree);
  e.reglages.voix = r.voix === true;
  return e;
}
const estDate = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);

function activite(e, j, cle) { const x = (e.jours[j] ||= { q: 0, l: 0, x: 0 }); x[cle] = (x[cle] || 0) + 1; }

/** Enregistre une réponse : statistiques, maîtrise du chapitre et répétition espacée. */
export function enregistrer(e, question, juste, j = jour()) {
  const s = (e.q[question.id] ||= { n: 0, ok: 0 });
  s.n++; if (juste) s.ok++; s.d = j; s.dernier = juste ? 1 : 0;
  const c = (e.chap[question.chapitre] ||= []); c.push(juste ? 1 : 0); if (c.length > REGLES.fenetre) c.shift();
  activite(e, j, 'q');
  const r = e.srs[question.id];
  if (!juste) e.srs[question.id] = { etape: 0, due: ajouter(j, ETAPES[0]) };
  else if (r && r.due <= j) {
    if (r.etape + 1 >= ETAPES.length) delete e.srs[question.id];
    else e.srs[question.id] = { etape: r.etape + 1, due: ajouter(j, ETAPES[r.etape + 1]) };
  }
}
export function finirLecon(e, id, j = jour()) { if (!e.lecons[id]) activite(e, j, 'l'); e.lecons[id] = j; }
export function noterExamen(e, resultat, nouvelles, j = jour()) { e.examens.push({ d: j, ...resultat, nouvelles }); activite(e, j, 'x'); }
export const aRevoir = (e, j = jour()) => Object.keys(e.srs).filter((id) => e.srs[id].due <= j);

export function noterCarte(e, id, sue, j = jour()) {
  const etape = sue ? Math.min((e.cartes[id]?.etape ?? -1) + 1, ETAPES.length - 1) : -1;
  e.cartes[id] = { etape, due: sue ? ajouter(j, ETAPES[etape]) : j };
}

/** Maîtrise d'un chapitre : pourcentage sur les 20 dernières réponses, null si aucune. */
export function maitrise(e, c) { const t = e.chap[c] || []; return t.length ? Math.round(100 * t.reduce((a, b) => a + b, 0) / t.length) : null; }
export const assezDeReponses = (e, c) => (e.chap[c] || []).length >= REGLES.minReponses;

export function serie(e, j = jour()) {
  const actif = (d) => { const x = e.jours[d]; return !!x && (x.q || 0) + (x.l || 0) + (x.x || 0) > 0; };
  let d = actif(j) ? j : ajouter(j, -1), n = 0;
  while (actif(d)) { n++; d = ajouter(d, -1); }
  return n;
}

/** Les 3 chapitres les plus faibles parmi ceux déjà travaillés et sous 100 %. */
export const pointsFaibles = (e, chapitres) => chapitres.filter((c) => c.publie && maitrise(e, c.id) !== null && maitrise(e, c.id) < 100).sort((a, b) => maitrise(e, a.id) - maitrise(e, b.id) || b.poids - a.poids).slice(0, 3);

const leconsVues = (e, c) => c.lecons > 0 && Array.from({ length: c.lecons }, (_, i) => `${c.id}-${i + 1}`).every((id) => e.lecons[id]);

/** Indicateur « Prêt » : les trois conditions doivent être vraies en même temps. */
export function pret(e, chapitres) {
  const vus = chapitres.filter((c) => c.publie && leconsVues(e, c)).length;
  const forts = chapitres.filter((c) => c.publie && assezDeReponses(e, c.id) && maitrise(e, c.id) >= REGLES.seuilChapitre).length;
  const derniers = e.examens.slice(-REGLES.examensPret);
  let suite = 0;
  for (let i = e.examens.length - 1; i >= 0; i--) {
    const x = e.examens[i];
    if (x.total === REGLES.total && x.score >= REGLES.seuilPret && x.reussi && x.nouvelles > x.total / 2) suite++; else break;
  }
  const conditions = [
    { ok: vus === chapitres.length, titre: 'Tous les chapitres vus', detail: `${vus} sur ${chapitres.length}` },
    { ok: forts === chapitres.length, titre: '80 % minimum dans chaque chapitre', detail: `${forts} sur ${chapitres.length}` },
    { ok: suite >= REGLES.examensPret, titre: '5 examens blancs de suite à 45/50 ou plus, avec surtout des questions nouvelles', detail: `${Math.min(suite, 5)} sur 5` },
  ];
  return { pret: conditions.every((c) => c.ok), conditions, derniers };
}

/** Planning : tâches du jour, puis aperçu des 6 jours suivants. S'adapte aux résultats et à la date d'examen. */
export function planning(e, chapitres, j = jour()) {
  const restants = e.examen ? ecart(j, e.examen) : null;
  const publies = chapitres.filter((c) => c.publie);
  const ordre = [...publies].sort((a, b) => (e.diag ? (e.diag.parChapitre[a.id] ?? 50) - (e.diag.parChapitre[b.id] ?? 50) : 0) || a.id - b.id);
  const toutes = ordre.flatMap((c) => Array.from({ length: c.lecons }, (_, i) => `${c.id}-${i + 1}`));
  const faitesAujourdhui = toutes.filter((id) => e.lecons[id] === j);
  const aFaire = toutes.filter((id) => !e.lecons[id]);
  if (restants !== null && restants < 0) return { restants, taches: [], suite: [], passe: true };
  // On garde la dernière semaine (ou la moitié du temps si l'examen est proche) pour les examens blancs.
  const joursLecons = restants === null ? null : Math.max(1, restants - Math.min(7, Math.floor(restants / 2)));
  const total = aFaire.length + faitesAujourdhui.length;
  const rythme = !total ? 0 : joursLecons === null ? Math.min(2, total) : Math.max(1, Math.ceil(total / joursLecons));
  const a = e.jours[j] || {}; const taches = [];
  if (restants === 0) return { restants, taches: [{ type: 'erreurs', titre: "C'est le jour J", detail: 'Relisez vos erreurs calmement, sans nouvelle matière.', fait: false }], suite: [] };
  const dues = aRevoir(e, j).length;
  if (dues) taches.push({ type: 'erreurs', titre: `Revoir ${dues} erreur${dues > 1 ? 's' : ''}`, detail: 'Répétition espacée du jour', fait: false });
  if (!e.diag) taches.push({ type: 'diagnostic', titre: 'Faire le diagnostic', detail: '30 questions pour adapter votre plan', fait: false });
  for (const id of faitesAujourdhui) taches.push({ type: 'lecon', id, fait: true });
  for (const id of aFaire.slice(0, Math.max(0, rythme - faitesAujourdhui.length))) taches.push({ type: 'lecon', id, fait: false });
  const faible = pointsFaibles(e, chapitres).find((c) => maitrise(e, c.id) < REGLES.seuilChapitre);
  if (faible) taches.push({ type: 'chapitre', id: faible.id, titre: `Renforcer : ${faible.titre}`, detail: `Maîtrise actuelle : ${maitrise(e, faible.id)} %`, fait: false });
  const phaseExamen = !aFaire.length || (restants !== null && restants <= 7);
  if (phaseExamen) taches.push({ type: 'examen', titre: 'Un examen blanc', detail: 'Objectif : 45/50', fait: !!a.x });
  else taches.push({ type: 'express', titre: 'Un express', detail: '10 questions en 5 minutes', fait: (a.q || 0) >= 10 });
  const reste = aFaire.slice(Math.max(0, rythme - faitesAujourdhui.length)); const suite = [];
  for (let k = 1; k <= 6; k++) {
    const d = ajouter(j, k); if (e.examen && d > e.examen) break;
    const lecons = reste.splice(0, rythme || 0);
    suite.push({ d, examenReel: d === e.examen, lecons, erreurs: Object.values(e.srs).filter((x) => x.due === d).length, blanc: d !== e.examen && (!lecons.length || (e.examen && ecart(d, e.examen) <= 7)) });
  }
  return { restants, taches, suite, rythme };
}
