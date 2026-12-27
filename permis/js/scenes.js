// Dessine les images des questions et des leçons à partir d'une description (champ "image" du JSON).
// Les véhicules, arbres, toits, sols et décors sont des images de synthèse (img/3d) ; les vraies photos sont dans img/photos.
// Types : photo, panneau, carrefour, rondpoint, bus, conducteur, distance, route (tronçon vu du dessus), feux, objets, profil.
import { panneau, placer } from './panneaux.js';
import { PHOTOS } from './photos.js';

const COUL = { bleue: '#1668c7', rouge: '#d3122a', verte: '#13894a', jaune: '#f2b600', grise: '#7b8794' };
const BLANC = '#fff';
let uid = 0;
const im3 = (nom, x, y, w, h, extra = '') => `<image href="img/3d/${nom}.webp" x="${x}" y="${y}" width="${w}" height="${h}" ${extra}/>`;
// Sols texturés, communs à toutes les vues du dessus.
const sols = () => ['route', 'herbe', 'pave'].map((n) => `<pattern id="${n}${uid}" width="${n === 'pave' ? 74 : 120}" height="${n === 'pave' ? 74 : 120}" patternUnits="userSpaceOnUse">${im3('sol-' + n, 0, 0, n === 'pave' ? 74 : 120, n === 'pave' ? 74 : 120)}</pattern>`).join('');
const sol = (n) => `url(#${n}${uid})`;
const arbre = (x, y, i = 0) => im3('arbre' + (i % 3 + 1), x - 21, y - 21, 42, 42);

const svg = (w, h, alt, corps) =>
  `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${echap(alt || 'Illustration')}" class="scene">${corps}</svg>`;
export const echap = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const T = (t, x, y, s = 12, c = '#111', extra = '') =>
  `<text x="${x}" y="${y}" font-size="${s}" fill="${c}" font-family="Overpass,Arial,sans-serif" font-weight="700" text-anchor="middle" ${extra}>${echap(t)}</text>`;

/* ---------- Usagers vus du dessus (avant vers le haut, centrés en 0,0) ---------- */
function usager(v) {
  const cli = v.clignotant ? `<g class="clignote" fill="#ff9d00" stroke="#7a3d00" stroke-width=".8">${{
    gauche: '<circle cx="-11" cy="-19" r="4"/><circle cx="-11" cy="19" r="4"/>',
    droite: '<circle cx="11" cy="-19" r="4"/><circle cx="11" cy="19" r="4"/>' }[v.clignotant]}</g>` : '';
  const c2 = COUL[v.couleur] ? v.couleur : 'grise';
  const S = (nom, w, h) => im3(nom, -w / 2, -h / 2, w, h);
  const dispo = (l) => l.includes(c2) ? c2 : l[0];
  switch (v.type) {
    case 'bus': return `${S('bus-' + dispo(['rouge', 'bleue', 'jaune']), 40, 92)}${T('BUS', 0, 8, 11, '#fff', 'stroke="#111" stroke-width="2.500" paint-order="stroke"')}${v.clignotant ? '<g class="clignote" fill="#ff9d00" stroke="#7a3d00"><circle cx="-14" cy="-35" r="5"/><circle cx="-14" cy="35" r="5"/></g>' : ''}`;
    case 'tram': return S('tram', 38, 104);
    case 'velo': return S('velo-' + dispo(['verte', 'jaune', 'rouge', 'bleue']), 28, 51);
    case 'ambulance': return `${S('ambulance', 34, 58)}<g class="clignote" fill="#1450ff" stroke="#fff"><circle cx="-7" cy="-9" r="3.500"/><circle cx="7" cy="-9" r="3.500"/></g>`;
    case 'camion': return S('camion-' + dispo(['grise', 'bleue', 'rouge']), 38, 94) + cli;
    case 'moto': return S('moto-' + dispo(['grise', 'rouge', 'bleue']), 30, 52);
    case 'trottinette': return S('trottinette-' + dispo(['verte', 'jaune', 'rouge', 'bleue']), 26, 34);
    default: return S('auto-' + c2, 30, 50) + cli;
  }
}
const pose = (v, x, y, a) => `<g transform="translate(${x} ${y}) rotate(${a})">${usager(v)}</g>`;
const etiquette = (t, x, y, moi) => {
  const l = t.length * 6.8 + 10;
  return `<rect x="${x - l / 2}" y="${y - 9}" width="${l}" height="17" rx="8" fill="${moi ? '#ffd400' : '#fff'}" stroke="#111"/>${T(t, x, y + 4, 11)}`;
};
const pieton = (x, y) => im3('pieton', x - 19, y - 19, 38, 38);
let toits = 0;
const maison = (x, y, w, h) => `<g><rect x="${x + 3}" y="${y + 4}" width="${w}" height="${h}" opacity=".3"/>${im3('toit' + (toits++ % 4 + 1), x, y, w, h, 'preserveAspectRatio="xMidYMid slice"')}</g>`;
const defFleche = (id, c) => `<marker id="${id}" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4.500" markerHeight="4.500" orient="auto-start-reverse"><path d="M0 0 10 5 0 10Z" fill="${c}"/></marker>`;

