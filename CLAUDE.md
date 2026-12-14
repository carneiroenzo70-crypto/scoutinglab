# VisionScore — contexte projet

Plateforme SaaS B2B de **suivi d'équipe & scouting League of Legends** pour structures esport
(scouting noté « VisionScore™ », CRM de recrutement, roster, avant-match).
Fondateurs : **Enzo** (produit/commercial) et **Mateo** (design/front). Prod : **visionscore.gg**.

---

## ⚠️ Les 5 pièges qui font perdre des heures

### 1. `index.html` est GÉNÉRÉ — ne jamais l'éditer à la main
La vitrine est assemblée par `node _assemble_index.js` à partir de `_landing_markup.html`
+ `_design_ref.html`. **Ces 3 fichiers sont gitignorés** (ils seraient servis publiquement
par Vercel sinon) → ils ne sont donc **pas dans le dépôt cloné**.

- Tu n'as que `index.html` (généré) ? → **N'y touche pas.** Toute modif sera écrasée
  au prochain rebuild. Demande les fichiers sources à Enzo d'abord.
- Tu as les sources ? → édite `_landing_markup.html` / `_assemble_index.js`, puis
  **relance `node _assemble_index.js`**, et commit **seulement `index.html`**.

`app.html` en revanche **EST** la source (fichier unique, versionné) → édition directe OK.

### 2. Limite de 12 Serverless Functions (Vercel Hobby)
Chaque `.js` dans `api/` = 1 fonction. **On est à 12/12 : plus aucune place** (compté le
14/12/2026 ; `canal.js` a repris celle regagnée le 26/08 quand `roster-track.js` a été fusionné dans `api/snapshots.js`, qui reconnaît la
charge utile à sa forme — `body.rosters` est un tableau ; l'ancienne URL reste servie par
une **réécriture** dans `vercel.json`, qui ne consomme aucune fonction). Ajouter un
endpoint fait **échouer le build** (déjà arrivé) — un test compte les fichiers et refuse
de dépasser 12. Solutions : fusionner dans un handler
existant en branchant sur `req.method` (c'est ce qu'on a fait pour
`candidates.js` = GET liste + POST ingestion). Les fichiers préfixés `_` (ex. `_auth.js`)
ne comptent pas.

### 3. Déploiement : `main` → prod automatique
Push sur `main` = mise en ligne sur visionscore.gg. **Le webhook Vercel est capricieux** :
s'il ne se déclenche pas, pousser un commit vide (`git commit --allow-empty -m "relance"`).
Les branches non-`main` donnent un déploiement *preview* (protégé par auth Vercel).

### 4. `curl` est bloqué sur visionscore.gg (403, challenge Vercel)
Pour vérifier un déploiement, exécuter un `fetch()` **depuis le navigateur** :
`fetch('https://visionscore.gg/app?nc='+Date.now()).then(r=>r.text())`.
Vérifier le statut d'un build via l'API GitHub :
`https://api.github.com/repos/carneiroenzo70-crypto/scoutinglab/commits/<sha>/status`.

### 5. Clé API Riot = clé **Personnelle** (100 req / 2 min)
Plafond dur. Un import de 100 parties **inédites** ne peut PAS être rapide tant que Riot
n'accorde pas une clé Production (demande en cours).

**⚠️ Le cron dépassait ce quota d'un facteur cinq (corrigé le 26/08/2026).** `cron-snapshot.js`
émet une requête toutes les 220 ms, soit 4,5/s → **545 sur deux minutes** pour un quota de 100.
Et il le faisait **en silence** : `if (!r.ok) return null` traite un 429 exactement comme une
absence de données, donc le joueur était sauté sans laisser de trace. Arithmétique :
**9 appels par joueur** (compte + league + liste + 6 matchs) = 45 pour un roster de cinq ;
le budget de 100 partait en **11 joueurs**. Deux rosters passaient, trois non.
Désormais :
- **budget compté** (`CRON_BUDGET_RIOT`, défaut 90) — ⚠️ `compteur` vit au niveau du module,
  il est **remis à zéro à chaque invocation** (sinon un démarrage à chaud repart épuisé en
  répondant `ok:true`) ;
