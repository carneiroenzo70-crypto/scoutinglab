# Base d'équipes administrée — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Une base d'équipes/joueurs (avec comptes Riot) administrée par Enzo & Mateo dans `/admin`, qui devient la source des profils chargés par les clients dans Seasons.

**Architecture:** Base globale versionnée `vs_equipes` exposée par une extension de `api/store.js` (domaine spécial `equipes` : lecture token OU `X-Admin-Secret`, écriture `X-Admin-Secret` seule). `api/lp.js` accepte aussi `X-Admin-Secret` pour le pré-remplissage Leaguepedia côté admin. Section « Base d'équipes » dans `admin.html`. Côté client, Seasons lit la base (repli saisie manuelle), Leaguepedia quitte le parcours client.

**Tech Stack:** Node serverless (zéro dépendance), Upstash Redis REST, HTML/JS monofichier, tests `node:test`.

**Contrainte dure :** 12/12 fonctions serverless — **aucun nouveau `api/*.js`**. Tout passe par l'extension de fichiers existants.

**Nommage :** `refbase` est déjà pris (calibrage scoring, par structure). Cette base utilise le domaine **`equipes`** et les clés globales **`vs_equipes`** / **`vs_equipes:v`**.

**Modèle de données (`vs_equipes`) :**
```json
{ "teams": [ {
  "id": "kc-blue", "name": "Karmine Corp Blue", "region": "EU", "competition": "LFL",
  "logo": "Karmine Corp Blue logo.png", "logoUrl": "https://static.wikia.nocookie.net/…",
  "players": [ { "name": "Canna", "role": "Top",
                 "accounts": [ { "riotId": "Canna#EUW", "server": "EUW" } ] } ]
} ] }
```
- `role` ∈ `Top | Jgl | Mid | ADC | Sup` (aligné `SS_ROLES`).
- `logoUrl` résolu et stocké **côté admin** → le client n'appelle jamais Leaguepedia pour les logos.

---

## Task 1 : `store.js` — domaine global `equipes` (lecture/écriture)

**Files:**
- Modify: `api/store.js`

