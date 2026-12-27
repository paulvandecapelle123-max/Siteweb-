// Dessine les images des questions et des leçons à partir d'une description (champ "image" du JSON).
// Types : panneau, carrefour, rondpoint, bus, conducteur, distance.
import { panneau, placer } from './panneaux.js';

const COUL = { bleue: '#1668c7', rouge: '#d3122a', verte: '#13894a', jaune: '#f2b600', grise: '#7b8794' };
const ROUTE = '#5a626b', HERBE = '#a9d18e', PAVE = '#d9d2c5', BLANC = '#fff';
let uid = 0;

const svg = (w, h, alt, corps) =>
  `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${echap(alt || 'Illustration')}" class="scene">${corps}</svg>`;
export const echap = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const T = (t, x, y, s = 12, c = '#111', extra = '') =>
  `<text x="${x}" y="${y}" font-size="${s}" fill="${c}" font-family="Overpass,Arial,sans-serif" font-weight="700" text-anchor="middle" ${extra}>${echap(t)}</text>`;

/* ---------- Usagers vus du dessus (avant vers le haut, centrés en 0,0) ---------- */
function usager(v) {
  const c = COUL[v.couleur] || COUL.grise;
  const cli = v.clignotant ? `<g class="clignote" fill="#ff9d00" stroke="#7a3d00" stroke-width=".8">${{
    gauche: '<circle cx="-11" cy="-19" r="4"/><circle cx="-11" cy="19" r="4"/>',
    droite: '<circle cx="11" cy="-19" r="4"/><circle cx="11" cy="19" r="4"/>' }[v.clignotant]}</g>` : '';
  switch (v.type) {
    case 'bus': return `<rect x="-14" y="-40" width="28" height="80" rx="4" fill="${c}" stroke="#222"/><rect x="-11" y="-37" width="22" height="9" rx="2" fill="#cfe6f7"/><rect x="-9" y="-20" width="18" height="50" rx="2" fill="#fff" opacity=".25"/>${T('BUS', 0, 8, 11, '#fff', 'transform="rotate(0)"')}${v.clignotant ? '<g class="clignote" fill="#ff9d00" stroke="#7a3d00"><circle cx="-14" cy="-35" r="5"/><circle cx="-14" cy="35" r="5"/></g>' : ''}`;
    case 'tram': return `<rect x="-13" y="-46" width="26" height="92" rx="6" fill="${COUL.jaune}" stroke="#222"/><rect x="-10" y="-43" width="20" height="9" rx="3" fill="#cfe6f7"/><rect x="-10" y="34" width="20" height="9" rx="3" fill="#cfe6f7"/><path d="M-13 0H13" stroke="#222"/>`;
    case 'velo': return `<path d="M0-17V17" stroke="#111" stroke-width="3.500" stroke-linecap="round"/><path d="M-8-8H8" stroke="#111" stroke-width="2.500"/><ellipse cy="2" rx="7" ry="9" fill="${c}"/><circle cy="0" r="5" fill="#fff" stroke="#111"/>`;
    case 'ambulance': return `<rect x="-12" y="-23" width="24" height="46" rx="4" fill="#fff" stroke="#222"/><path d="M-9-13h18l-2 8H-7Z" fill="#8fc3e8"/><path d="M-3 4h6v5h5v6H3v5h-6v-5h-5V9h5Z" fill="#d3122a"/><g class="clignote"><circle cx="-7" cy="-2" r="4.500" fill="#1450ff" stroke="#fff"/><circle cx="7" cy="-2" r="4.500" fill="#1450ff" stroke="#fff"/></g>`;
    default: return `<rect x="-11" y="-21" width="22" height="42" rx="6" fill="${c}" stroke="#1b1b1b"/><path d="M-8-9q8-4 16 0l-1 8H-7Z" fill="#cfe6f7"/><path d="M-7 13h14l1 4q-8 2-16 0Z" fill="#cfe6f7"/><rect x="-8" y="-20" width="5" height="3" fill="#fff6c2"/><rect x="3" y="-20" width="5" height="3" fill="#fff6c2"/>${cli}`;
  }
}
const pose = (v, x, y, a) => `<g transform="translate(${x} ${y}) rotate(${a})">${usager(v)}</g>`;
const etiquette = (t, x, y, moi) => {
  const l = t.length * 6.8 + 10;
  return `<rect x="${x - l / 2}" y="${y - 9}" width="${l}" height="17" rx="8" fill="${moi ? '#ffd400' : '#fff'}" stroke="#111"/>${T(t, x, y + 4, 11)}`;
};
const pieton = (x, y) => `<g transform="translate(${x} ${y})"><circle r="9" fill="#ff6f61" stroke="#111"/><circle r="4.500" fill="#4a2b14"/></g>`;
const maison = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" stroke="#7a6a58"/><path d="M${x} ${y + h / 2}h${w}" stroke="#7a6a58" stroke-width=".8"/>`;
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
  let o = `<rect width="360" height="300" fill="${d.ville ? PAVE : HERBE}"/>`;
  const defs = [];
  if (d.ville) o += maison(12, 12, 84, 62, '#e2a98a') + maison(268, 12, 80, 54, '#c9b08f') + maison(12, 236, 80, 54, '#b9c4cf') + maison(276, 236, 74, 54, '#e6c39a');
  else o += [[40, 45], [80, 30], [325, 40], [30, 262], [75, 275], [320, 268]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="15" fill="#5d9a4c"/><circle cx="${x - 3}" cy="${y - 3}" r="8" fill="#79b765"/>`).join('');
  const rect = { N: [X - m, 0, 2 * m, Y], S: [X - m, Y, 2 * m, 150], W: [0, Y - m, X, 2 * m], E: [X, Y - m, 180, 2 * m] };
  for (const k of [...terre, ...b.filter((k) => !terre.includes(k))]) { const [x, y, w, h] = rect[k]; o += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${terre.includes(k) ? '#b98d5a' : ROUTE}"/>`; }
  o += `<rect x="${X - m}" y="${Y - m}" width="${2 * m}" height="${2 * m}" fill="${ROUTE}"/>`;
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
  return svg(360, 300, d.alt, `<defs>${defs.join('')}</defs>${o}${voitures}`);
}

