// Interface : écrans, navigation et actions. La logique est dans logique.js et session.js.
import * as L from './logique.js';
import { Session } from './session.js';
import * as S from './sauvegarde.js';
import { dessiner, echap, aPhoto } from './scenes.js';
import { PHOTOS } from './photos.js';
import { panneau, CODES } from './panneaux.js';

const $ = (s) => document.querySelector(s), vue = $('#vue');
let etat = S.charger(), CH = [], Q = [], LEC = {}, CARTES = [], seance = null, horloge = 0, cartesSession = null;
const nn = (n) => String(n).padStart(2, '0');
const sauver = () => { if (!S.sauver(etat)) annoncer("Attention : la progression n'a pas pu être enregistrée sur cet appareil."); };
const s = (n, mot, pl = mot + 's') => `${n} ${n > 1 ? pl : mot}`;

/* ---------- Petits éléments ---------- */
const I = {
  accueil: '<path d="M3 11 12 4l9 7v9h-6v-6H9v6H3z"/>', cours: '<path d="M4 5h6a2 2 0 0 1 2 2 2 2 0 0 1 2-2h6v14h-6a2 2 0 0 0-2 2 2 2 0 0 0-2-2H4zM12 7v13"/>',
  volant: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.500"/><path d="M3.500 10.500 9.500 12M20.500 10.500 14.500 12M12 14.500V21"/>', suivi: '<path d="M4 20V11h4v9zM10 20V4h4v16zM16 20v-6h4v6z"/>',
  fermer: '<path d="M6 6l12 12M18 6 6 18"/>', son: '<path d="M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11"/>', reglages: '<circle cx="12" cy="12" r="3.500"/><path d="M12 2.500v4M12 17.500v4M2.500 12h4M17.500 12h4M5.300 5.300l2.800 2.800M15.900 15.900l2.800 2.800M18.700 5.300l-2.800 2.800M8.100 15.900l-2.800 2.800"/>',
  fleche: '<path d="M9 5l7 7-7 7"/>', retour: '<path d="M15 5l-7 7 7 7"/>',
};
const ic = (n, c = '') => `<svg class="${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n]}</svg>`;
const pan = (c) => { const p = panneau(...c.split(':')); return `<svg viewBox="0 0 ${p.w} ${p.h}" aria-hidden="true">${p.svg}</svg>`; };
// Ajoute le dessin après chaque panneau cité dans un texte (code ou nom courant). Toucher le dessin l'agrandit.
const NOMS_SIGNES = { 'losange jaune': 'B9', 'losange barré': 'B11', 'STOP': 'B5', 'panneau barré': 'F3a', 'barré de rouge': 'F3a', 'panneau d\'agglomération': 'F1a', '« dépassement interdit »': 'C35', '« ZONE 30 »': 'F4a', 'le mot ZONE': 'ZE1', 'panneau bleu avec la maison': 'F12a', 'panneau bleu à la maison': 'F12a', 'zone de rencontre': 'F12a', 'zone piétonne': 'F103', 'zone cyclable': 'F111', 'zone bleue': 'ZE9a', 'croix double': 'A47', 'croix simple': 'A45', '« tunnel »': 'F8' };
const MOTIF_SIGNE = new RegExp(`(${Object.keys(NOMS_SIGNES).map((m) => m === 'STOP' ? m : `[${m[0].toUpperCase()}${m[0]}]${m.slice(1)}`).join('|')})|\\b(${CODES.filter((c) => /^[A-F]\d/.test(c)).sort((a, b) => b.length - a.length).join('|')})\\b`, 'g');
const signe = (code) => `<button type="button" class="mini" data-a="signe" data-id="${code}" aria-label="Agrandir le panneau ${code}">${pan(code)}</button>`;
function riche(texte, deja = [], dessin = signe) {
  const vus = new Set(deja);
  return (String(texte).match(/[^.!?]*[.!?]*\s*/g) || []).map((ph) => { // un code écrit dans la phrase passe avant le nom courant
    const codes = new Set([...ph.matchAll(MOTIF_SIGNE)].map((m) => m[2]).filter(Boolean));
    return echap(ph).replaceAll('&#39;', "'").replace(MOTIF_SIGNE, (t, nom, code) => {
      const c = code || NOMS_SIGNES[nom] || NOMS_SIGNES[nom[0].toLowerCase() + nom.slice(1)]; if (vus.has(c) || (nom && codes.has(c))) return t; vus.add(c); return `<span${code ? ' class="cite"' : ''}>${t}${dessin(c)}</span>`;
    });
  }).join('');
}
const chap = (id) => CH.find((c) => c.id === +id);
const question = (id) => Q.find((q) => q.id === id);
const lecon = (id) => (LEC[id.split('-')[0]] || []).find((l) => l.id === id);
const dateFr = (j, o = { weekday: 'long', day: 'numeric', month: 'long' }) => { const [a, m, d] = j.split('-').map(Number); return new Intl.DateTimeFormat('fr-BE', o).format(new Date(a, m - 1, d, 12)); };
const barre = (n) => `<div class="barre ${n >= 80 ? 'ok' : ''}"><i style="width:${n || 0}%"></i></div>`;
const lienSource = (x) => `<a href="${echap(x.lien)}" target="_blank" rel="noopener">${echap(x.texte)}</a>, ${echap(x.article)}`;
const retour = (h, t) => `<a class="btn clair" href="#${h}">${ic('retour', 'fl')}${t}</a>`;
let tAnn; function annoncer(t) { const a = $('#annonce'); a.textContent = t; clearTimeout(tAnn); tAnn = setTimeout(() => { a.textContent = ''; }, 4500); }
function demander(titre, texte, oui, non = 'Annuler') {
  const d = $('#dialogue'); d.innerHTML = `<form method="dialog"><h2>${titre}</h2><p>${texte}</p><button class="btn danger" value="oui">${oui}</button><button class="btn clair" value="non" autofocus>${non}</button></form>`;
  d.returnValue = ''; d.showModal(); return new Promise((ok) => d.addEventListener('close', () => ok(d.returnValue === 'oui'), { once: true }));
}

