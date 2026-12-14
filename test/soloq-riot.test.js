// Analyse SoloQ (API Riot) : agrégation pure + ouverture du proxy et du stockage à /admin.
const test = require('node:test');
const assert = require('node:assert');
process.env.SESSION_SECRET = 'test-secret';
process.env.UPSTASH_URL = 'https://mock-upstash';
process.env.UPSTASH_TOKEN = 'mock';
process.env.RIOT_API_KEY = 'RGAPI-test';
process.env.ADMIN_SECRET = 'admin-test';
const { signToken } = require('../api/_auth');
const VS = require('../soloq-riot');
const riot = require('../api/riot');
const store = require('../api/store');

const POSTES = ['TOP', 'JUNGLE', 'MIDDLE', 'BOTTOM', 'UTILITY'];
function partie(n, moi, opts) {
  opts = opts || {};
  return { metadata: { matchId: 'EUW1_' + n }, info: {
    gameDuration: opts.duree || 1800, gameStartTimestamp: Date.UTC(2026, 11, 1) + n * 3600e3,
    participants: Array.from({ length: 10 }, (_, i) => Object.assign({
      puuid: 'x' + i, participantId: i + 1, teamId: i < 5 ? 100 : 200, teamPosition: POSTES[i % 5], win: i < 5,
      championName: 'Ahri', kills: 2, deaths: 2, assists: 4, totalMinionsKilled: 200, neutralMinionsKilled: 10,
      goldEarned: 12000, totalDamageDealtToChampions: 20000, visionScore: 30, visionWardsBoughtInGame: 2, challenges: {}
    }, i === 2 ? Object.assign({ puuid: 'moi' }, moi) : {})) } };
}
const lire = (n, moi, o) => VS.lirePartie(partie(n, moi, o), ['moi']);

test('agrégat : moyennes, parts d\'équipe et pool', () => {
  const a = VS.agreger([lire(1, { kills: 6, deaths: 2, assists: 4, win: true }), lire(2, { championName: 'Syndra', win: false })]);
  assert.equal(a.games, 2); assert.deepEqual(a.record, { w: 1, l: 1 }); assert.equal(a.wr, 50);
  assert.equal(a.kda, 4);                // (8 + 8) / 4
  assert.equal(a.kp, 67);                // (6+4 + 2+4) / (14 + 10) kills d'équipe
  assert.equal(a.csmin, 7); assert.equal(a.gpm, 400); assert.equal(a.dmgshare, 20);
  assert.deepEqual(a.forme, [0, 1], 'la plus récente d\'abord');
  assert.equal(a.nbchamps, 2);
  assert.equal(a.at15, null, 'sans timeline : pas d\'écart inventé');
});

test('remake et joueur absent : écartés, pas comptés', () => {
  assert.equal(lire(1, {}, { duree: 200 }), null);
  assert.equal(lire(1, { gameEndedInEarlySurrender: true }), null);
  assert.equal(VS.lirePartie(partie(1, {}), ['inconnu']), null);
  assert.equal(VS.agreger([]), null);
});

test('bloc challenges absent : sort du dénominateur au lieu de valoir zéro', () => {
  const a = VS.agreger([lire(1, { challenges: { soloKills: 3, laningPhaseGoldExpAdvantage: 1, laneMinionsFirst10Minutes: 80 } }), lire(2, { challenges: undefined })]);
  assert.equal(a.solo, 3); assert.equal(a.lane, 100); assert.equal(a.cs10, 80);
  assert.equal(VS.agreger([lire(2, {})]).solo, null);
});

test('écart à 15 min : contre l\'adversaire du même poste, rien avant 15 min', () => {
  const l = lire(1, {});
  assert.equal(l.vsPid, 8, 'mid adverse');
  const f = { participantFrames: { 3: { totalGold: 6000, xp: 7000, minionsKilled: 130, jungleMinionsKilled: 4 }, 8: { totalGold: 5500, xp: 7200, minionsKilled: 120, jungleMinionsKilled: 0 } } };
  const tl = { info: { frames: Array(16).fill(f) } };
  assert.deepEqual(VS.ecart15(tl, l), { or: 500, xp: -200, cs: 14 });
  assert.equal(VS.ecart15({ info: { frames: Array(15).fill(f) } }, l), null);
});