- **mode `leger`** pour le vivier de scouting : **2 appels** au lieu de 9 (rang, LP et winrate
  sortent de l'entrée de ligue — inutile de relire six matchs pour des chiffres déjà là) ;
- **rotation** via `vs_track_curseur:<org>:<id>` : on reprend là où le budget s'est épuisé,
  et le relevé du jour est **complété** et non écrasé ;
- **rosters prioritaires** sur le vivier (le cœur payant ne doit pas être privé de budget) ;
- le compte-rendu rend `appels`, `budget`, `budgetEpuise`, `refus429`.

**Cache des matchs (2026-07-19)** : `api/riot.js` met en cache Upstash les ressources
**immuables** (`/lol/match/v5/matches/<id>` et `/timeline` → clé `vs_match:<id>[:tl]`,
TTL 30 j). Un match servi depuis le cache **ne consomme aucun quota Riot** → les
ré-imports sont quasi instantanés (mesuré : 20 matchs en 6 ms contre 4 236 ms).
⚠️ **Ne jamais cacher** les données mouvantes (liste d'IDs `/ids`, entrées de ligue,
compte) — le proxy les marque `X-VS-Cache: bypass`.
Sur `429`, le proxy relaie le `Retry-After` réel de Riot et le client attend ce
délai-là ; `fetchMatchesInBatches` saute sa pause quand tout le lot vient du cache
(compteur `_vsCacheHits`).

**Cadence adaptative (12/10/2026)** : plus aucune pause fixe pensée pour un type de clé.
Le proxy relaie `X-App-Rate-Limit` (le quota que Riot annonce pour la clé), le client le
lit dans `riotFetch` (`_vsRiotQuota`) et `vsPauseRiot(n, defaut)` en déduit la pause entre
deux lots — jamais plus longue que l'ancienne (1400 ms). Clé Personnelle → 375 ms par lot
de 5 puis attente sur 429 ; clé à quota Production → 150 ms. La fenêtre de calibrage
affiche le quota lu et la durée estimée (`eliteQuotaMaj`). Ne pas réécrire un quota en dur.

**Proxy `/api/riot` (12/10/2026)** : il ne décode l'adresse **qu'une fois** (Vercel a déjà
décodé `req.query` ; un second décodage changeait `%23` en `#`, donc en fragment : un tag
saisi « #0601 » partait en `…/by-riot-id/Pseudo/` → 403 de Riot). Et la clé ne part **que**
vers `*.api.riotgames.com` ; `api.lolpros.gg` est relayé sans clé, tout autre hôte → 400.
Côté client, tout tag passe par `vsTagPropre()` (le « # » ne fait pas partie du tag).

---

## Architecture

```
app.html          SPA monofichier (~27 000 lignes, plusieurs <script> inline) — LE produit
index.html        vitrine GÉNÉRÉE (cf. piège n°1)
admin.html        /admin — gestion des comptes (protégé par ADMIN_SECRET)
presentation.html /presentation — one-pager commercial
api/*.js          fonctions serverless Vercel (zéro dépendance npm)
api/_auth.js      auth maison : scrypt + token HMAC + helper Upstash + ingestKey
test/*.test.js    tests API (runner intégré Node, aucune dépendance)
docs/             documentation du projet (point d'entrée : README.md), tenue par test/docs.test.js
docs/superpowers/ specs & plans des chantiers (historiques, non tenus à jour)
tools/dev/        serveur local complet sans secret (node tools/dev/serveur.js)
tools/doc/        carte du code (node tools/doc/generer.js)
tools/equipes/    mise à jour du socle api/_equipes-seed.js
```

**Stockage** : Upstash Redis (REST). Auth maison (pas de lib) : mots de passe **scrypt**,
tokens **HMAC-SHA256** signés avec expiration. Env Vercel : `SESSION_SECRET`, `ADMIN_SECRET`,
`UPSTASH_URL`, `UPSTASH_TOKEN`, `RIOT_API_KEY`, `CRON_SECRET` (liste complète : `docs/EXPLOITATION.md`).

### Données par structure (multi-tenant, livré 19/07/2026 · couche `org` 28/07/2026)
**Les données appartiennent à une STRUCTURE, pas à un compte.** Plusieurs comptes coach
peuvent être rattachés à la même structure et voient alors exactement les mêmes données
(pas de système de rôles : un coach a les mêmes droits que le compte principal).

- Chaque utilisateur porte un champ **`org`**. **Repli capital** : `org` absent → le compte
  est sa propre structure (`orgOfUser` / `orgOfToken` dans `api/_auth.js`). C'est ce qui a
  permis d'introduire la couche sans aucune migration de données — et c'est indispensable
  côté token, car les tokens déjà émis (30 j) ne contiennent pas `org`.
- Créer un compte coach : `POST /api/admin-users` avec `org` = identifiant de la structure
  (champ « Structure » sur `/admin`). Vide → compte autonome.
- Clés Upstash : `vs_data:<org>:{fiches|rosters|crm|structures|seasons}`, `vs_candidates:<org>`,
  `vs_snaps:<org>:<rosterId>`, `vs_track:<org>`. **L'org vient toujours du token côté serveur,
  jamais du client.**
- `api/session.js` refuse (401) un token dont l'`org` ne correspond plus à celle du compte,
  pour éviter de lire une structure et d'afficher le lien d'ingestion d'une autre.
- ✅ **Écriture concurrente (corrigé le 26/08/2026)** — c'était la « limite connue » la plus
  coûteuse : le PUT écrivait le domaine **en bloc, dernier écrivain gagne**, et deux coachs
  d'une même structure se détruisaient mutuellement du travail **sans le moindre signal**.
  Chaque domaine porte maintenant une **version** dans une clé voisine `vs_data:<org>:<dom>:v` :
  - `GET` rend les données **et** `__versions` dans le **même MGET** (deux appels séparés
    laisseraient une écriture s'intercaler et fabriqueraient un faux conflit) ;
  - `PUT {domain, data, version}` compare-et-écrit **atomiquement** (script Lua `EVAL`),
    avec un repli non atomique annoncé dans la réponse (`atomique:false`) si l'exécution de
    script n'était pas disponible — un repli silencieux ferait croire à une garantie
    qu'on n'a pas ;
  - version périmée → **409** `{conflit, version, data}`, l'état courant étant joint pour
    que le client fusionne sans avoir à relire.
  - **Transition** : un PUT **sans** `version` (onglet ouvert avant le déploiement) écrit
    encore à l'aveugle et incrémente le compteur. À retirer quand plus aucun ancien onglet
    ne tourne.
  Côté client, `vsStore` garde `bases[domaine]` (l'état de la dernière synchro) et fusionne
  à **trois sources** sur 409 (`vsFusionDomaine`), **par élément** grâce aux `id` : deux
  coachs qui ajoutent chacun un prospect gardent les deux, sans question posée. Les cas
  indécidables remontent en toast au lieu de rester dans le code.
- Endpoint unique `api/store.js` : `GET ?domains=…` + `PUT {domain,data,version}`.
- Client : module **`vsStore`** dans `app.html` (près de `vsLogout`) — le `localStorage`
  n'est qu'un **cache**, le serveur est la source de vérité. `vsStore.save(domain)` est
  débouncé ~1 s ; `loadAll()` tourne au boot. Migration douce au 1er login.
- Garde-fou : le cache local est estampillé `vs_cache_owner` (par **structure**) et **purgé**
  si une autre structure se connecte sur le même navigateur (sinon fuite de données entre
  clients). Deux coachs d'une même structure ne se purgent pas — ils partagent ces données.
- **Si tu ajoutes un nouveau type de données persistantes** : l'ajouter à `VS_STORE_DOMAINS`
  ET appeler `vsStore.save('<domaine>')` après chaque écriture localStorage, sinon la donnée
  ne suivra pas le compte d'un appareil à l'autre.

Spec détaillée : `docs/superpowers/specs/2026-07-19-multitenant-storage-design.md`.

### Analyse SoloQ des fiches admin (API Riot, 14/12/2026)

Bouton « Analyser » dans la section SoloQ d'une fiche (`/admin` → Joueurs), et « Analyser la
SoloQ des joueurs affichés » pour la liste filtrée. Le navigateur passe par `/api/riot`
(qui accepte `X-Admin-Secret` en plus du token), agrège avec `soloq-riot.js` (fonctions
pures, testées) et n'enregistre que le résultat.
- **Stockage à part** : hash Upstash `vs_soloq_riot`, un champ par joueur (`PUT` domaine
  `soloq-riot`), jamais dans `vs_equipes` (réécrit en bloc, borné à 1 Mo).
- ⚠️ **Les appels `/admin` lisent le cache des matchs mais n'y écrivent pas** : des milliers
  de parties et de timelines satureraient la base des clients.
- **Uniquement les parties au poste du joueur en compétition** (`players[].role`) : Riot ne
  filtre pas par poste, on remonte donc jusqu'à `MAX_LUES` (200) parties pour en réunir
  `MAX_PARTIES` (60 : 100 était trop long à charger). ≈ 145 requêtes par joueur avec les
  timelines, 2 à 4 min. Une analyse sur un échantillon plus petit ou un autre poste n'est pas affichée et redevient « à refaire ». En masse,
  la cadence suit le quota annoncé et n'en prend que 60 % : les coachs partagent la clé.
- Les `encrypted_puuid` de lolpros sont chiffrés pour LEUR clé : repasser par `account-v1`.

---

## Tests & vérification

- **API** : `node --test "test/*.test.js"` (⚠️ `node --test test/` échoue sur Windows,
  utiliser le glob). Les tests simulent Upstash en remplaçant `global.fetch` — aucun réseau.
- **Client** : pas de runner JS ; on vérifie par **assertions DOM dans le navigateur**
  (serveur local `node tools/dev/serveur.js`, compte `demo@local.test` / `visionscore`, puis assertions via la console/outil navigateur).
  Note : `requestAnimationFrame` ne se déclenche pas dans ce contexte → utiliser `setTimeout`.
- Toujours vérifier un déploiement en ligne après push (cf. piège n°4).
- **Documentation** : `test/docs.test.js` échoue si une route, une variable d'environnement, une clé
  de base, un écran ou une fonction n'est plus documenté. Après avoir ajouté ou renommé une fonction :
  `node tools/doc/generer.js`.

---

## Règles produit & marque (non négociables)

- ❌ **Jamais le mot « semi-pro »** dans le marketing/la vitrine (positionnement : structures
  esport professionnelles). Le terme existe dans le moteur de scoring interne — ne pas
  l'exposer à l'écran ni dans une capture.
- ❌ **Jamais de faux témoignages, faux logos clients, fausses métriques.** Aucune preuve
  sociale inventée.
- ❌ **Jamais demander un mot de passe Riot** dans le produit (CGU Riot, phishing, RGPD).
  Seule voie légitime : RSO/OAuth.
- ❌ L'image 3D du jeu ne peut jamais être affichée dans une page web (contrainte Riot).
- ✅ Design : charte sombre « forêt/émeraude », police d'affichage **Aquavit**, tokens CSS
  `--vs-*`. Icônes SVG au trait, **pas d'emojis** dans l'UI produit.

---

## État des modules

| Module | État |
|---|---|
| Players (fiche joueur, graphiques, carte, historique) | ✅ en service |
| Scouting (pipeline, candidatures, structures, matching, Top 30, Comparer) | ✅ en service |
| Roster | ✅ en service |
| Candidatures | ✅ par compte — chaque structure branche son Google Form sur `/api/candidates?to=<ingestKey>` (code visible dans l'onglet) |
| Avant-match | 🟠 marche, mais fragile (rate-limit Leaguepedia) |
| Salle de draft (préparation + live) | ✅ moteur de règles testé ; méta et pools adverses désormais **datés** (cf. ci-dessous) |
| Analyse vidéo / scrim | 🔴 **en pause** — non vendable en l'état, Enzo explore la question avec Riot. Ne pas relancer ce chantier sans demande explicite. |
| Stripe / paiement | ⚪ scaffold dormant (facturation manuelle) — cf. `docs/STRIPE_SETUP.md` |

### ⏱️ La méta de draft est DATÉE — ne jamais réintroduire un agrégat sans fenêtre

Corrigé le 14/09/2026. Trois défauts se cumulaient dans la salle de draft, tous muets :

- la requête méta triait sur `order_by=OverviewPage DESC`, c'est-à-dire par ordre
  **alphabétique** de nom de split. Pour la LEC (Winter/Spring/Summer), « Winter »
  passait en tête : les 300 lignes remontées étaient celles de **janvier** ;
- **aucune borne de date** : une game du premier patch de l'année pesait autant
  qu'une game du patch courant dans les contres, synergies et priorités ;
- le **pool adverse** se limitait aux 20 dernières games, sans borne d'âge — pour un
  remplaçant, ces 20 games couvrent un an et le « pool » affiché datait du printemps.

Désormais : `DL_META_SOURCES` (ligues majeures + internationaux + LFL/EMEA Masters,
**sans année en dur** — une année figée cesserait silencieusement de remonter quoi que
ce soit au 1er janvier), tri sur `DateTime_UTC`, fenêtre de `DL_META_FENETRE` jours avec
repli **annoncé** sur `DL_META_FENETRE_LARGE` quand l'échantillon ne tient pas, et
`champPoolRecent` (`PM_POOL_FRAIS` jours) à côté du pool complet. Chaque chiffre affiché
porte sa provenance (`dlMetaProvenance`) et chaque pool porte son âge — avec trois états
distincts : fenêtre tenue, échantillon récent trop mince, aucune game récente. Les
confondre affichait « rien de récent » à côté d'un pool vieux de cinq jours.

Le rôle d'un champion vient de la **compétition** quand elle a parlé (`dlMetaRolePro`,
majorité **stricte** sur ≥ `DL_META_MIN_ROLE` games) ; `SS_CHAMP_ROLE` (relevé op.gg figé
à un patch, et qui décrit la SoloQ) n'est plus que le repli pour les champions que
personne ne joue en compétition. Un seul point d'entrée : `dlRoleChamp()`.

Garde-fous : `test/draft-meta.test.js` refuse le retour du tri alphabétique,
l'absence de borne de date et une année écrite en dur.

### 🧭 « Nous », dans la salle de draft, est une donnée — pas le côté bleu

Le client faisait `dlRoleOf('blue')` en dur pour décider qui était « nous ». Un staff
qui drafte **côté rouge** voyait donc ses propres picks traités comme ceux de
l'adversaire : les contres étaient calculés contre sa propre équipe, les synergies
cherchées dans le camp d'en face, et **rien ne le signalait**.

`draft-engine.js` porte maintenant `notreCote` (réglable dans le lobby, indépendamment
de l'ordre de draft — First Selection oblige), avec `VSDraft.notreCote(state)` /
`coteAdverse(state)` en lecture **tolérante** : un état sérialisé avant le déploiement
rend `'blue'` plutôt que `undefined`, sinon les deux camps deviendraient « pas nous ».
Côté client, un seul point d'entrée : `dlRoleNous()` / `dlRoleEux()`.

### Ce que la salle de draft dit au coach (et ce qu'elle refuse de dire)

- **Lecture de composition** : part physique/magique des deux camps, portée, classes.
  La part de dégâts vient de `vsTheorycraft.matchupDepuisCompo` — les `typeDegats` sont
  lus dans les **fichiers du jeu**. ⚠️ Ne jamais écrire une seconde table de types :
  elle divergerait au premier patch. Les classes viennent des `tags` Data Dragon
  (`ssChampList` les conserve désormais). Le moteur (~1 Mo) est chargé **à l'entrée de
  la salle**, en arrière-plan ; la draft fonctionne entièrement sans lui.
- **Alertes** : aucune sous 3 picks, chacune porte son seuil et son motif.
- **Conseil** (`dlConseilBans` / `dlConseilPicks`) : ⚠️ **aucun score composite**, jamais.
  C'était la tentation évidente ; un « 87 » ne se défend pas en réunion d'avant-match.
  La règle de tri est **écrite à l'écran** et chaque proposition porte ses données brutes.
- **Seuils d'honnêteté** : `DL_CONTRE_MIN` (3 games) pour un contre, `DL_WR_MIN_GAMES`
  (3) avant d'afficher un pourcentage, `DL_POOL_MIN_GAMES` (2) pour entrer dans la liste
  de bans. En dessous : on montre le volume et on tait le pourcentage.
  Le brief d'avant-match (`ssMatchupBrief`) suit les mêmes règles depuis le 30/09/2026 :
  ban = champion gagnant le plus joué (≥ `DL_WR_MIN_GAMES` games, ≥ 50 %), point faible
  = ≥ `SS_BRIEF_MIN_FAIBLE` (5) games sous 45 %, pas de % sous le seuil (`ssChampStat`).

### 🗂️ Historique des drafts (Draft live → Google Sheets)

Chaque game **terminée** en Draft live est archivée automatiquement dans le domaine
`seasons`, liste **`draftsLive` au premier niveau** (pas dans le match) — donc partagée
entre coachs de la structure. Point d'archivage unique : `dlArchiver()` dans `dlRender`,
par où passent l'état local ET l'état reçu du serveur de salle.

- ⚠️ **Enregistrement strictement déterministe** : `id` = hash(match, game, séquence,
  `finishedAt`). `finishedAt` est posé par **le moteur**, donc par le serveur en salle
  partagée : deux coachs écrivent le même élément, et `vsFusionValeur` (qui descend par
  `id` dans les listes) le reconnaît comme identique. Ne jamais y mettre l'horloge du
  navigateur — ça fabriquerait un conflit, ou deux copies de la même draft.
- ⚠️ **Le Worker WebSocket importe `draft-engine.js` au build** (`ws-server/src/index.js`) :
  il faut le **redéployer** pour que `finishedAt` existe en salle partagée. Sans ça les
  ids restent déterministes, mais deux drafts identiques rejouées fusionnent en une.
- Export : une ligne par game, 31 colonnes (`DL_HISTO_COLONNES`) — « Copier pour Google
  Sheets » (TSV, collage direct) et CSV (`ssTelechargerCsv`, BOM UTF-8). Colonne `Type`
  = « Simulation » : ne jamais confondre avec une draft officielle. Emplacement perdu au
  chrono = « (vide) », jamais sauté (ça décalerait les colonnes).
- Tests : `test/draft-historique.test.js`.

**Vitesse d'import (fait le 19/07/2026)** : cache serveur des matchs + back-off honnête
sur 429 — voir piège n°5. Depuis le 12/10/2026 la pause entre lots
suit le quota annoncé par Riot (`vsPauseRiot`) : avec une clé à quota Production, les
imports de 100/200 parties s'accélèrent d'eux-mêmes, sans rien retirer dans le code.

---

## Noms du menu (renommés le 30/09/2026)

Menu : **Seasons · Analytics · Players · Scouting**.
- **Players** = l'ancien « Scouting » : fiche joueur, graphiques, carte, historique
  (panneaux `scout`, `graphs`, `map`, `history` ; adresses `#/players/…`).
- **Scouting** = l'ancien « CRM Agent » : pipeline (onglet d'entrée), candidatures,
  structures, matching, Top 30, Comparer (panneaux `crm`, `top50`, `analyse` ;
  adresses `#/scouting/…`).
- Les identifiants internes n'ont PAS changé (`crm*`, `nav-crm`, `nav-scout`,
  clés `spes_crm_*`, domaine `crm`) : ne pas les renommer, ça casserait le stockage.
- Les anciennes adresses (`#/crm/…`, `#/scouting/carte…`) sont des alias du routeur,
  réécrites vers la nouvelle forme sans entrée d'historique.
- Dans l'UI on dit « pipeline », plus « CRM ».

**Échelle du VisionScore (décidé le 30/09/2026)** : calculé sur 10 (`globalScore`),
**toujours affiché sur 100** (fiche, Top 30, historique, pipeline, comparateur, PDF).
Passer par `vsNote100()` (accepte les deux échelles : ≤ 10 = sur 10). Les 5 dimensions
du radar restent sur 10. `anScoreColor` accepte aussi les deux échelles.

**Barèmes élite → `scoreElite()` (01/10/2026)** : les seuils `ELITE_SEUILS_LIVRES` sont les
centiles p10/p35/p70/p95 du HAUT du Challenger. Ne jamais les repasser à `scoreAbsolu`
(qui lit « mauvais/moyen/bon/élite » : p10 → 3/10, tout le vivier Diamant–GM écrasé entre
0 et 3). `ELITE_ECHELLE` : p10 → 7, p35 → 8, p70 → 9, p95 → 10, puis −1,6 pt par 10 %
sous le plancher. Le Top 30 (`calcProspectScore`, `ABS_THR`) a encore son propre barème
historique : ses notes diffèrent de la fiche pour un même joueur (chantier ouvert).

⚠️ **Les seuils livrés sont à RE-MESURER** (constat du 01/10/2026). L'ancien calibrage notait
tous les joueurs croisés dans 196 parties (888/898 vus une fois, tassés vers la moyenne) :
le « 95e centile » ADC valait 8,34 CS/min, alors que Caliste (KC, 34e EUW) tourne à 9,7 sur
685 parties. `eliteBuild` est corrigé (seuls les joueurs du classement, ≥ `ELITE_MIN_PARTIES`
parties à leur poste, sans lissage).

**État au 13/10/2026 — un seul relevé pour les cinq postes** dans `ELITE_SEUILS_LIVRES` :
237 joueurs Challenger EUW + Corée, 2 296 parties, 393 seuils (Top 28 · Jgl 50 · Mid 81 ·
ADC 48 · Sup 30 joueurs). ADC : CS/min `[8.08, 8.55, 9.18, 9.68]`, dégâts/min
`[821.6, 864.6, 963.2, 1085.1]`.
- `eliteBuild` **complète** tout seul : tant qu'un poste est sous `ELITE_MIN_JOUEURS` (25),
  il descend dans le classement par tranches de `ELITE_TRANCHE` (jusqu'à
  `ELITE_LADDER_MAX`) ; le résultat porte `parPoste` / `incomplets`.
- Pour re-mesurer : `/app?calibrage=1` → `vsCalibrer()`, puis remplacer **les cinq postes
  d'un coup** par l'export. Ne jamais mélanger deux relevés (fait par nécessité le 12/10,
  Top et Sup y étaient restés sur l'ancien barème tassé).
- Seul Enzo peut le lancer (session prod) ; sa clé Riot est à 100 requêtes / 2 min.
- **Indicateurs où le bas est bon** (`inv:true` : `deathsByEnemyChamps`, `maxKillDeficit`) :
  `advScore` passe par `scoreEliteInv()`. Avant le 13/10, dès qu'un seuil élite existait,
  `inv` était ignoré et mourir davantage faisait monter la note.
- La note globale reste ancrée sur le rang (`RANK_ANCHOR` + stats × 0,30, plafonnée à 10) :
  un très bon Challenger affiche 100 même si ses notes de détail vont de 9,3 à 10.

**Indicateurs suivis → où lire leurs valeurs (13/10/2026)** : `#advanced-card` est un
`<details>` **ouvert par défaut** (choix d'Enzo : « ils doivent apparaître »), repliable —
seul le choix de le replier est retenu, par navigateur (`vs_adv_replie`) — placé sous les
cinq dimensions (« Détail des indicateurs suivis »). Il avait été masqué en entier par un `display:none !important` (07–08/2026,
« pas 70 barres ») : on pouvait alors cocher 80 indicateurs sans jamais voir une seule
valeur — seule une ligne de synthèse par dimension en témoignait. Ne pas le remasquer.
La ligne « Indicateurs suivis (N ind.) » des dimensions porte un lien `advVoirDetail()` ;
« Appliquer » recalcule la note (`buildAllDims`) et ouvre le détail. Les indicateurs
ajoutés hors blocs du poste sont rangés par thème (« Ajoutés · Combat »…).

**Fiche démo = joueur RÉEL** (KC NEXT ADKING#EUW / Caliste) : uniquement des chiffres sourcés
(Leaguepedia, u.gg, Mobalytics), datés dans le code. Ne jamais y ajouter une valeur inventée.

## Conventions

- Zéro dépendance npm côté API (crypto natif + `fetch`). Ne pas introduire de framework.
- **Aucun script tiers.** chart.js, jspdf, jspdf-autotable et pdf-lib venaient de trois CDN
  et s'exécutaient sans contrôle dans une page authentifiée. Des empreintes SRI ont d'abord
  été posées (26/08/2026), puis les fichiers ont été **hébergés dans `assets/vendor/`** le
  même jour : le SRI réglait la compromission d'un CDN, **pas son indisponibilité** — unpkg
  en panne et l'export PDF mourait. Origines, versions et licences : `assets/vendor/LICENCES.md`
  (MIT ×3, Apache-2.0 pour pdf-lib ; fichiers inchangés, en-têtes de licence intacts).
  Deux tests l'imposent : aucun `<script src="https://…">`, et chaque fichier référencé
  existe bien sur le disque. Si un CDN devait revenir, `integrity` + `crossorigin` restent
  exigés par un troisième test.
  ⚠️ **La version est dans le NOM du fichier**, parce que `vercel.json` pose un cache
  **immuable d'un an** sur `/assets/vendor/`. Monter une version = **nouveau nom de fichier**
  + balise mise à jour + ancien supprimé. Remplacer le contenu à nom constant ferait servir
  l'ancienne version pendant un an.
- Commentaires et libellés UI **en français**.
- Suivre les patterns existants (`rankIcon()`, `anScoreColor()`, `anEsc()`, tokens `--vs-*`)
  plutôt que réinventer.
- `app.html` est énorme : lire la zone concernée avant d'éditer, et viser des ancres de
  remplacement **uniques** (plusieurs fonctions se ressemblent).
- Ne jamais commiter `commercial/` (documents internes) ni les sources gitignorées.