/* ---------- Voix ---------- */
const voixPossible = 'speechSynthesis' in window;
function taire() { if (voixPossible) speechSynthesis.cancel(); }
function lire(texte) {
  if (!voixPossible) return; taire();
  const m = new SpeechSynthesisUtterance(texte.replace(/km\/h/g, 'kilomètres heure')); m.lang = 'fr-BE'; m.rate = 1.05;
  const v = speechSynthesis.getVoices().filter((x) => x.lang.startsWith('fr')); m.voice = v.find((x) => x.lang.replace('_', '-') === 'fr-BE') || v[0] || null; speechSynthesis.speak(m);
}
function lireQuestion() { if (!etat.reglages.voix || !seance || seance.finie) return; const q = seance.question; lire(q.enonce + ' ' + seance.ordres[seance.i].map((k, i) => `Réponse ${'ABC'[i]} : ${q.propositions[k]}`).join(' ')); }

/* ---------- Écrans ---------- */
const NAV = [['accueil', 'Accueil', 'accueil'], ['cours', 'Cours', 'cours'], ['entrainement', "S'entraîner", 'volant'], ['suivi', 'Suivi', 'suivi']];
function afficher(html, onglet) {
  vue.innerHTML = html; document.body.classList.toggle('seance', !onglet);
  $('#nav').innerHTML = NAV.map(([h, t, i]) => `<a href="#${h}" ${h === onglet ? 'aria-current="page"' : ''}>${ic(i)}${t}</a>`).join('');
  scrollTo(0, 0); const h = vue.querySelector('h1'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
}
const tete = (t, p = '') => `<header class="tete"><h1>${t}</h1>${p ? `<p>${p}</p>` : ''}</header>`;
const horsLigne = () => (S.disponible ? '' : `<p class="avis"><b>Progression non enregistrée.</b> Ce navigateur bloque la sauvegarde (navigation privée ?). Utilisez l'export dans les réglages.</p>`) + (S.recupere ? `<p class="avis">Une ancienne sauvegarde était illisible. Elle a été mise de côté et vous repartez à zéro.</p>` : '');

const paysage = () => { // route vers l'horizon, avec un panneau par chapitre publié
  return `<svg class="hero-route" viewBox="0 0 680 150" aria-hidden="true"><path d="M0 78q90-46 190-20t180-14 170 14 140-22V150H0Z" fill="#0d4a80"/><path d="M0 96q170-26 340-8t340-10V150H0Z" fill="#0b3f6e"/><path d="M318 88h34l150 62H150Z" fill="#59626b"/><path d="M333 88h4l5 62h-14Z" fill="#ffc700"/><path d="M320 88h2L180 150h-12ZM348 88h2l152 62h-12Z" fill="#fff"/>${[['B9', 470, 70, 42], ['C43:50', 560, 64, 66], ['B1', 208, 70, 44], ['F1a:Liège', 92, 60, 58]].map(([c, x, y, h]) => { const p = panneau(...c.split(':')), k = h / p.h; return `<path d="M${x} ${y}V${y + h}" stroke="#aab4bc" stroke-width="5"/><g transform="translate(${x - p.w * k / 2} ${y - h / 2}) scale(${k})">${p.svg}</g>`; }).join('')}</svg>`;
};
function tacheHtml(t) {
  const h = { lecon: `lecon-${t.id}`, chapitre: null }[t.type];
  const titre = t.type === 'lecon' ? `Leçon : ${lecon(t.id).titre}` : t.titre, det = t.type === 'lecon' ? `${chap(t.id.split('-')[0]).titre}, ${lecon(t.id).minutes} min` : t.detail;
  const c = `<span class="puce" aria-hidden="true">${t.fait ? '✓' : ''}</span><span><b>${echap(titre)}${t.fait ? ' <small>(fait)</small>' : ''}</b><small>${echap(det)}</small></span>${ic('fleche', 'fl')}`;
  return `<li>${h ? `<a class="tache ${t.fait ? 'fait' : ''}" href="#${h}">${c}</a>` : `<button class="tache ${t.fait ? 'fait' : ''}" data-a="${t.type}" data-id="${t.id || ''}">${c}</button>`}</li>`;
}
function accueil() {
  const p = L.planning(etat, CH), n = L.serie(etat), der = etat.examens.at(-1); const prochaine = p.taches.find((t) => !t.fait);
  const phrase = p.passe ? "La date d'examen est passée" : p.restants === null ? "Votre permis théorique commence ici" : p.restants === 0 ? "C'est aujourd'hui. Bonne route !" : p.restants === 1 ? 'Examen demain' : `Examen dans ${p.restants} jours`;
  afficher(`<section class="hero"><div class="hero-haut"><span>Permis B en Wallonie</span><a class="rond" href="#reglages" aria-label="Réglages">${ic('reglages')}</a></div><h1>${phrase}</h1>
  <p class="petit" style="margin:8px 0 16px">${p.restants === null || p.passe ? "Indiquez votre date d'examen pour recevoir un planning." : `Le ${dateFr(etat.examen)}. Visez 45/50 à l'entraînement.`}</p>
  ${p.restants === null || p.passe ? `<a class="btn jaune" href="#date">Choisir ma date d'examen</a>` : prochaine ? boutonTache(prochaine) : `<button class="btn jaune" data-a="express">Tout est fait. Un express en plus ?</button>`}${paysage()}</section>
  ${horsLigne()}
  <div class="chiffres"><div><b>${n}</b><span>${n > 1 ? 'jours' : 'jour'} de suite</span></div><div><b>${Object.keys(etat.lecons).length}</b><span>leçons vues</span></div><div><b>${der ? der.score : '–'}</b><span>dernier examen${der ? ` /${der.total}` : ''}</span></div></div>
  ${p.passe ? '' : `<h2>Aujourd'hui</h2><ul class="taches">${p.taches.map(tacheHtml).join('')}</ul>`}
  <p class="petit" style="margin-top:20px">${CH.length} chapitres, ${Object.values(LEC).flat().length} leçons, ${Q.length} questions et ${CARTES.length} flashcards.</p><a class="btn clair" href="#credits">Crédits des photos</a>`, 'accueil');
}
const boutonTache = (t) => t.type === 'lecon' ? `<a class="btn jaune" href="#lecon-${t.id}">Continuer : ${lecon(t.id).titre}</a>` : `<button class="btn jaune" data-a="${t.type}" data-id="${t.id || ''}">${echap(t.titre)}</button>`;

function cours() {
  afficher(tete('Les 17 chapitres', 'Suivez l\'ordre, ou commencez par votre point faible.') + `<ol class="trajet">${CH.map((c) => {
    if (!c.publie) return `<li class="avenir"><span class="borne" aria-hidden="true"><span>${c.id}</span></span><div class="etape"><span>${c.titre}<br><small>À venir</small></span></div></li>`;
    const vues = LEC[c.id].filter((l) => etat.lecons[l.id]).length, m = L.maitrise(etat, c.id);
    return `<li><span class="borne" aria-hidden="true"><span>${c.id}</span></span><a class="etape" href="#chapitre-${c.id}"><span><b>${c.titre}</b><br><small>${vues}/${c.lecons} leçons vues, ${m === null ? 'pas encore testé' : `maîtrise ${m} %`}</small>${barre(m)}</span>${ic('fleche', 'fl')}</a></li>`;
  }).join('')}</ol>`, 'cours');
}
function chapitre(id) {
  const c = chap(id); if (!c?.publie) return aller('cours');
  const n = Q.filter((q) => q.chapitre === c.id).length;
  afficher(tete(c.titre, `Chapitre ${c.id}, ${s(n, 'question')}`) + `<h2>Leçons</h2><ul class="taches">${LEC[c.id].map((l, i) => `<li><a class="tache ${etat.lecons[l.id] ? 'vu' : ''}" href="#lecon-${l.id}"><span class="puce" aria-hidden="true">${etat.lecons[l.id] ? '✓' : i + 1}</span><span><b>${l.titre}</b><small>${l.minutes} min, puis 5 questions${etat.lecons[l.id] ? '. Déjà vue' : ''}</small></span>${ic('fleche', 'fl')}</a></li>`).join('')}</ul>
  <h2>S'entraîner</h2><button class="btn" data-a="chapitre" data-id="${c.id}">20 questions du chapitre</button>${retour('cours', 'Tous les chapitres')}`, 'cours');
}
function vueLecon(id) {
  const l = lecon(id); if (!l) return aller('cours');
  afficher(tete(l.titre, `${chap(id.split('-')[0]).titre}, ${l.minutes} min`) + `<figure>${dessiner(l.schema.image)}<figcaption>${riche(l.schema.legende, l.schema.image.codes?.map((c) => c.split(':')[0]))}</figcaption></figure>
  <div class="regle">${l.regle.map((p) => `<p>${riche(p)}</p>`).join('')}</div>
  ${l.photo ? `<figure>${dessiner(l.photo.image)}<figcaption>${riche(l.photo.legende)}</figcaption></figure>` : ''}
  ${l.details?.length ? `<section class="detail"><h2>En détail</h2><ul>${l.details.map((d) => `<li${d.codes ? ' class="signes"' : ''}>${d.codes ? `<span class="${d.codes.some((c) => /^(AD|MV|MD)/.test(c)) ? 'pile' : ''}">${d.codes.map(pan).join('')}</span>` : ''}<p>${riche(d.texte, (d.codes || []).map((c) => c.split(':')[0]))}</p></li>`).join('')}</ul></section>` : ''}
  <section class="bloc"><h2>Exemple</h2><p>${riche(l.exemple)}</p></section><section class="bloc piege"><h2>Le piège</h2><p>${riche(l.piege)}</p></section>
  <section class="bloc retenir"><h2>À retenir</h2><ul>${l.retenir.map((p) => `<li>${riche(p)}</li>`).join('')}</ul></section>
  <button class="btn" data-a="lecon-questions" data-id="${id}">Passer aux 5 questions</button>
  <div class="sources">Sources, vérifiées le ${dateFr(l.date, { day: 'numeric', month: 'long', year: 'numeric' })} :<ul>${l.sources.map((x) => `<li>${lienSource(x)}</li>`).join('')}</ul></div>${retour(`chapitre-${id.split('-')[0]}`, 'Retour au chapitre')}`, 'cours');
}

function entrainement() {
  const dues = L.aRevoir(etat).filter(question).length, plus = Object.keys(etat.srs).length, neuves = Q.filter((q) => !etat.q[q.id]).length, g = Q.filter((q) => q.grave).length;
  const m = (a, p, t, d, off = false) => `<button class="mode" data-a="${a}" ${off ? 'disabled' : ''}>${pan(p)}<span><b>${t}</b><small>${d}</small></span></button>`;
  afficher(tete("S'entraîner") + `<div class="modes"><button class="mode large" data-a="examen">${pan('C43:50')}<span><b>Examen blanc</b><small>50 questions, ${etat.reglages.duree} secondes chacune, correction à la fin. Dont ${Math.min(50, neuves)} jamais vues.</small></span></button>
  ${m('express', 'C43:10', 'Express', '10 questions en 5 minutes')}${m('erreurs', 'D5', 'Mes erreurs', dues ? `${s(dues, 'question')} à revoir aujourd'hui` : plus ? `Rien aujourd'hui, ${plus} en attente` : 'Aucune erreur à revoir', !dues)}
  ${m('graves', 'C1', 'Fautes graves', `${g} questions à 5 points`)}${m('cartes', 'B9', 'Flashcards', 'Panneaux et chiffres')}
  ${m('par-chapitre', 'F19', 'Par chapitre', 'Correction immédiate')}${m('diagnostic', 'B17', 'Diagnostic', etat.diag ? 'Refaire les 30 questions' : '30 questions pour faire le point')}</div>`, 'entrainement');
}
function parChapitre() {
  afficher(tete('Quel chapitre ?', 'Vous voyez la correction après chaque réponse.') + `<ul class="taches" style="margin-top:18px">${CH.filter((c) => c.publie).map((c) => `<li><button class="tache" data-a="chapitre" data-id="${c.id}"><span class="puce" aria-hidden="true">${c.id}</span><span><b>${c.titre}</b>${barre(L.maitrise(etat, c.id))}</span>${ic('fleche', 'fl')}</button></li>`).join('')}</ul><br>${retour('entrainement', 'Retour')}`, 'entrainement');
}

/* ---------- Séances de questions ---------- */
const poids = () => Object.fromEntries(CH.map((c) => [c.id, c.poids]));
const NOMS = { examen: 'Examen blanc', diagnostic: 'Diagnostic', express: 'Express', graves: 'Fautes graves', erreurs: 'Mes erreurs', chapitre: 'Entraînement', lecon: 'Questions de la leçon' };
function demarrer(mode, questions, options = {}) {
  if (!questions.length) return annoncer("Il n'y a pas encore de question ici.");
  seance = new Session(questions, { mode, ...options }); seance.nouvelles = questions.filter((q) => !etat.q[q.id]).length;
  clearInterval(horloge); if (seance.reste !== null) horloge = setInterval(tic, 200);
  if (location.hash === '#question') vueQuestion(); else aller('question');
}
const LANCER = {
  examen: () => { afficher(`${tete('Examen blanc', 'Comme au centre d\'examen.')}<table style="margin:18px 0"><tr><td>Questions</td><td>${Math.min(50, Q.length)}</td></tr><tr><td>Temps par question</td><td>${etat.reglages.duree} s</td></tr><tr><td>Erreur ou pas de réponse</td><td>−1 point</td></tr><tr><td>Faute grave</td><td>−5 points</td></tr><tr><td>Réussite</td><td>41/50</td></tr><tr><td>Deux fautes graves</td><td>Échec</td></tr></table><p>Pas d'aide ni de retour en arrière. Quand le temps est écoulé, la question suivante arrive toute seule. La correction vient à la fin.</p><button class="btn" data-a="examen-go">Commencer</button>${retour('entrainement', 'Pas maintenant')}`, 'entrainement'); },
  'examen-go': () => demarrer('examen', L.tirer(Q, 50, poids(), etat.q), { parQuestion: etat.reglages.duree }),
  diagnostic: () => demarrer('diagnostic', L.tirer(Q, 30, Object.fromEntries(CH.map((c) => [c.id, 1])), etat.q)),
  express: () => demarrer('express', L.tirer(Q, 10, poids(), etat.q), { global: 300 }),
  graves: () => demarrer('graves', L.tirer(Q.filter((q) => q.grave), 20, {}, etat.q), { immediat: true }),
  erreurs: () => { const d = L.aRevoir(etat).map(question).filter(Boolean); if (d.length) demarrer('erreurs', L.melanger(d).slice(0, 30), { immediat: true }); else aller('entrainement'); },
  chapitre: (id) => demarrer('chapitre', L.tirer(Q.filter((q) => q.chapitre === +id), 20, {}, etat.q), { immediat: true, retour: `chapitre-${id}` }),
  'lecon-questions': (id) => { L.finirLecon(etat, id); sauver(); demarrer('lecon', L.melanger(Q.filter((q) => q.lecon === id)).slice(0, 5), { immediat: true, lecon: id, retour: `chapitre-${id.split('-')[0]}` }); },
  'par-chapitre': () => aller('par-chapitre'), cartes: () => { cartesSession = null; if (location.hash === '#cartes') vueCartes(); else aller('cartes'); },
};
const temps = (r) => (r > 60 || seance.finGlobale ? `${Math.floor(r / 60)}:${nn(r % 60)}` : r);
function tic() {
  if (!seance || seance.finie) return clearInterval(horloge);
  if (seance.tic()) return seance.finie ? terminer() : vueQuestion();
  const c = $('.chrono'); if (c) { const r = seance.reste; c.textContent = temps(r); c.classList.toggle('urgent', r <= (seance.finGlobale ? 30 : 5)); }
}
function vueQuestion() {
  const x = seance, q = x.question, v = x.immediat && x.validee, r = x.reponses[x.i];
  const props = x.ordres[x.i].map((k, i) => { const c = v ? (k === q.bonne ? 'juste' : k === r ? 'faux' : '') : ''; return `<button class="prop ${c}" data-a="repondre" data-id="${k}" aria-pressed="${r === k}" ${v ? 'disabled' : ''}><i aria-hidden="true">${v && k === q.bonne ? '✓' : c === 'faux' ? '✕' : 'ABC'[i]}</i><span>${echap(q.propositions[k])}</span></button>`; }).join('');
  const der = x.i + 1 >= x.questions.length;
  afficher(`<div class="seance-haut"><button class="rond" data-a="quitter" aria-label="Quitter">${ic('fermer')}</button><div class="avance"><b>${NOMS[x.mode]} : ${x.i + 1}/${x.questions.length}</b><div class="barre"><i style="width:${100 * (x.i + (v ? 1 : 0)) / x.questions.length}%"></i></div></div>
  ${voixPossible ? `<button class="rond" data-a="voix" aria-label="Lecture vocale" aria-pressed="${etat.reglages.voix}">${ic('son')}</button>` : ''}${x.reste !== null ? `<span class="chrono" role="timer">${temps(x.reste)}</span>` : ''}</div>
  ${q.image ? dessiner(q.image) : ''}<h1 class="enonce">${echap(q.enonce)}</h1><div class="props">${props}</div>${v ? correction(q, r) : ''}
  <div class="bas"><button class="btn" data-a="avancer" ${!v && r === null && x.mode !== 'examen' && x.mode !== 'express' ? 'disabled' : ''}>${v || !x.immediat ? (der ? 'Terminer' : v || r !== null ? 'Question suivante' : 'Passer') : 'Valider'}</button></div>`);
  if (!v) lireQuestion(); else { taire(); if (etat.reglages.voix) lire((x.estJuste(x.i) ? 'Bonne réponse. ' : 'Mauvaise réponse. ') + q.explication); }
}
function correction(q, r) {
  const ok = r === q.bonne;
  return `<section aria-live="polite">${r === undefined ? '' : `<p class="verdict ${ok ? 'oui' : 'non'}">${ok ? 'Bonne réponse' : r === null ? 'Pas de réponse' : 'Mauvaise réponse'}</p>`}${q.grave ? '<span class="etiq">Faute grave : −5 points</span>' : ''}<p>${riche(q.explication)}</p>
  <h3>Pourquoi les autres réponses sont fausses</h3><ul class="pourquoi">${q.propositions.map((p, i) => (q.pourquoi_faux[i] ? `<li><b>${echap(p)}</b><br>${riche(q.pourquoi_faux[i])}</li>` : '')).join('')}</ul>
  <p class="sources">Source : ${lienSource(q.source)}. Vérifié le ${dateFr(q.date, { day: 'numeric', month: 'long', year: 'numeric' })}.${q.grave ? `<br>${echap(q.grave_base)}.` : ''}<br>Question ${q.id}</p></section>`;
}
function repondre(k) {
  const x = seance; if (x.validee && x.immediat) return; x.choisir(k);
  vue.querySelectorAll('.prop').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.id === k));
  const b = $('.bas .btn'); b.disabled = false; b.textContent = x.immediat ? 'Valider' : x.i + 1 >= x.questions.length ? 'Terminer' : 'Question suivante';
}
function avancer() {
  const x = seance;
  if (x.immediat && !x.validee) {
    if (x.reponses[x.i] === null) return; const ok = x.valider(); L.enregistrer(etat, x.question, ok); sauver(); vueQuestion();
    const v = vue.querySelector('.verdict'); v?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); return;
  }
  x.suivante(); if (x.finie) terminer(); else vueQuestion();
}
function terminer() {
  clearInterval(horloge); taire(); const x = seance, r = x.resultat;
  if (!x.immediat) x.questions.forEach((q, i) => L.enregistrer(etat, q, x.estJuste(i)));
  const par = {}; x.questions.forEach((q, i) => { const c = (par[q.chapitre] ||= [0, 0]); c[1]++; if (x.estJuste(i)) c[0]++; });
  if (x.mode === 'examen') L.noterExamen(etat, r, x.nouvelles);
  if (x.mode === 'diagnostic') etat.diag = { d: L.jour(), parChapitre: Object.fromEntries(Object.entries(par).map(([c, [a, b]]) => [c, Math.round(100 * a / b)])) };
  sauver(); x.par = par; if (location.hash === '#resultat') vueResultat(); else aller('resultat');
}
function vueResultat() {
  const x = seance; if (!x?.finie) return aller('entrainement');
  const r = x.resultat, juste = x.questions.filter((_, i) => x.estJuste(i)).length, ex = x.mode === 'examen';
  const err = x.questions.map((q, i) => [q, i]).filter(([, i]) => !x.estJuste(i));
  const tab = Object.entries(x.par).map(([c, [a, b]]) => [+c, a, b]).sort((a, b) => a[1] / a[2] - b[1] / b[2]);
  const titre = ex ? (r.reussi ? (r.score >= 45 ? 'Réussi, objectif atteint' : 'Réussi, mais visez 45') : r.graves > 1 ? 'Échec : deux fautes graves ou plus' : 'Échec : il faut 41') : x.mode === 'diagnostic' ? 'Votre point de départ' : juste === x.questions.length ? 'Sans faute' : 'Séance terminée';
  afficher(`<section class="note ${ex ? (r.reussi ? 'ok' : '') : 'neutre'}"><h1>${titre}</h1><div class="grand">${ex ? r.score : juste}<small>/${r.total}</small></div>
  <p>${ex ? `${s(r.graves, 'faute grave', 'fautes graves')} (−${r.graves * 5}), ${s(r.simples, 'erreur simple', 'erreurs simples')} (−${r.simples}), ${r.sans} sans réponse (−${r.sans})` : `${s(juste, 'bonne réponse', 'bonnes réponses')}${r.graves ? `, dont ${s(r.graves, 'faute grave', 'fautes graves')} à revoir` : ''}`}</p></section>
  ${ex ? `<p class="petit" style="margin-top:14px">${x.nouvelles} questions sur ${r.total} étaient nouvelles pour vous.</p>` : ''}
  ${x.mode === 'diagnostic' ? `<h2>Votre plan d'étude</h2><p>Commencez par le chapitre le plus faible.</p><ol>${tab.map(([c, a, b]) => `<li><b>${chap(c).titre}</b> : ${a}/${b}. ${a / b < .5 ? 'Suivez toutes les leçons.' : a / b < .8 ? 'Suivez les leçons, puis entraînez-vous.' : 'Bonne base : gardez le rythme avec des questions.'}</li>`).join('')}</ol>${etat.examen ? '' : `<a class="btn jaune" href="#date">Choisir ma date d'examen</a>`}<a class="btn" href="#accueil">Voir mon planning</a>` : tab.length > 1 ? `<h2>Par chapitre</h2><table>${tab.map(([c, a, b]) => `<tr><td>${chap(c).titre}</td><td>${a}/${b}</td></tr>`).join('')}</table>` : ''}
  ${err.length ? `<h2>${s(err.length, 'question')} à revoir</h2>${err.map(([q, i]) => `<details><summary>${echap(q.enonce)}</summary><div>${q.image ? dessiner(q.image) : ''}<p style="margin-top:12px">Votre réponse : <b>${x.reponses[i] === null ? 'aucune' : echap(q.propositions[x.reponses[i]])}</b><br>Bonne réponse : <b>${echap(q.propositions[q.bonne])}</b></p>${correction(q)}</div></details>`).join('')}<p class="petit">Ces questions reviennent dans « Mes erreurs » dès demain.</p>` : ''}
  <br><a class="btn" href="#${x.retour || 'accueil'}">Continuer</a>${ex ? `<button class="btn clair" data-a="examen">Refaire un examen</button>` : ''}`, 'entrainement');
}
async function quitter() {
  if (!seance || seance.finie) return aller('entrainement');
  const ex = !seance.immediat;
  if (await demander('Quitter ?', ex ? "Les réponses de cette série ne seront pas comptées. Le chrono continue pendant ce temps." : 'Vos réponses validées sont déjà enregistrées.', 'Quitter', 'Continuer')) { if (seance && !seance.finie) { const r = seance.retour; arreter(); aller(r || 'entrainement'); } }
}
function arreter() { clearInterval(horloge); taire(); seance = null; }

/* ---------- Flashcards ---------- */
function vueCartes() {
  if (!cartesSession) { const j = L.jour(), d = CARTES.filter((c) => !etat.cartes[c.id] || etat.cartes[c.id].due <= j); cartesSession = { pile: L.melanger(d), face: false, sues: 0 }; }
  const x = cartesSession, c = x.pile[0];
  if (!c) { afficher(tete('Flashcards', x.sues ? `${s(x.sues, 'carte')} apprise${x.sues > 1 ? 's' : ''}. Elles reviendront dans quelques jours.` : 'Aucune carte à revoir aujourd\'hui.') + `<br><button class="btn" data-a="cartes-toutes">Revoir toutes les cartes</button>${retour('entrainement', 'Retour')}`, 'entrainement'); return; }
  afficher(tete('Flashcards', `${s(x.pile.length, 'carte')} à revoir`) + `<button class="carte" data-a="retourner">${c.type === 'panneau' ? (aPhoto(c.code) ? dessiner({ type: 'panneau', codes: [c.code], alt: 'Panneau à reconnaître' }) : pan(c.code)) : `<span class="ques">${echap(c.question)}</span>`}${x.face ? `<span class="rep">${echap(c.titre)}</span><span>${riche(c.verso, [c.code], (x) => `<span class="mini">${pan(x)}</span>`)}</span>` : '<small>Touchez pour voir la réponse</small>'}</button>
  ${x.face ? `<div class="deux"><button class="btn clair" data-a="carte-non">À revoir</button><button class="btn" data-a="carte-oui">Je savais</button></div><p class="sources">Source : ${lienSource(c.source)}</p>` : ''}`, 'entrainement');
}
function credits() { // les licences Creative Commons demandent de nommer l'auteur, la licence et les modifications
  afficher(tete('Crédits des photos', `${Object.keys(PHOTOS).length} photos`) + `<p>Les vraies photos viennent de Wikimedia Commons. Elles ont été recadrées et réduites pour l'application. Les scènes en 3D et les dessins de panneaux ont été faits pour cette application, avec des textures libres de Poly Haven (CC0).</p>
  <ul class="credits">${Object.values(PHOTOS).map((p) => `<li><a href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(p.f.replace(/ /g, '_'))}" target="_blank" rel="noopener">${echap(p.f.replace(/\.\w+$/, ''))}</a>, ${echap(p.a)}, <a href="${p.u}" target="_blank" rel="noopener">${p.l}</a></li>`).join('')}</ul>${retour('reglages', 'Retour aux réglages')}`, 'accueil');
}
function noterCarte(sue) { const x = cartesSession, c = x.pile.shift(); L.noterCarte(etat, c.id, sue); sauver(); if (sue) x.sues++; else x.pile.splice(Math.min(4, x.pile.length), 0, c); x.face = false; vueCartes(); }

/* ---------- Suivi ---------- */
function graphe(ex) {
  const d = ex.slice(-8), W = 360, H = 230, g = 30, y = (n) => 12 + (50 - n) * (H - 48) / 50, x = (i) => (d.length === 1 ? (W + g) / 2 : g + 20 + i * (W - g - 40) / (d.length - 1)); const n = d.map((e) => 50 * Number(e.score) / Number(e.total));
  return `<svg class="graphe" viewBox="0 0 ${W} ${H}" role="img" aria-label="Notes des derniers examens blancs : ${n.map((v) => Math.round(v)).join(', ')}">
  <rect x="${g}" y="${y(50)}" width="${W - g}" height="${y(45) - y(50)}" fill="var(--vert-fond)"/>${[0, 20, 41].map((v) => `<path d="M${g} ${y(v)}H${W}" stroke="var(--${v === 41 ? 'rouge' : 'trait'})" ${v === 41 ? 'stroke-width="1.500" stroke-dasharray="5 4"' : ''}/><text x="${g - 6}" y="${y(v) + 4}" text-anchor="end">${v}</text>`).join('')}
  <path d="M${n.map((v, i) => `${x(i)} ${y(v)}`).join('L')}" fill="none" stroke="var(--lien)" stroke-width="3" stroke-linejoin="round"/>${n.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="5" fill="var(--lien)" stroke="var(--fond)" stroke-width="2"/><text class="v" x="${x(i)}" y="${y(v) + 22}" text-anchor="middle">${Math.round(v)}</text><text x="${x(i)}" y="${H - 6}" text-anchor="middle">${dateFr(d[i].d, { day: 'numeric', month: 'numeric' })}</text>`).join('')}</svg><p class="petit">Ligne rouge : 41, le minimum. Bande verte : 45 et plus, votre objectif.</p>`;
}
function suivi() {
  const p = L.pret(etat, CH), f = L.pointsFaibles(etat, CH), pl = L.planning(etat, CH), n = L.serie(etat), pub = CH.filter((c) => c.publie);
  const feu = `<svg viewBox="0 0 44 104" aria-hidden="true"><rect x="2" y="2" width="40" height="100" rx="10" fill="#14181c" stroke="#8a939b" stroke-width="2"/><circle cx="22" cy="21" r="12" fill="${p.pret || p.conditions.some((c) => c.ok) ? '#3a4149' : '#ff3b3b'}"/><circle cx="22" cy="52" r="12" fill="${!p.pret && p.conditions.some((c) => c.ok) ? '#ffab00' : '#3a4149'}"/><circle cx="22" cy="83" r="12" fill="${p.pret ? '#1fd668' : '#3a4149'}"/></svg>`;
  afficher(tete('Mon suivi', etat.examen ? `Examen le ${dateFr(etat.examen, { day: 'numeric', month: 'long', year: 'numeric' })}. <a href="#date">Changer</a>` : `<a href="#date">Choisir ma date d'examen</a>`) + horsLigne() + `
  <section class="feu">${feu}<div><h3 style="font-size:24px;font-weight:900">${p.pret ? "Prêt pour l'examen" : 'Pas encore prêt'}</h3><small>C'est une estimation, pas une garantie de réussite.</small></div></section>
  <ul class="liste jauge" style="margin-top:16px">${p.conditions.map((c) => `<li class="cond ${c.ok ? 'ok' : ''}"><span class="puce" aria-hidden="true">${c.ok ? '✓' : ''}</span><span><b>${c.titre}</b><br><small>${c.detail}${c.ok ? ', condition remplie' : ''}</small></span></li>`).join('')}</ul>
  ${pub.length < CH.length ? `<p class="petit" style="margin-top:12px">Le vert reste impossible tant que les ${CH.length} chapitres ne sont pas tous publiés. C'est voulu.</p>` : ''}
  <h2>Mes examens blancs</h2>${etat.examens.length ? graphe(etat.examens) : `<p>Aucun examen blanc pour l'instant.</p><button class="btn clair" data-a="examen">Faire un examen blanc</button>`}
  <h2>À renforcer</h2>${f.length ? `<ul class="taches">${f.map((c) => `<li><button class="tache" data-a="chapitre" data-id="${c.id}"><span class="puce" aria-hidden="true">${c.id}</span><span><b>${c.titre}</b><small>Maîtrise ${L.maitrise(etat, c.id)} %</small></span>${ic('fleche', 'fl')}</button></li>`).join('')}</ul>` : '<p>Répondez à quelques questions pour voir vos points faibles.</p>'}
  <h2>Maîtrise par chapitre</h2><p class="petit">Calculée sur vos 20 dernières réponses. Il en faut au moins 10 pour compter.</p><table>${pub.map((c) => { const m = L.maitrise(etat, c.id); return `<tr><td>${c.titre}${barre(m)}</td><td>${m === null ? '–' : m + ' %'}</td></tr>`; }).join('')}</table>
  <h2>Les prochains jours</h2>${pl.passe ? '<p>Choisissez une nouvelle date pour relancer le planning.</p>' : `<table>${pl.suite.map((d) => `<tr><td><b>${dateFr(d.d, { weekday: 'short', day: 'numeric', month: 'short' })}</b><br><small>${d.examenReel ? "Jour de l'examen" : [...d.lecons.map((i) => lecon(i).titre), d.erreurs ? s(d.erreurs, 'erreur') + ' à revoir' : '', d.blanc ? 'Un examen blanc' : ''].filter(Boolean).join('<br>')}</small></td></tr>`).join('')}</table>`}
  <p class="petit" style="margin-top:16px">Série en cours : ${s(n, 'jour')}. Le planning se recalcule chaque jour selon vos résultats.</p>`, 'suivi');
}

/* ---------- Réglages ---------- */
function vueDate() {
  afficher(tete("Ma date d'examen", "Le planning répartit les leçons jusqu'à ce jour et garde la fin pour les examens blancs.") + `<label class="champ">Date<input type="date" id="date" min="${L.jour()}" value="${etat.examen || ''}"></label><button class="btn" data-a="date-ok">Enregistrer</button>${etat.examen ? '<button class="btn clair" data-a="date-non">Je n\'ai plus de date</button>' : ''}${retour('accueil', 'Retour')}`, 'accueil');
}
function reglages() {
  const r = etat.reglages;
  afficher(tete('Réglages') + `<label class="champ">Apparence<select id="theme"><option value="auto">Comme le téléphone</option><option value="clair">Clair</option><option value="sombre">Sombre</option></select></label>
  <label class="champ">Temps par question à l'examen blanc<select id="duree">${[15, 20, 30, 45, 60].map((n) => `<option value="${n}">${n} secondes${n === 20 ? ' (comme en Wallonie)' : ''}</option>`).join('')}</select></label>
  <label class="inter">Lire les questions à voix haute<input type="checkbox" id="voix" ${r.voix ? 'checked' : ''} ${voixPossible ? '' : 'disabled'}></label>${voixPossible ? '' : '<p class="petit">Ce navigateur ne propose pas la lecture vocale.</p>'}
  <a class="btn clair" href="#date">Ma date d'examen</a>
  <h2>Sauvegarder ma progression</h2><p>Votre progression reste sur cet appareil. Exportez-la pour la garder ou la passer sur un autre téléphone.</p>
  <button class="btn" data-a="exporter">Télécharger une sauvegarde</button><button class="btn clair" data-a="copier">Copier la sauvegarde</button>
  <h2>Reprendre une sauvegarde</h2><label class="champ">Depuis un fichier<input type="file" id="fichier" accept="application/json,.json"></label><label class="champ">Ou coller le texte copié<textarea id="colle" spellcheck="false"></textarea></label><button class="btn clair" data-a="importer">Importer</button>
  <h2>Recommencer</h2><button class="btn danger" data-a="effacer">Effacer ma progression</button>
  <h2>À propos</h2><p>Règles du Code de la route applicables en Wallonie, vérifiées le 27 décembre 2026. Outil d'entraînement non officiel : en cas de doute, le texte légal fait foi. Le nouveau Code de la voie publique, annoncé pour le 1er janvier 2028, n'est pas utilisé.</p><p class="petit">Contenu actuel : ${CH.length} chapitres, ${Q.length} questions, ${CARTES.length} flashcards.</p>`, 'accueil');
  $('#theme').value = r.theme; if (![...$('#duree').options].some((o) => +o.value === r.duree)) $('#duree').add(new Option(`${r.duree} secondes`, r.duree)); $('#duree').value = r.duree;
}
function appliquerTheme() { const t = etat.reglages.theme; const d = document.documentElement; if (t !== 'auto') d.dataset.theme = t; else if (['clair', 'sombre'].includes(d.dataset.theme)) d.removeAttribute('data-theme'); }
async function importer(texte) {
  let n; try { n = S.importer(texte); } catch (e) { return annoncer(e.message); }
  if (await demander('Remplacer votre progression ?', `La sauvegarde contient ${s(Object.keys(n.q).length, 'question')} et ${s(n.examens.length, 'examen')}. Elle remplace tout ce qui est sur cet appareil.`, 'Remplacer')) { etat = n; sauver(); appliquerTheme(); aller('accueil'); annoncer('Progression importée.'); }
}

/* ---------- Actions ---------- */
const ACTIONS = {
  signe: (code) => { const d = $('#dialogue'), c = CARTES.find((x) => x.code === code); d.innerHTML = `<form method="dialog" class="loupe">${pan(code)}<h2>${c ? echap(c.titre) : 'Panneau ' + code}</h2>${c ? `<p>${echap(c.verso)}</p>` : ''}<button class="btn">Fermer</button></form>`; d.showModal(); },
  ...LANCER, repondre: (id) => repondre(+id), avancer, quitter,
  voix: () => { etat.reglages.voix = !etat.reglages.voix; sauver(); $('[data-a=voix]').setAttribute('aria-pressed', etat.reglages.voix); if (etat.reglages.voix) lireQuestion(); else taire(); },
  retourner: () => { cartesSession.face = !cartesSession.face; vueCartes(); }, 'carte-oui': () => noterCarte(true), 'carte-non': () => noterCarte(false),
  'cartes-toutes': () => { cartesSession = { pile: L.melanger(CARTES), face: false, sues: 0 }; vueCartes(); },
  'date-ok': () => { const v = $('#date').value; if (!v || v < L.jour()) return annoncer("Choisissez une date à partir d'aujourd'hui."); etat.examen = v; sauver(); aller('accueil'); },
  'date-non': () => { etat.examen = null; sauver(); aller('accueil'); },
  exporter: () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([S.exporter(etat)], { type: 'application/json' })); a.download = `permis-b-${L.jour()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); },
  copier: async () => { try { await navigator.clipboard.writeText(S.exporter(etat)); annoncer('Sauvegarde copiée.'); } catch { $('#colle').value = S.exporter(etat); $('#colle').select(); annoncer('Copiez le texte affiché dans le cadre.'); } },
  importer: () => { const t = $('#colle').value.trim(); if (t) importer(t); else annoncer("Collez d'abord une sauvegarde."); },
  effacer: async () => { if (await demander('Tout effacer ?', 'Leçons vues, notes et erreurs seront supprimées de cet appareil. Exportez une sauvegarde avant si vous hésitez.', 'Effacer')) { etat = { ...L.etatVide(), reglages: etat.reglages }; sauver(); aller('accueil'); annoncer('Progression effacée.'); } },
};
document.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) ACTIONS[b.dataset.a]?.(b.dataset.id); });
document.addEventListener('change', async (e) => {
  const t = e.target; if (t.id === 'theme') { etat.reglages.theme = t.value; appliquerTheme(); } else if (t.id === 'duree') etat.reglages.duree = +t.value; else if (t.id === 'voix') { etat.reglages.voix = t.checked; if (t.checked) lire('La lecture vocale est activée.'); else taire(); }
  else if (t.id === 'fichier' && t.files[0]) { const f = t.files[0]; const x = await f.text(); t.value = ''; return importer(x); } else return; sauver();
});
document.addEventListener('keydown', (e) => { // clavier : 1, 2, 3 pour répondre
  if (location.hash !== '#question' || !seance || seance.finie || $('#dialogue').open || !'123'.includes(e.key)) return;
  const k = seance.ordres[seance.i][+e.key - 1]; if (k !== undefined) repondre(k);
});