/* ---------- Rond-point ---------- */
function rondpoint(d) {
  const X = 180, Y = 150, re = 94, ri = 42, rm = 68, m = 27; const defs = [];
  let o = `<rect width="360" height="300" fill="${HERBE}"/>`;
  o += `<path d="M${X} 0V300M0 ${Y}H360" stroke="${ROUTE}" stroke-width="${2 * m}"/><circle cx="${X}" cy="${Y}" r="${re}" fill="${ROUTE}"/>`;
  o += `<path d="M${X} 0V38M${X} 300V262M0 ${Y}H68M360 ${Y}H292" stroke="#fff" stroke-width="2.500" stroke-dasharray="9 6"/>`;
  o += `<circle cx="${X}" cy="${Y}" r="${ri}" fill="#7dbb62" stroke="#eee" stroke-width="4"/><circle cx="${X}" cy="${Y}" r="14" fill="#4c8a3c"/>`;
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
  return svg(360, 300, d.alt, `<defs>${defs.join('')}</defs>${o}${vv}`);
}

/* ---------- Bus qui quitte son arrêt ---------- */
function bus(d) {
  const id = `m${uid}`;
  let o = `<rect width="360" height="300" fill="${d.ville ? PAVE : HERBE}"/>`;
  o += d.ville ? maison(10, 10, 76, 80, '#e2a98a') + maison(10, 106, 76, 80, '#b9c4cf') + maison(10, 202, 76, 88, '#c9b08f') + maison(280, 10, 72, 90, '#e6c39a') : [[40, 50], [70, 130], [35, 220], [320, 40], [335, 250]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="17" fill="#5d9a4c"/>`).join('');
  o += `<rect x="112" y="0" width="112" height="300" fill="${ROUTE}"/><path d="M224 20q34 8 34 36v116q0 28-34 36Z" fill="#747d87"/><path d="M168 0V300" stroke="#fff" stroke-width="3" stroke-dasharray="14 10"/><path d="M224 14V214" stroke="#fff" stroke-width="2" stroke-dasharray="5 5"/>`;
  o += `<rect x="262" y="104" width="12" height="44" rx="2" fill="#7db7e0" stroke="#345"/>${T('ARRÊT', 296, 130, 12)}`;
  if (d.panneau) o += placer(d.panneau, 296, 256, 50);
  o += `<defs>${defFleche(id, COUL.rouge)}${defFleche(id + 'b', COUL.bleue)}</defs>`;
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
function voitureArriere(x, s, c) {
  const [px, py] = pt(x, s);
  return `<g transform="translate(${px} ${py}) scale(${s})"><ellipse cy="2" rx="72" ry="9" opacity=".3"/><rect x="-60" y="-14" width="24" height="16" fill="#111"/><rect x="36" y="-14" width="24" height="16" fill="#111"/><path d="M-46-96h92l16 42q8 4 8 14v30h-140v-30q0-10 8-14Z" fill="${c}" stroke="#222" stroke-width="2"/><path d="M-40-90h80l12 34h-104Z" fill="#bcdcf0"/><rect x="-66" y="-46" width="22" height="13" fill="#d3122a"/><rect x="44" y="-46" width="22" height="13" fill="#d3122a"/><rect x="-24" y="-32" width="48" height="13" fill="#fff" stroke="#a00"/></g>`;
}
function feuTricolore(x, y, allume, k = 1) {
  const on = (n, c) => allume === n || (n === 'orange' && allume === 'clignotant') ? c : '#333';
  const halo = allume === 'clignotant' ? '<g stroke="#ffab00" stroke-width="3" class="clignote"><path d="M-22 0h-9M22 0h9M-17-15l-7-6M17-15l7-6M-17 15l-7 6M17 15l7 6"/></g>' : '';
  return `<g transform="translate(${x} ${y}) scale(${k})"><rect x="-15" y="-44" width="30" height="88" rx="6" fill="#111" stroke="#fff" stroke-width="2"/><circle cy="-28" r="11" fill="${on('rouge', '#ff2a2a')}"/><circle r="11" fill="${on('orange', '#ffab00')}"/><circle cy="28" r="11" fill="${on('vert', '#19d25f')}"/>${halo}</g>`;
}
function agent(x, y, geste, k = 1) {
  const bras = geste === 'leve' ? '<path d="M17-42 27-72 26-104" stroke="#13294d" stroke-width="12" fill="none" stroke-linejoin="round"/><path d="M26-104v-13" stroke="#fff" stroke-width="12"/><path d="M-17-42-24-12-22 8" stroke="#13294d" stroke-width="11" fill="none"/>'
    : '<path d="M-15-38H-56M15-38H56" stroke="#13294d" stroke-width="12"/><path d="M-56-38h-12M56-38h12" stroke="#fff" stroke-width="12"/>';
  return `<g transform="translate(${x} ${y}) scale(${k})" stroke-linecap="round"><ellipse cy="72" rx="34" ry="6" opacity=".3"/><path d="M-8 14V68M8 14V68" stroke="#13294d" stroke-width="13"/><rect x="-19" y="-49" width="38" height="68" rx="8" fill="#13294d"/><path d="M-19-34h38v34h-38Z" fill="#e4f222"/><path d="M-19-20h38v7h-38Z" fill="#c8ccd0"/>${T('POLICE', 0, -3, 8.500)}${bras}<circle cy="-62" r="12" fill="#e7b48f"/><path d="M-15-66q0-15 15-15t15 15Z" fill="#13294d"/><path d="M-15-66h30v4h-30Z" fill="#fff"/></g>`;
}
function conducteur(d) {
  const W = 360, H = 250; const nuit = d.meteo === 'nuit', brume = d.meteo === 'brouillard', pluie = d.meteo === 'pluie', neige = d.meteo === 'neige';
  const ciel = nuit ? '#17233c' : brume ? '#cfd6da' : pluie ? '#9fb0bd' : neige ? '#d8e2ea' : '#a6d8f5';
  const sol = neige ? '#f1f5f8' : d.decor === 'ville' ? '#cfc6b8' : '#93c572';
  let o = `<rect width="${W}" height="${VY + 2}" fill="${ciel}"/><rect y="${VY}" width="${W}" height="${H - VY}" fill="${sol}"/>`;
  if (d.decor === 'ville') {
    const im = (x, y, w, c) => { let f = `<rect x="${x}" y="${y}" width="${w}" height="${VY + 8 - y}" fill="${c}"/>`; for (let i = x + 5; i < x + w - 7; i += 13) for (let j = y + 7; j < VY - 6; j += 15) f += `<rect x="${i}" y="${j}" width="7" height="9" fill="#f7ecc3"/>`; return f; };
    o += im(0, 14, 48, '#c0705a') + im(48, 34, 38, '#d9b38a') + im(86, 54, 32, '#a9b4bf') + im(118, 72, 24, '#c98f70') + im(214, 72, 26, '#b7a58d') + im(240, 54, 32, '#c0705a') + im(272, 34, 40, '#c4cbd2') + im(312, 14, 48, '#d9b38a');
  } else if (!brume) {
    o += `<path d="M0 ${VY}q50-24 100-8t90-6 90 4 80-8v20H0Z" fill="${neige ? '#dbe4ea' : '#6fa85a'}"/>`;
    if (d.decor !== 'autoroute') o += [[26, 1], [62, .6], [330, .9], [300, .55]].map(([x, k]) => `<g transform="translate(${x} ${VY + 6}) scale(${k})"><rect x="-3" y="-14" width="6" height="16" fill="#6b4b2a"/><circle cy="-30" r="20" fill="#3f7f38"/></g>`).join('');
  }
  const r = neige ? '#c9d1d8' : pluie ? '#4c555e' : ROUTE;
  switch (d.route) {
    case '2x2-terreplein': case 'autoroute': {
      o += bandeP(-760, -300, r) + pointille(-530) + bandeP(-300, -180, '#7fae66') + bandeP(-180, d.route === 'autoroute' ? 420 : 304, r) + continu(-176) + pointille(62) + continu(296);
      o += `<path d="M${pt(-240, .06)}L${pt(-240, 1.2)}" stroke="#d6dade" stroke-width="5"/>`;
      for (const z of [.12, .2, .32, .5]) { const [x, y] = pt(-240, z); o += `<path d="M${x} ${y}v${22 * z}" stroke="#777" stroke-width="${8 * z}"/><path d="M${x - 14 * z} ${y - 10 * z}h${28 * z}" stroke="#e8ebee" stroke-width="${22 * z}"/>`; }
      break;
    }
    case '2x2-lignes': o += bandeP(-640, 304, r) + pointille(-405) + continu(-186, 10) + continu(-164, 10) + pointille(65); break;
    case 'voie-centrale': o += bandeP(-90, 450, r) + pointille(38, 7, BLANC, .8) + pointille(56, 7, BLANC, .8) + pointille(304, 7, BLANC, .8) + pointille(322, 7, BLANC, .8); break;
    default: o += bandeP(-216, 318, r) + pointille(51);
  }
  if (d.carrefour) { // chaussée transversale devant soi
    const s1 = .3, s2 = .44; const y1 = pt(0, s1)[1], y2 = pt(0, s2)[1]; o += `<rect y="${y1}" width="${W}" height="${y2 - y1}" fill="${r}"/>`;
    if (d.stop) o += bandeP(56, 312, BLANC, .5, .54);
  }
  for (const v of d.devant || []) o += voitureArriere(v.x ?? 180, v.s, COUL[v.couleur] || COUL.rouge);
  if (d.velo) { const [x, y] = pt(270, .5); o += `<g transform="translate(${x} ${y}) scale(.7)"><path d="M0 0V-30" stroke="#111" stroke-width="7"/><path d="M-9-34 -8-14 -4-6 M9-34 8-20 4-12" stroke="#223" stroke-width="7" fill="none"/><path d="M-13-66h26l-3 36h-20Z" fill="#f2b600"/><path d="M-13-62-18-40M13-62 18-40" stroke="#f2b600" stroke-width="7"/><circle cy="-76" r="10" fill="#fff" stroke="#222"/><rect x="-4" y="-26" width="8" height="5" fill="#d3122a"/></g>`; }
  if (brume) o += `<defs><linearGradient id="b${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dfe4e7" stop-opacity=".96"/><stop offset=".55" stop-color="#dfe4e7" stop-opacity=".92"/><stop offset="1" stop-color="#dfe4e7" stop-opacity=".1"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#b${uid})"/>`;
  if (pluie) { let g = ''; for (let i = 0; i < 60; i++) { const x = (i * 67) % 370, y = (i * 41) % 205; g += `M${x} ${y}l-4 13`; } o += `<path d="${g}" stroke="#eaf4fb" stroke-width="1.500" opacity=".8"/>`; }
  if (neige) for (let i = 0; i < 55; i++) o += `<circle cx="${(i * 67) % 362}" cy="${(i * 43) % 205}" r="2.200" fill="#fff" stroke="#b8c6d0" stroke-width=".5"/>`;
  // Panneaux empilés sur un poteau à droite
  if (d.panneaux || d.feu) {
    const tailles = (d.panneaux || []).map((p) => panneau(...String(p).split(':'))); const n = tailles.length + (d.feu ? 1 : 0);
    const haut = n > 1 ? 58 : 82, px = 304; let y = n > 1 ? 12 : 26;
    o += `<path d="M${px} ${y + 10}V204" stroke="#8a939b" stroke-width="6"/>`;
    if (d.feu) { o += feuTricolore(px, y + 42, d.feu, .92); y += 88; }
    (d.panneaux || []).forEach((p, i) => { const h = Math.min(haut, 104 * tailles[i].h / tailles[i].w); o += placer(p, px, y + h / 2, h); y += h + 4; });
  }
  if (d.agent) o += agent(170, 138, d.agent, 1);
  // Tableau de bord
  o += `<path d="M0 ${H}V222Q180 196 360 222V${H}Z" fill="#20262d"/><path d="M62 ${H}a56 50 0 0 1 112 0" fill="none" stroke="#0c0f12" stroke-width="11"/>`;
  return svg(W, H, d.alt, o);
}

/* ---------- Grands panneaux et schéma des distances ---------- */
function grandPanneau(d) {
  const H = 190, W = 360, n = d.codes.length; let o = '<rect width="360" height="190" class="fond-panneau"/>';
  if (d.vertical) { // panneaux superposés sur le même poteau
    const hh = 82; o += '<path d="M180 30V190" stroke="#8a939b" stroke-width="7"/>';
    d.codes.forEach((c, i) => { o += placer(c, 180, 50 + i * (hh + 6), hh); });
  } else d.codes.forEach((c, i) => { const x = W * (i + .5) / n; const p = panneau(...String(c).split(':')); const hh = Math.min(150, (W / n - 24) * p.h / p.w * (n > 1 ? 1 : .7)); o += placer(c, x, H / 2, hh); });
  return svg(W, H, d.alt, o);
}
function distance(d) {
  const L = d.lettres; const noms = L ? ['A', 'B'] : ['Réaction', 'Freinage'];
  let o = `<rect width="360" height="190" fill="#bfe3f7"/><rect y="86" width="360" height="104" fill="${HERBE}"/><rect y="92" width="360" height="40" fill="${ROUTE}"/><path d="M0 112H360" stroke="#fff" stroke-width="2.500" stroke-dasharray="14 10"/>`;
  const auto = (x, c, frein) => `<g transform="translate(${x} 104)"><path d="M-24-6q0-7 8-8l8-10h18l9 10q8 1 8 8v7h-51Z" fill="${c}" stroke="#222"/><path d="M-6-22h7v8h-13Zm10 0h5l7 8H4Z" fill="#dff1fb"/><circle cx="-13" cy="2" r="6" fill="#111"/><circle cx="14" cy="2" r="6" fill="#111"/>${frein ? '<rect x="-27" y="-9" width="5" height="6" fill="#ff2a2a"/>' : ''}</g>`;
  o += auto(36, COUL.bleue) + `<g opacity=".55">${auto(140, COUL.bleue, true)}</g>` + `<g opacity=".8">${auto(306, COUL.bleue, true)}</g>`;
  o += `<path d="M36 70V150M140 70V150M306 70V150" stroke="#111" stroke-width="1.500" stroke-dasharray="4 3"/>`;
  o += T('Danger vu', 40, 62, 12) + T('Pied sur le frein', 142, 62, 12) + T('Arrêt', 306, 62, 12);
  o += `<rect x="37" y="146" width="102" height="28" fill="#ffd400" stroke="#111"/><rect x="141" y="146" width="164" height="28" fill="#d3122a" stroke="#111"/>` + T(noms[0], 88, 165, 15) + T(noms[1], 223, 165, 15, '#fff');
  return svg(360, 190, d.alt, o);
}

const TYPES = { panneau: grandPanneau, carrefour, rondpoint, bus, conducteur, distance };
export function dessiner(image) {
  if (!image) return '';
  if (!TYPES[image.type]) throw new Error("Type d'image inconnu : " + image.type);
  uid++;
  return TYPES[image.type](image);
}
