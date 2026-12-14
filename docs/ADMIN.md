# Administration (`/admin`)

Réservée aux fondateurs. On l'ouvre avec `ADMIN_SECRET`, gardé en mémoire le temps de la visite et jamais
enregistré. En local, le secret est `dev-local`.

## Comptes

| Besoin | Geste |
|---|---|
| Nouveau client | Créer un compte, laisser « Structure » vide |
| Coach d'un client existant | Créer un compte, « Structure » = identifiant du client |
| Fin de contrat | Désactiver. Les données sont conservées |
| Mot de passe oublié | Recréer le compte avec le même identifiant, en remettant nom, offre **et structure** |

Oublier la structure en recréant un compte de coach le détache de son équipe : il verrait une application vide.
Ses données ne sont pas perdues, il suffit de le rattacher.

## Équipes et joueurs

La base sert à proposer des adversaires dans Seasons. Elle est commune à tous les clients, qui la lisent sans
pouvoir la modifier. Elle mélange un socle livré avec le code et les modifications faites ici
([règles de fusion](DONNEES.md#base-déquipes)).

⚠️ Après un premier enregistrement dans `/admin`, la base garde une copie complète des équipes. Une équipe
corrigée ensuite **dans le socle** n'apparaît donc plus : corriger la composition d'une équipe se fait ici.
Les photos et statistiques du socle, elles, sont toujours prises en compte.

## Analyse SoloQ

Le bouton « Analyser » d'une fiche lit les dernières parties classées du joueur **à son poste de compétition**.

- 60 parties retenues, en remontant jusqu'à 200 (`MAX_PARTIES` et `MAX_LUES` dans `soloq-riot.js`).
- 2 à 4 minutes par joueur. L'analyse de tous les joueurs prend plusieurs heures, peut s'interrompre et
  reprend où elle en était. Elle n'utilise que 60 % du quota Riot, pour ne pas gêner les coachs.
- Le navigateur fait les calculs et n'enregistre que le résultat, dans `vs_soloq_riot`.
- Une analyse faite à un autre poste, ou sur moins de parties, est ignorée et redemandée.

## Mettre à jour le socle

`api/_equipes-seed.js` est généré : ne pas l'éditer à la main.

| Données | Commande | Fréquence conseillée |
|---|---|---|
| Rang SoloQ, saisons, classements | `node tools/equipes/soloq-lolpros.js` | Chaque mois |
| Début de partie en compétition | `node tools/equipes/oracles-elixir.js <fichier.csv> write` | Après chaque split |
| Statistiques de compétition, photos | Pas de script ([pourquoi](REPRISE.md#ce-qui-nest-pas-dans-le-dépôt)) | |

1. Pour un relevé neuf, vider `tools/equipes/cache/`.
2. Pour Oracle's Elixir, lancer d'abord sans `write` : le rapport liste les joueurs introuvables.
3. Vérifier avec `git diff --stat`, lancer les tests, puis mettre en ligne.

Règle absolue : aucune statistique inventée. Un joueur introuvable reste sans chiffre.
