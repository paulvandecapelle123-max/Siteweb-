import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const R = path.resolve(import.meta.dirname, '..');
test('le mode hors ligne contient tous les fichiers de l\'application', () => {
  const liste = [...fs.readFileSync(path.join(R, 'sw.js'), 'utf8').matchAll(/(?:FICHIERS|IMAGES) = \[([\s\S]*?)\]/g)].flatMap((x) => [...x[1].matchAll(/'([^']+)'/g)]).map((m) => m[1]).filter((f) => f !== './');
  const tous = ['index.html', 'manifest.webmanifest', ...['css', 'js', 'fonts', 'icons', 'data', 'img'].flatMap((d) => fs.readdirSync(path.join(R, d), { recursive: true }).map((f) => `${d}/${f}`)).filter((f) => fs.statSync(path.join(R, f)).isFile() && !f.endsWith('.txt'))];
  assert.deepEqual([...liste].sort(), tous.sort());
});