/* ---------- Carrefour vu du dessus ---------- */
const DIR = {
  S: { a: 0, ex: 198, ey: 246, sx: 162, sy: 288, px: 240, py: 214 },
  N: { a: 180, ex: 162, ey: 54, sx: 198, sy: 14, px: 120, py: 86 },
  E: { a: 270, ex: 296, ey: 132, sx: 346, sy: 168, px: 244, py: 90 },
  W: { a: 90, ex: 64, ey: 168, sx: 14, sy: 132, px: 116, py: 210 },
};
function carrefour(d) {
  const b = d.branches || ['N', 'E', 'S', 'W'], m = 36, X = 180, Y = 150;
  const terre = d.terre || [];
  let o = `<rect width="360" height="300" fill="${sol(d.ville ? 'pave' : 'herbe')}"/>`;
  const defs = [];
  if (d.ville) o += maison(12, 12, 84, 62, '#e2a98a') + maison(268, 12, 80, 54, '#c9b08f') + maison(12, 236, 80, 54, '#b9c4cf') + maison(276, 236, 74, 54, '#e6c39a');
  else o += [[40, 45], [80, 30], [325, 40], [30, 262], [75, 275], [320, 268]].map(([x, y], i) => arbre(x, y, i)).join('');
  const rect = { N: [X - m, 0, 2 * m, Y], S: [X - m, Y, 2 * m, 150], W: [0, Y - m, X, 2 * m], E: [X, Y - m, 180, 2 * m] };
  for (const k of [...terre, ...b.filter((k) => !terre.includes(k))]) { const [x, y, w, h] = rect[k]; o += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${terre.includes(k) ? '#b98d5a' : sol('route')}"/>`; }
  o += `<rect x="${X - m}" y="${Y - m}" width="${2 * m}" height="${2 * m}" fill="${sol('route')}"/>`;
  for (const k of terre) { // ornières et cailloux du chemin de terre
    const e = k === 'E' ? 1 : -1; const x0 = X + e * m;
    o += `<path d="M${x0} 137H${e > 0 ? 360 : 0} M${x0} 163H${e > 0 ? 360 : 0}" stroke="#8f6838" stroke-width="7" stroke-dasharray="22 5"/><path d="M${x0} 150H${e > 0 ? 360 : 0}" stroke="#8bb56a" stroke-width="7" stroke-dasharray="16 6"/>`;
  }
  const passages = d.passages || [], sens = d.sensUnique || {};
  // Lignes axiales, arrêtées avant le carrefour ; aucune sur un sens unique ni un chemin de terre.
  const axe = { N: `M${X} 0V${Y - m - 26}`, S: `M${X} 300V${Y + m + 26}`, W: `M0 ${Y}H${X - m - 26}`, E: `M360 ${Y}H${X + m + 26}` };
  for (const k of b) if (!terre.includes(k) && !sens[k]) o += `<path d="${axe[k]}" stroke="#fff" stroke-width="2.500" stroke-dasharray="12 9"/>`;
  for (const k of passages) {
    const v = k === 'N' || k === 'S', p = { N: Y - m - 20, S: Y + m + 6, W: X - m - 20, E: X + m + 6 }[k];
    for (let i = 0; i < 6; i++) { const q = (v ? X : Y) - m + 4 + i * 12; o += v ? `<rect x="${q}" y="${p}" width="6" height="15" fill="#fff"/>` : `<rect x="${p}" y="${q}" width="15" height="6" fill="#fff"/>`; }
  }
  for (const k of Object.keys(sens)) { // flèche peinte : sens de circulation autorisé
    const s = sens[k] === 'sortant' ? 1 : -1; const base = { N: [X, 62, 0], S: [X, 238, 180], E: [336, Y, 90], W: [92, Y, 270] }[k];
    o += `<g transform="translate(${base[0]} ${base[1]}) rotate(${base[2] + (s < 0 ? 180 : 0)})"><path d="M-3 22V-6h-7L0-24 10-6H3V22Z" fill="#fff"/></g>`;
  }
  if (d.rails) o += d.rails === 'EW'
    ? [158, 178].map((y) => `<path d="M0 ${y}H360" stroke="#222" stroke-width="2.500"/>`).join('')
    : [188, 208].map((x) => `<path d="M${x} 0V300" stroke="#222" stroke-width="2.500"/>`).join('');
  const pc = d.pisteCyclable; // piste cyclable à droite de la branche sud et de la branche nord
  if (pc) o += `<path d="M${X + m} 300V${Y + m + 4} M${X + m} ${Y - m - 4}V0 M${X + m + 20} 300V${Y + m + 4} M${X + m + 20} ${Y - m - 4}V0" stroke="#fff" stroke-width="2.500" stroke-dasharray="8 6"/><path d="M${X + m + 10} 300V${Y + m} M${X + m + 10} ${Y - m}V0" stroke="#a8483d" stroke-width="16" opacity=".85"/>`;
  // Lignes d'arrêt et triangles
  for (const [k, s] of Object.entries(d.signaux || {})) {
    const c = String(s).split(':')[0];
    const { a } = DIR[k];
    if (c === 'B5' || c === 'B1') {
      const g = c === 'B5' ? '<rect x="2" y="42" width="33" height="5" fill="#fff"/>' : [0, 1, 2, 3].map((i) => `<path d="M${3 + i * 8.300} 41h7l-3.500 9Z" fill="#fff"/>`).join('');
      o += `<g transform="translate(${X} ${Y}) rotate(${a})">${g}</g>`;
    }
  }
  for (const [k, s] of Object.entries(d.signaux || {})) { const { a, px, py } = DIR[k]; const dx = pc && k === 'S' ? 24 : 0; const moi = k === 'S' ? 52 : 40; o += placer(s, px + dx + (k === 'S' ? 6 : 0), py + (k === 'S' ? 4 : 0), moi, a); }
  for (const p of d.panneaux || []) o += placer(p.code, p.x, p.y, p.h || 40, p.r || 0);
  // Trajets prévus
  let voitures = '';
  for (const v of d.usagers || []) {
    if (v.type === 'pieton') { const p = { E: [X + m + 14, Y + 20], W: [X - m - 14, Y - 20], N: [X + 20, Y - m - 14], S: [X - 20, Y + m + 14] }[v.sur]; const vert = v.sur === 'E' || v.sur === 'W'; const s = v.sens || -1; voitures += `<path d="${vert ? `M${p[0]} ${p[1] + 14 * s}v${26 * s}` : `M${p[0] + 14 * s} ${p[1]}h${26 * s}`}" stroke="#ff6f61" stroke-width="4" marker-end="url(#m${uid}p)"/>` + pieton(...p) + etiquette('Piéton', p[0] + 38, p[1] + 26); defs.push(defFleche(`m${uid}p`, '#ff6f61')); continue; }
    const s = DIR[v.de], t = DIR[v.vers]; let { ex, ey } = s, ax = t.sx, ay = t.sy;
    const vertical = v.de === 'S' || v.de === 'N';
    if (v.type === 'velo' && v.surPiste) { ex = X + m + 10; ax = ex; ey = 262; }
    if (v.type === 'tram') { ex = v.de === 'W' ? 58 : 302; ey = 168; ay = 168; }
    if (sens[v.de]) { if (vertical) ex = X; else ey = Y; }
    const long = v.type === 'tram' ? 50 : v.type === 'velo' ? 19 : 25;
    const [dx, dy] = { S: [0, -1], N: [0, 1], E: [-1, 0], W: [1, 0] }[v.de];
    const x0 = ex + dx * long, y0 = ey + dy * long;
    if (v.vers !== 'S' && v.vers !== 'N') ax = v.vers === 'E' ? 318 : 42; else ay = v.vers === 'N' ? 40 : 262;
    const droit = { S: 'N', N: 'S', E: 'W', W: 'E' }[v.de] === v.vers;
    const c = v.type === 'ambulance' ? '#d3122a' : v.type === 'tram' ? COUL.jaune : COUL[v.couleur] || '#fff';
    const id = `m${uid}${v.id}`; defs.push(defFleche(id, c));
    let ch;
    if (droit) ch = vertical ? `M${x0} ${y0}V${ay}` : `M${x0} ${y0}H${ax}`;
    else { // virage : le point d'angle est l'intersection des deux bandes
      const [cx, cy] = vertical ? [x0, ay] : [ax, y0]; const r = 20;
      const ux = Math.sign(ax - cx), uy = Math.sign(ay - cy);
      ch = vertical ? `M${x0} ${y0}V${cy - dy * r}Q${cx} ${cy} ${cx + ux * r} ${cy}H${ax}` : `M${x0} ${y0}H${cx - dx * r}Q${cx} ${cy} ${cx} ${cy + uy * r}V${ay}`;
    }
    o += `<path d="${ch}" fill="none" stroke="#111" stroke-width="6.500" opacity=".35"/><path d="${ch}" fill="none" stroke="${c}" stroke-width="4" stroke-dasharray="9 5" marker-end="url(#${id})"/>`;
    voitures += pose(v, ex, ey, s.a);
    const nom = v.moi ? 'VOUS' : v.nom || '';
    if (nom) { const [lx, ly] = { S: [v.surPiste ? 252 : 134, v.surPiste ? 284 : 262], N: [208 + 16, 40], E: [310, 104], W: [48, 199] }[v.de]; voitures += etiquette(nom, lx, ly, v.moi); }
  }
  return svg(360, 300, d.alt, `<defs>${sols()}${defs.join('')}</defs>${o}${voitures}`);
}

/* ---------- Rond-point ---------- */
function rondpoint(d) {
  const X = 180, Y = 150, re = 94, ri = 42, rm = 68, m = 27; const defs = [];
  let o = `<rect width="360" height="300" fill="${sol('herbe')}"/>`;
  o += `<path d="M${X} 0V300M0 ${Y}H360" stroke="${sol('route')}" stroke-width="${2 * m}"/><circle cx="${X}" cy="${Y}" r="${re}" fill="${sol('route')}"/>`;
  o += `<path d="M${X} 0V38M${X} 300V262M0 ${Y}H68M360 ${Y}H292" stroke="#fff" stroke-width="2.500" stroke-dasharray="9 6"/>`;
  o += `<circle cx="${X}" cy="${Y}" r="${ri}" fill="${sol('herbe')}" stroke="#eee" stroke-width="4"/>${arbre(X, Y, 1)}`;
  for (const a of [0, 90, 180, 270]) { // triangles de cession, B1 et D5 à chaque accès
    o += `<g transform="translate(${X} ${Y}) rotate(${a})">${[0, 1, 2].map((i) => `<path d="M${2 + i * 8} 93h7l-3.500 9Z" fill="#fff"/>`).join('')}</g>`;
  }
  const pos = { S: [230, 270], N: [130, 30], E: [318, 100], W: [42, 200] }, rot = { S: 0, N: 180, E: 270, W: 90 };
  for (const k of ['S', 'N', 'E', 'W']) { const r = rot[k] * Math.PI / 180; o += placer('B1', pos[k][0], pos[k][1], 30, rot[k]) + placer('D5', pos[k][0] + 34 * Math.cos(r), pos[k][1] + 34 * Math.sin(r), 30, rot[k]); }
  for (const k of d.passages || []) if (k === 'E') for (let i = 0; i < 5; i++) o += `<rect x="286" y="${Y - m + 3 + i * 11}" width="15" height="5.500" fill="#fff"/>`;
  let vv = '';
  for (const v of d.usagers || []) {
    if (v.type === 'pieton') { vv += pieton(293, 168) + `<path d="M293 156V132" stroke="#ff6f61" stroke-width="4" marker-end="url(#m${uid}p)"/>` + etiquette('Piéton', 326, 186); defs.push(defFleche(`m${uid}p`, '#ff6f61')); continue; }
    const c = COUL[v.couleur], id = `m${uid}${v.id}`; defs.push(defFleche(id, c));
    let x, y, a, ch, l;
    if (v.anneau !== undefined) { // angle en degrés, 0 = bas du rond-point, sens antihoraire
      const t = v.anneau * Math.PI / 180; x = X + rm * Math.sin(t); y = Y + rm * Math.cos(t); a = 90 - v.anneau;
      if (v.sort === 'E') ch = `M${X + rm * Math.sin(t + .42)} ${Y + rm * Math.cos(t + .42)}Q252 164 278 164H338`;
      else { const t1 = t + .4, t2 = t + 1.150; ch = `M${X + rm * Math.sin(t1)} ${Y + rm * Math.cos(t1)}A${rm} ${rm} 0 0 0 ${X + rm * Math.sin(t2)} ${Y + rm * Math.cos(t2)}`; }
      l = v.moi || v.nom ? [x + (x < X ? -44 : 0) + (x >= X ? 36 : 0), y + 26] : null;
    } else { [x, y, a] = { S: [194, 272, 0], W: [40, 164, 90] }[v.entree]; ch = v.entree === 'S' ? `M194 247Q196 218 222 208` : `M66 164Q92 164 100 190`; l = v.entree === 'S' ? [140, 284] : [36, 134]; }
    vv += `<path d="${ch}" fill="none" stroke="${c}" stroke-width="4" stroke-dasharray="8 4" marker-end="url(#${id})"/>` + pose(v, x, y, a) + (l ? etiquette(v.moi ? 'VOUS' : v.nom, l[0], l[1], v.moi) : '');
  }
  return svg(360, 300, d.alt, `<defs>${sols()}${defs.join('')}</defs>${o}${vv}`);
}

/* ---------- Bus qui quitte son arrêt ---------- */
function bus(d) {
  const id = `m${uid}`;
  let o = `<rect width="360" height="300" fill="${sol(d.ville ? 'pave' : 'herbe')}"/>`;
  o += d.ville ? maison(10, 10, 76, 80, '#e2a98a') + maison(10, 106, 76, 80, '#b9c4cf') + maison(10, 202, 76, 88, '#c9b08f') + maison(280, 10, 72, 90, '#e6c39a') : [[40, 50], [70, 130], [35, 220], [320, 40], [335, 250]].map(([x, y], i) => arbre(x, y, i)).join('');
  o += `<rect x="112" y="0" width="112" height="300" fill="${sol('route')}"/><path d="M224 20q34 8 34 36v116q0 28-34 36Z" fill="#747d87"/><path d="M168 0V300" stroke="#fff" stroke-width="3" stroke-dasharray="14 10"/><path d="M224 14V214" stroke="#fff" stroke-width="2" stroke-dasharray="5 5"/>`;
  o += `<rect x="262" y="104" width="12" height="44" rx="2" fill="#7db7e0" stroke="#345"/>${T('ARRÊT', 296, 130, 12)}`;
  if (d.panneau) o += placer(d.panneau, 296, 256, 50);
  o += `<defs>${sols()}${defFleche(id, COUL.rouge)}${defFleche(id + 'b', COUL.bleue)}</defs>`;
  o += `<path d="M236 74Q230 40 200 28" fill="none" stroke="${COUL.rouge}" stroke-width="4" stroke-dasharray="8 4" marker-end="url(#${id})"/><path d="M197 214V160" stroke="${COUL.bleue}" stroke-width="4" stroke-dasharray="8 4" marker-end="url(#${id}b)"/>`;
  o += pose({ type: 'bus', couleur: 'rouge', clignotant: 'gauche' }, 241, 118, 0) + pose({ couleur: 'bleue' }, 197, 244, 0) + etiquette('VOUS', 197, 280, true);
  return svg(360, 300, d.alt, o);
}

/* ---------- Vue du conducteur ---------- */
const VX = 180, VY = 104, BAS = 226;
const pt = (x, s) => [VX + (x - VX) * s, VY + (BAS - VY) * s];
const bandeP = (x1, x2, c, s1 = 0.02, s2 = 1.35) => { const a = pt(x1, s1), b = pt(x2, s1), e = pt(x2, s2), f = pt(x1, s2); return `<path d="M${a}L${b}L${e}L${f}Z" fill="${c}"/>`; };
const continu = (x, l = 9, c = BLANC) => bandeP(x - l / 2, x + l / 2, c);
const pointille = (x, l = 9, c = BLANC, pas = 1) => { let o = ''; for (let z = 0.8; z < 16; z += pas) o += bandeP(x - l / 2, x + l / 2, c, 1 / (z + pas * .45), 1 / z); return o; };
function voitureArriere(x, s, c) { // à gauche de la ligne axiale, la voiture vient en face
  const [px, py] = pt(x, s);
  return `<g transform="translate(${px} ${py}) scale(${s})">${im3(x < 51 ? 'face-grise' : 'arriere-' + (COUL[c] ? c : 'rouge'), -95, -116, 190, 130)}</g>`;
}
const lampe = (y, r, c, on) => (on ? `<circle cy="${y}" r="${r * 1.7}" fill="${c}" opacity=".28"/>` : '') + `<circle cy="${y}" r="${r}" fill="${on ? c : '#2b2f33'}" stroke="#000" stroke-width=".8"/><ellipse cx="${-r * .3}" cy="${y - r * .42}" rx="${r * .42}" ry="${r * .24}" fill="#fff" opacity="${on ? .6 : .14}" transform="rotate(-30 ${-r * .3} ${y - r * .42})"/><path d="M${-r - 1.500} ${y - 1}A${r + 1.500} ${r + 1.500} 0 0 1 ${r + 1.500} ${y - 1}" fill="none" stroke="#050607" stroke-width="3"/>`;
function feuTricolore(x, y, allume, k = 1) {
  const on = (n) => allume === n || (n === 'orange' && allume === 'clignotant');
  const halo = allume === 'clignotant' ? '<g stroke="#ffab00" stroke-width="3" class="clignote"><path d="M-22 0h-9M22 0h9M-17-15l-7-6M17-15l7-6M-17 15l-7 6M17 15l7 6"/></g>' : '';
  return `<g transform="translate(${x} ${y}) scale(${k})"><rect x="-17" y="-46" width="34" height="92" rx="8" fill="#15181b" stroke="#fff" stroke-width="2"/><rect x="-14" y="-43" width="28" height="86" rx="6" fill="#22272b"/>${lampe(-28, 11, '#ff2a2a', on('rouge'))}${lampe(0, 11, '#ffab00', on('orange'))}${lampe(28, 11, '#19d25f', on('vert'))}${halo}</g>`;
}
const agent = (x, y, geste, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})">${im3(geste === 'leve' ? 'agent-leve' : 'agent-bras', -90, -131, 180, 215)}</g>`;
// Lignes au milieu de la chaussée : C continue, D discontinue, c traits courts, CD et DC doubles (gauche puis droite).
function ligneP(x, t) {
  const un = (x, k) => k === 'C' ? continu(x, 10) : k === 'O' ? continu(x, 12, '#ff8a00') : k === 'c' ? pointille(x, 10, BLANC, .45) : pointille(x, 10);
  return t.length === 1 ? un(x, t) : un(x - 13, t[0]) + un(x + 13, t[1]);
}
function traversee(d) { // passage pour piétons, passage à niveau, tunnel, signaux au-dessus des bandes
  let o = '';
  if (d.zebra) for (let x = -196; x < 316; x += 62) o += bandeP(x, x + 32, BLANC, .34, .5);
  if (d.pieton) { const [x, y] = pt(d.pieton === 'chaussee' ? 170 : 334, .42); o += `<g transform="translate(${x} ${y}) scale(.72)">${im3('pieton-face', -35, -92, 70, 100)}</g>`; }
  if (d.pn) {
    const y1 = pt(0, .3)[1], y2 = pt(0, .4)[1];
    o += `<rect y="${y1 - 3}" width="360" height="${y2 - y1 + 6}" fill="#8b8378"/><path d="M0 ${y1}H360M0 ${y2}H360" stroke="#333" stroke-width="3"/>`;
    if (d.pn === 'barriere') o += `<path d="M252 146H92" stroke="#fff" stroke-width="8"/><path d="M252 146H92" stroke="#d3122a" stroke-width="8" stroke-dasharray="16 16"/><path d="M252 128v50" stroke="#555" stroke-width="8"/>`;
    if (d.train) o += `<rect x="-10" y="${y1 - 40}" width="210" height="42" rx="6" fill="#2f5fa8" stroke="#222"/><path d="M8 ${y1 - 32}h24v14H8Zm40 0h24v14H48Zm40 0h24v14H88Zm40 0h24v14h-24Z" fill="#dff1fb"/>`;
  }
  if (d.portique) { const n = d.portique.length; o += '<path d="M60 108V30H300V108" fill="none" stroke="#7b858e" stroke-width="7"/>'; d.portique.forEach((f, i) => { o += feuBande(f, 180 + (i - (n - 1) / 2) * 74, 40, .8); }); }
  return o;
}
function conducteur(d) {
  const W = 360, H = 250; const nuit = d.meteo === 'nuit', brume = d.meteo === 'brouillard', pluie = d.meteo === 'pluie', neige = d.meteo === 'neige';
  // Décor en 3D calculé avec la même perspective que pt() : les lignes et les usagers se posent dessus.
  const decor = neige ? 'campagne-neige' : nuit ? 'campagne-nuit' : brume ? 'campagne-brouillard' : d.route === 'autoroute' || d.decor === 'autoroute' ? (pluie ? 'autoroute-pluie' : 'autoroute')
    : pluie ? 'campagne-pluie' : d.tunnel ? 'campagne-tunnel' : { '2x2-terreplein': 'campagne-terreplein', '2x2-lignes': 'campagne-lignes', 'voie-centrale': 'campagne-voiecentrale' }[d.route] || (d.decor === 'ville' ? 'ville' : 'campagne') + (d.carrefour ? '-carrefour' : '');
  let o = im3(decor, 0, 0, W, H);
  switch (d.route) {
    case '2x2-terreplein': case 'autoroute': o += pointille(-530) + continu(-176) + pointille(62) + continu(296); break;
    case '2x2-lignes': o += pointille(-405) + continu(-186, 10) + continu(-164, 10) + pointille(65); break;
    case 'voie-centrale': o += pointille(38, 7, BLANC, .8) + pointille(56, 7, BLANC, .8) + pointille(304, 7, BLANC, .8) + pointille(322, 7, BLANC, .8); break;
    default: o += d.ligne ? ligneP(51, d.ligne) : pointille(51);
  }
  if (d.carrefour) { // chaussée transversale devant soi : les lignes s'arrêtent au croisement
    o += `<clipPath id="x${uid}"><rect y="${pt(0, .3)[1]}" width="${W}" height="${pt(0, .44)[1] - pt(0, .3)[1]}"/></clipPath><g clip-path="url(#x${uid})">${im3(decor, 0, 0, W, H)}</g>`;
    if (d.stop) o += bandeP(56, 312, BLANC, .5, .54);
  }
  o += traversee(d);
  for (const v of d.devant || []) o += voitureArriere(v.x ?? 180, v.s, v.couleur);
  if (d.velo) { const [x, y] = pt(270, .5); o += `<g transform="translate(${x} ${y}) scale(.72)">${im3('velo-arriere', -35, -104, 70, 112)}</g>`; }
  if (brume) o += `<rect width="${W}" height="${H}" fill="#dfe4e7" opacity=".18"/>`;
  const h = (i, k) => Math.abs(Math.sin(i * k) * 43758.5453) % 1; // répartition irrégulière mais toujours identique
  if (pluie) { let g = ''; for (let i = 0; i < 90; i++) { const l = 6 + h(i, 3.7) * 12; g += `M${(h(i, 12.9) * 370).toFixed(1)} ${(h(i, 78.2) * 205).toFixed(1)}l${(-l * .28).toFixed(1)} ${l.toFixed(1)}`; } o += `<path d="${g}" stroke="#eaf4fb" stroke-width="1" opacity=".6"/>`; }
  if (neige) for (let i = 0; i < 90; i++) o += `<circle cx="${(h(i, 12.9) * 360).toFixed(1)}" cy="${(h(i, 78.2) * 205).toFixed(1)}" r="${(.8 + h(i, 5.1) * 1.700).toFixed(1)}" fill="#fff" opacity=".9"/>`;
  // Panneaux empilés sur un poteau à droite
  if (d.panneaux || d.feu || d.feuPn) {
    const tailles = (d.panneaux || []).map((p) => panneau(...String(p).split(':'))); const n = tailles.length + (d.feu || d.feuPn ? 1 : 0);
    const haut = n > 1 ? 58 : 82, px = 304; let y = n > 1 ? 12 : 26;
    o += `<path d="M${px} ${y + 10}V204" stroke="#8a939b" stroke-width="6"/>`;
    if (d.feu) { o += feuTricolore(px, y + 42, d.feu, .92); y += 88; }
    if (d.feuPn) { o += feuPn(px, y + 34, d.feuPn, .8); y += 72; }
    (d.panneaux || []).forEach((p, i) => { const h = Math.min(haut, 104 * tailles[i].h / tailles[i].w); o += placer(p, px, y + h / 2, h); y += h + 4; });
  }
  if (d.agent) o += agent(170, 138, d.agent, 1);
  // Tableau de bord
  o += im3('tableau', 0, 0, W, H);
  return svg(W, H, d.alt, o);
}

