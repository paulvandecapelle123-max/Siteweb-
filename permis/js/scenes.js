// Dessine les images des questions et des leçons à partir d'une description (champ "image" du JSON).
// Types : panneau, carrefour, rondpoint, bus, conducteur, distance, route (tronçon vu du dessus), feux, objets, profil.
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
    case 'camion': return `<rect x="-14" y="-24" width="28" height="64" rx="2" fill="${c}" stroke="#222"/><path d="M-14-6h28M-14 14h28M-14 32h28" stroke="#fff" opacity=".45"/><rect x="-13" y="-42" width="26" height="17" rx="4" fill="#e9edf0" stroke="#222"/><rect x="-10" y="-40" width="20" height="6" rx="2" fill="#8fc3e8"/>${v.clignotant ? cli : ''}`;
    case 'moto': return `<path d="M0-19V19" stroke="#111" stroke-width="6" stroke-linecap="round"/><path d="M-10-9H10" stroke="#111" stroke-width="3"/><rect x="-7" y="-6" width="14" height="19" rx="6" fill="${c}" stroke="#222"/><circle cy="-2" r="6" fill="#222"/><path d="M-4-5h8" stroke="#8fc3e8" stroke-width="3"/>`;
    case 'trottinette': return `<path d="M0-13V13" stroke="#111" stroke-width="5" stroke-linecap="round"/><path d="M-8-12H8" stroke="#111" stroke-width="3"/><ellipse cy="2" rx="8" ry="6" fill="${c}"/><circle cy="1" r="5" fill="#fff" stroke="#111"/>`;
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
// Lignes au milieu de la chaussée : C continue, D discontinue, c traits courts, CD et DC doubles (gauche puis droite).
function ligneP(x, t) {
  const un = (x, k) => k === 'C' ? continu(x, 10) : k === 'O' ? continu(x, 12, '#ff8a00') : k === 'c' ? pointille(x, 10, BLANC, .45) : pointille(x, 10);
  return t.length === 1 ? un(x, t) : un(x - 13, t[0]) + un(x + 13, t[1]);
}
function traversee(d) { // passage pour piétons, passage à niveau, tunnel, signaux au-dessus des bandes
  let o = '';
  if (d.zebra) for (let x = -196; x < 316; x += 62) o += bandeP(x, x + 32, BLANC, .34, .5);
  if (d.pieton) { const [x, y] = pt(d.pieton === 'chaussee' ? 170 : 372, .42); o += `<g transform="translate(${x} ${y}) scale(.72)"><path d="M-3-34-10 0M3-34 10 0" stroke="#24324a" stroke-width="7" stroke-linecap="round"/><rect x="-10" y="-66" width="20" height="36" rx="6" fill="#e4572e"/><circle cy="-76" r="9" fill="#e7b48f" stroke="#222"/><path d="M-9-60-17-42M9-60 16-42" stroke="#e4572e" stroke-width="6" stroke-linecap="round"/></g>`; }
  if (d.pn) {
    const y1 = pt(0, .3)[1], y2 = pt(0, .4)[1];
    o += `<rect y="${y1 - 3}" width="360" height="${y2 - y1 + 6}" fill="#8b8378"/><path d="M0 ${y1}H360M0 ${y2}H360" stroke="#333" stroke-width="3"/>`;
    if (d.pn === 'barriere') o += `<path d="M252 146H92" stroke="#fff" stroke-width="8"/><path d="M252 146H92" stroke="#d3122a" stroke-width="8" stroke-dasharray="16 16"/><path d="M252 128v50" stroke="#555" stroke-width="8"/>`;
    if (d.train) o += `<rect x="-10" y="${y1 - 40}" width="210" height="42" rx="6" fill="#2f5fa8" stroke="#222"/><path d="M8 ${y1 - 32}h24v14H8Zm40 0h24v14H48Zm40 0h24v14H88Zm40 0h24v14h-24Z" fill="#dff1fb"/>`;
  }
  if (d.tunnel) o += `<path d="M96 126V84q0-34 84-34t84 34v42" fill="#6d747b" stroke="#4a5056" stroke-width="3"/><path d="M112 ${pt(0, .17)[1]}V92q0-24 68-24t68 24v${pt(0, .17)[1] - 92}Z" fill="#1d2126"/><g fill="#ffd66b"><circle cx="150" cy="82" r="2.500"/><circle cx="180" cy="79" r="2.500"/><circle cx="210" cy="82" r="2.500"/></g>`;
  if (d.portique) { const n = d.portique.length; o += '<path d="M60 108V30H300V108" fill="none" stroke="#7b858e" stroke-width="7"/>'; d.portique.forEach((f, i) => { o += feuBande(f, 180 + (i - (n - 1) / 2) * 74, 40, .8); }); }
  return o;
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
    default: o += bandeP(-216, 318, r) + (d.ligne ? ligneP(51, d.ligne) : pointille(51));
  }
  if (d.carrefour) { // chaussée transversale devant soi
    const s1 = .3, s2 = .44; const y1 = pt(0, s1)[1], y2 = pt(0, s2)[1]; o += `<rect y="${y1}" width="${W}" height="${y2 - y1}" fill="${r}"/>`;
    if (d.stop) o += bandeP(56, 312, BLANC, .5, .54);
  }
  o += traversee(d);
  for (const v of d.devant || []) o += voitureArriere(v.x ?? 180, v.s, COUL[v.couleur] || COUL.rouge);
  if (d.velo) { const [x, y] = pt(270, .5); o += `<g transform="translate(${x} ${y}) scale(.7)"><path d="M0 0V-30" stroke="#111" stroke-width="7"/><path d="M-9-34 -8-14 -4-6 M9-34 8-20 4-12" stroke="#223" stroke-width="7" fill="none"/><path d="M-13-66h26l-3 36h-20Z" fill="#f2b600"/><path d="M-13-62-18-40M13-62 18-40" stroke="#f2b600" stroke-width="7"/><circle cy="-76" r="10" fill="#fff" stroke="#222"/><rect x="-4" y="-26" width="8" height="5" fill="#d3122a"/></g>`; }
  if (brume) o += `<defs><linearGradient id="b${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dfe4e7" stop-opacity=".96"/><stop offset=".55" stop-color="#dfe4e7" stop-opacity=".92"/><stop offset="1" stop-color="#dfe4e7" stop-opacity=".1"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#b${uid})"/>`;
  if (pluie) { let g = ''; for (let i = 0; i < 60; i++) { const x = (i * 67) % 370, y = (i * 41) % 205; g += `M${x} ${y}l-4 13`; } o += `<path d="${g}" stroke="#eaf4fb" stroke-width="1.500" opacity=".8"/>`; }
  if (neige) for (let i = 0; i < 55; i++) o += `<circle cx="${(i * 67) % 362}" cy="${(i * 43) % 205}" r="2.200" fill="#fff" stroke="#b8c6d0" stroke-width=".5"/>`;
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
  o += `<path d="M0 ${H}V222Q180 196 360 222V${H}Z" fill="#20262d"/><path d="M62 ${H}a56 50 0 0 1 112 0" fill="none" stroke="#0c0f12" stroke-width="11"/>`;
  return svg(W, H, d.alt, o);
}

