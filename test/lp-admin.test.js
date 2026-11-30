const test = require('node:test');
const assert = require('node:assert');

process.env.SESSION_SECRET = 'test-secret';
process.env.ADMIN_SECRET = 'admin-test';
// Pas d'UPSTASH → le proxy saute le cache et va directement à l'amont (mocké).
delete process.env.UPSTASH_URL;
delete process.env.UPSTASH_TOKEN;

const handler = require('../api/lp');

function mockRes() {
  return {
    _status: 0, _json: null,
    setHeader() {}, status(c) { this._status = c; return this; },
    json(o) { this._json = o; return this; }, end() { return this; }
  };
}

test('lp refuse sans token ni secret (401)', async () => {
  const res = mockRes();
  await handler({ method: 'GET', headers: {}, query: { url: 'https://lol.fandom.com/api.php?action=cargoquery' } }, res);
  assert.equal(res._status, 401);
});

test('lp accepte X-Admin-Secret (pas de 401)', async () => {
  global.fetch = async () => ({ ok: true, json: async () => ({ cargoquery: [] }), headers: { get: () => null } });
  const res = mockRes();
  await handler({ method: 'GET', headers: { 'x-admin-secret': 'admin-test' },
    query: { url: 'https://lol.fandom.com/api.php?action=cargoquery' } }, res);
  assert.notEqual(res._status, 401, 'le secret admin doit ouvrir le proxy');
});

test('lp refuse un mauvais secret (401)', async () => {
  const res = mockRes();
  await handler({ method: 'GET', headers: { 'x-admin-secret': 'mauvais' },
    query: { url: 'https://lol.fandom.com/api.php?action=cargoquery' } }, res);
  assert.equal(res._status, 401);
});
