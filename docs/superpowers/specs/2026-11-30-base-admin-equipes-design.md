# Base d'équipes administrée — design

*2026-11-30*

## Problème

Dans l'outil **Seasons**, quand un client ajoute un match, le roster adverse et les profils
joueurs sont récupérés en direct depuis Leaguepedia. Deux limites :

1. **Pas de comptes Riot / Solo Q.** Leaguepedia donne les pseudos compétitifs et les rôles,
   mais pas les comptes Solo Q des joueurs — or c'est ce qui permettrait de scouter l'adversaire.
2. **Dépendance à une source externe fragile et cachée.** Le parcours client tape Leaguepedia
   en direct (rate-limit, 403 logos), alors que la règle de marque impose de **cacher** cette source.

**Objectif** : une **base d'équipes administrée** par Enzo et Mateo (pseudos, rôles, logos **et
comptes Riot**), qui devient la source des profils chargés par les clients dans Seasons.

## Décisions de cadrage (validées avec Enzo)

- **Accès / emplacement** : une nouvelle section **dans la page `/admin`** existante, gardée par
  le **même `ADMIN_SECRET`** que la gestion des comptes. Pas de nouveau mécanisme d'auth, pas de
  modèle utilisateur à changer.
- **Alimentation** : **pré-remplir depuis Leaguepedia** (nom, logo, région, roster) puis l'admin
  ajoute/corrige **les comptes Riot** et valide.
- **Côté client** : **base uniquement**. Seasons lit la base administrée ; si l'équipe n'y est
  pas, le client la saisit **à la main** (flux de saisie manuelle du roster déjà existant).
  → Leaguepedia **disparaît du parcours client** (plus fiable + source cachée).
- **Comptes Riot** : stockés en simple `Nom#TAG` + serveur. **Aucune validation Riot à la saisie**
  (zéro consommation de quota). La résolution se fera plus tard, côté scouting.

## Contraintes dures (du projet)

- **12/12 fonctions serverless** (Vercel Hobby, test `test/app-html.test.js`). **Interdiction
  d'ajouter un `api/*.js`.** → on **étend `store.js`**, aucun nouveau fichier.
- **Données globales**, pas par structure : la base est partagée par tous les clients → clés
  Upstash **globales** `vs_ref:*`, jamais `vs_data:<org>:*`.
- `index.html` généré, Leaguepedia toujours via le proxy `/api/lp`, libellés FR, pas d'emoji
  dans l'UI produit, charte forêt/émeraude + tokens `--vs-*`.

## Architecture

### 1. Stockage — base globale versionnée

- Clé Upstash **`vs_ref:teams`** : JSON (voir modèle ci-dessous).
- Clé voisine **`vs_ref:teams:v`** : version (entier), pour le compare-and-set.
- **Pourquoi versionné** : Enzo et Mateo peuvent éditer en même temps ; on réutilise le
  mécanisme optimiste déjà en place dans `store.js` (lecture de la version dans le même MGET,
  écriture atomique par script Lua `EVAL`, `409 {conflit, version, data}` si périmé).
