// Panneaux belges dessinés en SVG d'après les modèles officiels de l'AR du 1er décembre 1975.
import { TRACES } from './panneaux-traces.js';
// panneau(code, valeur) renvoie { w, h, svg } : le dessin tient dans une boîte de w × h.
const R = '#d0021b', B = '#0a5ea8', N = '#111', J = '#ffc700', G = '#a9a9a9';
const F = 'font-family="Overpass,Arial,sans-serif" font-weight="700" text-anchor="middle"';
const texte = (t, x, y, s, c = N, w = 0) =>
  `<text x="${x}" y="${y}" font-size="${s}" fill="${c}" ${F}${w ? ` textLength="${w}" lengthAdjust="spacingAndGlyphs"` : ''}>${t}</text>`;

const triHaut = (dedans) => `<path d="M50 9 95 87H5Z" fill="${R}" stroke="${R}" stroke-width="9" stroke-linejoin="round"/><path d="M50 27 80 78H20Z" fill="#fff"/>${dedans}`;
const triBas = `<path d="M50 91 95 13H5Z" fill="${R}" stroke="${R}" stroke-width="9" stroke-linejoin="round"/><path d="M50 73 80 22H20Z" fill="#fff"/>`;
const rond = (dedans) => `<circle cx="50" cy="50" r="49" fill="${R}"/><circle cx="50" cy="50" r="36" fill="#fff"/>${dedans}`;
const rondBlanc = (dedans) => `<circle cx="50" cy="50" r="48" fill="#fff" stroke="#777" stroke-width="1.5"/>${dedans}`;
const barreNoire = `<path d="M17 83 83 17" stroke="${N}" stroke-width="15"/>`;
const bleu = (w, h, dedans) => `<rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="8" fill="${B}"/><rect x="4" y="4" width="${w - 8}" height="${h - 8}" rx="6" fill="none" stroke="#fff" stroke-width="2.5"/>${dedans}`;
const blanc = (w, h, dedans) => `<rect x="1.5" y="1.5" width="${w - 3}" height="${h - 3}" rx="7" fill="#fff" stroke="${N}" stroke-width="3"/>${dedans}`;
const losange = `<path d="M50 3 97 50 50 97 3 50Z" fill="#fff" stroke="${N}" stroke-width="2.5" stroke-linejoin="round"/><path d="M50 21 79 50 50 79 21 50Z" fill="${J}" stroke="${N}" stroke-width="2.5"/>`;
const barreRouge = (x1, y1, x2, y2, e = 9) => `<path d="M${x1} ${y1} ${x2} ${y2}" stroke="${R}" stroke-width="${e}" stroke-linecap="round"/>`;
const fleche = (x, haut, c) => haut
  ? `<path d="M${x - 3.5} 78V44H${x - 10}L${x} 22 ${x + 10} 44H${x + 3.5}V78Z" fill="${c}"/>`
  : `<path d="M${x - 3.5} 22V56H${x - 10}L${x} 78 ${x + 10} 56H${x + 3.5}V22Z" fill="${c}"/>`;