/* ---------- Grands panneaux et schéma des distances ---------- */
// Photo réelle d'un panneau, si nous en avons une pour ce code exact.
const COMBI = { 'C1+MV': 'p-C1MV', 'A23+F4a:30': 'p-A23F4a', 'E9a+ADDH': 'p-E9aH' }, SANS_RAPPEL = /^(F1a|F3a|D1|F13|A3|A5)\b/; // le texte ou la flèche de la photo diffère du dessin
const photoDe = (c) => { const n = 'p-' + (/^F[13]a:/.test(c) ? c.slice(0, 3) : c === 'F4a:30' ? 'F4a' : c.replace(':', '-')); return PHOTOS[n] ? n : null; };
export const aPhoto = (c) => !!photoDe(c);
const cadre = (nom, x, y, w, h, i, r = 0) => `<clipPath id="c${uid}${i}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/></clipPath><image href="img/photos/${nom}.webp" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice" clip-path="url(#c${uid}${i})"/>`;
const pastille = (t, x, y) => { const l = t.length * 9.4 + 18; return `<rect x="${x}" y="${y}" width="${l}" height="28" rx="14" fill="#fff" stroke="#111" stroke-width="1.500"/>${T(t, x + l / 2, y + 20, 16)}`; };
function mosaique(noms, d) {
  const n = noms.length, col = n === 3 ? 3 : n > 1 ? 2 : 1, w = 360 / col, lig = Math.ceil(n / col), h = n === 3 ? 150 : n > 3 ? 130 : n > 1 ? 180 : 240;
  const o = noms.map((k, i) => { const x = (i % col) * w, y = Math.floor(i / col) * h; return cadre(k, x + (x ? 2 : 0), y + (y ? 2 : 0), w - (x ? 2 : 0), h - (y ? 2 : 0), i) + (d.lettres || n > 1 ? pastille('ABCD'[i], x + 8, y + 8) : ''); }).join('');
  return svg(360, h * lig, d.alt, '<rect width="360" height="' + h * lig + '" class="fond-panneau"/>' + o);
}
function photo(d) {
  if (d.noms.length > 1) return mosaique(d.noms, d);
  const [k] = d.noms, haut = /^siege|^extincteur/.test(k); // photos en hauteur : montrées en entier
  return svg(360, 240, d.alt, `<rect width="360" height="240" class="fond-panneau"/>${haut ? `<image href="img/photos/${k}.webp" width="360" height="240"/>` : cadre(k, 0, 0, 360, 240, 0)}${d.texte ? pastille(d.texte, 10, 202) : ''}`);
}
function grandPanneau(d) {
  if (!d.dessin) {
    if (d.vertical) { const k = COMBI[d.codes.join('+')]; if (k) return svg(360, 300, d.alt, `<rect width="360" height="300" class="fond-panneau"/><image href="img/photos/${k}.webp" width="360" height="300"/>`); }
    else {
      const k = d.codes.map(photoDe);
      if (k.every(Boolean) && k.length === 1) { // la photo, avec le dessin officiel en rappel
        const c = d.codes[0]; if (SANS_RAPPEL.test(c)) return svg(360, 240, d.alt, cadre(k[0], 0, 0, 360, 240, 0));
        const p = panneau(...String(c).split(':')), e = Math.min(66 / p.h, 78 / p.w), w = p.w * e, h = p.h * e;
        return svg(360, 240, d.alt, `${cadre(k[0], 0, 0, 360, 240, 0)}<rect x="8" y="${232 - h - 12}" width="${w + 12}" height="${h + 12}" rx="8" fill="#fff" stroke="#0003"/>${placer(c, 14 + w / 2, 226 - h / 2, h)}`);
      }
      if (k.every(Boolean) && k.length <= 4 && (d.lettres || !d.codes.some((c) => /^D1$/.test(c)))) return mosaique(k, d);
    }
  }
  // Pas de photo : le dessin officiel, posé sur un poteau devant un décor flou.
  const H = 200, W = 360, n = d.codes.length; const ville = /^(E|F1|F4|F12|F103|F111|Z)/.test(d.codes[0]);
  const poteau = (x, y) => `<path d="M${x} ${y}V${H}" stroke="#6f7880" stroke-width="8"/><path d="M${x - 1.500} ${y}V${H}" stroke="#c3cad0" stroke-width="3"/>`;
  let o = im3(ville ? 'fond-ville' : 'fond-campagne', 0, 0, W, H, 'preserveAspectRatio="xMidYMid slice"'), signes = '';
  if (d.vertical) { // panneaux superposés sur le même poteau
    o += poteau(180, 20);
    let y = 9; for (const c of d.codes) { const p = panneau(...String(c).split(':')); const h = c.startsWith('ADD') ? 150 * p.h / p.w * .85 : n > 1 ? Math.min(d.codes.some((k) => k.startsWith('ADD')) ? 108 : 84, 150 * p.h / p.w) : 140; signes += placer(c, 180, y + h / 2, h); y += h + 5; }
  } else d.codes.forEach((c, i) => {
    const x = W * (i + .5) / n; const p = panneau(...String(c).split(':')); const hh = Math.min(150, (W / n - 24) * p.h / p.w * (n > 1 ? 1 : .7));
    o += poteau(x, H / 2 - 20); signes += placer(c, x, H / 2 - (d.lettres ? 6 : 8), d.lettres ? hh * .85 : hh); if (d.lettres) signes += pastille('ABCD'[i], x - W / n / 2 + 6, 6);
  });
  return svg(W, H, d.alt, `${o}<g class="ob">${signes}</g>`);
}
function distance(d) {
  const L = d.lettres; const noms = L ? ['A', 'B'] : ['Réaction', 'Freinage'].map((n, i) => d.val ? `${n} ${d.val[i]}` : n);
  let o = `<defs>${sols()}</defs><rect width="360" height="190" fill="${sol('herbe')}"/><rect width="360" height="76" fill="#cfe8f7"/><rect y="92" width="360" height="40" fill="${sol('route')}"/><path d="M0 112H360" stroke="#fff" stroke-width="2.500" stroke-dasharray="14 10"/>`;
  const auto = (x, c, frein) => `<g transform="translate(${x} 104)">${im3(frein ? 'cote-bleue-stop' : 'cote-bleue', -29.700, -14, 59.300, 24.800)}</g>`;
  o += auto(36, COUL.bleue) + `<g opacity=".55">${auto(140, COUL.bleue, true)}</g>` + `<g opacity=".8">${auto(306, COUL.bleue, true)}</g>`;
  o += `<path d="M36 70V150M140 70V150M306 70V150" stroke="#111" stroke-width="1.500" stroke-dasharray="4 3"/>`;
  o += T('Danger vu', 40, 62, 12) + T('Pied sur le frein', 142, 62, 12) + T('Arrêt', 306, 62, 12);
  o += `<rect x="37" y="146" width="102" height="28" fill="#ffd400" stroke="#111"/><rect x="141" y="146" width="164" height="28" fill="#d3122a" stroke="#111"/>` + T(noms[0], 88, 165, d.val ? 12 : 15) + T(noms[1], 223, 165, 15, '#fff');
  return svg(360, 190, d.alt, o);
}

