# L'application (`app.html`)

Un seul fichier contient tous les écrans, les styles et le code. Ce document donne les clés pour s'y retrouver.

## Trouver quelque chose

- **Par usage** : générer la carte (`node tools/doc/generer.js`) et ouvrir `docs/carte-du-code.html`.
- **Par fonction** : chaque module a un préfixe. Chercher `function dl` donne toute la salle de draft.
- **Par écran** : chaque écran est un bloc `<div id="panel-…" class="panel">`.

| Préfixe | Module | | Préfixe | Module |
|---|---|---|---|---|
| `ss` | Seasons : calendrier, matchs, feuille de route | | `adv`, `arc` | Indicateurs avancés, archétypes |
| `dl` | Salle de draft | | `elite`, `ref` | Calibrage, base de référence |
| `pm` | Base de compétition (Leaguepedia) | | `top50`, `t50` | Top 30 |
| `an` | Analytics, onglets | | `crm` | Pipeline, structures, candidatures |
| `rs` | Rosters | | `sl`, `vsl` | Studio vidéo, pilotage de replay |
| `stb` | Stats équipe | | `tc`, `bo`, `mo`, `vsp` | Calculateur, builds conseillés, moteur, builds des pros |
| `tl` | Timeline | | `vs` | Socle commun : session, stockage, quota Riot |

## Ordre des morceaux

1. Connexion et synchronisation, avant tout affichage.
2. Trois feuilles de style : maquette (`.vsd`), historique, finitions. La dernière l'emporte par l'ordre.
3. Les écrans en HTML.
4. Le script principal, puis quatre scripts plus petits : studio vidéo, outils de build, fusion du dossier
   joueur, adresses et palette de commandes.

Les scripts partagent le même espace : deux fonctions du même nom s'écrasent sans erreur. Toujours utiliser le
préfixe du module et vérifier que le nom est libre.

## Écrans et adresses

| Adresse | Écran | `panel-` |
|---|---|---|
| `#/seasons` | Seasons : calendrier, match, draft | `seasons` |
| `#/analytics/stats` | Stats équipe | `analytics` |
| `#/analytics/roster` | Roster | `analytics` |
| `#/analytics/video` | Analyse vidéo | `analytics` |
| `#/analytics/video/studio` | Studio vidéo | `scrimlab` |
| `#/analytics/timeline` | Timeline | `analytics` |
| `#/analytics/builds` | Builds des pros | `builds` |
| `#/players` | Fiche joueur | `scout` |
| `#/players/graphiques` | Graphiques | `graphs` |
| `#/players/carte` | Carte | `map` |
| `#/players/historique` | Historique | `history` |
| `#/scouting/pipeline` | Pipeline | `crm` |
| `#/scouting/candidatures` | Candidatures | `crm` |
| `#/scouting/structures` | Structures | `crm` |
| `#/scouting/matching` | Matching | `crm` |
| `#/scouting/top30` | Top 30 | `top50` |
| `#/scouting/comparer` | Comparer | `analyse` |
| `#/outils/calculateur` | Calculateur | `theorycraft` |
| `#/outils/moteur` | Le moteur | `moteur` |

L'adresse est **lue à l'écran** après chaque navigation (`routeCourante`), jamais tenue à part. Les anciennes
adresses (`#/crm/…`) sont redirigées.

Le panneau `results` (les résultats de la fiche) n'a pas d'adresse : son contenu est déplacé dans `scout` au
chargement, et y naviguer ouvre `scout`.

Paramètres d'adresse : `?demo=1` (fiche d'exemple sans compte), `?spes=…` (fiche partagée par lien),
`?calibrage=1` (outil de calibrage, voir [Notation](NOTATION.md#refaire-le-calibrage)).

## Trois parcours à connaître

**Importer un joueur.** `fetchRiotData` → `riotFetch` → `/api/riot`, puis `calculateStats`,
`applyApiField` remplit `rawData`, et `buildAllDims` recalcule et affiche la note.

**Enregistrer.** Le module écrit dans `localStorage`, puis `vsStore.save('<domaine>')` envoie au serveur une
seconde plus tard. Voir [Architecture](ARCHITECTURE.md#enregistrer-sans-perdre-le-travail-dun-autre-coach).

**Préparer un match.** `ssOpenMatch` ouvre le match ; `dlRender` affiche la draft ; `ssPlanHtml` la feuille de
route ; `ssCanalEnvoyer` la publie sur Discord.

## Ajouter un écran

1. Ajouter `<div id="panel-monecran" class="panel">` près des autres.
2. Dans `switchPanel`, l'associer à un onglet (`_navMap`) et appeler sa fonction d'affichage.
3. Déclarer son adresse dans `ROUTES` et dans `routeCourante`.
4. S'il est réservé à une offre, l'ajouter à `VS_PANEL_MINRANK`.
5. Décrire le module dans `tools/doc/modules.js`, relancer le générateur, compléter ce document.

Pour enregistrer une nouvelle donnée : [Données](DONNEES.md#ajouter-une-donnée-enregistrée).

## Conventions

- Textes, noms et commentaires en français. Aucun emoji à l'écran, icônes SVG au trait.
- Tout texte venu d'ailleurs (pseudo, note, candidature) passe par `anEsc()` avant d'être mis dans du HTML.
- Une note s'affiche avec `vsNote100()`, sa couleur vient de `anScoreColor()`.
- Couleurs par les variables `--vs-*`, jamais en dur. Vérifier le mode clair **et** le mode sombre.
- Un chiffre affiché a une source et une date. Sous un échantillon minimum, montrer le volume et taire le
  pourcentage.
- Aucun script chargé depuis un autre site : un test le refuse.

Règles de marque (mots interdits, témoignages, contraintes de Riot) : [CLAUDE.md](../CLAUDE.md).

## Modifier le moteur de builds

`assets/theorycraft.js` est généré. Modifier les fichiers de `tools/theorycraft/`, lancer leurs vérifications,
puis `node tools/theorycraft/50_bundle_navigateur.js`. Tout est expliqué dans
[son README](../tools/theorycraft/README.md), y compris la mise à jour à faire à chaque patch du jeu.
