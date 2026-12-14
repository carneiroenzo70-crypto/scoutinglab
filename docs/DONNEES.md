# Données

Tout est dans une base Upstash Redis. Le navigateur n'en garde qu'une copie.

## Clés de la base

`<org>` est l'identifiant de la structure, `<compte>` celui de l'utilisateur.

| Clé | Contenu | Durée |
|---|---|---|
| `vs_users` | Ensemble des comptes | |
| `vs_user:<compte>` | Un compte : `username, label, plan, org, salt, hash, active, createdAt` | |
| `vs_data:<org>:<domaine>` | Les données d'une structure, un domaine par clé | |
| `vs_data:<org>:<domaine>:v` | Numéro de version du domaine | |
| `vs_candidates:<org>` | Liste des candidatures reçues | |
| `vs_ingest:<clé>` | Lien de candidature → structure | |
| `vs_canal:<org>` | Webhook Discord. **Sensible** | |
| `vs_track:<org>` | Joueurs à relever chaque jour | |
| `vs_track_users` | Structures ayant des joueurs suivis | |
| `vs_track_curseur:<org>:<roster>` | Où reprendre le relevé du vivier | |
| `vs_snaps:<org>:<roster>` | Relevés quotidiens, 90 au plus | |
| `vs_equipes`, `vs_equipes:v` | Base d'équipes modifiée dans `/admin`, commune à tous | |
| `vs_soloq_riot` | Analyses SoloQ, un champ par joueur | |
| `vs_match:<partie>`, `vs_match:<partie>:tl` | Partie Riot et sa timeline | 30 jours |
| `lp:<empreinte>` | Réponse de Leaguepedia | 6 heures |
| `vs_rl:login:<ip>` | Échecs de connexion | 10 minutes |

## Domaines par structure

1 Mo au plus par domaine. La correspondance avec le navigateur est dans `VS_STORE_DOMAINS` (`app.html`) et la
liste autorisée dans `DOMAINS` (`api/store.js`) : **les deux doivent être modifiées ensemble**.

| Domaine | Clés du navigateur | Contenu |
|---|---|---|
| `fiches` | `spes_history` | Fiches joueurs, 30 au plus |
| `rosters` | `vs_rosters`, `vs_active_roster` | Équipes, stats coach et journal |
| `crm` | `spes_crm_pipeline` | Prospects |
| `structures` | `spes_crm_structures` | Structures partenaires |
| `seasons` | `vs_seasons` | Saisons, matchs, feuilles de route, drafts archivées |
| `kpis` | `vs_kpi_prefs`, `vs_arc_prefs` | Indicateurs choisis |
| `refbase` | `vs_refbase` | Joueurs de référence, 120 par poste |
| `elite` | `vs_elite_seuils` | Seuils mesurés sur l'élite |
| `builds` | `vs_builds` | Builds enregistrés |

### Formes principales

```js
// fiches : une fiche joueur
{ id, date, pseudo, tag, server, role, age, rank, rankPrev, rawData, score, potentiel, profileIconId }
//   rank : 0 (Iron) à 9 (Challenger). score : sur 10, toujours affiché sur 100.
//   rawData : toutes les mesures qui ont servi à la note.

// rosters
{ id, name, slots: { Top, Jgl, Mid, ADC, Sup }, synergy, journal }
//   un poste : { pseudo, tag, server, proName, ficheId, adv }

// crm : un prospect
{ id, structureId, structureName, playerName, playerTag, role, score, age, stage, notes, dateRelance, addedAt, history }
//   stage : repere, contacter, discussion, essai, signe, ecarte

// seasons
{ activeSeason, myTeam: { name, image }, seasons: [{ id, name, splits: [{ id, name }] }], matches: [...], draftsLive: [...] }
//   un match : { id, seasonId, splitId, competition, date, bo, opp, oppRoster, plan, result }
//   draftsLive : une ligne par game terminée, voir dlEnregistrementGame()
```

## Base d'équipes

Elle est la fusion de deux sources, refaite à chaque lecture par `fusionnerSeed` (`api/store.js`) :

1. le **socle** `api/_equipes-seed.js`, livré avec le code (20 équipes LFL et LEC, une centaine de joueurs) ;
2. les modifications faites dans `/admin`, dans `vs_equipes`.

Une équipe enregistrée dans `/admin` remplace entièrement celle du socle. Les fiches, elles, se fusionnent
champ par champ :

| Champ d'une fiche | Qui gagne |
|---|---|
| `photo`, `comp`, `soloq` | Le socle, toujours : ce sont des relevés générés |
| Tout le reste (nom, âge, statut, notes…) | `/admin` |

Conséquence : supprimer dans `/admin` une équipe du socle ne tient pas, elle revient à la lecture.

```js
{ teams: [{ id, name, league, logoUrl, players: [{ name, role, accounts: [{ riotId, server }] }] }],
  freeAgents: [...],
  fiches: { "p:<joueur>": { realName, nationality, age, status, notes, photo, comp, soloq } } }
```

## Ce qui reste dans le navigateur

Non synchronisé, propre à chaque appareil : `vs_token` (session), `vs-theme`, `vs_cursor`, `vs_data_mode`,
`vs_adv_replie`, `ob_dismissed`, `top50_data` (résultats du Top 30), `vs_logos` et `vs_dd_ver` (caches),
`vs_cmdk_recents`, `vs_calibrage`, et tout le studio vidéo (`vs_scrim_*`).

À la connexion d'une **autre** structure sur le même navigateur, la copie locale est effacée
(`vs_cache_owner`) pour qu'aucune donnée ne passe d'un client à l'autre.

## Ajouter une donnée enregistrée

1. La déclarer dans `VS_STORE_DOMAINS` (`app.html`).
2. La déclarer dans `DOMAINS` (`api/store.js`), sinon l'enregistrement est refusé.
3. Appeler `vsStore.save('<domaine>')` après chaque écriture locale.
4. Donner un `id` à chaque élément de liste, sinon deux coachs s'écraseront.
5. Compléter ce document.