/* ---------- Tronçon de route vu du dessus : bandes, lignes, bords, usagers, distances ---------- */
const BORDS = { trottoir: [34, '#d9d2c5'], accotement: [30, '#c2a878'], urgence: [36, '#6b747d'], piste: [24, '#a8483d'], bus: [40, '#535b64'], park: [28, '#6b747d'], terreplein: [22, '#7fae66'], haie: [26, '#4c8a3c'] };
function route(d) {
  const voies = d.voies || ['b', 'h'], n = voies.length, L = d.large || Math.min(50, 200 / n), H = 300;
  const larg = (l) => (l || []).reduce((t, b) => t + (BORDS[b]?.[0] || 0), 0);
  const x0 = 180 - (n * L + larg(d.droite) - larg(d.gauche)) / 2, X = (v) => x0 + (v + .5) * L, bx = (v) => x0 + v * L;
  const defs = []; let o = `<rect width="360" height="${H}" fill="${sol(d.ville ? 'pave' : 'herbe')}"/>`;
  if (d.ville) o += maison(4, 8, 44, 84, '#e2a98a') + maison(4, 106, 44, 84, '#b9c4cf') + maison(4, 204, 44, 88, '#c9b08f') + maison(316, 8, 40, 84, '#e6c39a') + maison(316, 106, 40, 84, '#c98f70') + maison(316, 204, 40, 88, '#b9c4cf');
  else o += [[24, 40], [30, 150], [22, 255], [338, 60], [334, 170], [340, 270]].map(([x, y], i) => arbre(x, y, i)).join('');
  const bande = (x, k, t = 'D') => { const c = t === 'O' ? '#ff8a00' : '#fff'; const da = { C: '', O: '', D: 'stroke-dasharray="16 14"', c: 'stroke-dasharray="9 4"' }[t]; return `<path d="M${x} 0V${H}" stroke="${c}" stroke-width="${k}" ${da}/>`; };
  o += `<rect x="${x0}" width="${n * L}" height="${H}" fill="${sol('route')}"/>`;
  for (const [cote, e] of [['gauche', -1], ['droite', 1]]) {
    let x = e < 0 ? x0 : x0 + n * L;
    for (const b of d[cote] || []) {
      if (b === 'bord') { o += `<path d="M${x - 3 * e} 0V${H}" stroke="#fff" stroke-width="3.500"/>`; continue; }
      if (b === 'jaune') { o += `<path d="M${x - 1 * e} 0V${H}" stroke="#ffc700" stroke-width="5" stroke-dasharray="16 12"/>`; continue; }
      const [w, c] = BORDS[b]; const g = e < 0 ? x - w : x;
      o += `<rect x="${g}" width="${w}" height="${H}" fill="${c}"/>`;
      if (b === 'trottoir') o += `<path d="M${x} 0V${H}" stroke="#8d8577" stroke-width="4"/>`;
      if (b === 'piste') o += `<path d="M${g + 1.5} 0V${H}M${g + w - 1.5} 0V${H}" stroke="#fff" stroke-width="2.500" stroke-dasharray="8 6"/>`;
      if (b === 'urgence' || b === 'park') o += `<path d="M${x} 0V${H}" stroke="#fff" stroke-width="4"/>`;
      if (b === 'bus') o += `<path d="M${x} 0V${H}" stroke="#fff" stroke-width="5" stroke-dasharray="14 9"/>${T('BUS', g + w / 2, 60, 15, '#fff')}${T('BUS', g + w / 2, 230, 15, '#fff')}`;
      if (b === 'terreplein' && d.glissiere !== false) o += `<path d="M${g + w / 2} 0V${H}" stroke="#d6dade" stroke-width="4"/>`;
      x += e * w;
    }
  }
  const def = voies.slice(1).map(() => 'D');
  (d.lignes || def).forEach((t, i) => { if (!t) return; const x = bx(i + 1); o += t.length === 1 ? bande(x, 3.5, t) : bande(x - 4, 3.5, t[0]) + bande(x + 4, 3.5, t[1]); });
  if (d.carrefour !== undefined) {
    const y = d.carrefour, c = d.cotes || 'GD'; o += `<rect x="${c.includes('G') ? 0 : x0}" y="${y - 32}" width="${(c.includes('D') ? 360 : x0 + n * L) - (c.includes('G') ? 0 : x0)}" height="64" fill="${sol('route')}"/>`;
    const q = (a, b) => `<path d="M${a} ${y}H${b}" stroke="#fff" stroke-width="2.500" stroke-dasharray="12 9"/>`;
    if (c.includes('G')) o += q(0, x0 - 6); if (c.includes('D')) o += q(x0 + n * L + 6, 360);
  }
  for (const v of d.railsV || []) o += `<path d="M${X(v) - 8} 0V${H}M${X(v) + 8} 0V${H}" stroke="#1d2227" stroke-width="3"/>`;
  if (d.rails !== undefined) o += `<rect x="0" y="${d.rails - 13}" width="360" height="26" fill="#8b8378"/><path d="M0 ${d.rails - 8}H360M0 ${d.rails + 8}H360" stroke="#333" stroke-width="3"/>`;
  for (const y of d.zebras || []) for (let x = x0 + 5; x < x0 + n * L - 4; x += 13) o += `<rect x="${x}" y="${y - 13}" width="7" height="26" fill="#fff"/>`;
  for (const y of d.cyclistes || []) for (let x = x0 + 5; x < x0 + n * L - 4; x += 13) o += `<rect x="${x}" y="${y - 12}" width="7" height="7" fill="#fff"/><rect x="${x}" y="${y + 5}" width="7" height="7" fill="#fff"/>`;
  if (d.arret) o += `<rect x="${bx(d.arret[0]) + 3}" y="${d.arret[1]}" width="${L * (d.arret[2] || 1) - 6}" height="6" fill="#fff"/>`;
  if (d.triangles) for (let i = 0; i < 4; i++) o += `<path d="M${bx(d.triangles[0]) + 4 + i * (L - 6) / 4} ${d.triangles[1]}h${L / 5}l${-L / 10} 11Z" fill="#fff"/>`;
  if (d.zoneVelo) { const [v, y] = d.zoneVelo; o += `<rect x="${bx(v) + 3}" y="${y}" width="${L - 6}" height="46" fill="none" stroke="#fff" stroke-width="4"/><g transform="translate(${X(v)} ${y + 24})" fill="none" stroke="#fff" stroke-width="2.500"><circle cx="-9" cy="4" r="6.500"/><circle cx="9" cy="4" r="6.500"/><path d="M-9 4-4-6H6L9 4M-4-6 0 4H-9"/></g>`; }
  if (d.dents) { const [v, y] = d.dents; for (let i = 0; i < 3; i++) o += `<path d="M${bx(v) + 5 + i * (L - 6) / 3} ${y + 16}h${L / 4}l${-L / 8}-16Z" fill="#fff"/>`; o += `<rect x="${x0}" y="${y - 44}" width="${n * L}" height="36" fill="#7d6f60" stroke="#fff"/>`; }
  if (d.damier) { const [v, y1, y2] = d.damier; for (let y = y1, i = 0; y < y2; y += 9, i++) for (let j = 0; j * 9 < L - 4; j++) if ((i + j) % 2) o += `<rect x="${bx(v) + 2 + j * 9}" y="${y}" width="9" height="9" fill="#fff"/>`; }
  if (d.hachures) { const [v, y1, y2] = d.hachures, a = bx(v), b = bx(v + 1), id = `h${uid}`; defs.push(`<clipPath id="${id}"><path d="M${a} ${y1}H${b}V${y2}H${a}Z"/></clipPath>`); let g = ''; for (let y = y1 - L; y < y2 + L; y += 18) g += `M${a} ${y + L}L${b} ${y}`; o += `<path d="M${a} ${y1}H${b}V${y2}H${a}Z" fill="none" stroke="#fff" stroke-width="3.500"/><path clip-path="url(#${id})" d="${g}" stroke="#fff" stroke-width="6"/>`; }
  for (const f of d.fleches || []) { const P = { haut: ['M0 22V-16'], droite: ['M0 22V0Q0-8 14-8'], gauche: ['M0 22V0Q0-8-14-8'], 'haut-droite': ['M0 22V-16', 'M0 12Q0 2 14 2'], 'haut-gauche': ['M0 22V-16', 'M0 12Q0 2-14 2'], rabatD: ['M-8 22Q-6 0 12-14'], rabatG: ['M8 22Q6 0-12-14'] }[f.dir]; o += `<g transform="translate(${X(f.v)} ${f.y})" fill="none">${P.map((p) => `<path d="${p}" stroke="#fff" stroke-width="5" marker-end="url(#w${uid})"/>`).join('')}</g>`; }
  if (d.fleches) defs.push(`<marker id="w${uid}" viewBox="0 0 10 10" refX="3" refY="5" markerWidth="3.200" markerHeight="3.200" orient="auto"><path d="M0 0 10 5 0 10Z" fill="#fff"/></marker>`);
  for (const t of d.travaux || []) { const x = X(t.v), y = t.y; o += `<rect x="${x - L / 2 + 3}" y="${y - 9}" width="${L - 6}" height="18" fill="#fff" stroke="#222"/>`; for (let i = 0; i < 4; i++) o += `<path d="M${x - L / 2 + 6 + i * (L - 6) / 4} ${y + 9}l8-18h${L / 9}l-8 18Z" fill="#d3122a"/>`; for (let yy = y - 34; yy > (t.haut ?? 0); yy -= 30) o += `<circle cx="${x}" cy="${yy}" r="7" fill="#ff7a00" stroke="#fff" stroke-width="3"/>`; }
  if (d.triangle) { const x = X(d.triangle[0]), y = d.triangle[1]; o += `<path d="M${x} ${y - 12}l12 21h-24Z" fill="#fff" stroke="#d3122a" stroke-width="5" stroke-linejoin="round"/>`; }
  for (const g of d.garages || []) o += `<rect x="${g.x}" y="${g.y - 26}" width="${g.w || 44}" height="52" fill="#c9cdd1" stroke="#555"/>${T('GARAGE', g.x + (g.w || 44) / 2, g.y + 4, 9)}`;
  for (const p of d.panneaux || []) o += placer(p.code, p.x, p.y, p.h || 40, p.r || 0);
  let vv = '';
  for (const v of d.usagers || []) {
    const x = X(v.v), y = v.y, bas = v.sens ? v.sens === 'b' : voies[Math.round(v.v)] === 'b'; const a = v.rot ?? (bas ? 180 : 0);
    if (v.trajet) {
      const c = COUL[v.couleur] || '#fff', id = `m${uid}${v.id || v.v + '' + v.y}`.replace(/[^\w]/g, ''); defs.push(defFleche(id, c)); let [px, py] = [x, y + (a === 180 ? 26 : a === 0 ? -26 : 0) * (v.recule ? -1 : 1)]; let ch = `M${px} ${py}`;
      for (const [tv, ty] of v.trajet) { const tx = X(tv); if (v.recule || a % 180) ch += `Q${tx} ${py} ${tx} ${ty}`; else { const my = (py + ty) / 2; ch += `C${px} ${my} ${tx} ${my} ${tx} ${ty}`; } px = tx; py = ty; }
      o += `<path d="${ch}" fill="none" stroke="#111" stroke-width="6.500" opacity=".3"/><path d="${ch}" fill="none" stroke="${c}" stroke-width="4" stroke-dasharray="9 5" marker-end="url(#${id})"/>`;
    }
    vv += v.type === 'pieton' ? pieton(x, y) : pose(v, x, y, a);
    const nom = v.moi ? 'VOUS' : v.nom; const h = { camion: 50, bus: 50, tram: 56, velo: 28, pieton: 20, trottinette: 26 }[v.type] || 32;
    if (nom) vv += etiquette(nom, x + (v.dx || 0), y + (v.dy ?? h), v.moi);
  }
  for (const c of d.mesures || []) {
    const l = c.t.length * 7.5 + 10, tr = 'stroke="#111" stroke-width="2.500"';
    if (c.y2 !== undefined) { const x = X(c.v); vv += `<path d="M${x} ${c.y1}V${c.y2}M${x - 7} ${c.y1}h14M${x - 7} ${c.y2}h14" ${tr}/><rect x="${x - l / 2}" y="${(c.y1 + c.y2) / 2 - 10}" width="${l}" height="20" rx="4" fill="#fff" stroke="#111"/>${T(c.t, x, (c.y1 + c.y2) / 2 + 5, 13)}`; }
    else { const a = X(c.v1), b = X(c.v2), my = c.y + (c.dy ?? -16); vv += `<path d="M${a} ${c.y}H${b}M${a} ${c.y - 7}v14M${b} ${c.y - 7}v14" ${tr}/><rect x="${(a + b) / 2 - l / 2}" y="${my - 10}" width="${l}" height="20" rx="4" fill="#fff" stroke="#111"/>${T(c.t, (a + b) / 2, my + 5, 13)}`; }
  }
  return svg(360, H, d.alt, `<defs>${sols()}${defs.join('')}</defs>${o}${vv}`);
}