- [ ] **Step 1 : Écrire les tests qui échouent** (voir Task 2 — on écrit le test d'abord). Passer à Task 2, revenir ici pour l'implémentation.

- [ ] **Step 2 : Ajouter les constantes de clés globales** après la ligne `const cleVersion = ...` (ligne ~31) :

```js
// Base d'équipes administrée : GLOBALE (partagée par tous les clients), pas par structure.
// Nom distinct de `refbase` (calibrage scoring) pour éviter toute confusion.
const CLE_EQUIPES = 'vs_equipes';
const CLE_EQUIPES_V = 'vs_equipes:v';
// Domaines lisibles GLOBALEMENT par n'importe quel token (lecture seule côté client).
const LECTURE_GLOBALE = ['equipes'];
```

- [ ] **Step 3 : Généraliser `ecrireAvecRepli` pour accepter des clés explicites.** Remplacer sa signature et son corps (lignes ~59-79) :

```js
async function ecrireAvecRepli(cleD, cleV, json, version) {
  try {
    const r = await upstash(['EVAL', SCRIPT_CAS, 2, cleD, cleV, String(version), json]);
    if (r && !r.error && Array.isArray(r.result)) {
      const [ok, v, actuel] = r.result;
      return { atomique: true, ok: Number(ok) === 1, version: String(v), actuel: actuel || '' };
    }
  } catch (_) { /* repli ci-dessous */ }
  const lu = await upstash(['GET', cleV]);
  const courante = (lu && lu.result != null) ? String(lu.result) : '0';
  if (String(version) !== courante) {
    const d = await upstash(['GET', cleD]);
    return { atomique: false, ok: false, version: courante, actuel: (d && d.result) || '' };
  }
  const suivante = String(Number(courante) + 1);
  await upstash(['SET', cleD, json]);
  await upstash(['SET', cleV, suivante]);
  return { atomique: false, ok: true, version: suivante, actuel: '' };
}
```

- [ ] **Step 4 : Mettre à jour l'unique appelant existant** (le PUT par-org, ligne ~137). Remplacer :

```js
      const r = await ecrireAvecRepli(u, domain, json, String(body.version));
```
par :
```js
      const r = await ecrireAvecRepli(cleData(u, domain), cleVersion(u, domain), json, String(body.version));
```

- [ ] **Step 5 : Autoriser l'en-tête `X-Admin-Secret` (CORS)** — ligne ~84 :

```js
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type, X-Admin-Secret');
```

- [ ] **Step 6 : Brancher le domaine `equipes` AVANT l'auth par token.** Juste après `if (req.method === 'OPTIONS') return res.status(200).end();` (ligne ~85), insérer :

```js
  const estAdmin = !!process.env.ADMIN_SECRET &&
                   (req.headers['x-admin-secret'] || '') === process.env.ADMIN_SECRET;

  // Écriture de la base d'équipes : ADMIN_SECRET uniquement, clé globale, versionnée.
  if (req.method === 'PUT') {
    let body = req.body;
    if (typeof body === 'string') { try { body = JSON.parse(body); } catch (_) { body = null; } }
    if (body && body.domain === 'equipes') {
      if (!estAdmin) return res.status(403).json({ error: 'Accès refusé' });
      const json = JSON.stringify(body.data === undefined ? null : body.data);
      if (json.length > MAX_BYTES) return res.status(413).json({ error: 'données trop volumineuses' });
      if (body.version === undefined || body.version === null || body.version === '') {
        await upstash(['SET', CLE_EQUIPES, json]);
        const inc = await upstash(['INCR', CLE_EQUIPES_V]);
        return res.status(200).json({ ok: true, sansVersion: true,
          version: String((inc && inc.result) != null ? inc.result : 1) });
      }
      const r = await ecrireAvecRepli(CLE_EQUIPES, CLE_EQUIPES_V, json, String(body.version));
      if (!r.ok) {
        let actuel = null; try { actuel = r.actuel ? JSON.parse(r.actuel) : null; } catch (_) {}
        return res.status(409).json({ conflit: true, version: r.version, data: actuel, atomique: r.atomique });
      }
      return res.status(200).json({ ok: true, version: r.version, atomique: r.atomique });
    }
  }

  // Lecture de la base par l'admin (sans token utilisateur) : via X-Admin-Secret.
  if (req.method === 'GET' && estAdmin &&
      String(req.query.domains || '').split(',').map(s => s.trim()).includes('equipes')) {
    const r = await upstash(['MGET', CLE_EQUIPES, CLE_EQUIPES_V]);
    const arr = (r && r.result) || [];
    let data = null; try { data = arr[0] != null ? JSON.parse(arr[0]) : null; } catch (_) {}
    return res.status(200).json({ equipes: data, __versions: { equipes: arr[1] != null ? String(arr[1]) : '0' } });
  }
```

- [ ] **Step 7 : Lecture client (token) du domaine `equipes`.** Dans le bloc `GET` par-org, élargir le filtre et le mapping des clés. Remplacer la ligne du filtre :

```js
      const domains = raw.split(',').map(s => s.trim()).filter(d => DOMAINS.includes(d) || LECTURE_GLOBALE.includes(d));
```
et la construction des clés :
```js
        const keys = domains.map(d => LECTURE_GLOBALE.includes(d) ? CLE_EQUIPES : cleData(u, d))
          .concat(domains.map(d => LECTURE_GLOBALE.includes(d) ? CLE_EQUIPES_V : cleVersion(u, d)));
```
*(Le reste de la boucle GET est inchangé. Un PUT client `domain:'equipes'` est déjà traité plus haut : `estAdmin` faux → 403. `equipes` n'est PAS dans `DOMAINS`, donc aucune écriture par-org possible.)*

- [ ] **Step 8 : Lancer les tests** (Task 2).

Run: `node --test "test/store.test.js"`
Expected: PASS (dont les nouveaux tests `equipes`).

- [ ] **Step 9 : Commit**

```bash
git add api/store.js test/store.test.js
git commit -m "store: domaine global 'equipes' (base d'équipes administrée)"
```

---

## Task 2 : Tests `store.test.js` pour `equipes`

**Files:**
- Modify: `test/store.test.js`

- [ ] **Step 1 : Étendre le faux Upstash** pour GET / INCR / EVAL (le mock ne gère que SET/MGET). Remplacer le corps de `mockUpstash` :

```js
function mockUpstash(store) {
  global.fetch = async (_url, opts) => {
    const cmd = JSON.parse(opts.body);
    let result = null;
    if (cmd[0] === 'SET') { store[cmd[1]] = cmd[2]; result = 'OK'; }
    else if (cmd[0] === 'GET') { result = store[cmd[1]] != null ? store[cmd[1]] : null; }
    else if (cmd[0] === 'INCR') { store[cmd[1]] = String((parseInt(store[cmd[1]] || '0', 10)) + 1); result = parseInt(store[cmd[1]], 10); }
    else if (cmd[0] === 'MGET') { result = cmd.slice(1).map(k => (store[k] != null ? store[k] : null)); }
    else if (cmd[0] === 'EVAL') { return { ok: true, json: async () => ({ error: 'EVAL non simulé' }) }; } // force le repli
    return { ok: true, json: async () => ({ result }) };
  };
}
```
*(EVAL renvoie une erreur → `ecrireAvecRepli` bascule sur le repli GET/SET, couvert par le mock.)*

- [ ] **Step 2 : Ajouter les tests `equipes`** à la fin du fichier :

```js
process.env.ADMIN_SECRET = 'admin-test';
const SAMPLE = { teams: [{ id: 'kc-blue', name: 'Karmine Corp Blue', region: 'EU', competition: 'LFL', logo: 'x.png', logoUrl: '', players: [{ name: 'Canna', role: 'Top', accounts: [{ riotId: 'Canna#EUW', server: 'EUW' }] }] }] };

test("equipes : l'admin écrit la clé GLOBALE vs_equipes", async () => {
  const store = {}; mockUpstash(store);
  const res = mockRes();
  await handler({ method: 'PUT', headers: { 'x-admin-secret': 'admin-test' }, body: { domain: 'equipes', data: SAMPLE } }, res);
  assert.equal(res._status, 200);
  assert.ok(store['vs_equipes'], 'doit écrire la clé globale');
  assert.equal(store['vs_data:undefined:equipes'], undefined, 'ne doit PAS écrire par structure');
});

test('equipes : un client (token) lit la base en lecture seule', async () => {
  const store = {}; mockUpstash(store);
  await handler({ method: 'PUT', headers: { 'x-admin-secret': 'admin-test' }, body: { domain: 'equipes', data: SAMPLE } }, mockRes());
  const token = signToken({ u: 'client1', org: 'client1' }, 3600);
  const res = mockRes();
  await handler({ method: 'GET', headers: { authorization: 'Bearer ' + token }, query: { domains: 'equipes' } }, res);
  assert.equal(res._status, 200);
  assert.deepEqual(res._json.equipes, SAMPLE, 'le client doit lire la base globale');
});

test('equipes : un client NE PEUT PAS écrire (403)', async () => {
  const store = {}; mockUpstash(store);
  const token = signToken({ u: 'client1', org: 'client1' }, 3600);
  const res = mockRes();
  await handler({ method: 'PUT', headers: { authorization: 'Bearer ' + token }, body: { domain: 'equipes', data: SAMPLE } }, res);
  assert.equal(res._status, 403, 'écriture client interdite');
  assert.equal(store['vs_equipes'], undefined);
});

test('equipes : écriture sans ADMIN_SECRET refusée (403)', async () => {
  const store = {}; mockUpstash(store);
  const res = mockRes();
  await handler({ method: 'PUT', headers: { 'x-admin-secret': 'mauvais' }, body: { domain: 'equipes', data: SAMPLE } }, res);
  assert.equal(res._status, 403);
});
```

- [ ] **Step 3 : Lancer** `node --test "test/store.test.js"` → Expected: FAIL (handler pas encore modifié). Puis implémenter Task 1, relancer → PASS.

---

## Task 3 : `lp.js` — accepter `X-Admin-Secret` (pré-remplissage admin)

**Files:**
- Modify: `api/lp.js`

- [ ] **Step 1 : Test ciblé** — ajouter `test/lp-admin.test.js` :

```js
const test = require('node:test');
const assert = require('node:assert');
process.env.SESSION_SECRET = 'test-secret';
process.env.ADMIN_SECRET = 'admin-test';
process.env.UPSTASH_URL = 'https://mock'; process.env.UPSTASH_TOKEN = 'mock';
const handler = require('../api/lp');
function mockRes() { return { _status: 0, _json: null, setHeader() {}, status(c){this._status=c;return this;}, json(o){this._json=o;return this;}, end(){return this;} }; }

test('lp refuse sans token ni secret (401)', async () => {
  const res = mockRes();
  await handler({ method: 'GET', headers: {}, query: { url: 'https://lol.fandom.com/api.php' } }, res);
  assert.equal(res._status, 401);
});
test('lp accepte X-Admin-Secret (pas de 401)', async () => {
  global.fetch = async () => ({ ok: true, status: 200, headers: { get: () => 'application/json' }, text: async () => '{"cargoquery":[]}' });
  const res = mockRes();
  await handler({ method: 'GET', headers: { 'x-admin-secret': 'admin-test' }, query: { url: 'https://lol.fandom.com/api.php?action=cargoquery' } }, res);
  assert.notEqual(res._status, 401, 'le secret admin doit ouvrir le proxy');
});
```

- [ ] **Step 2 : Run** `node --test "test/lp-admin.test.js"` → Expected: le 2e test FAIL (401).

- [ ] **Step 3 : Implémenter** — dans `api/lp.js`, remplacer le garde d'auth (ligne ~42) :

```js
  const estAdmin = !!process.env.ADMIN_SECRET && (req.headers['x-admin-secret'] || '') === process.env.ADMIN_SECRET;
  if (!verifyToken(getBearer(req)) && !estAdmin) {
    return res.status(401).json({ error: 'Non authentifié' });
  }
```
Et ajouter `X-Admin-Secret` aux `Access-Control-Allow-Headers` de ce handler.

- [ ] **Step 4 : Run** `node --test "test/lp-admin.test.js"` → Expected: PASS.

- [ ] **Step 5 : Commit**

```bash
git add api/lp.js test/lp-admin.test.js
git commit -m "lp: accepter X-Admin-Secret pour le pré-remplissage admin"
```

---

## Task 4 : `admin.html` — section « Base d'équipes »

**Files:**
- Modify: `admin.html`

Réutilise `SECRET`, `H()`, `esc()`. Nouvelle vue avec onglets *Comptes* | *Base d'équipes*.

- [ ] **Step 1 : Onglets** — après `<div id="app" class="hidden">` (ligne ~79), ajouter une barre d'onglets qui bascule entre `#vue-comptes` (le contenu actuel, à envelopper) et `#vue-equipes` (nouveau). Deux boutons appelant `montrerVue('comptes')` / `montrerVue('equipes')`.

- [ ] **Step 2 : Markup `#vue-equipes`** — un bloc recherche (`<input id="eq-q">` + bouton `chercherEquipe()`), une zone résultats `#eq-sugg`, une fiche d'édition `#eq-fiche` (nom/région/compétition + table des joueurs `#eq-roster`), et la liste `#eq-liste`.

- [ ] **Step 3 : Chargement de la base** — `async function chargerBase()` :

```js
var BASE = { teams: [] }, BASE_V = '0';
async function chargerBase(){
  var r = await fetch('/api/store?domains=equipes', { headers: H() });
  if(!r.ok) return;
  var j = await r.json();
  BASE = (j.equipes && j.equipes.teams) ? j.equipes : { teams: [] };
  BASE_V = (j.__versions && j.__versions.equipes) || '0';
  renderListe();
}
```
Appelé dans `unlock()` après succès, et au clic sur l'onglet.

- [ ] **Step 4 : Recherche Leaguepedia (pré-remplissage)** — `chercherEquipe()` appelle `/api/lp?url=<cargo Teams>` via `H()` (le secret ouvre le proxy depuis Task 3). Requête identique à `ssTeamSearch` d'`app.html` (table `Teams`, `Name LIKE 'q%'`, `IsDisbanded=0`). Sur clic d'un résultat → `prefill(name, region, image)` qui : (a) requête le roster (`Players WHERE Team=…`, map rôles comme `ssTeamRoster`), (b) **résout le logoUrl** via `/api/lp?url=<action=query&titles=File:…&prop=imageinfo&iiprop=url>` (comme `pmWiki`), (c) remplit `#eq-fiche`.

- [ ] **Step 5 : Édition joueurs** — table éditable : rôle (fixe), pseudo, un ou plusieurs comptes (`riotId` + `server`), bouton « + compte ». Pseudos/rôles pré-remplis, comptes vides = « à renseigner ».

- [ ] **Step 6 : Enregistrer** — `enregistrerEquipe()` construit l'objet équipe (id = slug du nom via `name.toLowerCase().replace(/[^a-z0-9]+/g,'-')`), remplace/ajoute dans `BASE.teams` par `id`, puis :

```js
async function sauverBase(){
  var r = await fetch('/api/store', { method:'PUT', headers:H(),
    body: JSON.stringify({ domain:'equipes', data: BASE, version: BASE_V }) });
  if(r.status===409){ var j=await r.json(); BASE=(j.data&&j.data.teams)?j.data:BASE; BASE_V=j.version; /* refusionner par id puis réessayer */ return sauverBase(); }
  var j = await r.json(); if(j.ok){ BASE_V = j.version; renderListe(); }
}
```

- [ ] **Step 7 : Liste + éditer/supprimer** — `renderListe()` affiche chaque équipe (logo/initiale, nom, compétition, « X/5 comptes renseignés »), avec *Éditer* (recharge `#eq-fiche`) et *Suppr.* (retire de `BASE.teams` par id puis `sauverBase()`).

- [ ] **Step 8 : Vérifier la syntaxe** — ouvrir `/admin` en local (`python -m http.server 8777`), déverrouiller avec le secret de test, vérifier : recherche → pré-remplissage → ajout compte → enregistrer → la ligne apparaît dans la liste ; recharger la page → la base persiste (relue du serveur).

- [ ] **Step 9 : Commit**

```bash
git add admin.html
git commit -m "admin: section Base d'équipes (recherche, édition comptes Riot, CRUD)"
```

---

## Task 5 : `app.html` / Seasons — consommer la base, retirer Leaguepedia côté client

**Files:**
- Modify: `app.html` (zone Seasons : `ssTeamSearch` ~8972, `ssTeamRoster` ~9084, `ssAutoRoster` ~9378, `ssReloadRoster` ~9458)

- [ ] **Step 1 : Chargeur de la base** — ajouter près des helpers Seasons :

```js
async function ssChargerBase(){
  if (window._ssRef) return window._ssRef;
  try {
    var r = await fetch('/api/store?domains=equipes', { headers: vsAuthHeaders() });
    var j = await r.json();
    window._ssRef = (j && j.equipes && j.equipes.teams) ? j.equipes.teams : [];
  } catch(_) { window._ssRef = []; }
  return window._ssRef;
}
```
Appelé au début de `renderSeasons()`.

- [ ] **Step 2 : `ssTeamSearch` lit la base** (remplace l'appel Leaguepedia) :

```js
async function ssTeamSearch(q){
  if (!q || q.length < 2) return [];
  var base = await ssChargerBase();
  var ql = q.toLowerCase();
  return base.filter(function(t){ return (t.name||'').toLowerCase().indexOf(ql) === 0; })
    .slice(0, 12)
    .map(function(t){ return { name: t.name, region: t.region||'', image: t.logo||'', logoUrl: t.logoUrl||'', _players: t.players||[] }; });
}
```

- [ ] **Step 3 : Roster depuis la base** — quand une équipe de la base est choisie (`ssPickOpp`), stocker aussi `_players`. Dans `ssAutoRoster`/`ssReloadRoster`, si l'équipe adverse correspond à une entrée de la base (par nom), utiliser ses `players` (map `{name, role, accounts}`) **au lieu** d'appeler `ssTeamRoster` (Leaguepedia). Si absente de la base → laisser le roster vide : le client le saisit à la main (`ssEditRoster`, déjà en place).

- [ ] **Step 4 : Logo sans Leaguepedia** — dans `ssLogoImg`, si `t.logoUrl` est présent, l'utiliser directement (plus de résolution `pmWiki` côté client). Conserver le repli initiale.

- [ ] **Step 5 : Afficher les comptes** — dans le rendu du roster adverse (`ssRosterHtml`), afficher le(s) compte(s) Riot sous le pseudo quand présents (sinon rien). *(L'auto-scout est hors scope V1.)*

- [ ] **Step 6 : Vérifier** — syntaxe (`node` extraction des `<script>` + `new Function`), puis en local : ouvrir Seasons, chercher une équipe de la base → roster + comptes chargés sans appel réseau ; chercher une équipe absente → saisie manuelle possible. Confirmer qu'aucun appel `/api/lp` n'est émis depuis Seasons.

- [ ] **Step 7 : Commit**

```bash
git add app.html
git commit -m "seasons: charger équipes/rosters/comptes depuis la base admin (Leaguepedia retiré du client)"
```

---

## Task 6 : Vérification bout-en-bout & déploiement

- [ ] **Step 1 : Suite de tests complète** — Run: `node --test "test/*.test.js"` → Expected: PASS (dont le plafond 12 fonctions toujours vert, aucun fichier api ajouté).
- [ ] **Step 2 : Pousser** sur `main` (fetch préalable, rebase si besoin, exclure le bruit CRLF `index.html`).
- [ ] **Step 3 : Vérifier le build** Vercel via l'API GitHub (`/commits/<sha>/status`).
- [ ] **Step 4 : Test prod** — sur `/admin` : créer une équipe test avec un compte Riot ; sur l'app (compte client) : la retrouver dans Seasons avec son roster + compte. Supprimer l'équipe test.

---

## Self-review (couverture spec)

- Accès `/admin` + ADMIN_SECRET → Task 4. ✓
- Stockage global versionné `vs_equipes` → Task 1. ✓
- Extension `store.js`, aucune nouvelle fonction → Task 1 (+ Task 6 vérifie le plafond). ✓
- Lecture token OU admin, écriture admin seule → Task 1 + tests Task 2. ✓
- Pré-remplissage Leaguepedia côté admin (proxy ouvert au secret) → Task 3 + Task 4. ✓
- Comptes Riot `Nom#TAG` (tableau, smurfs) → Task 4 (schéma) + Task 5 (affichage). ✓
- Client Seasons lit la base, repli saisie manuelle, Leaguepedia retiré (y compris logos) → Task 5. ✓
- Concurrence à deux (409) → Task 1 (réutilisé) + Task 4 Step 6. ✓
- Hors scope respecté (pas d'auto-scout, pas de validation Riot) → Task 5 Step 5. ✓
