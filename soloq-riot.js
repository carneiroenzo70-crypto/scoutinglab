/* Analyse SoloQ d'un joueur à partir de l'API Riot (match-v5) — fonctions pures, aucune
   dépendance, aucun réseau. Chargé par admin.html et par les tests (node --test).
   Règle : une donnée absente d'une partie (bloc `challenges` manquant, partie sans timeline)
   sort du dénominateur. Elle n'est jamais comptée comme un zéro. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.VSSoloq = factory();
})(typeof self !== 'undefined' ? self : globalThis, function () {
  'use strict';

  var MAX_PARTIES = 60;   // parties retenues : les plus récentes AU POSTE du joueur
  var MAX_LUES = 200;     // profondeur de recherche : Riot ne filtre pas par poste, il faut ouvrir chaque partie
  var MAX_AT15 = 60;     // parmi elles, les plus récentes dont on lit la timeline (écarts à 15 min)
  var MAX_COMPTES = 2;    // comptes interrogés par joueur
  // Mêmes noms de poste que la base d'équipes (players[].role).
  var ROLES = { TOP: 'Top', JUNGLE: 'Jgl', MIDDLE: 'Mid', BOTTOM: 'ADC', UTILITY: 'Sup' };
  var REGIONS = {
    EUW: ['euw1', 'europe'], EUNE: ['eun1', 'europe'], TR: ['tr1', 'europe'], RU: ['ru', 'europe'],
    KR: ['kr', 'asia'], JP: ['jp1', 'asia'],
    NA: ['na1', 'americas'], BR: ['br1', 'americas'], LAN: ['la1', 'americas'], LAS: ['la2', 'americas']
  };
  var PALIERS = ['iron', 'bronze', 'silver', 'gold', 'platinum', 'emerald', 'diamond', 'master', 'grandmaster', 'challenger'];

  function nb(x) { return typeof x === 'number' && isFinite(x) ? x : null; }
  function arr(x, d) { var m = Math.pow(10, d || 0); return Math.round(x * m) / m; }
  function pct(a, b) { return b > 0 ? Math.round(100 * a / b) : null; }

  function region(serveur) {
    var r = REGIONS[String(serveur || 'EUW').trim().toUpperCase().replace(/\d+$/, '')];
    return r ? { plateforme: r[0], regional: r[1] } : null;
  }

  function poidsRang(r) {
    if (!r || !r.tier) return -1;
    var i = PALIERS.indexOf(String(r.tier).toLowerCase());
    return i < 0 ? -1 : i * 10000 + (4 - (r.division || 1)) * 1000 + (r.lp || 0);
  }

  // Comptes à interroger : les mieux classés, tous sur le serveur du premier retenu (les
  // numéros de partie ne se comparent qu'à l'intérieur d'un même serveur).
  function choisirComptes(comptes) {
    var l = (comptes || []).filter(function (a) { return a && /^[^#]+#\s*[^#\s]/.test(String(a.riotId || '').trim()) && region(a.server); })
      .map(function (a, i) { return { a: a, i: i }; })
      .sort(function (x, y) { return poidsRang(y.a.rank) - poidsRang(x.a.rank) || x.i - y.i; })
      .map(function (x) { return x.a; });
    if (!l.length) return [];
    var pf = region(l[0].server).plateforme;
    return l.filter(function (a, i) {
      return region(a.server).plateforme === pf && (i === 0 || poidsRang(a.rank) >= 0);
    });
  }

  function rangDepuisLigue(entrees) {
    var e = (entrees || []).filter(function (x) { return x && x.queueType === 'RANKED_SOLO_5x5'; })[0];
    if (!e) return null;
    return { tier: e.tier.charAt(0) + e.tier.slice(1).toLowerCase(), division: { I: 1, II: 2, III: 3, IV: 4 }[e.rank] || null,
             lp: e.leaguePoints, w: e.wins, l: e.losses };
  }

  // Fusionne les listes d'identifiants (« EUW1_7123456789 ») de plusieurs comptes, récentes d'abord.
  function fusionnerIds(listes, max) {
    var vus = {}, out = [];
    listes.forEach(function (l) { (l || []).forEach(function (id) { if (!vus[id]) { vus[id] = 1; out.push(id); } }); });
    return out.sort(function (a, b) { return Number(b.split('_')[1]) - Number(a.split('_')[1]); }).slice(0, max || MAX_PARTIES);
  }

  // Valable : au poste actuel du joueur, sur un échantillon au moins aussi grand (une analyse
  // faite du temps des 100 parties reste bonne : inutile de la recalculer).
  function valable(a, poste) { return !!a && a.echantillon >= MAX_PARTIES && !!poste && a.poste === poste; }
  function aRefaire(a, limite, poste) { return !valable(a, poste) || a.date < limite; }

  /* Remonte l'historique (ids, récents d'abord) jusqu'à réunir MAX_PARTIES parties au poste
     demandé. `lireLot(ids)` rend les lignes normalisées dans le même ordre. On ne demande
     jamais plus de parties qu'il n'en manque : aucune requête perdue. */
  async function collecterPoste(ids, poste, lireLot) {
    var gardees = [], lues = 0, i = 0;
    while (i < ids.length && gardees.length < MAX_PARTIES) {
      var lot = ids.slice(i, i + MAX_PARTIES - gardees.length); i += lot.length;
      var l = (await lireLot(lot)).filter(Boolean);
      lues += l.length;
      gardees = gardees.concat(l.filter(function (x) { return x.role === poste; }));
    }
    return { lignes: gardees, lues: lues };
  }

  // Une partie → une ligne normalisée, ou null (remake, joueur absent).
  function lirePartie(match, puuids) {
    var info = match && match.info; if (!info || !info.participants) return null;
    var p = info.participants.filter(function (x) { return puuids.indexOf(x.puuid) >= 0; })[0];
    if (!p || p.gameEndedInEarlySurrender || !(info.gameDuration >= 300)) return null;
    var eq = info.participants.filter(function (x) { return x.teamId === p.teamId; });
    var som = function (k) { return eq.reduce(function (s, x) { return s + (x[k] || 0); }, 0); };
    var ch = p.challenges || {};
    var cs10 = nb(ch.laneMinionsFirst10Minutes);
    if (cs10 != null) cs10 += nb(ch.jungleCsBefore10Minutes) || 0;
    var vis = p.teamPosition ? info.participants.filter(function (x) { return x.teamId !== p.teamId && x.teamPosition === p.teamPosition; }) : [];
    return {
      id: match.metadata && match.metadata.matchId, t: info.gameStartTimestamp || info.gameCreation || 0,
      min: info.gameDuration / 60, win: !!p.win, champ: p.championName, role: ROLES[p.teamPosition] || null, bleu: p.teamId === 100,
      k: p.kills, d: p.deaths, a: p.assists, cs: (p.totalMinionsKilled || 0) + (p.neutralMinionsKilled || 0),
      or: p.goldEarned || 0, dmg: p.totalDamageDealtToChampions || 0, vision: p.visionScore || 0, roses: p.visionWardsBoughtInGame || 0,
      eqK: som('kills'), eqOr: som('goldEarned'), eqDmg: som('totalDamageDealtToChampions'),
      fb: !!(p.firstBloodKill || p.firstBloodAssist), dk: p.doubleKills || 0, tk: p.tripleKills || 0, qk: p.quadraKills || 0, pk: p.pentaKills || 0,
      solo: nb(ch.soloKills), lane: nb(ch.laningPhaseGoldExpAdvantage) == null ? null : (ch.laningPhaseGoldExpAdvantage > 0 ? 1 : 0), cs10: cs10,
      pid: p.participantId, vsPid: vis.length === 1 ? vis[0].participantId : null
    };
  }

  // Écarts à 15 min contre l'adversaire direct. null si la partie n'a pas atteint 15 min.
  function ecart15(timeline, ligne) {
    var f = timeline && timeline.info && timeline.info.frames && timeline.info.frames[15];
    if (!f || !ligne || !ligne.vsPid) return null;
    var m = f.participantFrames[ligne.pid], v = f.participantFrames[ligne.vsPid];
    if (!m || !v) return null;
    var cs = function (x) { return (x.minionsKilled || 0) + (x.jungleMinionsKilled || 0); };
    return { or: m.totalGold - v.totalGold, xp: m.xp - v.xp, cs: cs(m) - cs(v) };
  }

  function agreger(lignes, ecarts) {
    var L = (lignes || []).filter(Boolean).sort(function (a, b) { return b.t - a.t; });
    if (!L.length) return null;
    var g = L.length;
    var S = function (f, l) { return (l || L).reduce(function (s, x) { return s + f(x); }, 0); };
    var C = function (k, l) { return S(function (x) { return x[k]; }, l); };
    var moy = function (k, d) { var l = L.filter(function (x) { return x[k] != null; }); return l.length ? arr(C(k, l) / l.length, d) : null; };
    var bilan = function (l) { var w = l.filter(function (x) { return x.win; }).length; return { games: l.length, w: w, wr: pct(w, l.length) }; };
    var kda = function (l) { return arr((C('k', l) + C('a', l)) / Math.max(1, C('d', l)), 2); };
    var ka = C('k') + C('a'), min = C('min'), b = bilan(L);
    var avecLane = L.filter(function (x) { return x.lane != null; });

    var parChamp = {};
    L.forEach(function (x) { (parChamp[x.champ] = parChamp[x.champ] || []).push(x); });
    var tri = function (o) { return Object.keys(o).sort(function (x, y) { return o[y].length - o[x].length; }); };
    var E = (ecarts || []).filter(Boolean);
    var me = function (k, d) { return arr(E.reduce(function (s, x) { return s + x[k]; }, 0) / E.length, d); };

    return {
      games: g, record: { w: b.w, l: g - b.w }, wr: b.wr,
      du: new Date(L[g - 1].t).toISOString().slice(0, 10), au: new Date(L[0].t).toISOString().slice(0, 10),
      kda: kda(L), kavg: arr(C('k') / g, 1), davg: arr(C('d') / g, 1), aavg: arr(C('a') / g, 1), avgdur: arr(min / g, 1),
      csmin: arr(C('cs') / min, 1), gpm: Math.round(C('or') / min), dpm: Math.round(C('dmg') / min), visionmin: arr(C('vision') / min, 2),
      kp: pct(ka, C('eqK')), kapm: arr(ka / min, 2),
      dmgshare: C('eqDmg') ? arr(100 * C('dmg') / C('eqDmg'), 1) : null, goldshare: C('eqOr') ? arr(100 * C('or') / C('eqOr'), 1) : null,
      cs10: moy('cs10', 1), solo: moy('solo', 2), roses: moy('roses', 1), lane: pct(C('lane', avecLane), avecLane.length),
      fbRate: pct(L.filter(function (x) { return x.fb; }).length, g),
      multis: { d: C('dk'), t: C('tk'), q: C('qk'), p: C('pk') },
      at15: E.length ? { games: E.length, gd: Math.round(me('or', 0)), xpd: Math.round(me('xp', 0)), csd: me('cs', 1) } : null,
      bleu: bilan(L.filter(function (x) { return x.bleu; })), rouge: bilan(L.filter(function (x) { return !x.bleu; })),
      forme: L.slice(0, 20).map(function (x) { return x.win ? 1 : 0; }),
      nbchamps: Object.keys(parChamp).length,
      champs: tri(parChamp).slice(0, 10).map(function (c) {
        var l = parChamp[c], m = C('min', l);
        return Object.assign({ champ: c }, bilan(l), { kda: kda(l), csmin: arr(C('cs', l) / m, 1), dpm: Math.round(C('dmg', l) / m), kp: pct(C('k', l) + C('a', l), C('eqK', l)) });
      })
    };
  }

  // Quota annoncé par Riot (« 20:1,100:120 ») → ms entre deux requêtes pour n'en prendre
  // qu'une `part` (0,6 = 60 %) : les coachs connectés partagent la même clé.
  function cadence(entete, part) {
    var p = String(entete || '').split(',').map(function (x) { var y = x.split(':'); return 1000 * Number(y[1]) / Number(y[0]); })
      .filter(function (x) { return isFinite(x) && x > 0; });
    return p.length ? Math.ceil(Math.max.apply(null, p) / (part || 1)) : null;
  }

  return { MAX_PARTIES: MAX_PARTIES, MAX_LUES: MAX_LUES, MAX_AT15: MAX_AT15, MAX_COMPTES: MAX_COMPTES, region: region, choisirComptes: choisirComptes,
           rangDepuisLigue: rangDepuisLigue, fusionnerIds: fusionnerIds, valable: valable, aRefaire: aRefaire, collecterPoste: collecterPoste, lirePartie: lirePartie, ecart15: ecart15, agreger: agreger, cadence: cadence };
});