/* ---------- Feux de signalisation en gros plan ---------- */
function feuBande(f, x, y, k = 1) {
  const s = { croix: '<path d="M-15-15 15 15M15-15-15 15" stroke="#ff2a2a" stroke-width="7"/>', verte: '<path d="M0-17V12M-12 2 0 16 12 2" stroke="#19d25f" stroke-width="7" fill="none"/>', oblique: '<path d="M-12-12 12 12M14-4V14H-4" stroke="#ffab00" stroke-width="7" fill="none"/>' }[f];
  return `<g transform="translate(${x} ${y}) scale(${k})"><rect x="-26" y="-26" width="52" height="52" rx="5" fill="#111" stroke="#fff" stroke-width="2"/>${s}</g>`;
}
function feuPn(x, y, etat, k = 1) {
  const r = etat === 'rouge';
  return `<g transform="translate(${x} ${y}) scale(${k})"><path d="M0-38 44 34H-44Z" fill="#111" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><circle cx="-17" cy="18" r="11" fill="${r ? '#ff2a2a' : '#333'}"/><circle cx="17" cy="18" r="11" fill="${r ? '#7a1414' : '#333'}"/><circle cy="-10" r="9" fill="${r ? '#333' : '#f4f7ff'}"/>${r ? '<path d="M-34 4-26 9M-37 18h-7" stroke="#ff2a2a" stroke-width="3" class="clignote"/>' : '<path d="M-15-18l-6-4M15-18l6-4" stroke="#fff" stroke-width="3" class="clignote"/>'}</g>`;
}
function feux(d) {
  const n = d.feux.length + (d.panneau ? 1 : 0), W = 360; let o = im3('fond-ville', 0, 0, 360, 190, 'preserveAspectRatio="xMidYMid slice"');
  const FL = { droite: 0, gauche: 180, haut: 270 };
  const fl = (dir, c, y) => `<g transform="translate(0 ${y}) rotate(${FL[dir]})"><path d="M-8 0H5M-1-7 6 0-1 7" fill="none" stroke="${c}" stroke-width="4"/></g>`;
  const bonhomme = (vert) => `<g fill="none" stroke="${vert ? '#19d25f' : '#ff2a2a'}" stroke-width="5" stroke-linecap="round"><path d="${vert ? 'M0-8V6L-8 18M0 6 8 18M-9 2 0-6 9 2' : 'M0-8V6M-4 6V18M4 6V18M-7-6V6M7-6V6'}"/></g><circle cy="-15" r="5" fill="${vert ? '#19d25f' : '#ff2a2a'}"/>`;
  const bici = (c) => `<g fill="none" stroke="${c}" stroke-width="3"><circle cx="-9" cy="4" r="7"/><circle cx="9" cy="4" r="7"/><path d="M-9 4-4-7H6L9 4M-4-7 0 4H-9M6-7V-11H10"/></g>`;
  for (let i = 0; i < n; i++) o += `<path d="M${W * (i + .5) / n} 95V190" stroke="#5d666e" stroke-width="8"/>`;
  if (d.panneau) o += placer(d.panneau, W * (n - .5) / n, 95, 120);
  d.feux.forEach((f, i) => {
    const x = W * (i + .5) / n, [t, a, b] = f.split(':'); const k = n > 3 ? .95 : 1.35;
    if (['rouge', 'orange', 'vert', 'clignotant'].includes(t)) {
      o += feuTricolore(x - (a ? 24 : 0), 95, t, k);
      if (a) o += `<g transform="translate(${x + 20} ${95 + 28 * k}) scale(${k})"><rect x="-15" y="-15" width="30" height="30" rx="5" fill="#111" stroke="#fff" stroke-width="2"/>${fl(a, '#19d25f', 0)}</g>`;
    } else if (t === 'fleche') { // feu en forme de flèche : fleche:direction:couleur
      const y = { rouge: -28, orange: 0, vert: 28 }[b], c = { rouge: '#ff2a2a', orange: '#ffab00', vert: '#19d25f' }[b];
      o += `<g transform="translate(${x} 95) scale(${k})"><rect x="-15" y="-44" width="30" height="88" rx="6" fill="#111" stroke="#fff" stroke-width="2"/>${[-28, 0, 28].map((q) => `<circle cy="${q}" r="11" fill="#2a2a2a"/>`).join('')}${fl(a, c, y)}</g>`;
    } else if (t === 'pieton' || t === 'velo') o += `<g transform="translate(${x} 95) scale(${k})"><rect x="-22" y="-52" width="44" height="104" rx="6" fill="#111" stroke="#fff" stroke-width="2"/><g transform="translate(0 ${a === 'rouge' ? -24 : 26})">${t === 'pieton' ? bonhomme(a === 'vert') : bici(a === 'vert' ? '#19d25f' : '#ff2a2a')}</g></g>`;
    else if (t === 'pn') o += feuPn(x, 95, a, 1.700);
    else o += feuBande(t, x, 95, n > 2 ? 1.500 : 2);
    if (d.lettres) o += pastille('ABC'[i], x - W / n / 2 + 6, 6);
  });
  return svg(W, 190, d.alt, o);
}

