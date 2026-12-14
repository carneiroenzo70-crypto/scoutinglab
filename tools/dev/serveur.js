/* Serveur de développement : le site complet sur son poste, sans aucun secret de production.
     node tools/dev/serveur.js          → http://localhost:8790
     RIOT_API_KEY=RGAPI-… node …        → mêmes pages, avec de vraies données Riot

   Sert les vraies pages et les vrais handlers de api/. Seule la base Upstash est simulée, en
   mémoire : tout est perdu à l'arrêt. Elle l'est TOUJOURS, même si UPSTASH_URL est défini dans
   l'environnement : un essai local ne doit jamais pouvoir écrire dans les données des clients. */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const RACINE = path.resolve(__dirname, '../..');
const PORT = Number(process.env.PORT || 8790);

const BASE = 'http://upstash.local';
Object.assign(process.env, {
  UPSTASH_URL: BASE, UPSTASH_TOKEN: 'local',
  SESSION_SECRET: 'dev-local', ADMIN_SECRET: 'dev-local', CRON_SECRET: 'dev-local',
});
delete process.env.STRIPE_SECRET_KEY;
delete process.env.STRIPE_WEBHOOK_SECRET;

// ── Redis minimal : uniquement les commandes qu'utilise api/ ──
const db = new Map(), fin = new Map();
const vivant = k => { if (fin.has(k) && fin.get(k) < Date.now()) { db.delete(k); fin.delete(k); } return db.get(k); };
const REDIS = {
  GET: k => vivant(k) ?? null,
  SET: (k, v, ex, s) => { db.set(k, String(v)); fin.delete(k); if (ex === 'EX') fin.set(k, Date.now() + s * 1000); return 'OK'; },
  DEL: k => (db.delete(k) ? 1 : 0),
  MGET: (...ks) => ks.map(k => vivant(k) ?? null),
  INCR: k => { const n = Number(vivant(k) || 0) + 1; db.set(k, String(n)); return n; },
  EXPIRE: (k, s) => { fin.set(k, Date.now() + s * 1000); return 1; },
  SADD: (k, v) => { const e = db.get(k) || new Set(); e.add(v); db.set(k, e); return 1; },
  SREM: (k, v) => (db.get(k) || new Set()).delete(v) ? 1 : 0,
  SMEMBERS: k => [...(db.get(k) || [])],
  LPUSH: (k, v) => { const l = db.get(k) || []; l.unshift(v); db.set(k, l); return l.length; },
  LRANGE: k => db.get(k) || [],
  HSET: (k, c, v) => { const h = db.get(k) || {}; h[c] = v; db.set(k, h); return 1; },
  HGETALL: k => Object.entries(db.get(k) || {}).flat(),
  // Le seul script envoyé est le comparer-et-écrire de api/store.js.
  EVAL: (_, n, kd, kv, attendue, json) => {
    const v = vivant(kv) || '0';
    if (v !== attendue) return [0, v, vivant(kd) || ''];
    const s = String(Number(v) + 1); db.set(kd, json); db.set(kv, s); return [1, s, ''];
  },
};
const reseau = global.fetch;
global.fetch = async (u, o) => {
  if (!String(u).startsWith(BASE)) return reseau(u, o);
  // Deux formes : POST d'une commande, ou GET /get/<clé> (api/lp.js).
  const c = o && o.body ? JSON.parse(o.body) : ['GET', decodeURIComponent(String(u).split('/get/')[1] || '')];
  const f = REDIS[String(c[0]).toUpperCase()];
  if (!f) { console.error('Commande Redis non simulée :', c[0], '→ l\'ajouter dans tools/dev/serveur.js'); return { ok: false, status: 501, json: async () => ({}) }; }
  return { ok: true, status: 200, json: async () => ({ result: f(...c.slice(1)) }) };
};

// ── Compte de test ──
const { hashPassword } = require(RACINE + '/api/_auth');
const COMPTE = { username: 'demo@local.test', password: 'visionscore' };
REDIS.SET('vs_user:' + COMPTE.username, JSON.stringify(Object.assign({ username: COMPTE.username, label: 'Compte local', plan: 'elite', org: COMPTE.username, active: true, createdAt: new Date().toISOString() }, hashPassword(COMPTE.password))));
REDIS.SADD('vs_users', COMPTE.username);

const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', json: 'application/json', css: 'text/css', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', otf: 'font/otf', xml: 'application/xml', txt: 'text/plain; charset=utf-8', cur: 'image/x-icon' };
const REECRITURES = Object.fromEntries((JSON.parse(fs.readFileSync(RACINE + '/vercel.json', 'utf8')).rewrites || []).map(r => [r.source, r.destination]));

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const chemin = REECRITURES[url.pathname] || decodeURIComponent(url.pathname);
  const api = /^\/api\/([a-z-]+)$/.exec(chemin);
  if (api) {
    const f = path.join(RACINE, 'api', api[1] + '.js');
    // Mêmes ajouts que Vercel sur req et res.
    res.status = c => { res.statusCode = c; return res; };
    res.json = o => { res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.end(JSON.stringify(o)); return res; };
    res.send = t => { res.end(t); return res; };
    if (!fs.existsSync(f)) return res.status(404).json({ error: 'Fonction inconnue' });
    const handler = require(f);
    req.query = Object.fromEntries(url.searchParams);
    const lancer = () => Promise.resolve(handler(req, res)).catch(e => { console.error(e); if (!res.writableEnded) res.status(500).json({ error: e.message }); });
    if (handler.config && handler.config.api && handler.config.api.bodyParser === false) return lancer();
    const morceaux = [];
    req.on('data', m => morceaux.push(m)).on('end', () => {
      const brut = Buffer.concat(morceaux).toString('utf8');
      try { req.body = brut ? JSON.parse(brut) : undefined; } catch (_) { req.body = brut; }
      lancer();
    });
    return;
  }
  // Fichiers statiques, avec les adresses sans .html de vercel.json (cleanUrls).
  let f = path.join(RACINE, chemin === '/' ? 'index.html' : chemin);
  if (!path.extname(f)) f += '.html';
  const cache = path.relative(RACINE, f).split(path.sep).some(p => p.startsWith('.'));
  if (!f.startsWith(RACINE + path.sep) || cache || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.statusCode = 404; return res.end('introuvable'); }
  res.setHeader('Content-Type', TYPES[path.extname(f).slice(1)] || 'application/octet-stream');
  fs.createReadStream(f).pipe(res);
}).listen(PORT, '127.0.0.1', () => {
  console.log('VisionScore en local : http://localhost:' + PORT);
  console.log('  Application : identifiant « ' + COMPTE.username + ' », mot de passe « ' + COMPTE.password + ' »');
  console.log('  /admin      : secret « dev-local »');
  console.log('  Riot        : ' + (process.env.RIOT_API_KEY ? 'clé fournie, données réelles' : 'pas de clé, les imports de joueurs échoueront'));
  console.log('  Données en mémoire : tout est perdu à l\'arrêt (Ctrl+C).');
});
