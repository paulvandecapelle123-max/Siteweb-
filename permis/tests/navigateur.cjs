// Parcours complet dans un vrai navigateur (Playwright). Usage : node tests/navigateur.cjs [dossier-captures]
const { chromium, devices } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const R = path.resolve(__dirname, '..'), OUT = process.argv[2];
const MIME = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', png: 'image/png', woff2: 'font/woff2', webmanifest: 'application/manifest+json' };
const serveur = http.createServer((q, r) => { let f = path.join(R, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': MIME[f.split('.').pop()] || 'text/plain' }); r.end(e ? '' : d); }); });
const BANQUE = Array.from({ length: 17 }, (_, i) => String(i + 1).padStart(2, '0')).flatMap((n) => JSON.parse(fs.readFileSync(`${R}/data/questions/${n}.json`)));
(async () => {
  await new Promise((ok) => serveur.listen(0, ok)); const U = `http://localhost:${serveur.address().port}/`; const b = await chromium.launch(); const erreurs = [];
  const ouvrir = async (o = {}) => { const { defaultBrowserType, ...tel } = devices['iPhone 13']; const c = await b.newContext({ ...tel, ...o }); const p = await c.newPage(); p.on('pageerror', (e) => erreurs.push(e.message)); p.on('console', (m) => m.type() === 'error' && erreurs.push(m.text())); return [c, p]; };
  const photo = (p, n, full = true) => OUT && p.screenshot({ path: `${OUT}/${n}.png`, fullPage: full });
  const deborde = async (p, n) => assert.ok(await p.evaluate(() => Math.max(document.documentElement.scrollWidth, innerWidth)) <= p.viewportSize().width, n + ' déborde');
  const courante = async (p) => { const id = (await p.locator('.enonce').textContent()).trim(), alt = await p.locator('.scene').count() ? await p.locator('.scene').first().getAttribute('aria-label') : null; return BANQUE.find((q) => q.enonce === id && (q.image?.alt || null) === alt); };
  const etat = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('permis-b-wallonie')));

  const parcours = async () => { // écrans, leçon, planning, sauvegarde, hors ligne
    const [c, p] = await ouvrir({ serviceWorkers: 'allow' }); await p.goto(U); await p.waitForSelector('.hero'); await photo(p, '01-accueil');
    for (const h of ['cours', 'chapitre-4', 'lecon-4-1', 'lecon-5-3', 'entrainement', 'par-chapitre', 'suivi', 'reglages', 'date', 'cartes']) { await p.goto(U + '#' + h); await p.waitForTimeout(80); await deborde(p, h); await photo(p, '02-' + h); }
    const d = new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10); await p.goto(U + '#date'); await p.fill('#date', d); await p.click('[data-a=date-ok]'); await p.waitForSelector('text=Examen dans'); await photo(p, '03-accueil-date');
    await p.goto(U + '#lecon-4-1'); await p.click('[data-a=lecon-questions]');
    for (let i = 0; i < 5; i++) { await p.waitForSelector('.prop:not([disabled])'); const q = await courante(p); const k = i === 0 ? (q.bonne + 1) % q.propositions.length : q.bonne; await p.click(`.prop[data-id="${k}"]`); await p.click('.bas .btn'); await p.waitForSelector('.verdict'); assert.match(await p.textContent('.verdict'), i ? /Bonne/ : /Mauvaise/); if (!i) await photo(p, '04-correction'); await p.click('.bas .btn'); }
    await p.waitForSelector('.note'); assert.match(await p.textContent('.grand'), /4\/5/); await photo(p, '05-resultat-lecon');
    let e = await etat(p); assert.equal(Object.keys(e.srs).length, 1); assert.equal(Object.keys(e.q).length, 5); assert.ok(e.lecons['4-1']);
    await p.reload(); await p.goto(U + '#suivi'); await p.waitForSelector('text=Maîtrise par chapitre'); assert.match(await p.textContent('main'), /80 %/); // conservé après rechargement
    // export → effacer → import par collage
    const texte = JSON.stringify(e); await p.goto(U + '#reglages'); await p.click('[data-a=effacer]'); await p.click('dialog button[value=oui]'); await p.waitForSelector('.hero'); e = await etat(p); assert.equal(Object.keys(e.q).length, 0);
    await p.goto(U + '#reglages'); await p.fill('#colle', 'nimporte quoi'); await p.click('[data-a=importer]'); await p.waitForSelector('#annonce:has-text("pas une sauvegarde")');
    await p.fill('#colle', texte); await p.click('[data-a=importer]'); await p.click('dialog button[value=oui]'); await p.waitForSelector('.hero'); assert.equal(Object.keys((await etat(p)).q).length, 5);
    const [t] = await Promise.all([p.waitForEvent('download'), (async () => { await p.goto(U + '#reglages'); await p.click('[data-a=exporter]'); })()]); assert.deepEqual(JSON.parse(fs.readFileSync(await t.path())), await etat(p));
    // hors ligne
    await p.evaluate(() => navigator.serviceWorker.ready); await p.reload(); await p.waitForFunction(() => navigator.serviceWorker.controller); await c.setOffline(true); await p.goto(U + '#accueil'); await p.reload(); await p.waitForSelector('.hero'); await p.goto(U + '#lecon-5-1'); await p.waitForSelector('.retenir'); await c.setOffline(false);
    await c.close(); return 'parcours, sauvegarde, import/export et hors ligne';
  };
  const examen = async () => { // 1 grave + 4 simples = 41 ; puis chrono qui expire ; puis 2 graves = échec
    const [c, p] = await ouvrir({ serviceWorkers: 'block' }); await p.clock.install(); await p.goto(U + '#entrainement');
    const passer = async (nbG, nbS, abandonnee) => {
      await p.goto(U + '#entrainement'); await p.click('[data-a=examen]'); await p.click('[data-a=examen-go]'); await p.waitForSelector('.chrono'); let g = nbG, s = nbS, a = abandonnee;
      for (let i = 0; i < 50; i++) {
        await p.waitForFunction((n) => document.querySelector('.avance b')?.textContent.includes(` ${n}/50`), i + 1); const q = await courante(p); assert.ok(q);
        if (i === 0) { assert.equal(await p.textContent('.chrono'), '20'); assert.equal(await p.locator('.verdict,.etiq,.sources').count(), 0, 'aucun indice'); await photo(p, '06-examen', false); }
        if (a) { a--; await p.clock.runFor(20300); continue; }
        let k = q.bonne; if (q.grave && g) { g--; k = (k + 1) % q.propositions.length; } else if (!q.grave && s) { s--; k = (k + 1) % q.propositions.length; }
        await p.click(`.prop[data-id="${k}"]`); await p.click('.bas .btn');
      }
      await p.waitForSelector('.note'); return [await p.textContent('.grand'), await p.textContent('.note h1')];
    };
    let [n, h] = await passer(1, 4, 0); assert.equal(n, '41/50'); assert.match(h, /Réussi/); await photo(p, '07-examen-41', false);
    [n, h] = await passer(2, 0, 0); assert.equal(n, '40/50'); assert.match(h, /deux fautes graves/); await photo(p, '08-examen-40', false);
    [n, h] = await passer(0, 0, 2); assert.equal(n, '48/50'); assert.match(h, /Réussi/);
    await p.goto(U + '#suivi'); await p.waitForSelector('.graphe'); await deborde(p, 'suivi'); await photo(p, '09-suivi');
    await p.goto(U + '#entrainement'); await p.click('[data-a=express]'); await p.waitForSelector('.chrono'); assert.equal(await p.textContent('.chrono'), '5:00');
    await p.goBack(); await p.waitForSelector('dialog[open]'); await p.click('dialog button[value=non]'); assert.equal(await p.evaluate(() => location.hash), '#question'); // bouton Retour protégé
    await p.clock.runFor(301000); await p.waitForSelector('.note'); await c.close(); return 'examens à 41, 40 et 48, chrono et express';
  };
  const divers = async () => { // diagnostic, erreurs, cartes, sombre, petit et grand écran, stockage bloqué
    const [c, p] = await ouvrir({ colorScheme: 'dark', viewport: { width: 320, height: 640 }, serviceWorkers: 'block' }); await p.goto(U + '#entrainement'); await photo(p, '10-sombre-320'); await deborde(p, '320');
    for (let ch = 1; ch <= 17; ch++) { for (const l of JSON.parse(fs.readFileSync(`${R}/data/lecons/${String(ch).padStart(2, '0')}.json`))) { await p.goto(U + '#lecon-' + l.id); await p.waitForFunction((t) => document.querySelector('h1')?.textContent.includes(t), l.titre); await deborde(p, 'leçon ' + l.id); } } await p.goto(U + '#entrainement');
    await p.click('[data-a=diagnostic]'); for (let i = 0; i < 30; i++) { await p.waitForFunction((n) => document.querySelector('.avance b')?.textContent.includes(` ${n}/30`), i + 1); await deborde(p, 'question 320'); await p.locator('.prop').first().click(); await p.click('.bas .btn'); }
    await p.waitForSelector("text=Votre plan d'étude"); await photo(p, '11-diagnostic'); await p.goto(U + '#accueil'); await p.waitForSelector('.taches'); await photo(p, '12-accueil-sombre');
    await p.evaluate(() => { const k = 'permis-b-wallonie', e = JSON.parse(localStorage[k]); for (const i in e.srs) e.srs[i].due = '2020-01-01'; localStorage[k] = JSON.stringify(e); }); await p.reload(); await p.goto(U + '#entrainement'); await p.click('[data-a=erreurs]'); await p.waitForSelector('.prop'); await p.click('[data-a=quitter]'); await p.click('dialog button[value=oui]');
    await p.waitForSelector('.modes'); await p.click('[data-a=graves]'); await p.waitForSelector('.prop'); await photo(p, '13-question-sombre'); assert.equal((await courante(p)).grave, true); await p.click('[data-a=quitter]'); await p.click('dialog button[value=oui]'); await p.waitForSelector('.modes');
    await p.click('[data-a=cartes]'); await p.click('.carte'); await photo(p, '14-carte'); await p.click('[data-a=carte-oui]'); await p.waitForSelector('text=cartes à revoir');
    await c.close(); const [c2, p2] = await ouvrir({ viewport: { width: 1280, height: 800 }, isMobile: false, serviceWorkers: 'block' }); await p2.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new Error('bloqué'); } })); await p2.goto(U); await p2.waitForSelector('text=Progression non enregistrée'); await photo(p2, '15-ordinateur', false); await c2.close(); return 'diagnostic, erreurs, graves, cartes, sombre, 320 px, stockage bloqué';
  };
  const r = await Promise.allSettled([parcours(), examen(), divers()]); await b.close(); serveur.close();
  r.forEach((x) => console.log(x.status === 'fulfilled' ? '✓ ' + x.value : '✕ ' + x.reason.stack.split('\n').slice(0, 6).join('\n'))); if (erreurs.length) console.log('Erreurs de page :', [...new Set(erreurs)]);
  process.exit(erreurs.length || r.some((x) => x.status === 'rejected') ? 1 : 0);
})();