/* ---------- Objets et témoins ---------- */
const TEMOINS = { // symboles du tableau de bord
  croisement: ['#19c25a', '<path d="M4-14q22 0 22 14T4 14Z" fill="currentColor"/><path d="M-4-12-24-6M-4-4-26 2M-4 5-24 11M-4 13-18 18" stroke="currentColor" stroke-width="4"/>'],
  route: ['#2f7bff', '<path d="M4-14q22 0 22 14T4 14Z" fill="currentColor"/><path d="M-4-11h-22M-4-4h-22M-4 4h-22M-4 11h-22" stroke="currentColor" stroke-width="4"/>'],
  'brouillard-av': ['#19c25a', '<path d="M4-14q22 0 22 14T4 14Z" fill="currentColor"/><path d="M-4-12-24-7M-4-3-26 2M-4 7-24 12" stroke="currentColor" stroke-width="4"/><path d="M-15-18q6 6 0 12t0 12 0 12" fill="none" stroke="currentColor" stroke-width="3.500"/>'],
  'brouillard-ar': ['#ffab00', '<path d="M-4-14q-22 0-22 14t22 14Z" fill="currentColor"/><path d="M4-11h22M4 0h22M4 11h22" stroke="currentColor" stroke-width="4"/><path d="M15-18q6 6 0 12t0 12 0 12" fill="none" stroke="currentColor" stroke-width="3.500"/>'],
  position: ['#19c25a', '<path d="M-4-10q-12 0-12 10T-4 10ZM4-10q12 0 12 10T4 10Z" fill="currentColor"/><path d="M-20-9-27-13M-20 0h-8M-20 9l-7 4M20-9l7-4M20 0h8M20 9l7 4" stroke="currentColor" stroke-width="3.500"/>'],
  detresse: ['#ff2a2a', '<path d="M0-20 24 18H-24ZM0-6 12 12H-12Z" fill="none" stroke="currentColor" stroke-width="4"/>'],
  huile: ['#ff2a2a', '<path d="M-14-4H8L22-14l3 5L9 13H-14ZM-14 0l-9-7M-6-4v-6M-11-10H0" fill="none" stroke="currentColor" stroke-width="4"/><circle cx="25" cy="7" r="3" fill="currentColor"/>'],
  batterie: ['#ff2a2a', '<path d="M-22-10H22V15H-22ZM-15-10v-6h8v6M7-10v-6h8v6M-15 2h9M6 2h9M10.500-2.500v9" fill="none" stroke="currentColor" stroke-width="3.500"/>'],
  frein: ['#ff2a2a', '<circle r="14" fill="none" stroke="currentColor" stroke-width="4"/><path d="M0-8V3" stroke="currentColor" stroke-width="4.500"/><circle cy="8" r="2.800" fill="currentColor"/><path d="M-19-14q-9 14 0 28M19-14q9 14 0 28" fill="none" stroke="currentColor" stroke-width="4"/>'],
  temperature: ['#ff2a2a', '<path d="M0-20V6M0-14h8M0-6h8" stroke="currentColor" stroke-width="4"/><circle cy="8" r="6" fill="currentColor"/><path d="M-24 14q6-5 12 0M12 14q6-5 12 0M-24 21q8-5 16 0t16 0 16 0" fill="none" stroke="currentColor" stroke-width="3"/>'],
  moteur: ['#ffab00', '<path d="M-14-8h6v-6H6v6h8l5 5h5v14h-5l-5 5H-8l-6-6h-5V-1h5ZM-19-6V12" fill="none" stroke="currentColor" stroke-width="3.500"/>'],
  pneus: ['#ffab00', '<path d="M-13-16q-10 14 0 28H13q10-14 0-28M-9 16v5M0 16v5M9 16v5" fill="none" stroke="currentColor" stroke-width="4"/><path d="M0-12V2" stroke="currentColor" stroke-width="4.500"/><circle cy="7" r="2.800" fill="currentColor"/>'],
  ceinture: ['#ff2a2a', '<circle cx="0" cy="-15" r="6" fill="currentColor"/><path d="M-10 18V0q0-6 10-6t10 6V18Z" fill="none" stroke="currentColor" stroke-width="3.500"/><path d="M-9-3 10 17" stroke="currentColor" stroke-width="4"/>'],
};
const EN_PHOTO = { extincteur: 'extincteur', trousse: 'trousse', verre: 'biere', gsm: 'gsm2', medicament: 'medicaments', ceinture: 'ceinture', pneu: 'pneu' };
function objet(t, v, i) {
  if (EN_PHOTO[t]) { const w = v && t === 'pneu' ? v.length * 8 + 14 : 0; return cadre(EN_PHOTO[t], -66, -66, 132, 132, 'o' + i, 14) + (w ? `<rect x="${-w / 2}" y="40" width="${w}" height="24" rx="12" fill="#fff" stroke="#111"/>${T(v, 0, 57, 14)}` : ''); }
  if (t === 'triangle') return im3('triangle', -65, -66, 130, 125);
  if (t === 'gilet') return im3('gilet', -61, -72, 122, 141);
  if (t === 'temoin') { const [c, s] = TEMOINS[v]; return `<rect x="-48" y="-48" width="96" height="96" rx="14" fill="#15191e"/><g transform="scale(1.500)" style="color:${c}" stroke-linejoin="round" stroke-linecap="round">${s}</g>`; }
  switch (t) {
    case 'disque': { // l'heure d'arrivée est donnée en heures décimales
      const h = +v; const chiffres = []; for (let i = -4; i <= 4; i++) { const hh = Math.floor(h * 2) / 2 + i / 2, r = i * 17 * Math.PI / 180, px = 46 * Math.sin(r), py = 34 - 66 * Math.cos(r); const ent = Number.isInteger(hh); chiffres.push(ent ? T(String(hh), px, py + 4, 13) : `<path d="M${px} ${py - 4}v8" stroke="#111" stroke-width="2"/>`); }
      return `<rect x="-62" y="-84" width="124" height="168" rx="8" fill="#0a5ea8" stroke="#fff" stroke-width="3"/>${T('P', 0, -48, 34, '#fff')}<path d="M-54 18V-10Q-40-42 0-42T54-10V18Z" fill="#fff"/><clipPath id="d${uid}"><path d="M-54 18V-10Q-40-42 0-42T54-10V18Z"/></clipPath><g clip-path="url(#d${uid})" transform="translate(0 6)">${chiffres.join('')}</g><path d="M0 16V-16M-7-8 0-19 7-8" stroke="#d3122a" stroke-width="4" fill="none"/>${T("HEURE D'ARRIVÉE", 0, 42, 12, '#fff')}`;
    }
    case 'compteur': return `<circle r="66" fill="#17222d" stroke="#8d99a5" stroke-width="4"/>${Array.from({ length: 13 }, (_, i) => `<path d="M0-60V-50" stroke="#fff" stroke-width="3" transform="rotate(${-120 + i * 20})"/>`).join('')}<path d="M0-26V-48" stroke="#ff9d00" stroke-width="5" transform="rotate(${-120 + Math.min(+v, 140) * 240 / 140})"/>${T(v, 0, 14, 40, '#fff')}${T('km/h', 0, 34, 13, '#fff')}`;
    case 'valise': return `<path d="M-16-34v-12h32v12" fill="none" stroke="#5a4632" stroke-width="7"/><rect x="-50" y="-34" width="100" height="76" rx="9" fill="#b9803f" stroke="#5a4632" stroke-width="3"/><path d="M-30-34V42M30-34V42" stroke="#5a4632" stroke-width="5"/>${T(v, 0, 14, 24)}`;
    case 'siege': { // siège enfant : dos à la route ou face à la route
      const dos = v === 'dos'; return `<path d="M-60 52H60" stroke="#444" stroke-width="6"/><g transform="scale(${dos ? -1 : 1} 1)"><path d="M-34 46Q-46-40-26-52L-10-46Q-20 0-8 20L36 22V46Z" fill="#3b4a5c" stroke="#1d2630" stroke-width="3"/><circle cx="6" cy="-24" r="14" fill="#e7b48f" stroke="#222"/><path d="M0-8Q-8 10 4 18L38 14" stroke="#ff8a00" stroke-width="13" fill="none" stroke-linecap="round"/></g><path d="M-26-74H26M14-82 28-74 14-66" stroke="#d3122a" stroke-width="5" fill="none"/>${T('ROUTE', 0, -84, 12)}`; }
    case 'papier': return `<rect x="-48" y="-34" width="96" height="66" rx="7" fill="#fff" stroke="#456" stroke-width="3"/><rect x="-48" y="-34" width="96" height="16" rx="6" fill="#0a5ea8"/><rect x="-40" y="-12" width="24" height="30" fill="#cfd9e2"/><path d="M-8-6H40M-8 6H40M-8 18H26" stroke="#8a97a3" stroke-width="4"/>${T(v, 0, 54, 13)}`;
    case 'tel': return `<circle r="56" fill="#d3122a"/>${T(v, 0, 15, 44, '#fff')}`;
    case 'liquide': return `<path d="M-34-10h68v56h-68Z" fill="#eef3f7" stroke="#456" stroke-width="3"/><path d="M-32 14h64v30h-64Z" fill="${v === 'froid' ? '#ff7ac0' : '#7ec8f2'}"/><path d="M-14-10v-16h28v16" fill="${v === 'froid' ? '#d3122a' : '#2f7bff'}"/><path d="M-34 2h18M-34 30h18" stroke="#111" stroke-width="3"/>${T('MAX', 4, 6, 11)}${T('MIN', 4, 34, 11)}`;
    default: throw new Error('Objet inconnu : ' + t);
  }
}
function objets(d) {
  if (d.noms.length === 1 && EN_PHOTO[d.noms[0]]) return photo({ noms: [EN_PHOTO[d.noms[0]]], alt: d.alt }); // un seul objet : la photo en grand
  const n = d.noms.length; let o = '<rect width="360" height="190" class="fond-panneau"/>';
  d.noms.forEach((x, i) => { const [t, v] = x.split(':'); o += `<g transform="translate(${360 * (i + .5) / n} ${d.lettres ? 84 : 95}) scale(${n > 3 ? .64 : n > 2 ? .8 : 1})" class="ob">${objet(t, v, i)}</g>`; if (d.lettres) o += T('ABCD'[i], 360 * (i + .5) / n, 182, 15); });
  return svg(360, 190, d.alt, o);
}