test('comptes : mieux classés d\'abord, même serveur, non classés et sans tag écartés', () => {
  const c = VS.choisirComptes([
    { riotId: 'A#EUW', server: 'EUW', rank: { tier: 'Unranked', lp: 0 } },
    { riotId: 'B#EUW', server: 'EUW', rank: { tier: 'Master', division: 1, lp: 300 } },
    { riotId: 'C#1', server: 'EUW', rank: { tier: 'Challenger', division: 1, lp: 900 } },
    { riotId: 'K#KR', server: 'KR', rank: { tier: 'Master', division: 1, lp: 10 } },
    { riotId: 'sans tag', server: 'EUW', rank: { tier: 'Challenger', division: 1, lp: 2000 } }]);
  assert.deepEqual(c.map(x => x.riotId), ['C#1', 'B#EUW']);
  assert.equal(VS.choisirComptes([{ riotId: 'A#1', server: 'EUW' }]).length, 1);
});

test('identifiants fusionnés : sans doublon, ordre numérique', () => {
  assert.deepEqual(VS.fusionnerIds([['EUW1_9', 'EUW1_100'], ['EUW1_100', 'EUW1_50']], 2), ['EUW1_100', 'EUW1_50']);
});

test('cadence : déduite du quota annoncé, jamais écrite en dur', () => {
  assert.equal(VS.cadence('20:1,100:120', .6), 2000);
  assert.ok(VS.cadence('500:10,30000:600', .6) < 50);
  assert.equal(VS.cadence('', .6), null);
});

test('à refaire : absente, périmée, ou calculée sur un autre échantillon', () => {
  const ok = { echantillon: VS.MAX_PARTIES, poste: 'ADC', date: '2026-12-14' };
  assert.equal(VS.MAX_PARTIES, 60);
  assert.equal(VS.aRefaire({ echantillon: 100, poste: 'ADC', date: '2026-12-14' }, '2026-12-07', 'ADC'), false, 'un échantillon plus grand reste valable');
  assert.equal(VS.aRefaire(ok, '2026-12-07', 'ADC'), false);
  assert.equal(VS.aRefaire(ok, '2026-12-07', 'Mid'), true, 'le joueur a changé de poste');
  assert.equal(VS.aRefaire({ echantillon: 100, date: '2026-12-14' }, '2026-12-07', 'ADC'), true, 'analyse d\'avant le filtre par poste');
  assert.equal(VS.valable({ echantillon: 100 }, ''), false);
  assert.equal(VS.aRefaire(ok, '2026-12-15', 'ADC'), true);
  assert.equal(VS.aRefaire({ games: 40, poste: 'ADC', date: '2026-12-14' }, '2026-12-07', 'ADC'), true, 'ancienne analyse sur 40 parties');
  assert.equal(VS.aRefaire(undefined, '2026-12-07', 'ADC'), true);
});

test('postes : mêmes noms que la base d\'équipes', () => {
  const noms = POSTES.map(p => lire(1, { teamPosition: p }).role);
  assert.deepEqual(noms, ['Top', 'Jgl', 'Mid', 'ADC', 'Sup']);
  const base = new Set(require('../api/_equipes-seed').teams.flatMap(t => (t.players || []).map(p => p.role)));
  base.forEach(r => assert.ok(noms.includes(r), 'poste inconnu du moteur : ' + r));
});