/* ---------- Grands panneaux et schéma des distances ---------- */
function grandPanneau(d) {
  const H = 190, W = 360, n = d.codes.length; let o = '<rect width="360" height="190" class="fond-panneau"/>';
  if (d.vertical) { // panneaux superposés sur le même poteau
    o += '<path d="M180 30V190" stroke="#8a939b" stroke-width="7"/>';
    let y = 9; const n2 = d.codes.length;
    for (const c of d.codes) { const p = panneau(...String(c).split(':')); const h = c.startsWith('ADD') ? 150 * p.h / p.w * .85 : n2 > 1 ? Math.min(d.codes.some((k) => k.startsWith('ADD')) ? 108 : 84, 150 * p.h / p.w) : 140; o += placer(c, 180, y + h / 2, h); y += h + 5; }
  } else d.codes.forEach((c, i) => { const x = W * (i + .5) / n; const p = panneau(...String(c).split(':')); const hh = Math.min(150, (W / n - 24) * p.h / p.w * (n > 1 ? 1 : .7)); o += placer(c, x, H / 2 - (d.lettres ? 12 : 0), d.lettres ? hh * .85 : hh); if (d.lettres) o += T('ABCD'[i], x, 184, 16); });
  return svg(W, H, d.alt, o);
}
function distance(d) {
  const L = d.lettres; const noms = L ? ['A', 'B'] : ['Réaction', 'Freinage'].map((n, i) => d.val ? `${n} ${d.val[i]}` : n);
  let o = `<rect width="360" height="190" fill="#bfe3f7"/><rect y="86" width="360" height="104" fill="${HERBE}"/><rect y="92" width="360" height="40" fill="${ROUTE}"/><path d="M0 112H360" stroke="#fff" stroke-width="2.500" stroke-dasharray="14 10"/>`;
  const auto = (x, c, frein) => `<g transform="translate(${x} 104)"><path d="M-24-6q0-7 8-8l8-10h18l9 10q8 1 8 8v7h-51Z" fill="${c}" stroke="#222"/><path d="M-6-22h7v8h-13Zm10 0h5l7 8H4Z" fill="#dff1fb"/><circle cx="-13" cy="2" r="6" fill="#111"/><circle cx="14" cy="2" r="6" fill="#111"/>${frein ? '<rect x="-27" y="-9" width="5" height="6" fill="#ff2a2a"/>' : ''}</g>`;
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
  const defs = []; let o = `<rect width="360" height="${H}" fill="${d.ville ? PAVE : HERBE}"/>`;
  if (d.ville) o += maison(4, 8, 44, 84, '#e2a98a') + maison(4, 106, 44, 84, '#b9c4cf') + maison(4, 204, 44, 88, '#c9b08f') + maison(316, 8, 40, 84, '#e6c39a') + maison(316, 106, 40, 84, '#c98f70') + maison(316, 204, 40, 88, '#b9c4cf');
  else o += [[24, 40], [30, 150], [22, 255], [338, 60], [334, 170], [340, 270]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="15" fill="#5d9a4c"/><circle cx="${x - 3}" cy="${y - 3}" r="8" fill="#79b765"/>`).join('');
  const bande = (x, k, t = 'D') => { const c = t === 'O' ? '#ff8a00' : '#fff'; const da = { C: '', O: '', D: 'stroke-dasharray="16 14"', c: 'stroke-dasharray="9 4"' }[t]; return `<path d="M${x} 0V${H}" stroke="${c}" stroke-width="${k}" ${da}/>`; };
  o += `<rect x="${x0}" width="${n * L}" height="${H}" fill="${ROUTE}"/>`;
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
    const y = d.carrefour, c = d.cotes || 'GD'; o += `<rect x="${c.includes('G') ? 0 : x0}" y="${y - 32}" width="${(c.includes('D') ? 360 : x0 + n * L) - (c.includes('G') ? 0 : x0)}" height="64" fill="${ROUTE}"/>`;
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
  return svg(360, H, d.alt, `<defs>${defs.join('')}</defs>${o}${vv}`);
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
  const n = d.feux.length + (d.panneau ? 1 : 0), W = 360; let o = '<rect width="360" height="190" class="fond-panneau"/>';
  const FL = { droite: 0, gauche: 180, haut: 270 };
  const fl = (dir, c, y) => `<g transform="translate(0 ${y}) rotate(${FL[dir]})"><path d="M-8 0H5M-1-7 6 0-1 7" fill="none" stroke="${c}" stroke-width="4"/></g>`;
  const bonhomme = (vert) => `<g fill="none" stroke="${vert ? '#19d25f' : '#ff2a2a'}" stroke-width="5" stroke-linecap="round"><path d="${vert ? 'M0-8V6L-8 18M0 6 8 18M-9 2 0-6 9 2' : 'M0-8V6M-4 6V18M4 6V18M-7-6V6M7-6V6'}"/></g><circle cy="-15" r="5" fill="${vert ? '#19d25f' : '#ff2a2a'}"/>`;
  const bici = (c) => `<g fill="none" stroke="${c}" stroke-width="3"><circle cx="-9" cy="4" r="7"/><circle cx="9" cy="4" r="7"/><path d="M-9 4-4-7H6L9 4M-4-7 0 4H-9M6-7V-11H10"/></g>`;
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
    if (d.lettres) o += T('ABC'[i], x, 182, 15);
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
function objet(t, v) {
  if (t === 'temoin') { const [c, s] = TEMOINS[v]; return `<rect x="-48" y="-48" width="96" height="96" rx="14" fill="#15191e"/><g transform="scale(1.500)" style="color:${c}" stroke-linejoin="round" stroke-linecap="round">${s}</g>`; }
  switch (t) {
    case 'disque': { // l'heure d'arrivée est donnée en heures décimales
      const h = +v; const chiffres = []; for (let i = -4; i <= 4; i++) { const hh = Math.floor(h * 2) / 2 + i / 2, r = i * 17 * Math.PI / 180, px = 46 * Math.sin(r), py = 34 - 66 * Math.cos(r); const ent = Number.isInteger(hh); chiffres.push(ent ? T(String(hh), px, py + 4, 13) : `<path d="M${px} ${py - 4}v8" stroke="#111" stroke-width="2"/>`); }
      return `<rect x="-62" y="-84" width="124" height="168" rx="8" fill="#0a5ea8" stroke="#fff" stroke-width="3"/>${T('P', 0, -48, 34, '#fff')}<path d="M-54 18V-10Q-40-42 0-42T54-10V18Z" fill="#fff"/><clipPath id="d${uid}"><path d="M-54 18V-10Q-40-42 0-42T54-10V18Z"/></clipPath><g clip-path="url(#d${uid})" transform="translate(0 6)">${chiffres.join('')}</g><path d="M0 16V-16M-7-8 0-19 7-8" stroke="#d3122a" stroke-width="4" fill="none"/>${T("HEURE D'ARRIVÉE", 0, 42, 12, '#fff')}`;
    }
    case 'compteur': return `<circle r="66" fill="#17222d" stroke="#8d99a5" stroke-width="4"/>${Array.from({ length: 13 }, (_, i) => `<path d="M0-60V-50" stroke="#fff" stroke-width="3" transform="rotate(${-120 + i * 20})"/>`).join('')}<path d="M0-26V-48" stroke="#ff9d00" stroke-width="5" transform="rotate(${-120 + Math.min(+v, 140) * 240 / 140})"/>${T(v, 0, 14, 40, '#fff')}${T('km/h', 0, 34, 13, '#fff')}`;
    case 'valise': return `<path d="M-16-34v-12h32v12" fill="none" stroke="#5a4632" stroke-width="7"/><rect x="-50" y="-34" width="100" height="76" rx="9" fill="#b9803f" stroke="#5a4632" stroke-width="3"/><path d="M-30-34V42M30-34V42" stroke="#5a4632" stroke-width="5"/>${T(v, 0, 14, 24)}`;
    case 'triangle': return '<path d="M0-52 56 46H-56Z" fill="none" stroke="#d3122a" stroke-width="17" stroke-linejoin="round"/><path d="M0-52 56 46H-56Z" fill="none" stroke="#ff8b6b" stroke-width="4" stroke-dasharray="6 5"/><path d="M-60 60H60" stroke="#444" stroke-width="7"/>';
    case 'extincteur': return '<rect x="-22" y="-30" width="44" height="92" rx="14" fill="#d3122a" stroke="#7a0d18" stroke-width="2"/><path d="M-10-30v-14H10v14M-10-46H28M10-42q34 4 30 50" fill="none" stroke="#222" stroke-width="7"/><rect x="-14" y="-6" width="28" height="34" fill="#fff"/><path d="M0 0q12 12 0 22-12-10 0-22" fill="#ff8a00"/>';
    case 'trousse': return '<rect x="-54" y="-34" width="108" height="76" rx="10" fill="#17884a"/><path d="M-20-34v-12h40v12" fill="none" stroke="#17884a" stroke-width="8"/><path d="M-9-18H9V-5H22V13H9V27H-9V13H-22V-5H-9Z" fill="#fff"/>';
    case 'gilet': return '<path d="M-46-50-16-58Q0-34 16-58L46-50 40 60H-40Z" fill="#d9ef1f" stroke="#7d8a10" stroke-width="2.500"/><path d="M0-40V60" stroke="#7d8a10" stroke-width="3"/><path d="M-42 6H42V20H-42ZM-41 34H41V48H-41Z" fill="#cfd4d8" stroke="#8d949a"/>';
    case 'gsm': return '<rect x="-28" y="-56" width="56" height="112" rx="10" fill="#1b1f24"/><rect x="-23" y="-44" width="46" height="86" fill="#d8ecfb"/><rect x="-18" y="-36" width="30" height="16" rx="5" fill="#19c25a"/><rect x="-10" y="-14" width="28" height="16" rx="5" fill="#fff" stroke="#9ab"/><rect x="-18" y="8" width="30" height="16" rx="5" fill="#19c25a"/>';
    case 'verre': return '<path d="M-28-54H28L22 54H-22Z" fill="#fff" stroke="#789" stroke-width="3"/><path d="M-26-30H26L21 51H-21Z" fill="#f2b600"/><path d="M-30-34q8-16 18-8 8-14 18-2 14-8 24 10l-2 8H-28Z" fill="#fffbe8" stroke="#dcc98a"/>';
    case 'ethylometre': return `<rect x="-36" y="-40" width="72" height="104" rx="12" fill="#2b3440"/><rect x="-8" y="-62" width="16" height="24" rx="4" fill="#e6eef5" stroke="#789"/><rect x="-28" y="-28" width="56" height="36" rx="4" fill="#bfe8c5"/>${T(v, 0, -4, 20)}${T('mg/l', 0, 6, 9)}<circle cy="36" r="12" fill="#d3122a"/>`;
    case 'medicament': return '<rect x="-54" y="-30" width="108" height="66" rx="8" fill="#e9edf1" stroke="#8d99a5" stroke-width="2"/>' + [[-32, -10], [0, -10], [32, -10], [-32, 16], [0, 16], [32, 16]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="12" ry="8" fill="#ff9aa8" stroke="#c85a6b"/>`).join('');
    case 'pneu': return `<circle r="58" fill="#1c1f22"/><circle r="36" fill="#b9c2ca" stroke="#6d767e" stroke-width="3"/><g stroke="#6d767e" stroke-width="7">${[0, 72, 144, 216, 288].map((a) => `<path d="M0-8V-32" transform="rotate(${a})"/>`).join('')}</g><circle r="9" fill="#5b646c"/><circle r="54" fill="none" stroke="#3b4147" stroke-width="7" stroke-dasharray="7 5"/>${v ? `<rect x="-42" y="60" width="84" height="22" rx="4" fill="#fff" stroke="#111"/>${T(v, 0, 76, 14)}` : ''}`;
    case 'ceinture': return '<circle cy="-46" r="17" fill="#e7b48f" stroke="#222"/><path d="M-36 60V6q0-30 36-30T36 6V60Z" fill="#2f7bff" stroke="#1b3f80" stroke-width="2"/><path d="M-26-14 34 52" stroke="#111" stroke-width="10"/><path d="M-36 52H36" stroke="#111" stroke-width="9"/><rect x="22" y="42" width="18" height="16" rx="3" fill="#d3122a"/>';
    case 'siege': { // siège enfant : dos à la route ou face à la route
      const dos = v === 'dos'; return `<path d="M-60 52H60" stroke="#444" stroke-width="6"/><g transform="scale(${dos ? -1 : 1} 1)"><path d="M-34 46Q-46-40-26-52L-10-46Q-20 0-8 20L36 22V46Z" fill="#3b4a5c" stroke="#1d2630" stroke-width="3"/><circle cx="6" cy="-24" r="14" fill="#e7b48f" stroke="#222"/><path d="M0-8Q-8 10 4 18L38 14" stroke="#ff8a00" stroke-width="13" fill="none" stroke-linecap="round"/></g><path d="M-26-74H26M14-82 28-74 14-66" stroke="#d3122a" stroke-width="5" fill="none"/>${T('ROUTE', 0, -84, 12)}`; }
    case 'papier': return `<rect x="-48" y="-34" width="96" height="66" rx="7" fill="#fff" stroke="#456" stroke-width="3"/><rect x="-48" y="-34" width="96" height="16" rx="6" fill="#0a5ea8"/><rect x="-40" y="-12" width="24" height="30" fill="#cfd9e2"/><path d="M-8-6H40M-8 6H40M-8 18H26" stroke="#8a97a3" stroke-width="4"/>${T(v, 0, 54, 13)}`;
    case 'tel': return `<circle r="56" fill="#d3122a"/>${T(v, 0, 15, 44, '#fff')}`;
    case 'sommeil': return `<circle cx="-8" cy="8" r="42" fill="#e7b48f" stroke="#222" stroke-width="2"/><path d="M-32 4q8 7 16 0M0 4q8 7 16 0" stroke="#222" stroke-width="4" fill="none"/><ellipse cx="-8" cy="30" rx="8" ry="6" fill="#7a2b2b"/>${T('Z', 34, -24, 26)}${T('Z', 52, -46, 18)}`;
    case 'liquide': return `<path d="M-34-10h68v56h-68Z" fill="#eef3f7" stroke="#456" stroke-width="3"/><path d="M-32 14h64v30h-64Z" fill="${v === 'froid' ? '#ff7ac0' : '#7ec8f2'}"/><path d="M-14-10v-16h28v16" fill="${v === 'froid' ? '#d3122a' : '#2f7bff'}"/><path d="M-34 2h18M-34 30h18" stroke="#111" stroke-width="3"/>${T('MAX', 4, 6, 11)}${T('MIN', 4, 34, 11)}`;
    default: throw new Error('Objet inconnu : ' + t);
  }
}
function objets(d) {
  const n = d.noms.length; let o = '<rect width="360" height="190" class="fond-panneau"/>';
  d.noms.forEach((x, i) => { const [t, v] = x.split(':'); o += `<g transform="translate(${360 * (i + .5) / n} ${d.lettres ? 84 : 95}) scale(${n > 2 ? .8 : 1})">${objet(t, v)}</g>`; if (d.lettres) o += T('ABCD'[i], 360 * (i + .5) / n, 182, 15); });
  return svg(360, 190, d.alt, o);
}

