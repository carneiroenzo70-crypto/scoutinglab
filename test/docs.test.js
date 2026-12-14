/* La documentation suit le code, ou ce fichier échoue.

   Une documentation fausse est pire qu'absente : CLAUDE.md annonçait encore une place libre
   dans api/ alors que le plafond était atteint. Ici on ne juge pas le texte, on vérifie que
   rien de ce qui existe dans le code n'y manque. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const RACINE = path.join(__dirname, '..');
const lire = f => fs.readFileSync(path.join(RACINE, f), 'utf8').replace(/\r\n/g, '\n');
const lister = (d, re) => fs.readdirSync(path.join(RACINE, d)).filter(f => re.test(f));
const sansDoublon = t => [...new Set(t)].sort();

const API = lister('api', /\.js$/).filter(f => f !== '_equipes-seed.js');
const CODE_API = API.map(f => lire('api/' + f)).join('\n');
const DOCS = ['README.md', ...lister('docs', /\.md$/).filter(f => f !== 'RISQUES-PRIVES.md').map(f => 'docs/' + f)];

test('chaque route de api/ a sa section dans docs/API.md', () => {
  const doc = lire('docs/API.md');
  const manquantes = API.filter(f => !f.startsWith('_')).map(f => '/api/' + f.replace('.js', ''))
    .filter(r => !new RegExp('^###.*' + r + '\\b', 'm').test(doc));
  assert.deepStrictEqual(manquantes, []);
});

test('chaque variable d\'environnement lue est dans docs/EXPLOITATION.md', () => {
  const doc = lire('docs/EXPLOITATION.md');
  const source = CODE_API + lire('ws-server/src/index.js');
  const vars = sansDoublon([...source.matchAll(/\benv\.([A-Z][A-Z0-9_]+)/g)].map(m => m[1]));
  assert.ok(vars.length >= 8, 'repérage cassé : ' + vars.join(', '));
  // DRAFT_ROOM et voisins sont des liaisons Cloudflare déclarées dans wrangler.toml, pas des réglages.
  const liaisons = lire('ws-server/wrangler.toml');
  assert.deepStrictEqual(vars.filter(v => !doc.includes('`' + v + '`') && !liaisons.includes(v)), []);
});

test('chaque famille de clés de la base est dans docs/DONNEES.md', () => {
  const doc = lire('docs/DONNEES.md');
  const cles = sansDoublon([...CODE_API.matchAll(/['"`](vs_[a-z_]+)/g)].map(m => m[1]));
  assert.ok(cles.length >= 10, 'repérage cassé : ' + cles.join(', '));
  assert.deepStrictEqual(cles.filter(c => !doc.includes('`' + c)), []);
});

test('chaque domaine enregistré est décrit, et accepté par le serveur', () => {
  const app = lire('app.html');
  const i = app.indexOf('VS_STORE_DOMAINS = {');
  assert.ok(i > 0, 'VS_STORE_DOMAINS introuvable');
  const bloc = app.slice(i, app.indexOf('\n};', i));
  const domaines = [...bloc.matchAll(/^\s*([a-z]+)\s*:/gm)].map(m => m[1]);
  assert.ok(domaines.length >= 9, 'repérage cassé : ' + domaines.join(', '));
  const doc = lire('docs/DONNEES.md'), serveur = lire('api/store.js');
  assert.deepStrictEqual(domaines.filter(d => !doc.includes('| `' + d + '` |')), [], 'absents de la doc');
  assert.deepStrictEqual(domaines.filter(d => !serveur.includes("'" + d + "'")), [], 'refusés par api/store.js');
});

test('chaque écran et chaque adresse sont dans docs/APP.md', () => {
  const app = lire('app.html'), doc = lire('docs/APP.md');
  const ecrans = sansDoublon([...app.matchAll(/id="panel-([a-z0-9]+)"/g)].map(m => m[1])).filter(e => e !== 'landing');
  assert.ok(ecrans.length >= 12, 'repérage cassé : ' + ecrans.join(', '));
  assert.deepStrictEqual(ecrans.filter(e => !doc.includes('`' + e + '`')), []);
  const i = app.indexOf('ROUTES');
  const routes = sansDoublon([...app.slice(i).matchAll(/\[\s*'(\/(?:seasons|analytics|players|scouting|outils)[a-z0-9/]*)'/g)].map(m => m[1]));
  assert.ok(routes.length >= 15, 'repérage cassé : ' + routes.join(', '));
  assert.deepStrictEqual(routes.filter(r => !doc.includes('`#' + r + '`')), []);
});

test('la carte du code est à jour', () => {
  // Échoue aussi si un repère de tools/doc/modules.js a disparu du code.
  const { construire, markdown } = require('../tools/doc/generer.js');
  assert.strictEqual(lire('docs/CARTE-DU-CODE.md').trim(), markdown(construire()).replace(/\r\n/g, '\n').trim(),
    'Lancer : node tools/doc/generer.js');
});

test('les liens internes de la documentation mènent quelque part', () => {
  const ancre = t => t.toLowerCase().replace(/[`*]/g, '').replace(/[^\p{L}\p{N}\s_-]/gu, '').trim().replace(/\s/g, '-');
  const ancres = f => [...lire(f).matchAll(/^#{1,6} (.+)$/gm)].map(m => ancre(m[1]));
  const casses = [];
  DOCS.forEach(doc => {
    [...lire(doc).matchAll(/\]\(([^)\s]+)\)/g)].map(m => m[1]).filter(l => !/^(https?|mailto):/.test(l)).forEach(lien => {
      const [cible, frag] = decodeURIComponent(lien).split('#');
      const f = cible ? path.posix.normalize(path.posix.join(path.posix.dirname(doc), cible)) : doc;
      if (!fs.existsSync(path.join(RACINE, f))) casses.push(doc + ' → ' + lien);
      else if (frag && f.endsWith('.md') && !ancres(f).includes(frag)) casses.push(doc + ' → ' + lien + ' (titre introuvable)');
    });
  });
  assert.deepStrictEqual(casses, []);
});

test('le README mène à chaque document', () => {
  const r = lire('README.md');
  assert.deepStrictEqual(DOCS.filter(d => d !== 'README.md' && d !== 'docs/STRIPE_SETUP.md' && !r.includes('(' + d + ')')), []);
});

test('la documentation n\'est pas mise en ligne', () => {
  const ignores = lire('.vercelignore').split('\n').map(l => l.trim());
  ['README.md', 'CLAUDE.md', 'docs/', 'tools/', 'test/'].forEach(f => assert.ok(ignores.includes(f), f + ' serait public'));
});