test('collecte au poste : remonte jusqu\'à MAX_PARTIES parties du poste, sans en lire une de trop', async () => {
  const ids = Array.from({ length: 200 }, (_, i) => i), lus = [];
  const lireLot = role => async lot => lot.map(i => { lus.push(i); return i === 3 ? null : { i, role: role(i) }; });
  // 2 parties sur 3 en ADC (le cas réel signalé : 27 sur 40)
  let r = await VS.collecterPoste(ids, 'ADC', lireLot(i => i % 3 ? 'ADC' : 'Sup'));
  assert.equal(r.lignes.length, VS.MAX_PARTIES);
  assert.ok(r.lignes.every(x => x.role === 'ADC'));
  assert.equal(lus.length, r.lignes[VS.MAX_PARTIES - 1].i + 1, 's\'arrête pile à la dernière partie voulue');
  assert.deepEqual(lus, ids.slice(0, lus.length), 'contiguës, dans l\'ordre');
  // poste rare : on rend ce qui existe, sans boucler
  r = await VS.collecterPoste(ids, 'Top', lireLot(i => i % 50 ? 'ADC' : 'Top'));
  assert.equal(r.lignes.length, 4); assert.equal(r.lues, 199);
});

// ── Serveur ──
function mockRes() { return { _s: 0, _b: null, setHeader() {}, status(c) { this._s = c; return this; }, json(o) { this._b = o; return this; }, send(o) { this._b = o; return this; }, end() { return this; } }; }
function reseau() {
  const etat = { hash: {}, cle: {}, riot: 0 };
  global.fetch = async (url, o) => {
    if (String(url).startsWith('https://mock-upstash')) {
      const c = JSON.parse(o.body); let result = null;
      if (c[0] === 'HSET') { etat.hash[c[2]] = c[3]; result = 1; }
      else if (c[0] === 'HGETALL') result = Object.entries(etat.hash).flat();
      else if (c[0] === 'MGET') result = c.slice(1).map(() => null);
      else if (c[0] === 'GET') result = etat.cle[c[1]] || null;
      else if (c[0] === 'SET') { etat.cle[c[1]] = c[2]; result = 'OK'; }
      return { ok: true, json: async () => ({ result }) };
    }
    etat.riot++;
    return { ok: true, status: 200, text: async () => '{"info":{}}', headers: { get: () => null } };
  };
  return etat;
}
const appel = async (h, method, headers, plus) => { const r = mockRes(); await h(Object.assign({ method, headers, query: {} }, plus), r); return r; };
const MATCH = { query: { url: 'https://europe.api.riotgames.com/lol/match/v5/matches/EUW1_1' } };

test('/api/riot : le secret admin ouvre, un mauvais secret non, et rien n\'est mis en cache', async () => {
  const e = reseau();
  assert.equal((await appel(riot, 'GET', { 'x-admin-secret': 'faux' }, MATCH))._s, 401);
  assert.equal(e.riot, 0);
  assert.equal((await appel(riot, 'GET', { 'x-admin-secret': 'admin-test' }, MATCH))._s, 200);
  assert.deepEqual(e.cle, {}, 'l\'analyse de masse ne doit pas remplir la base');
});

test('/api/riot : ADMIN_SECRET non configuré → un en-tête vide n\'ouvre rien', async () => {
  reseau(); const s = process.env.ADMIN_SECRET; delete process.env.ADMIN_SECRET;
  try { assert.equal((await appel(riot, 'GET', { 'x-admin-secret': '' }, MATCH))._s, 401); } finally { process.env.ADMIN_SECRET = s; }
});

test('/api/store soloq-riot : l\'admin écrit et relit ; un client ni n\'écrit ni ne reçoit', async () => {
  const e = reseau(), adm = { 'x-admin-secret': 'admin-test' }, cli = { authorization: 'Bearer ' + signToken({ u: 'c' }, 3600) };
  const body = { domain: 'soloq-riot', cle: 'p:caps', data: { games: 40 } };
  assert.equal((await appel(store, 'PUT', cli, { body }))._s, 403);
  assert.equal((await appel(store, 'PUT', adm, { body: Object.assign({}, body, { cle: '__proto__' }) }))._s, 400);
  assert.equal((await appel(store, 'PUT', adm, { body }))._s, 200);
  assert.equal(e.hash['p:caps'], '{"games":40}');
  const q = { query: { domains: 'equipes' } };
  assert.equal((await appel(store, 'GET', adm, q))._b.soloqRiot['p:caps'].games, 40);
  assert.equal((await appel(store, 'GET', cli, q))._b.soloqRiot, undefined);
});
