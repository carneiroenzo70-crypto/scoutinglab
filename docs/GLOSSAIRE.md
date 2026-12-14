# Glossaire

## Noms historiques du code

Des écrans ont changé de nom sans que le code suive, exprès : renommer casserait les données enregistrées.

| À l'écran | Dans le code |
|---|---|
| Players | `scout`, `nav-scout`, `panel-scout` |
| Scouting | `crm`, `nav-crm`, `panel-crm`, clés `spes_crm_*` |
| Top 30 | `top50`, `panel-top50` |
| Comparer | `analyse`, `panel-analyse` |
| VisionScore (la note) | `SPES`, `spes_history`, `globalScore` |
| Structure (le client) | `org` |
| Vivier de scouting | roster suivi avec `rosterId: "prospects"` et `leger: true` |
| Socle | `api/_equipes-seed.js`, la base d'équipes livrée avec le produit |

Postes : `Top`, `Jgl`, `Mid`, `ADC`, `Sup`. Riot les nomme `TOP`, `JUNGLE`, `MIDDLE`, `BOTTOM`, `UTILITY`.

## Vocabulaire du jeu

| Terme | Sens |
|---|---|
| ADC, Jgl, Sup… | Les cinq postes d'une équipe |
| BO1, BO3, BO5 | Match en 1, 3 ou 5 manches |
| Champion | Le personnage joué |
| CS | Petits ennemis éliminés : la principale source d'or |
| Draft | La phase où chaque équipe choisit (pick) et interdit (ban) des champions |
| Fearless | Règle interdisant de rejouer un champion déjà choisi dans la série |
| First Selection | Règle 2026 : le côté de la carte et l'ordre de draft se choisissent séparément |
| KDA | (éliminations + assistances) ÷ morts |
| Kill participation (KP) | Part des éliminations de l'équipe auxquelles le joueur a contribué |
| LFL, LEC | Ligue française, ligue européenne |
| LP | Points de classement |
| Méta | Les champions et stratégies les plus efficaces du moment |
| Patch | Mise à jour du jeu, toutes les deux semaines environ |
| PUUID | Identifiant unique d'un joueur. Chiffré par clé d'API : celui d'un autre service est inutilisable |
| Riot ID | Pseudo et tag d'un joueur, par exemple `Pseudo#EUW` |
| .rofl | Fichier de replay du jeu |
| Scrim | Match d'entraînement entre deux équipes |
| SoloQ | Parties classées jouées seul |
| Split | Une partie de la saison de compétition |
| Timeline | Le déroulé minute par minute d'une partie |

## Sources de données

| Source | Ce qu'on y prend |
|---|---|
| API Riot | Comptes, rangs, parties, timelines |
| Leaguepedia | Compétition : équipes, joueurs, matchs, drafts |
| lolpros.gg | Comptes SoloQ des professionnels, rang par saison |
| Oracle's Elixir | Écarts à 15 minutes en compétition |
| Data Dragon et CommunityDragon | Images et données du jeu |
