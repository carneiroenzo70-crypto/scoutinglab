# Architecture

## Vue d'ensemble

```mermaid
flowchart LR
  coach([Coach]) --> app["app.html<br/>navigateur"]
  admin([Fondateurs]) --> adm["admin.html"]
  app -->|jeton| api["api/*.js<br/>Vercel"]
  adm -->|secret admin| api
  api --> db[("Upstash Redis")]
  api --> riot["API Riot"]
  api --> lp["Leaguepedia"]
  api --> disc["Discord"]
  cron["Tâche quotidienne<br/>6 h UTC"] --> api
  app <-->|WebSocket| ws["ws-server<br/>Cloudflare"]
  form["Google Form d'une structure"] --> api
```

| Partie | Rôle | Technologie |
|---|---|---|
| `app.html` | Toute l'application : écrans, calculs, graphiques | HTML, CSS et JavaScript sans framework |
| `admin.html` | Comptes clients, base d'équipes et de joueurs | Idem |
| `api/` | Identité, stockage, passerelles vers les services externes | Fonctions Node sur Vercel, sans dépendance |
| `ws-server/` | Salles de draft partagées | Cloudflare Worker, un Durable Object par salle |
| Base de données | Comptes et données des structures | Upstash Redis, appelé en HTTP |

Il n'y a ni compilation, ni gestionnaire de paquets, ni framework. Un fichier modifié est un fichier en
ligne. Le seul `package.json` est celui de `ws-server/`, pour l'outil de déploiement de Cloudflare.

## Se connecter

```mermaid
sequenceDiagram
  participant N as Navigateur
  participant L as /api/login
  participant S as /api/session
  N->>L: identifiant, mot de passe
  L-->>N: jeton signé (1 jour, ou 30 jours)
  Note over N: gardé dans vs_token
  N->>S: jeton, à l'ouverture et au retour sur l'onglet
  S-->>N: 200, ou 401/403 → déconnexion
```

- Mots de passe chiffrés avec scrypt. Jeton signé HMAC-SHA256 avec `SESSION_SECRET`, sans rien stocker côté
  serveur.
- Le jeton contient `u` (compte), `org` (structure), `label`, `plan`, `exp`. La structure vient **toujours**
  du jeton, jamais d'un paramètre envoyé par le navigateur.
- `/admin` ne passe pas par là : il envoie `X-Admin-Secret` à chaque appel.

## Enregistrer sans perdre le travail d'un autre coach

Les données appartiennent à la structure, pas au compte. Deux coachs peuvent donc écrire en même temps.

```mermaid
sequenceDiagram
  participant A as Coach A
  participant S as /api/store
  participant B as Coach B
  A->>S: lit (version 4)
  B->>S: lit (version 4)
  B->>S: écrit, « je partais de la 4 »
  S-->>B: accepté, version 5
  A->>S: écrit, « je partais de la 4 »
  S-->>A: 409, voici la version 5
  Note over A: fusionne base + sien + autre
  A->>S: écrit, « je partais de la 5 »
  S-->>A: accepté, version 6
```

Le navigateur garde une copie locale (`localStorage`) et l'envoie une seconde après la dernière modification.
La fusion se fait élément par élément grâce à leur `id` : c'est pourquoi **tout objet d'une liste enregistrée
doit avoir un `id`**. Code : `vsStore` et `vsFusionDomaine` dans `app.html`, `ecrireAvecRepli` dans
`api/store.js`.

## Draft partagée

`draft-engine.js` contient les règles et tourne **aux deux endroits**. Le navigateur propose une action, le
serveur l'applique avec le même fichier et diffuse le nouvel état. Un client trafiqué ne peut donc pas
imposer une draft impossible. Sans connexion, la draft fonctionne seule en local.

Modifier `draft-engine.js` impose de déployer **aussi** `ws-server/`
([procédure](EXPLOITATION.md#déployer-le-serveur-temps-réel)).

## Parler aux services externes

Le navigateur n'appelle jamais Riot ni Leaguepedia directement.

- **`/api/riot`** ajoute la clé, refuse toute adresse hors Riot et LoLPros, garde les parties terminées
  30 jours. Une partie servie par ce cache ne consomme pas de quota.
- **`/api/lp`** garde les réponses 6 heures et réessaie quand Leaguepedia limite les appels.
- **Cadence** : le client lit le quota annoncé par Riot et règle son rythme dessus. Ne jamais écrire une
  pause fixe en dur.

## Choix structurants

| Choix | Raison | Prix à payer |
|---|---|---|
| Un seul fichier `app.html` | Aucune compilation, mise en ligne immédiate | Fichier très long, d'où la [carte du code](CARTE-DU-CODE.md) |
| Aucune dépendance côté serveur | Rien à mettre à jour, pas de faille importée | Signature et chiffrement écrits à la main avec `crypto` |
| Redis plutôt qu'une base relationnelle | Offre simple, accessible en HTTP | Pas de requête croisée ; un domaine se lit et s'écrit en bloc (1 Mo au plus) |
| Bibliothèques hébergées chez nous | Ne dépend pas d'un service tiers, rien ne s'exécute sans contrôle | Mises à jour manuelles |
| Cloudflare pour le temps réel | Vercel ne garde pas de connexion ouverte | Un second déploiement à ne pas oublier |
| Données de compétition figées dans le dépôt | Toujours disponibles, même si la source tombe | À rafraîchir à la main ([procédure](ADMIN.md#mettre-à-jour-le-socle)) |

Les raisonnements complets sont dans les études de [docs/superpowers/specs/](superpowers/specs/).