// Petit vélo et flèches des panneaux additionnels.
const velo = (x,y,k,c)=>`<g transform="translate(${x} ${y}) scale(${k})" fill="none" stroke="${c}" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"><circle cx="-13" cy="6" r="9"/><circle cx="13" cy="6" r="9"/><path d="M-13 6-6-8H7L0 6H-13M7-8 13 6M-9-12h6M5-13h6"/></g>`;
const fl = (d, c, e = 6) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${e}" marker-end="none"/>`;
const pointe = (x, y, r, c, k = 1) => `<path d="M-11 8 0-12 11 8Z" transform="translate(${x} ${y}) rotate(${r}) scale(${k})" fill="${c}"/>`;
const orange = (w, h, d) => `<rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="6" fill="#f58220" stroke="#111" stroke-width="2"/>${d}`;
const autoroute = `<g fill="#fff"><path d="M40 16h7l-3 29h-9Z M53 16h7l5 29h-9Z"/><path d="M10 48h80v9H78v7h-6v-7H28v7h-6v-7H10Z"/><path d="M34 62h12l-5 70H20Z M54 62h12l14 70H59Z"/></g>`;
const voiture = `<g fill="#fff"><path fill-rule="evenodd" d="M31 34h38q4 0 6 4l7 15q6 2 6 8v16H12V61q0-6 6-8l7-15q2-4 6-4Zm2 6-6 13h46l-6-13Z"/><circle cx="25" cy="64" r="5" fill="${B}"/><circle cx="75" cy="64" r="5" fill="${B}"/><path d="M17 77h12v7H17Zm54 0h12v7H71Z"/></g><path d="M36 64h28v4H36Z" fill="${B}"/>`;
const bosse = (y, c) => `<path d="M26 ${y}h48v-3q-10 0-15-6-9-8-18 0-5 6-15 6Z" fill="${c}"/>`;
// Zone résidentielle ou de rencontre : maison, voiture, adulte et enfant qui joue au ballon.
const rencontre = `<g fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
<path d="M112 46V28l14-14 14 14v18h-9V34h-9v12Z" stroke-width="3.5"/><path d="M91 32q2 22 22 24h34" stroke-width="3"/>
<path d="M27 32 24 52 34 68 M24 52 14 72 M27 34 16 46 M27 34 39 46" stroke-width="6"/>
<path d="M70 52 62 63 74 68 M62 63 50 72 M70 53 58 51 M70 54 80 60" stroke-width="5"/></g>
<g fill="#fff"><circle cx="29" cy="21" r="6"/><circle cx="74" cy="44" r="5"/><circle cx="87" cy="70" r="4.5"/><path d="M58 24l4-9h16l4 9q4 1 4 5v7H54v-7q0-4 4-5Z"/></g><path d="M62 23l2-5h12l2 5Z" fill="${B}"/>`;
const agglo = `<path d="M22 88V66h10l0-9 9-20 3-8 3 8 9 20v11l14-6v10l16-8 0 10 24-10v24Z" fill="${N}"/>`;
const cycliste = `<g fill="none" stroke="#fff" stroke-linecap="round" stroke-linejoin="round"><path d="M50 84v44" stroke-width="7"/><path d="M36 78h28" stroke-width="4"/><path d="M41 58 35 77 M59 58l6 19" stroke-width="5"/><path d="M44 86l1 27 M56 86l-1 27" stroke-width="6"/></g><circle cx="50" cy="46" r="7" fill="#fff"/><path d="M41 56h18l-2 32H43Z" fill="#fff"/>`;

const zone = (n) => `${texte('ZONE', 50, 29, 23)}<circle cx="50" cy="86" r="39" fill="${R}"/><circle cx="50" cy="86" r="29" fill="#fff"/>${texte(n, 50, 99, 37)}`;

// Cadres des panneaux tracés d'après les modèles officiels (panneaux-traces.js).
const CADRES = { '': '', tri: triHaut(''), rond: rond(''), gris: rondBlanc(''), bleu: `<circle cx="50" cy="50" r="49" fill="${B}"/><circle cx="50" cy="50" r="45" fill="none" stroke="#fff" stroke-width="2.5"/>` };
const trace = (c) => CADRES[TRACES[c][3]] + `<g transform="scale(.2)">${TRACES[c][2]}</g>`;

