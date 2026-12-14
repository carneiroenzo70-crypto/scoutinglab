// /api/riot — proxy authentifié vers l'API Riot (protège la clé RIOT_API_KEY).
//
// Cache : les données d'une partie TERMINÉE sont immuables (match-v5 et sa timeline).
// On les met donc en cache Upstash. Un match servi depuis le cache ne consomme
// AUCUN quota Riot — c'est ce qui rend les ré-imports quasi instantanés et évite
// d'exploser la limite de la clé Personnelle (100 req / 2 min).
const { verifyToken, getBearer, upstash } = require('./_auth');

// .../lol/match/v5/matches/EUW1_123456  (+ éventuellement /timeline) → immuable.
// La liste d'IDs (.../matches/by-puuid/.../ids) ne matche pas : elle, elle change.
const MATCH_RE = /\/lol\/match\/v5\/matches\/([A-Z0-9]+_\d+)(\/timeline)?(?:\?|$)/i;
const CACHE_TTL = 60 * 60 * 24 * 30; // 30 jours

function cacheKeyFor(url) {
  const m = String(url).match(MATCH_RE);
  if (!m) return null;
  return 'vs_match:' + m[1] + (m[2] ? ':tl' : '');
}

// La clé Riot ne part QUE chez Riot. Le proxy relayait n'importe quelle adresse avec
// l'en-tête X-Riot-Token : un compte connecté pouvait se faire envoyer la clé ailleurs,
// et la recherche LoLPros (seul autre usage) la transmettait à un tiers à chaque appel.
const HOTE_RIOT = /^[a-z0-9-]+\.api\.riotgames\.com$/i;
const HOTES_SANS_CLE = ['api.lolpros.gg'];

/* Adresse cible. Vercel a DÉJÀ décodé la query : la décoder une seconde fois changeait
   « %23 » en « # », et tout ce qui suit un « # » est un fragment, jamais envoyé. Un tag
   saisi « #0601 » devenait donc une requête « …/by-riot-id/Pseudo/ » → 403 de Riot, et un
   pseudo contenant « % » faisait lever une exception. On ne décode que ce qui arrive
   encore encodé (« https%3A… »). */
function cibleDepuis(brut) {
  let s = String(brut == null ? '' : brut).trim();
  if (!/^https:\/\//i.test(s)) {
    try { s = decodeURIComponent(s); } catch (_) { return null; }
  }
  let u;
  try { u = new URL(s); } catch (_) { return null; }
  if (u.protocol !== 'https:' || u.username || u.password || u.port || u.hash) return null;
  const riot = HOTE_RIOT.test(u.hostname);
  if (!riot && HOTES_SANS_CLE.indexOf(u.hostname.toLowerCase()) === -1) return null;
  return { href: u.href, riot };
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type, X-Admin-Secret');
  // permet au client de lire ces en-têtes (cache + délai d'attente réel)
  res.setHeader('Access-Control-Expose-Headers', 'X-VS-Cache, Retry-After, X-App-Rate-Limit, X-App-Rate-Limit-Count');

  if (req.method === 'HEAD' || req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // Protège la clé API Riot : token de session requis, ou secret admin (la page /admin n'a
  // pas de token utilisateur ; même contrôle que le domaine « equipes » de store.js).
  const estAdmin = !!process.env.ADMIN_SECRET &&
                   (req.headers['x-admin-secret'] || '') === process.env.ADMIN_SECRET;
  if (!estAdmin && !verifyToken(getBearer(req))) {
    return res.status(401).json({ error: 'Non authentifié' });
  }

  const { url } = req.query;

  if (!url) {
    return res.status(400).json({ error: 'Paramètre url manquant' });
  }

  const apiKey = process.env.RIOT_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'Clé API Riot non configurée' });
  }

  const cible = cibleDepuis(url);
  if (!cible) {
    return res.status(400).json({ error: 'Adresse refusée' });
  }
  const target = cible.href;
  const key = cible.riot ? cacheKeyFor(target) : null;

  // ── 1) Cache : on sert sans toucher à Riot (donc sans consommer de quota) ──
  if (key) {
    try {
      const hit = await upstash(['GET', key]);
      if (hit && hit.result) {
        res.setHeader('X-VS-Cache', 'hit');
        return res.status(200).send(hit.result);   // déjà du JSON sous forme de texte
      }
    } catch (_) { /* cache indisponible → on continue vers Riot */ }
  }

  // ── 2) Appel Riot ─────────────────────────────────────────────────────────
  try {
    const riotRes = await fetch(target, {
      headers: cible.riot ? { 'X-Riot-Token': apiKey } : { 'Accept': 'application/json' }
    });

    const text = await riotRes.text();

    // Rate limit : on relaie le délai RÉEL indiqué par Riot, pour que le client
    // attende juste ce qu'il faut au lieu d'un délai fixe arbitraire.
    if (riotRes.status === 429) {
      const retry = riotRes.headers.get('retry-after') || '10';
      res.setHeader('Retry-After', retry);
      return res.status(429).json({ error: 'rate_limited', retryAfter: parseInt(retry, 10) || 10 });
    }

    // Succès sur une ressource immuable → on met en cache pour la prochaine fois
    // — sauf pour /admin : l'analyse SoloQ lit des milliers de parties (et leurs timelines,
    // ~1 Mo pièce) une seule fois, pour n'en garder que l'agrégat. Les stocker saturerait
    // la base où vivent les données des clients.
    if (riotRes.ok && key && !estAdmin) {
      try { await upstash(['SET', key, text, 'EX', String(CACHE_TTL)]); } catch (_) { /* non bloquant */ }
    }

    // Quota RÉEL de la clé, tel que Riot l'annonce (« 20:1,100:120 » pour une clé
    // Personnelle). Le client règle sa cadence dessus au lieu de supposer un type de clé.
    if (cible.riot) {
      ['X-App-Rate-Limit', 'X-App-Rate-Limit-Count'].forEach(function (h) {
        const v = riotRes.headers.get(h.toLowerCase());
        if (v) res.setHeader(h, v);
      });
    }

    res.setHeader('X-VS-Cache', key ? 'miss' : 'bypass');
    res.status(riotRes.status);

    try {
      return res.json(JSON.parse(text));
    } catch (_) {
      return res.send(text);
    }
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};
