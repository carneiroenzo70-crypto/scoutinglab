# API

Les routes sont dans `api/`, un fichier par route. Réponses en JSON, erreurs sous la forme `{ "error": "…" }`.

## Identification

| Type | En-tête | Utilisé par |
|---|---|---|
| Jeton | `Authorization: Bearer <jeton>` | L'application |
| Admin | `X-Admin-Secret: <ADMIN_SECRET>` | `/admin` |
| Tâche planifiée | `Authorization: Bearer <CRON_SECRET>` | Vercel |

Codes communs : `400` demande invalide, `401` jeton absent ou expiré, `403` secret refusé ou compte désactivé,
`405` méthode non prévue, `500` erreur interne.

Essayer une route en local (serveur lancé avec `node tools/dev/serveur.js`) :

```bash
curl -X POST http://localhost:8790/api/login -H "Content-Type: application/json" \
     -d '{"username":"demo@local.test","password":"visionscore"}'
```

En production, `curl` est bloqué par la protection de Vercel (403) : passer par la console du navigateur.

## Comptes

### `POST /api/login`
Corps : `{ username, password, remember }`. Réponse : `{ token, username, org, label, plan, expiresIn }`.
Jeton valable 1 jour, ou 30 jours avec `remember`. Après 8 échecs depuis une même adresse IP : `429` pendant
10 minutes.

### `GET /api/session` — jeton
Vérifie que le compte existe, est actif et appartient toujours à la même structure.
Réponse : `{ ok, plan, label, org, ingestKey }`. `ingestKey` sert à construire le lien de candidature.
Si la base est injoignable : `200` avec `degraded: true`, pour ne déconnecter personne à tort.

### `/api/admin-users` — admin

| Méthode | Corps | Effet |
|---|---|---|
| `GET` | | Liste les comptes, sans mot de passe |
| `POST` | `{ username, password, label, plan, org }` | Crée un compte. `plan` : `starter`, `pro`, `elite`. `org` vide : compte autonome |
| `PATCH` | `{ username, active }` ou `{ username, org }` | Active, désactive ou rattache à une autre structure |
| `DELETE` | `{ username }` | Supprime le compte. Les données de la structure restent en base |

⚠️ `POST` sur un identifiant existant **remplace tout le compte**. C'est aujourd'hui la seule façon de changer
un mot de passe : renvoyer aussi `label`, `plan` et `org`, sinon ils reviennent à leur valeur par défaut.

## Données

### `GET /api/store?domains=fiches,rosters` — jeton
Rend chaque domaine demandé et `__versions`. Domaines : voir [Données](DONNEES.md#domaines-par-structure).
`equipes` est lisible par tous les comptes.

### `PUT /api/store` — jeton
Corps : `{ domain, data, version }`, où `version` est celle reçue à la lecture.

| Réponse | Sens |
|---|---|
| `200 { ok, version }` | Enregistré |
| `409 { conflit, version, data }` | Quelqu'un a écrit entre-temps : fusionner avec `data` puis renvoyer |
| `413` | Plus de 1 Mo |

`atomique: false` dans la réponse signale que l'écriture est passée par le chemin de secours.

### `PUT /api/store` — admin
- `{ domain: "equipes", data, version }` : la base d'équipes, commune à tous les clients.
- `{ domain: "soloq-riot", cle, data }` : l'analyse SoloQ d'un joueur. `cle` au format `p:<joueur>`, 16 Ko au plus.

`GET /api/store?domains=equipes` avec le secret admin rend aussi `soloqRiot`.

### `/api/snapshots` — jeton (répond aussi à `/api/roster-track`)

| Méthode | Entrée | Effet |
|---|---|---|
| `GET` | `?roster=<id>` | Les relevés d'un roster, 90 au plus |
| `POST` | `{ rosterId, snapshot }` | Ajoute un relevé |
| `POST` | `{ rosters: [...] }` | Déclare les joueurs à suivre chaque jour. `leger: true` pour un vivier (40 joueurs au lieu de 5) |

### `/api/candidates`

| Méthode | Accès | Effet |
|---|---|---|
| `POST ?to=<ingestKey>` | Public | Dépose une candidature : `{ pseudo, tag, pays, role, age, rank, experience, contact }` |
| `GET` | Jeton | Les candidatures de la structure |

## Passerelles

### `GET /api/riot?url=<adresse encodée>` — jeton ou admin
Hôtes acceptés : `*.api.riotgames.com` (la clé est ajoutée) et `api.lolpros.gg` (sans clé).
En-têtes rendus : `X-VS-Cache` (`hit`, `miss`, `bypass`), `X-App-Rate-Limit`, et `Retry-After` avec un `429`.
Les parties terminées et leurs timelines sont gardées 30 jours, sauf pour les appels de `/admin`.

### `GET /api/lp?url=<adresse encodée>` — jeton ou admin
Hôte accepté : `lol.fandom.com`. Réponses non vides gardées 6 heures. `503` après quatre essais.

### `/api/canal` — jeton
Le salon Discord du staff.

| Méthode | Corps | Effet |
|---|---|---|
| `GET` | | `{ configure, libelle, nom, par, le }`. Jamais l'adresse du webhook : la détenir suffit pour publier |
| `PUT` | `{ url, libelle }` | Vérifie le webhook auprès de Discord puis l'enregistre |
| `POST` | `{ texte, titre }` | Publie, en découpant au-delà de 2 000 caractères |
| `DELETE` | | Oublie le salon |

## Automatique et en sommeil

### `GET /api/cron-snapshot` — tâche planifiée
Tous les jours à 6 h UTC. Relève les joueurs suivis : rosters d'abord (9 appels Riot par joueur), puis
viviers (2 appels, à tour de rôle d'un jour à l'autre). S'arrête à `CRON_BUDGET_RIOT` appels.
Réponse : `{ ok, users, rosters, players, prospects, appels, budget, budgetEpuise, refus429 }`.

### `POST /api/checkout` et `POST /api/stripe-webhook`
Paiement Stripe. Répondent `503` tant que les variables ne sont pas posées ([guide](STRIPE_SETUP.md)).

## Serveur temps réel

`wss://visionscore-draft.visiondraft.workers.dev/room/<id>?token=<jeton>&bo=<1|3|5>`

La première structure qui ouvre une salle en devient propriétaire ; les autres reçoivent `403`.

| Sens | Message |
|---|---|
| Vers le serveur | `{ type: "op", op }`, `{ type: "cursor", x, y }` |
| Vers le navigateur | `state`, `presence`, `cursor`, `error` |

Opérations : `start`, `select`, `timeout`, `nextGame`, `replay`, `configure` (voir `apply` dans
`draft-engine.js`). `GET /health` répond `ok`.

## Ajouter une route

Le maximum de 12 fonctions est atteint : ajouter un cas dans un fichier existant, selon la méthode ou la forme
du corps, comme `snapshots.js`. Au besoin, garder une adresse parlante avec une réécriture dans `vercel.json`.
Les fichiers préfixés par `_` ne comptent pas. Puis : un test dans `test/`, une section ici.