/* ---------- Voiture vue de profil : chargement, remorque, remorquage ---------- */
function profil(d) {
  let o = `<rect width="360" height="190" fill="#bfe3f7"/><rect y="150" width="360" height="40" fill="${ROUTE}"/>`;
  const roue = (x) => `<circle cx="${x}" cy="148" r="13" fill="#1b1f22"/><circle cx="${x}" cy="148" r="6" fill="#b9c2ca"/>`;
  const auto = (x, c) => `<g transform="translate(${x} 0)"><path d="M0 142V118q0-8 10-9l18-2 20-25h48l22 25 18 4q8 2 8 12v19Z" fill="${c}" stroke="#222" stroke-width="2"/><path d="M52 88h18v20H36ZM76 88h17l16 20H76Z" fill="#dff1fb"/>${roue(30)}${roue(114)}<rect x="0" y="116" width="6" height="10" fill="#d3122a"/></g>`;
  const mesure = (x1, x2, y, t) => `<path d="M${x1} ${y}H${x2}M${x1} ${y - 8}v16M${x2} ${y - 8}v16" stroke="#111" stroke-width="2.500"/><rect x="${(x1 + x2) / 2 - t.length * 4.2 - 4}" y="${y - 28}" width="${t.length * 8.4 + 8}" height="20" rx="4" fill="#fff" stroke="#111"/>${T(t, (x1 + x2) / 2, y - 13, 14)}`;
  if (d.remorquage) { o += auto(196, COUL.jaune) + auto(12, COUL.grise) + `<path d="M156 134H198" stroke="#111" stroke-width="4"/>` + mesure(157, 196, 104, d.remorquage); }
  else if (d.remorque) { o += auto(190, COUL.bleue) + `<path d="M40 100H160V138H40Z" fill="#c9d1d8" stroke="#222" stroke-width="2"/><path d="M160 134H192" stroke="#222" stroke-width="5"/>${roue(98)}`; if (d.texte) o += `<rect x="46" y="60" width="${d.texte.length * 8.4 + 10}" height="24" rx="4" fill="#fff" stroke="#111"/>${T(d.texte, 51 + d.texte.length * 4.2, 77, 14)}`; }
  else { // planches sur le toit, l'avant de la voiture est à droite
    const x1 = d.arriere ? 34 : 120, x2 = d.avant ? 322 : 262; o += auto(120, COUL.bleue) + `<path d="M${x1} 72H${x2}V82H${x1}Z" fill="#c8935a" stroke="#6b4520" stroke-width="2"/><path d="M${x1} 77H${x2}" stroke="#6b4520"/>`;
    if (d.signal) o += `<g transform="translate(${x1 - 14} 66)"><rect width="28" height="28" fill="#fff" stroke="#222"/><path d="M0 12 12 0H22L0 22ZM6 28 28 6V16L16 28Z" fill="#d3122a"/></g>`;
    if (d.arriere) o += mesure(x1, 120, 56, d.arriere); if (d.avant) o += mesure(264, x2, 56, d.avant);
  }
  return svg(360, 190, d.alt, o);
}

const TYPES = { panneau: grandPanneau, carrefour, rondpoint, bus, conducteur, distance, route, feux, objets, profil };
export function dessiner(image) {
  if (!image) return '';
  if (!TYPES[image.type]) throw new Error("Type d'image inconnu : " + image.type);
  uid++;
  return TYPES[image.type](image);
}