- Un seul document global (quelques centaines d'équipes au plus) → simple. Si ça grossissait
  trop un jour, on pourrait éclater par compétition ; **hors scope** aujourd'hui (YAGNI).

### 2. API — extension de `api/store.js` (aucune nouvelle fonction)

Un domaine spécial **`reference`** qui ne dépend pas de l'org :

- `GET ?domains=reference` → renvoie `vs_ref:teams` (+ sa version dans `__versions`).
  Autorisé par **un token client valide** (lecture seule) **OU** l'en-tête `X-Admin-Secret`
  (la page `/admin` n'a pas de token utilisateur).
- `PUT {domain:'reference', data, version}` → **exige `X-Admin-Secret`** (un token client seul
  est refusé en écriture, `403`). Écriture versionnée (même compare-and-set que les autres
  domaines). Clé **globale** `vs_ref:teams`, l'org est ignorée pour ce domaine.
- Les domaines par-org existants (`fiches|rosters|crm|structures|seasons`) sont **inchangés**.

### 3. Page admin — section « Base d'équipes » dans `admin.html`

Gardée par `ADMIN_SECRET` (déjà saisi en haut de `/admin`). Onglets : *Comptes* | *Base d'équipes*.

- **Rechercher une équipe** → requête Leaguepedia via le proxy `/api/lp` (mêmes requêtes Cargo
  que `ssTeamSearch` / `ssTeamRoster` de `app.html`) → pré-remplit nom, logo (fichier), région,
  et le roster (pseudo + rôle par joueur).
- **Fiche équipe** : champs région/compétition ; une ligne par joueur (rôle, pseudo, **compte(s)
  Riot `Nom#TAG` + serveur**, bouton « + compte » pour un smurf). Les comptes affichent
  « à renseigner » tant qu'ils sont vides.
- **Enregistrer** → `PUT reference` avec `X-Admin-Secret` (ajoute/remplace l'équipe par `id`).
- **Liste des équipes en base** → éditer / supprimer ; indicateur « X/5 comptes renseignés ».
- Chargement de la base à l'ouverture de l'onglet → `GET reference` avec `X-Admin-Secret`.

### 4. Client — Seasons (`app.html`)

- Au boot (ou première ouverture de Seasons), charger la base une fois :
  `GET /api/store?domains=reference` (token client) → cache mémoire `window._ssRef`.
- **`ssTeamSearch(q)`** interroge **le cache de la base** (filtre par préfixe de nom), **plus
  Leaguepedia**. Renvoie les équipes curées correspondantes (nom, région, logo).
- Choisir une équipe → charger **son roster curé + comptes** directement (plus d'appel réseau).
  Le logo passe par le fichier stocké (résolution logo existante, `ssTeamLogo`).
- Équipe absente de la base → le client utilise la **saisie manuelle** du roster (déjà existante,
  `ssEditRoster`) ; rien ne casse.
- Conséquence : **plus aucun appel Leaguepedia côté client** pour la recherche d'adversaire et le
  roster — Leaguepedia ne vit plus que dans `/admin`.

## Modèle de données (`vs_ref:teams`)

```json
{
  "teams": [
    {
      "id": "kc-blue",
      "name": "Karmine Corp Blue",
      "region": "EU",
      "competition": "LFL",
      "logo": "Karmine Corp Blue logo.png",
      "players": [
        { "name": "Canna", "role": "Top",
          "accounts": [ { "riotId": "Canna#EUW", "server": "EUW" } ] },
        { "name": "Yike", "role": "Jgl", "accounts": [] }
      ]
    }
  ]
}
```

- `id` : slug stable (généré du nom), clé de dédup/édition.
- `role` ∈ `SS_ROLES` (`Top | Jgl | Mid | ADC | Sup`), aligné sur Seasons.
- `accounts` : **tableau** (gère les smurfs, principal en premier) ; peut être vide
  (« à renseigner »). Chaque entrée : `riotId` = `Nom#TAG`, `server` (ex. `EUW`).

## Sécurité

- Écriture de la base **réservée à `ADMIN_SECRET`** (jamais un token client).
- Lecture par les clients : **lecture seule**, token requis — un client ne peut pas écrire.
- `ADMIN_SECRET` vient toujours de l'en-tête, comparé à `process.env.ADMIN_SECRET` côté serveur
  (comme `admin-users.js`).
- Pas de données personnelles sensibles : pseudos et Riot IDs publics de joueurs du circuit.

## Concurrence

Deux admins éditant en même temps → compare-and-set versionné (réutilisé de `store.js`). En cas
de `409`, la page admin relit la base jointe à la réponse et ré-applique l'édition (fusion par
`id` d'équipe). Pas d'écrasement silencieux.

## Tests

- `test/store.test.js` (ou équivalent) : `GET reference` autorisé par token OU `X-Admin-Secret` ;
  `PUT reference` refusé sans `X-Admin-Secret` (403) ; écriture versionnée et `409` sur version
  périmée ; le domaine `reference` écrit bien la clé **globale** `vs_ref:teams` et **pas**
  `vs_data:<org>:reference`.
- `test/app-html.test.js` : le plafond de 12 fonctions reste vert (aucun fichier ajouté).
- Vérif client : assertions DOM (serveur local) — `ssTeamSearch` lit le cache de la base et
  ne tape pas `/api/lp`.

## Hors scope (V1)

- **Auto-scout Solo Q** en un clic depuis Seasons : on **stocke et affiche** les comptes ;
  brancher le scouting automatique viendra après.
- **Validation Riot** des comptes à la saisie (récupération du puuid) : non.
- Éclatement de `vs_ref:teams` par compétition : non (document unique suffit).
- Peaufinage visuel final de la section admin : Mateo pourra l'affiner après la V1 fonctionnelle.

## Ordre d'implémentation (esquisse — détaillé dans le plan)

1. `api/store.js` : domaine `reference` (read token|secret, write secret, clé globale, versionné).
2. Tests API `reference`.
3. `admin.html` : section « Base d'équipes » (recherche Leaguepedia, fiche, liste, CRUD).
4. `app.html` / Seasons : chargement de la base + `ssTeamSearch`/roster sur la base, repli saisie manuelle.
5. Vérif bout-en-bout + déploiement.
