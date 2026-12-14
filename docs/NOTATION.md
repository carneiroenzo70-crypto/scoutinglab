# Notation VisionScore

La note va de 0 à 10 dans le code et s'affiche **toujours sur 100** (`vsNote100`). Code : module « Moteur de
notation » d'`app.html`.

## Le calcul en quatre étapes

1. **Chaque mesure reçoit une note sur 10.** CS par minute, part de dégâts, vision… comparées à un barème propre
   au poste.
2. **Les mesures sont regroupées en cinq dimensions**, chacune étant la moyenne de ses mesures connues. Une
   mesure absente est ignorée, jamais comptée zéro.
3. **Le rang donne le point de départ, les statistiques le font bouger** :
   `note = ancre du rang + (moyenne pondérée des dimensions − 5,5) × 0,30`.
4. **L'âge ajuste le résultat**, puis la note est bornée entre 0,5 et 10.

Exemple : un Diamant (ancre 7,0) dont la moyenne des dimensions est 7,5 obtient 7,0 + 2,0 × 0,30 = 7,6.
À 17 ans (× 1,10), il monte à 8,36, soit 84 sur 100.

| Rang | Ancre | | Rang | Ancre |
|---|---|---|---|---|
| Iron | 2,0 | | Emerald | 6,4 |
| Bronze | 3,0 | | Diamond | 7,0 |
| Silver | 4,0 | | Master | 8,0 |
| Gold | 5,0 | | Grandmaster | 8,5 |
| Platinum | 5,8 | | Challenger | 9,0 |

Âge : × 1,22 à 14 ans ou moins, × 1,10 à 17 ans, neutre de 21 à 23 ans, × 0,93 au-delà de 29 ans (`getBonusAge`).

### Poids des dimensions

| | Top | Jgl | Mid | ADC | Sup |
|---|---|---|---|---|---|
| D1 Stats pures | 22 % | 15 % | 20 % | 28 % | 10 % |
| D2 Objectifs et macro | 18 % | 28 % | 15 % | 16 % | 16 % |
| D3 Impact carte | 18 % | 20 % | 25 % | 16 % | 34 % |
| D4 Rang et progression | 32 % | 27 % | 30 % | 30 % | 30 % |
| D5 Discipline et constance | 10 % | 10 % | 10 % | 10 % | 10 % |

Une dimension vide est retirée et les autres se répartissent son poids.

La **note de potentiel** (`calcScorePotentiel`) est séparée. Elle n'existe que jusqu'à 22 ans et favorise la
jeunesse, la progression rapide et les statistiques au-dessus du rang.

## D'où viennent les barèmes

Pour une mesure donnée, le premier disponible gagne (`advScore`, `scoreStatCalibrated`) :

1. **Seuils élite** : mesurés sur 237 joueurs Challenger, Europe et Corée (`ELITE_SEUILS_LIVRES`).
2. **Barème historique** : quatre bornes par poste (`SEUILS_ABSOLUS`).
3. **Comparaison** avec les joueurs importés par la structure, à partir de 15 joueurs (`refbase`).
4. Sinon, la valeur est affichée sans note.

⚠️ Les deux premiers ne se lisent pas pareil. Un seuil élite passe par `scoreElite` : atteindre le plancher des
Challengers vaut déjà 7. Les passer à `scoreAbsolu`, qui lit « mauvais, moyen, bon, élite », écraserait tout le
monde entre 0 et 3. Cette erreur a déjà été faite.

Pour les mesures où moins vaut mieux (morts, retard maximal), le champ `inv: true` inverse le barème.

## Refaire le calibrage

À faire quand la méta a beaucoup changé. Demande un compte connecté en production et plusieurs heures avec la
clé Riot actuelle.

1. Ouvrir `/app?calibrage=1`, puis lancer `vsCalibrer()` dans la console.
2. Attendre que les cinq postes réunissent au moins 25 joueurs.
3. Remplacer **les cinq postes d'un coup** dans `ELITE_SEUILS_LIVRES`. Ne jamais mélanger deux relevés.

## Deux barèmes encore différents

Le Top 30 et les rosters utilisent `calcProspectScore` et `ABS_THR`, un calcul plus simple, fait sur moins de
données. Un même joueur peut donc avoir une note différente sur sa fiche et dans le Top 30. Les réunir est un
chantier ouvert.

## Archétypes et indicateurs choisis

L'archétype d'un joueur (par exemple « Split pusher ») ajoute une note de synthèse aux dimensions D1, D2, D3 et
D5. D4 n'est jamais touchée : le rang ne dépend pas du style de jeu. Les indicateurs cochés par une structure
changent ce qu'elle voit en détail.