const MODELES = {
  A14: () => [100, 92, triHaut(bosse(72, N))],
  B1: () => [100, 96, triBas],
  B5: () => [100, 100, `<path d="M30 1h40l29 29v40L70 99H30L1 70V30Z" fill="${R}"/><path d="M31.5 5h37L95 31.500v37L68.500 95h-37L5 68.500v-37Z" fill="none" stroke="#fff" stroke-width="2.5"/>${texte('STOP', 50, 64, 38, '#fff', 78)}`],
  B9: () => [100, 100, losange],
  B11: () => [100, 100, losange + `<path d="M25 75 75 25" stroke="${N}" stroke-width="13"/>`],
  B15: () => [100, 92, triHaut(`<path d="M50 32 63 47H59V54H70V61H59V75L50 70 41 75V61H30V54H41V47H37Z" fill="${N}"/>`)],
  B17: () => [100, 92, triHaut(`<path d="M38 47 62 71M62 47 38 71" stroke="${N}" stroke-width="8"/>`)],
  B19: () => [100, 100, rond(fleche(37, false, N) + fleche(63, true, R))],
  B21: () => [80, 100, bleu(80, 100, fleche(26, false, R) + fleche(54, true, '#fff'))],
  C1: () => [100, 100, `<circle cx="50" cy="50" r="49" fill="${R}"/><rect x="10" y="42" width="80" height="16" fill="#fff"/>`],
  C43: (v = 50) => [100, 100, rond(texte(v, 50, String(v).length > 2 ? 63 : 66, String(v).length > 2 ? 37 : 46))],
  C45: (v = 70) => [100, 100, rondBlanc(texte(v, 50, 70, 58, G) + barreNoire)],
  C46: () => [100, 100, rondBlanc(barreNoire)],
  D5: () => {
    const arc = `<path d="M69.500 27A30 30 0 0 0 33 25.300" fill="none" stroke="#fff" stroke-width="8"/><path d="M39 14 22 33 45 37Z" fill="#fff"/>`;
    return [100, 100, `<circle cx="50" cy="50" r="49" fill="${B}"/><circle cx="50" cy="50" r="45" fill="none" stroke="#fff" stroke-width="2.5"/>${[0, 120, 240].map(a => `<g transform="rotate(${a} 50 50)">${arc}</g>`).join('')}`];
  },
  F1a: (v = 'Huy') => [140, 96, blanc(140, 96, texte(v, 70, 25, 20) + agglo)],
  F3a: (v = 'Huy') => [140, 96, blanc(140, 96, texte(v, 70, 25, 20) + agglo + barreRouge(9, 88, 131, 8, 6))],
  F1b: () => [140, 96, blanc(140, 96, agglo)],
  F3b: () => [140, 96, blanc(140, 96, agglo + barreRouge(9, 88, 131, 8, 6))],
  F8: () => [100, 150, bleu(100, 150, `<rect x="14" y="39" width="72" height="72" fill="#fff"/><path d="M25 98V69L36 54H64L75 69V98H65V75Q63 65 50 65T35 75V98Z" fill="#fff" stroke="${N}" stroke-width="2.500"/><path d="M36 98V76Q38 67 50 67T64 76V98Z" fill="${N}"/><path d="M25 78h10M25 88h10M65 78h10M65 88h10M27 66l9 6M73 66l-9 6M41 54l3 11M59 54l-3 11M50 54v11" stroke="${N}" stroke-width="2.500"/>`)],
  F4a: (v = 30) => [100, 140, blanc(100, 140, zone(v))],
  F4b: (v = 30) => [100, 140, blanc(100, 140, `${texte('ZONE', 50, 29, 23, G)}<circle cx="50" cy="86" r="34" fill="none" stroke="${G}" stroke-width="2"/>${texte(v, 50, 99, 37, G)}<path d="M8 131 92 9" stroke="${N}" stroke-width="10"/>`)],
  F5: () => [100, 146, bleu(100, 146, autoroute)],
  F7: () => [100, 146, bleu(100, 146, autoroute + barreRouge(12, 134, 88, 12, 11))],
  F9: () => [100, 100, bleu(100, 100, voiture)],
  F11: () => [100, 100, bleu(100, 100, voiture + barreRouge(12, 88, 88, 12, 12))],
  F12a: () => [160, 86, bleu(160, 86, rencontre)],
  F12b: () => [160, 86, bleu(160, 86, rencontre + barreRouge(12, 78, 148, 8, 5))],
  F19: () => [100, 100, bleu(100, 100, `<path d="M43 88V42H28L50 12 72 42H57V88Z" fill="#fff"/>`)],
  F87: () => [100, 100, bleu(100, 100, `<path d="M50 14 88 82H12Z" fill="#fff"/>${bosse(74, N)}`)],
  F111: () => [100, 146, bleu(100, 146, `${texte('Zone', 50, 20, 16, '#fff')}${texte('cyclable', 50, 35, 16, '#fff')}<path d="M20 78l8-18h44l8 18q8 2 8 10v22H12V88q0-8 8-10Zm8-2h44l-5-11H33Z" fill="${R}" fill-rule="evenodd"/><path d="M16 110h14v9H16Zm54 0h14v9H70Z" fill="${R}"/>${cycliste}`)],
  ZE1: () => [100, 140, blanc(100, 140, `${texte('ZONE', 50, 29, 23)}<g transform="translate(11 47) scale(.78)">${trace('E1')}</g>`)],
  ZE9a: () => [100, 140, blanc(100, 140, `${texte('ZONE', 50, 29, 23)}<g transform="translate(23 40) scale(.54)">${trace('E9a')}</g>`)],
  ZC21: () => [100, 140, blanc(100, 140, `${texte('ZONE', 50, 29, 23)}<g transform="translate(11 47) scale(.78)">${trace('C21')}</g>`)],
  // Panneau additionnel bleu avec la personne en fauteuil roulant
// Signaux et panneaux additionnels redessinés (lampe rouge comprise pour A33)
  A33: () => [100, 96, triHaut(`<circle cx="50" cy="42" r="6.500" fill="${R}"/><circle cx="50" cy="56.500" r="6.500" fill="${J}"/><circle cx="50" cy="71" r="6.500" fill="#0a8a3c"/>`)],
  MV: () => [150, 74, blanc(150, 74, texte('EXCEPTÉ', 75, 26, 20) + velo(75, 50, 1.1, N))],
  MD: () => [110, 100, blanc(110, 100, velo(55, 30, 1.2, N) + fl('M84 62H34', N, 5) + pointe(28, 62, -90, N, .8) + fl('M26 82H76', N, 5) + pointe(82, 82, 90, N, .8))],
  FH: () => [50, 120, blanc(50, 120, fl('M25 106V34', N, 7) + pointe(25, 24, 0, N, 1.3))],
  FB: () => [50, 120, blanc(50, 120, fl('M25 14V86', N, 7) + pointe(25, 96, 180, N, 1.3))],
  FD: (v = '20 m') => [64, 130, blanc(64, 130, texte(v, 32, 30, 20) + fl('M32 118V62', N, 7) + pointe(32, 52, 0, N, 1.3))],
  ADDE: () => [150, 62, bleu(150, 62, `<g fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M22 24h10M22 36h10M32 18h8q12 0 12 12t-12 12h-8ZM52 30h18"/><path d="M76 40v-8l9-3 8-11h24l10 11 9 3v8Z"/><circle cx="90" cy="42" r="5" fill="${B}"/><circle cx="122" cy="42" r="5" fill="${B}"/></g>`)],
  F23a: (v = 'N 3') => [140, 80, bleu(140, 80, texte(v, 70, 55, 44, '#fff'))],
  F23b: (v = 'A54') => [140, 80, blanc(140, 80, texte(v, 70, 55, 44))],
  F23c: (v = 'E40') => [140, 80, `<rect x="1" y="1" width="138" height="78" rx="8" fill="#00843d"/><rect x="4" y="4" width="132" height="72" rx="6" fill="none" stroke="#fff" stroke-width="2.500"/>${texte(v, 70, 55, 44, '#fff')}`],
  F50bis: () => [150, 100, bleu(150, 100, fl('M26 84V56Q26 30 52 30H64', '#fff', 9) + pointe(72, 30, 90, '#fff', 1.4) + `<g transform="translate(90 32) scale(.5)">${trace('A25')}</g>`)],
  F52bis: (v = '100 m') => [170, 60, `<rect x="1" y="1" width="168" height="58" rx="5" fill="#00843d"/><rect x="10" y="10" width="18" height="40" fill="#fff"/>${fl('M100 22H58', '#fff', 7)}${pointe(48, 22, -90, '#fff', 1.2)}${texte(v, 76, 52, 20, '#fff')}<g fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="M140 22 132 36 142 42 138 52M132 36 124 50M140 24 126 26M141 24 152 32"/></g><circle cx="146" cy="13" r="5" fill="#fff"/>`],
  F62: () => [100, 140, bleu(100, 140, `<rect x="16" y="28" width="68" height="84" rx="3" fill="#fff"/>${texte('SOS', 50, 60, 26)}<path d="M30 92q20-24 40 0" fill="none" stroke="${N}" stroke-width="7"/><rect x="24" y="88" width="16" height="11" rx="3"/><rect x="60" y="88" width="16" height="11" rx="3"/>`)],
  F63: () => [100, 130, bleu(100, 130, `<rect x="14" y="18" width="72" height="94" rx="3" fill="#fff"/><rect x="50" y="34" width="26" height="62" rx="3" fill="${N}"/><rect x="54" y="39" width="18" height="14" fill="#fff"/><path d="M50 74q-10 0-10-12V54" fill="none" stroke="${N}" stroke-width="4"/><path d="M30 38h20v10q0 8-10 8t-10-8Z" fill="${N}"/><path d="M35 38v-9M45 38v-9" stroke="${N}" stroke-width="4"/>`)],
  F81: () => [120, 140, orange(120, 140, fl('M44 104V88L82 58V36', N, 8) + pointe(82, 28, 0, N, 1.2) + fl('M18 104V80L56 50V36', N, 8) + pointe(56, 28, 0, N, 1.2) + '<path d="M10 14H38V48L10 70Z" fill="#fff" stroke="#111" stroke-width="2"/><path d="M10 40 38 18M10 60 38 36" stroke="#111" stroke-width="4"/>' + texte('1500 m', 60, 130, 20))],
  F83: () => [120, 140, orange(120, 140, fl('M88 104V88L36 48V34', N, 9) + pointe(36, 26, 0, N, 1.3) + `<path d="M56 14h14v28q-7 10-14 0ZM56 104h14V84q-7-10-14 0Z" fill="${N}"/>` + texte('1500 m', 60, 130, 20))],
  F85: () => [150, 130, orange(150, 130, [24, 52].map((x) => fl(`M${x} 32V100`, N, 9) + pointe(x, 108, 180, N, 1.3)).join('') + [98, 126].map((x) => fl(`M${x} 114V32`, N, 9) + pointe(x, 22, 0, N, 1.3)).join(''))],
  ADDH: () => [150, 62, `<rect x="1" y="1" width="148" height="60" rx="5" fill="${B}"/><rect x="3.500" y="3.500" width="143" height="55" rx="4" fill="none" stroke="#fff" stroke-width="1.500"/><circle cx="70" cy="13" r="4.500" fill="#fff"/><path d="M70 20V36H84L91 50M70 27H82" fill="none" stroke="#fff" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round"/><path d="M66 28a13 13 0 1 0 17 16" fill="none" stroke="#fff" stroke-width="3.500" stroke-linecap="round"/>`],
  // Panneau additionnel bleu : ADD:texte (une barre verticale | sépare les lignes)
  ADD: (v = '') => { const l = String(v).split('|'); const h = 14 + l.length * 24; return [150, h, `<rect x="1" y="1" width="148" height="${h - 2}" rx="5" fill="${B}"/><rect x="3.500" y="3.500" width="143" height="${h - 7}" rx="4" fill="none" stroke="#fff" stroke-width="1.500"/>${l.map((t, i) => texte(t, 75, 27 + i * 24, t.length > 13 ? 16 : 19, '#fff', t.length > 15 ? 134 : 0)).join('')}`]; },
};
for (const [code, [w, h, svg, cadre]] of Object.entries(TRACES)) MODELES[code] ??= () => [w, h, CADRES[cadre] + `<g transform="scale(.2)">${svg}</g>`];

export const CODES = Object.keys(MODELES);

export function panneau(code, valeur) {
  if (!MODELES[code]) throw new Error('Panneau inconnu : ' + code);
  const [w, h, svg] = MODELES[code](valeur);
  return { w, h, svg };
}

/** Place un panneau centré en (cx, cy), de hauteur donnée, avec rotation éventuelle. */
export function placer(spec, cx, cy, haut, rot = 0) {
  const [code, val] = String(spec).split(':');
  const p = panneau(code, val);
  const k = haut / p.h;
  return `<g transform="translate(${cx} ${cy}) rotate(${rot}) scale(${k}) translate(${-p.w / 2} ${-p.h / 2})">${p.svg}</g>`;
}