/* ---------- Navigation ---------- */
const aller = (h) => { if (location.hash === '#' + h) router(); else location.hash = h; };
function router() {
  const h = location.hash.slice(1) || 'accueil'; let m;
  if (seance && !seance.finie && h !== 'question') { // bouton Retour pendant une série : on demande confirmation
    history.replaceState(null, '', '#question'); if (!$('#dialogue').open) { if (!$('.seance-haut')) vueQuestion(); quitter(); } return;
  }
  if (h !== 'question') taire();
  if (h === 'question') return seance && !seance.finie ? vueQuestion() : (history.replaceState(null, '', '#entrainement'), entrainement());
  if ((m = h.match(/^lecon-(\d+-\d+)$/))) return vueLecon(m[1]);
  if ((m = h.match(/^chapitre-(\d+)$/))) return chapitre(m[1]);
  if (h === 'cartes') return CARTES.length && vueCartes();
  ({ accueil, cours, entrainement, 'par-chapitre': parChapitre, suivi, reglages, credits, date: vueDate, resultat: vueResultat }[h] || accueil)();
}
async function lancerApp() {
  appliquerTheme();
  const json = async (f) => { const r = await fetch(f); if (!r.ok) throw new Error(f); return r.json(); };
  try {
    const d = await json('data/chapitres.json'); CH = d.chapitres; const pub = CH.filter((c) => c.publie);
    const [qs, ls, ca] = await Promise.all([Promise.all(pub.map((c) => json(`data/questions/${nn(c.id)}.json`))), Promise.all(pub.map((c) => json(`data/lecons/${nn(c.id)}.json`))), json('data/cartes.json')]);
    Q = qs.flat(); CARTES = ca; pub.forEach((c, i) => { LEC[c.id] = ls[i]; });
  } catch { vue.innerHTML = `${tete('Impossible de charger les questions')}<p>Vérifiez votre connexion, puis rechargez la page. Si vous avez ouvert le fichier directement, suivez le guide : l'application doit passer par une adresse web.</p>`; return; }
  addEventListener('hashchange', router); router();
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
}
lancerApp();