/* ---------- Voiture vue de profil : chargement, remorque, remorquage ---------- */
function profil(d) {
  let o = `<defs>${sols()}</defs><rect width="360" height="190" fill="#cfe8f7"/><rect y="150" width="360" height="40" fill="${sol('route')}"/>`;
  const roue = (x) => `<circle cx="${x}" cy="148" r="13" fill="#1b1f22"/><circle cx="${x}" cy="148" r="6" fill="#b9c2ca"/>`;
  const auto = (x, c) => im3('cote-' + c, x - 11, 97, 172, 72);
  const mesure = (x1, x2, y, t) => `<path d="M${x1} ${y}H${x2}M${x1} ${y - 8}v16M${x2} ${y - 8}v16" stroke="#111" stroke-width="2.500"/><rect x="${(x1 + x2) / 2 - t.length * 4.2 - 4}" y="${y - 28}" width="${t.length * 8.4 + 8}" height="20" rx="4" fill="#fff" stroke="#111"/>${T(t, (x1 + x2) / 2, y - 13, 14)}`;
  if (d.remorquage) { o += auto(199, 'jaune') + auto(9, 'grise') + `<path d="M156 134H198" stroke="#111" stroke-width="4"/>` + mesure(158, 199, 96, d.remorquage); }
  else if (d.remorque) { o += auto(193, 'bleue') + `<path d="M40 100H160V138H40Z" fill="#c9d1d8" stroke="#222" stroke-width="2"/><path d="M160 134H192" stroke="#222" stroke-width="5"/>${roue(98)}`; if (d.texte) o += `<rect x="46" y="60" width="${d.texte.length * 8.4 + 10}" height="24" rx="4" fill="#fff" stroke="#111"/>${T(d.texte, 51 + d.texte.length * 4.2, 77, 14)}`; }
  else { // planches sur le toit, l'avant de la voiture est à droite
    const x1 = d.arriere ? 34 : 120, x2 = d.avant ? 322 : 262; o += auto(120, 'bleue') + `<path d="M${x1} 103H${x2}V113H${x1}Z" fill="#c8935a" stroke="#6b4520" stroke-width="2"/><path d="M${x1} 108H${x2}" stroke="#6b4520"/>`;
    if (d.signal) o += `<g transform="translate(${x1 - 14} 94)"><rect width="28" height="28" fill="#fff" stroke="#222"/><path d="M0 12 12 0H22L0 22ZM6 28 28 6V16L16 28Z" fill="#d3122a"/></g>`;
    if (d.arriere) o += mesure(x1, 120, 80, d.arriere); if (d.avant) o += mesure(269, x2, 80, d.avant);
  }
  return svg(360, 190, d.alt, o);
}

const TYPES = { photo, panneau: grandPanneau, carrefour, rondpoint, bus, conducteur, distance, route, feux, objets, profil };
export function dessiner(image) {
  if (!image) return '';
  if (!TYPES[image.type]) throw new Error("Type d'image inconnu : " + image.type);
  uid++; toits = 0;
  return TYPES[image.type](image);
}
