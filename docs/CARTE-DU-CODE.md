# Carte du code

> **Généré** par `node tools/doc/generer.js` depuis `tools/doc/modules.js`. Ne pas éditer ici.

Tous les modules et leurs 1307 fonctions. Pas de numéros de ligne : ils changeraient à chaque modification. Cherche le nom de la fonction ou l’ancre dans le fichier.

La même carte avec le code à côté : lance la commande ci-dessus et ouvre `docs/carte-du-code.html`.

Une fonction sans description n’a pas de commentaire dans le code. Les descriptions viennent de ces commentaires : pour en améliorer une, commente la fonction et relance la commande.

## Socle commun

### Connexion et session

Vérifie que tu es connecté avant d’afficher quoi que ce soit, et te renvoie à l’accueil sinon.

`app.html` · ancre : `/* ── Garde d'authentification — exécuté avant tout le reste ── */`

Token lu dans `vs_token`. Ce contrôle est visuel : la vraie protection est côté serveur, à chaque appel `/api/*`.

- `vsAccount` — Nom de compte extrait du token (payload.u) — pour préfixer les drapeaux locaux
- `vsOrg` — Structure propriétaire des données (payload.org)

Sans commentaire : `b64urlDecode`, `vsToken`, `vsAuthHeaders`, `vsLogout`

### Synchronisation des données (vsStore)

Enregistre le travail du coach sur le serveur, et fusionne les modifications quand deux coachs travaillent en même temps.

`app.html` · ancre : `/* ══ vsStore — synchro des données par compte (cache localStorage + ser`

Le navigateur n’est qu’un cache ; le serveur fait foi. Fusion à trois sources (`vsFusionDomaine`). Tout nouveau type de donnée se déclare dans `VS_STORE_DOMAINS` ET dans `api/store.js`.

- `vsFusionValeur` — Fusionne une seule valeur
- `vsFusionDomaine` — base / mien / autre : les objets rendus par pack(), c'est-à-dire { cléLocalStorage: valeur }
- `etat` — `etat` est exposé pour que l'interface puisse un jour montrer « non enregistré » autrement que par un toast qui disparaît

Sans commentaire : `vsMemeValeur`, `vsListeAId`, `pack`, `unpack`, `isEmpty`, `vsdomaineEnEchec`, `signaler`, `echouer`, `reussir`, `save`

### Surveillance du compte et offres

Déconnecte un compte désactivé et masque les écrans hors de l’offre souscrite.

`app.html` · ancre : `/* ── Heartbeat de session : applique une désactivation de compte même s`

`VS_PANEL_MINRANK` associe un écran à l’offre minimale requise.

- `vsCheckSession` — Heartbeat de session : applique une désactivation de compte même si le token est encore valide
- `vsPlan` — Verrouillage par pack (plan)

Sans commentaire : `vsCanAccess`, `vsUpsell`, `applyPlanGating`

### Bibliothèques externes

Les outils tiers pour les graphiques et les PDF.

`app.html` · ancre : `<!-- ══ CES QUATRE BIBLIOTHÈQUES SONT SERVIES PAR VISIONSCORE`

Hébergées dans `assets/vendor/`. Version dans le nom du fichier (cache d’un an).

### Note sur 100 et onglets

Convertit les notes sur 100, choisit leur couleur et gère les barres d’onglets.

`app.html` · ancre : `function vsNote100(v) { const x = parseFloat(v); return isFinite(x) ? Ma`

Toujours passer par `vsNote100()` pour afficher une note.

- `anSegSlide` — Pilule émeraude glissante des barres segmentées (maquette)
- `anShowView` — 'scrim' | 'video' | 'roster' | 'timeline' (vues internes ; 'perf' = dormant)
- `anEnterHub` — appelé à l'ouverture de l'onglet Analytics — déjà gardé Pro+ par vsCanAccess('analytics')

Sans commentaire : `vsNote100`, `anScoreColor`, `anTabRank`, `anSyncTabs`, `anDecorateTabs`, `anGoTab`

### Changement d’écran

Passe d’un écran à l’autre.

`app.html` · ancre : `// TOGGLE DIM`

`switchPanel(id)` : point de passage obligé.

- `toggleDim` — TOGGLE DIM
- `goToWelcome` — NAVIGATION Point d'entrée depuis la vitrine publique (panel-landing, hors app) : plus de page d'accueil intermédiaire, on ouvre directement Seasons
- `scoutDecorateTabs` — Sous-onglets du Scouting : Fiche joueur / Graphiques / Carte (Carte = Pro+)
- `updateLinks` — LINKS

Sans commentaire : `switchPanel`, `scoutSyncTabs`, `scoutGoTab`, `setSbActive`

### Partage par lien

Crée un lien qui ouvre directement une fiche.

`app.html` · ancre : `// 🔗 PARTAGE PAR LIEN URL`

Paramètre `?spes=` ; tout contenu reçu passe par `vsPartageAssaini`.

- `shareByURL` — 🔗 PARTAGE PAR LIEN URL Encode toutes les données SPES en base64 dans l'URL Le destinataire ouvre le lien et voit la fiche complète
- `vsPartageAssaini` — ⚠️ Un lien ?spes= est écrit par N'IMPORTE QUI et s'ouvre dans une session connectée
- `loadFromURL` — Charge une fiche depuis un paramètre URL ?spes=..

Sans commentaire : `ouvrirVueDepuisURL`

### Messages et fenêtres

Les notifications, les confirmations et les raccourcis clavier.

`app.html` · ancre : `// SYSTÈME DE NOTIFICATIONS — Toast stack`

`showToast`, `spesConfirm`, `spesPrompt`.

- `showToast` — SYSTÈME DE NOTIFICATIONS — Toast stack
- `spesConfirm` — SYSTÈME DE MODALES — Remplace alert/confirm/prompt
- `checkBackendStatus` — STATUT BACKEND RAILWAY

Sans commentaire : `spesPrompt`

### Démarrage, thème et guide

Lance l’application, gère le clair/sombre et le guide de prise en main.

`app.html` · ancre : `// INIT`

- `toggleTheme` — Le basculement de thème repeignait les 628 éléments visibles d'un coup : un flash blanc plein écran
- `vsOnboardingMaj` — Visible tant qu'aucun joueur n'est chargé (c'était l'intention écrite dans le balisage, jamais codée : le guide restait au-dessus d'une fiche déjà remplie), et plus…

Sans commentaire : `toggleThemeMaintenant`, `vsOnboardingFermer`

### Menu latéral et curseur

Ouvre le menu et applique le curseur choisi.

`app.html` · ancre : `/* ════ Menu latéral (drawer) + curseur LoL + accueil ludique ════ */`

Fonctions : `vsdToggleDrawer`, `vsdGo`, `vsdDrawerGo`, `vsdSetCursor`, `vsdApplyCursor`

### Effets, démo et fusion du dossier

Les animations de boutons, le mode démo et l’intégration du dossier dans la fiche.

`app.html` · ancre : `/* ── Ripple Material Design sur les boutons (délégation globale)`

`?demo=1` : `VS_DEMO`.

Fonctions : `run`, `vsMergeDossier`

### Adresses et palette de commandes

Donne une adresse à chaque écran et permet de tout chercher avec Ctrl + K.

`app.html` · ancre : `/* ════ NAVIGATION — routes d'URL, palette de commandes, raccourcis clav`

Table `ROUTES`. L’adresse est lue à l’écran, jamais tenue à part.

- `routeCourante` — L'adresse de ce qui est À L'ÉCRAN — la seule source de vérité
- `lancer` — En mode démo, la fiche d'exemple s'ouvre à +200 ms : un #/… explicite doit passer APRÈS
- `evaluer` — Correspondance : le titre d'abord (début > début de mot > n'importe où > lettres dans l'ordre), puis les mots-clés

Sans commentaire : `vueAnalytics`, `ongletCrm`, `lireHash`, `titrer`, `noter`, `appliquer`, `surRetour`, `demarrer`, `svg`, `esc`, `norm`, `pseudoCourant`, `commandesEcrans`, `commandesActions`, `commandesJoueurs`, `surligner`, `recents`, `memoriser`, `construire`, `rendre`, `rendreAide`, `marquer`, `clavier`, `executer`, `ouvrir`, `fermer`, `editable`

## Seasons

### Calendrier des matchs

Les saisons, les splits, les matchs et l’adversaire de chaque match.

`app.html` · ancre : `SEASONS — calendrier compétitif + préparation de match (Phase 1 + draft)`

Préfixe `ss*`, domaine `seasons`. Équipes proposées : base administrée d’abord, Leaguepedia ensuite.

- `ssNowLocal` — Horodatage local au format des &lt;input type="datetime-local"> (pas d'UTC ici)
- `ssChampList` — Sources de données
- `ssChargerBase` — Base d'équipes administrée (source des adversaires côté client) Alimentée dans /admin par Enzo & Mateo ; le client la LIT seulement (clé globale vs_equipes, via…
- `ssTeamLogo` — '' tant que ce n'est pas résolu, et '' aussi quand c'est résolu introuvable (false) : dans les deux cas l'initiale fait le travail
- `ssLogoResoudre` — Résout une liste de fichiers du wiki en adresses CDN
- `ssLogosPoser` — Poser les logos résolus DANS LE DOM, sans re-rendre
- `ssLogoImg` — `data-logo` porte le nom de fichier : c'est par lui que ssLogosCharger() retrouve les logos encore à résoudre, et ssLogosPoser() ceux à insérer une fois l'adresse connue
- `renderSeasons` — Rendu principal
- `ssDemarrage` — DÉMARRAGE GUIDÉ Une structure qui ouvre le produit trouve tous les panneaux vides
- `ssDayDiff` — Repères de temps
- `ssHeroHtml` — LE PROCHAIN MATCH, EN TÊTE La hiérarchie suit l'ÉTAT, elle n'est pas figée : un match approche, il prend la largeur avec ses deux actions immédiates ; il n'y en a pas,…
- `ssOuvrirFeuille` — Le second bouton du bloc ouvre le match DIRECTEMENT sur sa feuille de route : sans ça, il faudrait rouvrir la draft puis changer d'onglet pour la trouver
- `ssOpenMatch` — On ouvre toujours sur la draft, quel que soit l'onglet quitté au match précédent
- `ssOpenAddMatch` — Ajouter un match
- `ssSetTab` — Détail d'un match : sous-onglets Draft / Avant-match / Résultat La draft est l'onglet d'arrivée : c'est le travail que le coach fait le plus souvent

Sans commentaire : `ssRead`, `ssData`, `ssWrite`, `ssId`, `ssActiveSeason`, `ddVer`, `ddVerLoad`, `ssChampImg`, `ssTeamSearch`, `ssLogoCache`, `ssLogoEcrire`, `ssLogosCharger`, `ssTeamRoster`, `ssDedupeRoster`, `ssRenderCalendar`, `ssKpi`, `ssKpisHtml`, `ssCountdownLabel`, `ssTimeStr`, `ssDateStr`, `ssMatchCard`, `ssNewSeason`, `ssSetSeason`, `ssAddSplit`, `ssBackCal`, `ssDeleteMatch`, `ssOppSearch`, `ssPickOpp`, `ssSetMyTeam`, `ssSaveMyTeam`, `ssSaveMatch`, `ssAutoRoster`, `ssRenderMatchDetail`, `ssRosterHtml`, `ssEditRoster`, `ssReloadRoster`

### Salle de draft : connexion

La salle partagée où plusieurs coachs préparent une draft en direct.

`app.html` · ancre : `DRAFT LIVE — simulation chronométrée aux règles de compétition.`

Préfixe `dl*`. Le serveur temps réel fait autorité ; le navigateur propose.

- `dlDirePourquoi` — Pourquoi la salle n'a pas voulu s'ouvrir
- `dlEnvoyer` — Toute mutation passe par ici

Sans commentaire : `dlPartage`, `dlRoomId`, `dlConnect`, `dlDisconnect`, `dlBarreSalleHtml`, `dlRenderPresence`, `dlCouleur`, `dlBindCursor`, `dlShowCursor`, `dlStopTimer`

### Salle de draft : méta et conseils

Ce que jouent les pros en ce moment, les contres, les bans et picks conseillés.

`app.html` · ancre : `/* ── Suggestions de draft basées sur la vraie méta pro`

Toujours daté et borné dans le temps. Jamais de score composite.

- `dlMetaParseSide` — "Team1PicksByRoleOrder" : champions séparés par une virgule, dans l'ordre Top/Jungle/Mid/Bot/Support publié par Leaguepedia — donc le VRAI rôle joué cette game-là (un…
- `dlMetaAgreger` — Agrégation pure : des lignes Leaguepedia vers les quatre signaux
- `dlMetaRolePro` — Rôle réellement joué en compétition sur la fenêtre
- `dlRoleChamp` — Le rôle à employer partout dans la salle de draft : la compét si elle a parlé, la table statique sinon
- `dlMetaProvenance` — Provenance affichée sous la grille : sans elle, un coach ne peut pas savoir si « 42 % face à Ahri » vient de la semaine dernière ou de février
- `dlMetaFetch` — Une seule construction par session (le cache 6h de /api/lp couvre le reste) : on stocke la PROMESSE puis son résultat dans la même variable, pour qu'un appel…
- `dlMetaBestPartners` — Meilleurs partenaires ADC↔Support pour un champion donné, triés par winrate réel sur un minimum de games (voir seuil dans dlRenderGrid)
- `dlMetaContext` — Ce qu'ont déjà piké chaque camp cette game, classé par le rôle que dlRoleChamp donne au champion (compét d'abord, table statique en repli) — le même que celui qui…
- `dlNorm` — Leaguepedia écrit « K'Sante », Data Dragon « KSante » : on compare sur une forme normalisée, sinon la moitié des menaces ne seraient jamais reconnues
- `dlPoolDe` — Le pool à opposer au coach : le récent s'il tient l'échantillon, l'historique sinon
- `dlMoteur` — Profil de composition Le type de dégâts d'un sort n'est pas une opinion : il est écrit dans les fichiers du jeu, et le moteur de theorycraft le lit déjà (`typeDegats`)
- `dlPicksDe` — Les champions déjà pikés par un camp, dans l'ordre de la draft
- `dlLireCompo` — Lecture d'un camp
- `dlAlertesCompo` — Les alertes. Chacune porte son SEUIL et son motif : « 80 % physique » n'aide personne, « 80 % physique sur 4 picks lus, un seul type de résistance les couvre » se…
- `dlMenacesOuvertes` — Ce qui reste OUVERT dans le pool adverse
- `dlPostesPourvus` — Les postes qu'un camp a déjà remplis, et PAR QUI — le nom sert à l'écrire à côté du poste plutôt qu'à laisser le coach le déduire
- `dlPostesLibres` — Les postes qu'un camp n'a pas encore remplis (par défaut : les nôtres)
- `dlPartAD` — Le type de dégâts d'un champion, lu dans les fichiers du jeu par le moteur — la MÊME source que la lecture de composition affichée au-dessus
- `dlManqueCompo` — Ce qui manque à notre composition, et seulement quand c'est franc
- `dlNotreRosterCompet` — Qui joue chez nous, avec une identité que Leaguepedia sait interroger
- `dlChargerNotrePool` — Chargé une fois par session
- `dlJoueEnPro` — Joué à ce poste sur le circuit, TOUTES games du BO confondues
- `dlSequenceHtml` — Bandeau de séquence : les 20 actions du Tournament Draft, celle en cours marquée

Sans commentaire : `dlMetaBorne`, `dlMetaDate`, `dlMetaBuild`, `dlMoteurCharger`, `dlBarreDegats`, `dlColonneLecture`, `dlLectureHtml`, `dlThreats`, `dlScoutHtml`, `dlChampParNorm`, `dlContre`, `dlLigneConseil`, `dlConseilBans`, `dlNotreJoueur`, `dlDansSonPool`, `dlConseilPicks`, `dlConseilHtml`, `dlAnalyseHtml`

### Historique des drafts

Archive chaque draft terminée et l’exporte vers Google Sheets.

`app.html` · ancre : `/* ── Historique des drafts`

Identifiant déterministe : ne jamais y mettre l’horloge du navigateur.

- `dlHash` — Historique des drafts Jusqu'ici une draft terminée ne laissait AUCUNE trace : « Rejouer » l'effaçait, « Quitter » aussi, et fermer l'onglet de même
- `dlEnregistrementGame` — Transforme une game TERMINÉE en ligne d'historique, lue depuis NOTRE camp
- `dlArchiver` — Archive les games terminées de la salle qui ne le sont pas encore
- `dlHistoTrie` — Du plus récent au plus ancien ; à défaut d'heure, l'ordre d'archivage fait foi
- `dlFeuilleLignes` — UNE SEULE description des lignes, deux rendus

Sans commentaire : `dlSignatureGame`, `dlNomChamp`, `dlDateHisto`, `dlHistoDe`, `dlFeuilleHtml`, `dlHistoFeuilleFichier`, `dlHistoSupprimer`, `dlHistoIcones`, `dlRenderHisto`

### Salle de draft : affichage

Le plateau, la grille des champions et le chrono.

`app.html` · ancre : `function dlRender(m) {`

Règles dans `draft-engine.js`. « Nous » = `dlRoleNous()`, jamais « bleu ».

- `dlRoleOf` — Le camp affiché à gauche est toujours le bleu ; `first`/`second` désignent l'ordre
- `dlNotreCote` — Notre camp et celui d'en face, exprimés dans le vocabulaire de la séquence (1er/2nd drafteur) parce que c'est ce que portent les actions
- `dlJumpRole` — Clic sur un rôle = sauter directement à sa section de la grille, sans défiler à la main
- `dlStartTimer` — Le chrono n'est pas synchronisé en continu : le moteur donne une ÉCHÉANCE absolue et l'affichage décompte localement

Sans commentaire : `dlRender`, `dlLobbyHtml`, `dlCoteAdverse`, `dlRoleNous`, `dlRoleEux`, `dlNomCote`, `dlRoleBarHtml`, `dlBoardHtml`, `dlSideHtml`, `dlRenderGrid`, `dlConfigure`, `dlConfigureCote`, `dlStart`, `dlSelect`, `dlNextGame`, `dlReplay`, `dlQuit`

### Résultats réels

Récupère le score et la vraie draft des matchs joués.

`app.html` · ancre : `// ── Résultat réel + draft réelle des matchs passés (base compét)`

Source : Leaguepedia.

- `ssManualResult` — Saisie manuelle du score : dernier recours quand la base compét n'a rien (match trop récent, tournoi non couvert, nom d'équipe différent)

Sans commentaire : `ssCargoGames`, `ssFetchResult`, `ssEnsureResult`, `ssDoFetchResult`, `ssRealChampImg`, `ssRealSide`, `ssResultActions`, `ssResultHtml`, `ssSaveManualResult`, `ssRetryResult`

### Feuille de route

Le document d’avant-match : horaires, adversaire, consignes par poste.

`app.html` · ancre : `FEUILLE DE ROUTE D'AVANT-MATCH`

Enregistrée dans le match (`match.plan`).

- `ssOppLink` — Page wiki canonique du joueur, pour interroger la base compét — distincte du pseudo affiché quand Leaguepedia désambiguïse deux joueurs homonymes
- `ssChampDatalist` — Noms de champions pour le champ « champion prévu » de l'avant-match
- `ssCompetKey` — Stats compétitives de l'adversaire (base compét Leaguepedia) Récupérées en UNE requête groupée pour les 5 postes (pmFetchCompetBatch, déjà utilisée par le dossier…
- `ssMatchupSuggest` — Paragraphe texte prêt à coller dans le champ Matchup — le coach peut ensuite l'éditer librement, mais il part d'un vrai constat chiffré plutôt que d'une case vide…
- `ssPlanTime` — Édition (sans re-render : on ne perd jamais le focus de la frappe)
- `ssSheetText` — Génération de la feuille (texte) role = null → feuille ÉQUIPE (déroulé + consignes collectives + tous les postes) role = 'Mid' → feuille JOUEUR (déroulé + consignes…

Sans commentaire : `ssHM`, `ssPlanDefault`, `ssPlanEnsure`, `ssPlanSet`, `ssOppAt`, `ssPlanHtml`, `ssCompetStatsHtml`, `ssLoadCompetStats`, `ssRetryCompet`, `ssChampStat`, `ssMatchupBrief`, `ssPlanLabel`, `ssPlanTeamNotes`, `ssPlanPl`, `ssPlanAdd`, `ssPlanDel`, `ssPlanReset`, `ssPlanRefresh`, `ssCopy`, `ssCopyFallback`, `ssSheetCopy`

### Canal d’équipe Discord

Envoie la feuille de route dans le salon Discord du staff.

`app.html` · ancre : `CANAL D'ÉQUIPE — envoyer la feuille dans le salon du staff`

Via `/api/canal`. L’adresse du webhook ne redescend jamais au navigateur.

- `ssCanalMajBouton` — État du canal : null = pas encore lu, {configure:…} ensuite
- `ssCanalPublier` — Publier N'IMPORTE QUEL texte dans le canal
- `ssPartagerWhatsApp` — WhatsApp : partage natif sur mobile (les groupes y sont), wa.me sur ordinateur

Sans commentaire : `ssCanalCharger`, `ssCanalOuvrir`, `ssCanalBrancher`, `ssCanalDetacher`, `ssCanalEnvoyer`, `ssWhatsApp`

### Planning de la semaine et PDF

Le planning hebdomadaire et la version PDF de la feuille.

`app.html` · ancre : `/* ── PLANNING DE LA SEMAINE`

jsPDF.

- `ssLundiDe` — PLANNING DE LA SEMAINE Ce que le staff attend le lundi matin : qui on joue cette semaine, quel jour, à quelle heure
- `ssPlanningOuvrir` — Le planning s'ouvre en aperçu AVANT de partir
- `vsJsPdfLigne` — Écrit une ligne dans un PDF jsPDF
- `ssSheetPdf` — Génération de la feuille (PDF) Page claire (elle est faite pour être imprimée / lue sur téléphone), bandeau forêt et titres émeraude : la charte sans fond sombre qui…

Sans commentaire : `ssJourLong`, `ssPlanningSemaineTexte`, `ssPlanningEnvoyer`, `ssPlanningWhatsApp`, `ssPlanningCopier`

### Base de compétition

Va chercher les statistiques des joueurs et équipes professionnels.

`app.html` · ancre : `Base compét partagée — dossier avant-match adverse (via API Riot / Leagu`

Préfixe `pm*`. Toujours par `/api/lp`, jamais en direct.

- `tmLeagueOf` — pages triées du + récent au + ancien → retourne la ligue domestique la + récente
- `tmLeagues` — 1 requête groupée → {team: ligue}
- `pmAggCompet` — agrégats compétition (partagé batch + individuel)
- `pmFetchCompetBatch` — 1 requête pour plusieurs joueurs (anti rate-limit)
- `pmCargo` — via proxy /api/lp : cache Redis 6 h + retry rate-limit côté serveur
- `pmWiki` — Même proxy que pmCargo, mais rend le JSON ENTIER

Sans commentaire : `pmBorneFraiche`, `pmFetchCompet`

### Règles de la draft

Les règles officielles d’une draft : ordre, chrono, champions interdits, fearless.

`draft-engine.js`

Chargé par le navigateur ET par le serveur temps réel : un changement ici impose de redéployer les deux.

- `currentStep` — L'étape attendue maintenant, ou null si la draft n'est pas en cours
- `armerChrono` — Arme le chrono de l'étape à venir
- `unavailable` — Champions indisponibles à cet instant
- `avancer` — Enregistre l'action courante puis arme l'étape suivante
- `notreCote` — Lecture tolérante : un état sérialisé avant l'introduction du champ (salle ouverte pendant le déploiement) ne doit pas rendre `undefined` — la comparaison `cote…

Sans commentaire : `createGame`, `createState`, `clone`, `ok`, `err`, `apply`, `coteAdverse`

## Analytics

### Import de parties .rofl

Lit les fichiers de replay du jeu et en tire un tableau de bord.

`app.html` · ancre : `'use strict';`

Tout se passe dans le navigateur : aucun envoi. Préfixe `an*`.

Fonctions : `anN`, `anId`, `anParseRofl`, `anPlayerLine`, `initAnalytics`, `anEntryFiles`, `anFilesFromDataTransfer`, `anHandleFiles`, `anReset`, `anRenderDashboard`, `anMetricVal`, `anSetMetric`, `anDrawFormChart`, `anStat`, `anEsc`, `anRoster`, `anSourceBadge`, `anGatherCandidates`

### Roster

Les équipes du coach : cinq postes, un joueur par poste, sa note.

`app.html` · ancre : `/* ─── Store des rosters nommés (Phase 1 Roster) ─── */`

Domaine `rosters`. Envoie aussi la liste des joueurs à suivre chaque jour (`rsSyncTrack`).

- `rsSyncTrack` — pousse les rosters suivis au serveur (pour le cron) — débouncé, best-effort
- `rsPickTarget` — id du roster cible : actif si 1 seul, sinon demande lequel
- `rsMigrate` — Migration unique de l'ancien vs_roster (map role→key) vers vs_rosters
- `rsScoreFromRaw` — Score SPES (prospect) recomposé à partir des stats brutes — source unique du scoring
- `rsFetchSoloqRaw` — Stats Solo Q brutes d'un joueur (entrées de calcProspectScore) — toujours en direct via Riot

Sans commentaire : `rsAll`, `rsSaveAll`, `rsActiveId`, `rsSetActive`, `rsGet`, `rsActive`, `rsCreate`, `rsRename`, `rsDelete`, `rsSetSlot`, `rsResolveScore`, `rsTeamScore`

### Ce qui a changé

Le résumé des évolutions de rang et de niveau depuis le dernier relevé.

`app.html` · ancre : `/* ══════════ CE QUI A CHANGÉ — le digest`

Préfixe `vsd*`. Lit les relevés quotidiens `vs_snaps`.

- `vsdSignaux` — snaps : instantanés { date, players:[{pseudo, role, tier, lp, wr, …}] }
- `vsdHtmlDe` — Le même rendu sert au ROSTER et au VIVIER de scouting : les deux partagent le stockage des relevés et leur forme

Sans commentaire : `vsdEcartType`, `vsdFmt`, `vsdHtml`

### Évolution et comparaison de rosters

Les courbes dans le temps et la comparaison de deux équipes.

`app.html` · ancre : `/* ─── Snapshots de roster (suivi manuel dans le temps) ─── */`

Relevés via `/api/snapshots`.

- `rsSnapsAll` — Snapshots de roster (suivi manuel dans le temps)
- `rsSnapPlayerScore` — Score d'un joueur dans un snapshot : score figé (ancien format) sinon recalculé depuis le brut
- `rsLoadSnaps` — fusionne serveur + local (par jour, serveur prioritaire)

Sans commentaire : `rsSnapsGet`, `rsSnapTeamScore`, `rsSnapCapture`, `rsUiSnapshot`, `rsToggleEvolution`, `rsSetEvoMetric`, `rsSyncEvoMetricBtns`, `rsEvoLabel`, `rsEvoHtml`, `rsDrawEvolutionCharts`, `rsToggleCompare`, `rsSetCompare`, `rsCompareHtml`, `sel`, `rsRenderCompare`

### Fiche d’un titulaire

Affiche le roster et le détail d’un joueur, en compétition et en SoloQ.

`app.html` · ancre : `SOCLE COMMUN COMPÉT / SOLO Q  (« branché partout »)`

Import depuis Leaguepedia : `rsUiImportTeam`.

- `vsSyncModeToggles` — Reflète l'état actif sur TOUS les toggles de mode (en-tête + roster), où qu'ils soient : chaque bouton porte data-vsmode="compet|soloq"
- `rsGauge` — Jauge annulaire (conic) — même langage visuel que la gauge VisionScore du dossier
- `rsIconUrl` — Icône de profil Solo Q via Community Dragon (sans numéro de version, donc pas d'appel /versions.json à gérer)
- `rsRenderRoleCard` — Le roster en LIGNES, pas en mosaïque
- `rsUiImportTeam` — Import d'un roster depuis Leaguepedia Réutilise le même modal de recherche que « Mon équipe » (Seasons) : mêmes ids (ssm-opp / ssm-oppres / ssm-oppsel), donc…
- `rsUiEditPro` — Édition du pseudo esport + des stats compétitives (SAISIE MANUELLE — vraies données, jamais calculées ni inventées, conformément à la règle de marque)
- `rsPdStat` — Fiche joueur (clic sur un titulaire) : ses perfs poussées sur les DEUX aspects — compét ET Solo Q — pour que le coach visualise chaque joueur un à un, pas seulement…
- `rsGameKey` — Clé d'une game pour aller chercher son détail (10 joueurs) : GameId si Leaguepedia l'a renseigné, sinon repli sur OverviewPage + horodatage exact, qui identifient la…
- `rsPdGameRow` — Ligne « game » compétitive : V/D, champion, KDA, adversaire, événement, date
- `pmFetchCompetRaw` — Récupère les games brutes (Leaguepedia) — comme pmFetchCompet mais sans agréger, et en conservant l'OverviewPage complète (pour isoler « le split » courant)
- `rsPdLoadGames` — Charge et affiche le récap compét réel + les dernières games
- `rsPdLoadSplit` — Étend à toutes les games du split le plus récent (même OverviewPage)
- `pmFetchGamePlayers` — Détail d'une game : les 10 joueurs (2 équipes) via Leaguepedia
- `rsPdGameDetail` — Rend le détail de la game (remplace la section games ; retour selon la vue)
- `rsPdDrawEvo` — Trace la courbe d'évolution du joueur pour la métrique choisie

Sans commentaire : `vsApplyDataModeClass`, `vsSetDataMode`, `renderRoster`, `rsAvatarHtml`, `rsUiNew`, `rsUiRename`, `rsUiDelete`, `rsSaveImportTeam`, `rsUiPick`, `rsSaveProFromModal`, `rsUiPlayerDetail`, `rsFillPlayerDetail`, `rsPdPlayerRow`, `rsPdSwitchEvo`

### Stats équipe

Le tableau de données du coach et son journal de bord.

`app.html` · ancre : `STATS ÉQUIPE — tableau de data coach (remplace l'Analyse vidéo)`

Préfixe `stb*`. Enregistré dans le roster lui-même (`slot.adv`, `synergy`, `journal`), domaine `rosters`.

- `stbCoachRemplis` — Combien de mesures coach sont renseignées, sur combien de possibles
- `stbKpisHtml` — Les chiffres de l'équipe en BANDE continue, pas en cartes : ils se comparent sur une ligne de base commune (règle posée sur Seasons le 29/09)
- `stbHeroHtml` — Un élément domine, SELON L'ÉTAT
- `stbBaseMesures` — Les mesures automatiques (Solo Q) SUR la ligne du joueur
- `stbParseTime` — Journal de moments clés — timecodes (mm:ss) que le coach note en regardant le scrim, pour « remonter la vidéo » dans son propre lecteur
- `stbJournalReRender` — Le repli se referme si on le reconstruit à l'aveugle : on relit son état AVANT de remplacer le nœud, et on le repose après

Sans commentaire : `stbRempli`, `stbSynergyHtml`, `renderStatsBoard`, `stbRow`, `stbSaveAll`, `stbMajApresSauvegarde`, `stbJournalHtml`, `stbJournalAdd`, `stbJournalDel`

### Timeline d’une partie

Rejoue le déroulé d’une partie : or, éliminations, objectifs.

`app.html` · ancre : `TIMELINE — analyse d'une partie classée (match-v5 timeline)`

Préfixe `tl*`. Match-v5 timeline.

- `tlSyncInputs` — Bascule Compét/Solo Q du Timeline — suit le socle commun vsDataMode (même mécanique que le Roster)
- `tlPdGameRow` — Ligne de game compét pour le Timeline — même rendu que rsPdGameRow (Roster) mais pointe vers tlShowCompetGame (le conteneur cible n'est pas le même)
- `tlShowCompetGame` — Détail d'une game compét : scoreboard 10 joueurs réel (Leaguepedia), même composant visuel que la Solo Q

Sans commentaire : `tlMMSS`, `tlSearch`, `tlSearchSoloq`, `tlRenderList`, `tlShowSoloqGame`, `tlRender`, `tlBoxScoreHtml`, `tlSearchCompet`

### Studio vidéo

Découpe une vidéo de scrim en clips annotés.

`app.html` · ancre : `SCRIMLAB — studio d'analyse vidéo pour scrims LoL`

Préfixe `sl*`. Vidéo et annotations restent sur l’appareil. Chantier en pause.

- `slAllCodesInUse` — Codes affichés dans la timeline/matrice = codes actifs + codes orphelins encore présents dans les clips
- `slSessions` — Persistance
- `slCalerChrono` — Caler le chrono : le coach amène la vidéo à l'instant où le jeu affiche 0:00 et clique
- `slAjouterRepere` — Les repères sont stockés en temps VIDÉO, comme les clips : c'est la seule grandeur qui survit si le coach recale le chrono après coup
- `slReperesRiot` — Les objectifs importés de Riot, ramenés en temps vidéo
- `slContexteClip` — Le contexte d'un clip : à quelle distance du repère le plus proche
- `slUiInit` — Vue Analyse scrim (hub Analytics)
- `slOpenStudio` — Studio
- `slToggleCodeEditor` — Éditeur de codes (la « fenêtre de codes » personnalisable de Sportscode)
- `slCode` — Codage (Sportscode : bouton → instance avec lead/lag)
- `slClipVoisin` — Clip précédent / suivant (touches [ et ]), dans l'ordre du match
- `slRegleHtml` — Règle graduée au-dessus des pistes
- `slRenderScrubMarks` — Barre de progression (scrub) : clic + glisser pour naviguer, repères par clip
- `slCodecProbe` — Détection codec : image qui reste noire pendant que le temps avance (son OK, vidéo indécodable)
- `slPlaylistStart` — Playlist (clips favoris, sinon tous)
- `slToggleMatrix` — Matrice codes × labels (Sportscode)
- `slToggleRiot` — Auto-codage Riot : timeline officielle du match → clips L'équivalent LoL de l'import de données (Opta/StatsBomb) dans Sportscode : on aligne le chrono du jeu sur la…
- `slParseOffset` — ⚠️ Le studio avait DEUX chronos de jeu qui ne se parlaient pas : « Caler sur 0:00 » (SL.offset) pilotait le rail des repères et le temps de jeu affiché, tandis que le…
- `slPretty` — Timeline officielle du match : liste d'événements cliquable (Étape 1+3 du constat)
- `P` — `pos` (coordonnées carte) est ce qui alimente le bouton « Voir en 3D » : le pont local les envoie au client LoL pour y téléporter la caméra
- `slMap2dPosAt` — Position interpolée d'un joueur au temps t (entre deux relevés d'une minute)
- `slMap2dSync` — Rafraîchi par slTick pendant la lecture : temps de jeu = temps vidéo − offset

Sans commentaire : `slLoadCodes`, `slSaveCodes`, `slFmt`, `slVideo`, `slCodeOf`, `slSaveSessions`, `slSave`, `slLoadData`, `slDeleteSession`, `slOffset`, `slTJeu`, `slFmtJeu`, `slEffacerChrono`, `slRenderChrono`, `slRepereType`, `slSupprimerRepere`, `slTousReperes`, `slRenderReperes`, `slAllerRepere`, `slLoadFile`, `slRenderHistory`, `slResume`, `slBackToHub`, `slOnEnterStudio`, `slBuildCodes`, `slRenderCodeEditor`, `slEditCode`, `slAddCode`, `slRemoveCode`, `slResetCodes`, `slBuildLabels`, `slUpdateCodeCounts`, `slSelInst`, `slSelect`, `slToggleLabel`, `slSyncLabelChips`, `slNoteInput`, `slTrim`, `slToggleStar`, `slDeleteSelected`, `slPlaySelected`, `slClipsFiltres`, `slFiltreClips`, `slRenderClips`, `slLireFiltre`, `slRenderTimeline`, `slTrackClick`, `slRenderDetail`, `slPlayPause`, `slSyncPlayUi`, `slStepFrame`, `slSeek`, `slSetSpeed`, `slSetVolume`, `slToggleMute`, `slUpdateVolumeUi`, `slToggleFullscreen`, `slTick`, `wire`, `slShowCodecWarn`, `slHideCodecWarn`, `slSniffCodecs`, `slPreflight`, `slQueueNext`, `slPlayFilter`, `slRiotStatus`, `slLireMmSs`, `slOffsetDepuisChamp`, `slRiotSearch`, `slRiotPick`, `slRiotBuildFeed`, `slRenderRiotFeed`, `slMap2dLoadImg`, `find`, `slRenderMap2d`, `toPx`, `slMap2dToggle`

### Pilotage de replay

Pilote un replay du jeu depuis le navigateur.

`app.html` · ancre : `/* ── Replay en direct : pilotage de l'agent local vs-studio (port 4747)`

Dépend de deux programmes locaux absents du dépôt (ports 4747 et 3131).

- `vsliveOffline` — ⚠️ Ce message affichait un « cd » vers un dossier de développement suivi de « npm start » — un chemin personnel, servi dans le fichier public à qui en lit la source,…

Sans commentaire : `vslEl`, `vslFetch`, `vsliveInit`, `vsliveMatches`, `vsliveLaunch`, `vslErr`, `vsliveControls`, `vslCodes`, `vslCodeOf`, `vsliveRenderCodes`, `vsliveCode`, `vsliveBindKeys`, `vsliveBackToList`, `vslivePollHealth`, `vslivePost`, `vslivePlay`, `vsliveScrub`, `vsliveSpeed`, `vsliveCam`, `vsliveFog`, `vsliveHud`, `vsliveSyncRender`, `vsliveLoadNotes`, `vsliveRenderNotes`, `vsliveLabelChips`, `vsliveSelectMoment`, `vsliveToggleLabel`, `vsliveAddNote`, `vsliveDelNote`, `vsliveSeekTo`, `vslFmt`, `vslEsc`, `slBridgeCheck`, `slRiotGo3D`, `slRiotFeedFilter`, `slRiotSeekEvent`, `slRiotGenerate`, `phaseOf`, `push`, `slRiotClear`

### Dessin sur vidéo et export

Dessine sur l’image et exporte les annotations.

`app.html` · ancre : `/* ── Télestration (Metrica : dessins ancrés au temps) ── */`

Canvas.

- `slExport` — Export

Sans commentaire : `slSetTool`, `slSetColor`, `slResizeCanvas`, `slNearDrawings`, `slClearDrawingsHere`, `slDrawFrame`, `slPaint`, `slCanvasInit`, `norm`, `wire`

## Players

### Moteur de notation

Calcule la note VisionScore d’un joueur à partir de ses statistiques.

`app.html` · ancre : `// STATE`

Cœur du produit. Voir `docs/NOTATION.md`. Entrées : `rawData`, `currentRole`. Sortie : `globalScore()` sur 10.

- `rankIcon` — Rank icon helper
- `scoreAbsolu` — Score par seuils absolus
- `getBonusAge` — -- Bonus age multiplicateur (applique apres plafond rang) Gold 16ans: 4.5 x1.14 = 5.1 (C+ non-recruitable) Eme 16ans: 6.5 x1.14 = 7.4 (A- prospect) Dia 16ans: 7.8…
- `scoreStatCalibrated` — Fonction principale de scoring des stats
- `getCurrentRankIdx` — getCurrentRankIdx (utilitaire)
- `getRoleFields` — Helper: get all fields for current role
- `scoreRankAge` — SCORE ENGINE
- `scoreStatValue` — Score a stat value against role thresholds using percentile logic
- `calcScorePotentiel` — Score potentiel "pépite" Mesure : à quel point ce joueur POURRAIT devenir excellent Facteurs : jeunesse + progression rapide + stats au-dessus de son rang
- `scColor` — Couleur des NOTES scouting : plus d'arc-en-ciel par palier

Sans commentaire : `scoreElite`, `scoreRankProg`, `scoreRankAbs`, `computeFieldScore`, `dimAvg`, `globalScore`, `pctLabel`

### Affichage de la notation

Les barres, le radar et le verdict de la fiche.

`app.html` · ancre : `// BUILD DIMENSION ROWS`

`buildAllDims`, `buildRadar`, `updateVerdict`.

- `buildDimBody` — BUILD DIMENSION ROWS
- `buildRadar` — RADAR
- `buildStatsGrid` — STATS GRID (role-specific)
- `updateVerdict` — VERDICT COACH (auto-generated)

Sans commentaire : `onSlider`, `onNum`, `refreshField`, `updateDimScore`, `buildAllDims`, `updateGlobal`, `updateRadar`

### Dossier joueur

Assemble le dossier complet d’un joueur et la fiche de démonstration.

`app.html` · ancre : `// RESULTS PANEL`

La démo porte sur un joueur réel : chiffres sourcés uniquement.

- `vsDemoLoadDossier` — Dossier démo figé (mode /app?demo=1) — profil ADC EU pépite, valeurs réalistes AJUSTABLES
- `vsAvatarHtml` — Avatar générique (cartes CRM/Top 50/Comparer/Roster) : photo d'icône Solo Q réelle si l'iconId est connu (capturé lors d'un import Riot), sinon repli sur l'initiale —…
- `vsSetAvatarPhoto` — Rend la photo de profil LoL (icône d'invocateur DDragon) dans le cercle d'avatar
- `vsdRenderPool` — Pool de champions (dossier Claude Design) — lit le global champHistory

Sans commentaire : `buildResults`

### Poste, âge et carrière

Change de poste et retrouve l’âge et l’historique d’un joueur.

`app.html` · ancre : `// ROLE SWITCH`

Leaguepedia, LoLPros et repli Liquipedia.

- `setRole` — ROLE SWITCH
- `searchAgeLeaguepedia` — Recherche Leaguepedia via l'API MediaWiki (CORS public)
- `searchCompetHistory` — Recherche historique compétitif via Leaguepedia (Tenures table)
- `lookupLolPros` — Recherche d'âge principale — appelée à l'import et dans le Top 30 Recherche âge + équipe via lolpros.gg (scène EU semi-pro) Lie les pseudos SoloQ aux profils…
- `generateAgeLinks` — Génère les liens de recherche rapide pour trouver l'âge manuellement
- `renderAgeSearchPanel` — Affiche la section recherche d'âge sous la fiche joueur
- `autoFindAge` — Déclenche la recherche automatique d'âge pour la fiche courante
- `top50FetchAges` — Recherche d'âge en masse pour le Top 30

Sans commentaire : `setRoleSb`, `tryFindAge`, `onIdentityChange`

### Rapport PDF

Génère le rapport PDF officiel d’un joueur.

`app.html` · ancre : `// 👥 RAPPORT D'ÉQUIPE — Analyse de 5 joueurs d'un roster`

pdf-lib et canvas.

- `generateOfficialReport` — ① EXPORT PDF RAPPORT OFFICIEL — Template PDF VisionScore

### Historique des fiches

Sauvegarde et rouvre les fiches joueurs.

`app.html` · ancre : `function recomputeAllScores() {`

Domaine `fiches`, 30 fiches au maximum.

- `addCurrentToRoster` — Raccourci : sauvegarde la fiche courante ET l'ajoute au roster actif au bon poste (chantier 3)
- `addCurrentToCrm` — Raccourci : ajoute la fiche courante au CRM (pipeline) en 1 clic (chantier 3)

Sans commentaire : `recomputeAllScores`, `saveToHistory`, `setHistoryFilter`, `renderHistory`, `loadHistorySnapshot`, `deleteHistorySnapshot`, `clearHistory`

### Progression et style de jeu

L’évolution d’un joueur, son style de jeu et le mode présentation.

`app.html` · ancre : `// ③ PROGRESSION TEMPORELLE`

`detectPlaystyle`.

- `buildProgressionTemp` — ③ PROGRESSION TEMPORELLE Compare les 10 dernières parties vs les 10 précédentes
- `setGraphTab` — Hook into setGraphTab to build progression when tab is opened
- `playstyleScore` — Note d'un profil = moyenne des notes calibrées de ses métriques
- `enterPresentationMode` — ⑤ MODE PRÉSENTATION COACH

Sans commentaire : `avgStats`, `detectPlaystyle`, `exitPresentationMode`

### Catalogue des indicateurs avancés

La liste de tous les indicateurs fins fournis par Riot.

`app.html` · ancre : `/* ── Analyse avancée : catalogue des métriques Riot « challenges »`

Champs `challenges` de match-v5.

Fonctions : `advGrp`

### Calibrage sur l’élite

Mesure le niveau des meilleurs joueurs du monde pour étalonner les notes.

`app.html` · ancre : `/* ── Calibrage sur les meilleurs joueurs du monde`

`ELITE_SEUILS_LIVRES`. Ne jamais mélanger deux relevés.

- `eliteSeuilPour` — Seuils effectifs : ceux mesurés sur l'élite s'ils existent, sinon les historiques
- `eliteSources` — Où lire la valeur d'un identifiant de notation dans un résultat de calculateStats
- `eliteLadder` — Meilleurs joueurs SoloQ d'une région, lus dans le classement Challenger de Riot
- `eliteRepartir` — Répartit les joueurs de référence par poste : poste principal = le plus joué dans les parties lues, et au moins ELITE_MIN_PARTIES parties dessus
- `vsCalibrageVisible` — Le bouton de calibrage n'apparaît qu'avec ?calibrage=1 dans l'adresse
- `eliteQuotaMaj` — Volume et durée du calibrage, d'après le quota que Riot annonce pour la clé — et non d'après un type de clé supposé (le texte affichait « environ une heure » en dur)
- `eliteCopier` — Copie les seuils mesurés, pour qu'ils puissent être figés dans le code et servir à toutes les structures sans que chacune refasse le calibrage (et redépense du quota…
- `eliteBilanPostes` — Joueurs mesurés par poste, et postes restés sans seuils : sans ce bilan, un calibrage « terminé » pouvait n'avoir rien recalculé pour deux postes sans que rien ne le dise

Sans commentaire : `eliteSeuils`, `elitePercentile`, `eliteBuild`, `vsCalibrer`, `eliteOpenModal`, `eliteReset`, `eliteRun`

### Reconnaissance d’un pro

Reconnaît qu’un joueur SoloQ est un joueur professionnel.

`app.html` · ancre : `/* ── Reconnaissance d'un joueur du circuit pro (Leaguepedia)`

Préfixes `lp*` et `pro*`.

- `proPhotoUrl` — Même porte fermée que pour les logos d'équipe : la route FilePath du wiki répond 403
- `lpProSearch` — Recherche par nom de scène, pour la liaison manuelle
- `proLink` — Liaison manuelle, mémorisée sur la fiche (rawData, donc sauvegardée avec elle)
- `proRenderCard` — Affiche la carte

Sans commentaire : `lpProLookup`, `proUnlink`, `proOpenSearch`

### Base de référence

Note un joueur par comparaison avec les joueurs déjà importés.

`app.html` · ancre : `/* ── Base de référence : noter une métrique par comparaison, pas par ba`

Domaine `refbase`.

- `refRecord` — Enregistre (ou met à jour) un joueur dans la référence de son poste
- `refSample` — Valeurs connues pour une métrique à un poste (les null sont écartés : « non mesuré » n'est pas « zéro », le compter comme zéro écraserait la distribution vers le bas)
- `refScore` — Note 0-10 = centile de `val` dans l'échantillon du poste
- `scoreEliteInv` — Métriques où le BAS est bon (morts, déficit de kills) : même échelle, lue à l'envers
- `advScore` — Note d'une métrique du catalogue, source unique pour l'affichage ET le scoring : seuil calibré s'il existe, sinon centile de la base, sinon rien

Sans commentaire : `refBase`, `refSaveBase`, `refHarvest`, `refCount`

### Archétypes de joueur

Les profils type par poste et leur effet sur la note.

`app.html` · ancre : `/* ── Archétypes de joueur, par poste`

Préfixe `arc*`.

- `arcPrefs` — Composition modifiable par la structure
- `arcCurrent` — Renvoie une COPIE avec la composition effective : tout le reste du code lit arc.keys, les réglages du staff se propagent donc partout (affichage, synthèse dans D1-D5)…
- `arcSet` — Le choix vit dans rawData : il est donc sauvegardé et rechargé avec la fiche du joueur, sans nouveau mécanisme de persistance
- `arcRenderPills` — Pastilles d'archétype sous le sélecteur de rôle, donc disponibles AVANT l'import : le coach déclare le style qu'il vient scouter, puis importe
- `arcOpenConfig` — Édition de la composition d'un archétype
- `arcApplyToDims` — Écrit UN champ de synthèse par dimension (arc_d1…arc_d5), et non un champ par métrique : sept indicateurs d'archétype ajoutés à une dimension qui en compte trois…

Sans commentaire : `arcList`, `arcKeysOf`, `arcSaveKeysFor`, `arcResetOne`, `arcEstModifie`, `arcApplyConfig`

### Indicateurs choisis par la structure

Permet à chaque équipe de choisir les indicateurs qu’elle suit.

`app.html` · ancre : `/* ── Boîte à outils : chaque structure choisit les KPIs qu'elle suit`

Préfixe `adv*`, domaine `kpis`.

- `advPrefs` — Boîte à outils : chaque structure choisit les KPIs qu'elle suit Préférences stockées PAR RÔLE : un staff peut vouloir suivre les engages d'un Top (bruiser initiateur)…
- `advOpenConfig` — Réglage des indicateurs suivis Le catalogue complet est proposé, pas seulement les métriques du rôle courant : c'est ce qui permet à un staff de suivre un profil…
- `advcfgFilter` — Filtre texte de la boîte à outils
- `advRerender` — Re-rend sans réimporter : les données de la dernière analyse sont conservées
- `advMemoReplie` — Appelé au clic sur le titre, donc AVANT la bascule : ouvert = il va se replier
- `advVoirDetail` — Ouvre le détail des indicateurs suivis et y amène l'écran

Sans commentaire : `advDefaultKeys`, `advEnabledKeys`, `advSaveKeys`, `advResetRole`, `buildAdvancedSection`, `advApplyConfig`

### Table des champions

Les champions joués et leurs images.

`app.html` · ancre : `function champToDDragon(name) {`

Images Data Dragon.

Fonctions : `champToDDragon`, `champImgUrl`, `buildChampTable`

### Import depuis Riot

Récupère le profil et les parties d’un joueur auprès de Riot.

`app.html` · ancre : `// RIOT API`

Tout passe par `riotFetch` → `/api/riot`. Cadence réglée sur le quota annoncé.

- `vsTagPropre` — Riot ID : le tag s'écrit SANS « # »
- `vsRiotIdNettoyer` — Champs de la fiche : tolère « #0601 » dans le tag et « Pseudo#0601 » collé dans le pseudo
- `vsPauseRiot` — Pause (ms) après un lot de `n` requêtes : la fenêtre courte borne le débit en rafale, avec une marge de 50 %
- `vsRiotDuree` — Durée (s) de `n` requêtes inédites : la fenêtre la plus contraignante, et au moins le temps réseau des lots de 5 (≈ 0,15 s par requête)
- `tlLaneDelta` — Écarts de lane, depuis la timeline L'objet `challenges` de Riot ne donne le laning qu'en agrégé (avance de niveau max, CS à 10 min dans l'absolu)

Sans commentaire : `loadKey`, `toggleDebug`, `setProgress`, `setStatus`, `dbgLog`, `sleep`, `vsRiotQuotaLire`, `vsDureeTexte`, `vsRiotQuotaTexte`, `riotFetch`, `fetchLaneDeltas`, `fetchMatchesInBatches`, `calculateStats`, `applyApiField`, `estimatePrevSeasonRank`, `fetchRiotData`

### Graphiques

Dessine les courbes et histogrammes du joueur.

`app.html` · ancre : `// MODULE 3 — GRAPHIQUES`

Chart.js.

- `vsGraphiquesPourImpression` — Construit les graphiques en version IMPRESSION, laisse `capture` les photographier, puis rend l'écran tel qu'il était
- `vsPdfTexte` — Texte → police PDF intégrée (WinAnsi : alphabet latin, accents compris)
- `vsChartLegende` — Légende commune : pastilles lisibles, dans la couleur du texte du thème
- `getParticipant` — Helper: get participant from stored puuid

Sans commentaire : `destroyChart`, `vsChartCouleurs`, `vsChartTheme`, `buildGraphs`, `buildGraphsSummary`, `buildChartKDA`, `buildChartWR`, `buildChartMulti`, `rollingAvg`, `buildChartLP`, `buildChartChamps`, `buildHeatmap`, `buildChartWeekday`, `buildChartDuration`

### Carte de la Faille

Place les éliminations, les balises et les déplacements sur la carte.

`app.html` · ancre : `// MODULE 4 — CARTE LOL`

Canvas, dessin maison.

- `drawMapBase` — CANVAS DRAWING
- `drawBasePlatform` — 2. BASES PLATFORMS Blue base (bottom-left) stone platform
- `riverPath` — River body — wide fill path
- `drawLane` — 4. LANES
- `drawPit` — 6. OBJECTIVE PITS
- `drawCamp` — 7. JUNGLE CAMPS
- `drawTower` — 8. TOWERS
- `drawInhibitor` — 9. INHIBITORS
- `drawNexus` — 10. NEXUS

Sans commentaire : `initMapPanel`, `setMapProgress`, `setMapStatus`, `loadMapData`, `processTimeline`, `drawSummonersRift`, `mapCoordToCanvas`, `filterByPhase`, `renderMap`, `renderKillsDeaths`, `renderWards`, `renderPositions`, `vsIcoEvt`, `vsIcoEvtCanvas`, `renderObjectives`, `setMapView`, `setMapPhase`, `updateMapSubtitle`, `updateMapLegend`, `buildMapStats`, `buildMapAnalysis`, `getZoneName`, `buildZoneBreakdown`

## Scouting

### Comparateur de joueurs

Compare deux à cinq joueurs et rédige un verdict.

`app.html` · ancre : `// CHAMP TABLE`

Deux modes : scouting (2-3) et roster (4-5).

- `exportComparaison` — Export PDF de la comparaison
- `scCol` — Utilitaires partagés
- `detectPlaystyleFromSnap` — MODE SCOUTING (2-3 joueurs) Détecte le style de jeu d'un snapshot
- `buildRecruitVerdict` — Verdict de recrutement argumenté
- `buildRosterView` — MODE ROSTER (4-5 joueurs)

Sans commentaire : `compareSnapshotCurrent`, `analyseAddCurrent`, `analyseRemove`, `analyseClear`, `setAnalyseMode`, `anScore100`, `analyseRenderSlotCards`, `analyseAddPrompt`, `anDimVals`, `anRadarHover`, `buildCompareRadar`, `buildDimBars`, `buildAnalysePanel`, `bestIdx`, `fmtVal`, `buildScoutView`, `rpt`

### Structures et pipeline

Suit chaque prospect, du repérage à la signature, avec les relances.

`app.html` · ancre : `// ② HISTORIQUE — Sauvegarde & Restauration`

Préfixe `crm*`. Domaines `crm` et `structures`.

- `crmGoTo` — Retour au CRM depuis le Top 30, qui vit dans son propre panneau : il faut ramener le panneau avant de sélectionner l'onglet, sinon on active un contenu invisible
- `crmModalClavier` — Échap ferme la modale (et seulement elle : la fiche prospect ouverte derrière ne doit pas se fermer du même coup)
- `crmAddPlayerToStructure` — PIPELINE
- `crmRelanceDate` — Relances dateRelance vaut 'AAAA-MM-JJ' (champ date de la fiche) ou 'JJ/MM/AAAA' (ancienne saisie libre) : les deux se relisent, rien à migrer
- `crmFicheChamp` — Champ édité sur place : chaque changement est tracé dans l'historique
- `crmNewFiche` — Nouvelle fiche manuelle + imports

Sans commentaire : `crmSave`, `crmLoad`, `crmShowTab`, `crmTierLabel`, `crmAddStructure`, `crmSaveStructureForm`, `crmEditStructure`, `crmDeleteStructure`, `crmRenderStructures`, `crmVoirStructure`, `crmFillPlayerFromSelect`, `crmConfirmAddPlayer`, `crmDeletePipeline`, `crmStageOf`, `crmRankOf`, `crmRegionOf`, `crmScoreNum`, `crmRelanceIso`, `crmRelanceEtat`, `crmRelanceHtml`, `crmFiltrerEtape`, `crmFiltrerRelance`, `crmRetirerFiltre`, `crmTrier`, `crmCleTri`, `crmFiltered`, `crmRenderPipeline`, `crmSelectProspect`, `crmRadarSvg`, `crmRenderFiche`, `crmFicheStructure`, `crmFicheSetStage`, `crmFicheNotes`, `crmOpenDossier`, `crmSendToCompare`, `crmImportMenu`, `crmImportCsvFile`

### Candidatures et matching

Reçoit les candidatures et propose les bons joueurs aux bonnes structures.

`app.html` · ancre : `// ── MATCHING`

Candidatures : `/api/candidates`.

- `crmExportCandidatesSheet` — MATCHING Export CSV des candidatures reçues — s'ouvre directement dans Google Sheets ou Excel
- `crmRenderIngestLink` — Encart « Recevoir des candidatures » : lien propre à la structure à brancher sur son Google Form
- `crmCandidateCardHtml` — ⚠️ Tout ce qui vient du formulaire est ÉCHAPPÉ : c'est un formulaire public, et la carte s'affiche dans une session authentifiée
- `crmFetchSoloQ` — Rang réel d'un candidat (compte + ladder SoloQ), sans toucher au DOM — utilisé en tâche de fond par crmAutoPromoteElite (crmVerifyRank fait l'équivalent mais pilote…
- `crmAutoPromoteElite` — Alan (Galions) : les candidatures Diamant+ doivent « ressortir et arriver directement dans le CRM »
- `crmRunMatching` — Matching : pour chaque structure, les prospects qui jouent un poste qu'elle recherche, triés par VisionScore puis par âge
- `crmMatchProposer` — « Proposer » rattache le prospect à la structure (et le crée dans le pipeline s'il venait du Top 30) — l'ancien bouton ouvrait une modale vide

Sans commentaire : `crmSyncCandidatures`, `crmVerifierCandidat`, `crmRedessinerCandidatures`, `crmAutoImportCandidate`, `crmImportCandidate`, `crmVerifyRank`

### Top 30

Cherche et classe les meilleurs prospects du ladder.

`app.html` · ancre : `// TOP 50 PROSPECTS`

Barème distinct de la fiche joueur (`calcProspectScore`).

- `top50SeedDemo` — Top 30 d'exemple (démo) — profils réalistes, pour une page présentable par défaut
- `scoreField` — Score SPES prospect — aligné sur les formules D1-D5 de la fiche joueur Utilise les mêmes seuils bad/avg/good/elite que les D1_FIELDS par rôle
- `ageBonus` — Multiplicateur âge — appliqué APRÈS le score brut 7 CS/min Mid → brut 6.8 → ×1.20 (17 ans) = 8.16 "pépite" 7 CS/min Mid → brut 6.8 → ×1.00 (22 ans) = 6.80 "bon joueur"…
- `lookupLiquipediaAge` — LIQUIPEDIA AGE LOOKUP Cherche la date de naissance d'un joueur sur Liquipedia LoL Retourne l'âge en années ou null si non trouvé
- `guessRoleFromMatches` — Détecte le rôle à partir des données brutes de match (individualPosition + teamPosition) + fallback par champion si positions indisponibles
- `t50BindStickyHeader` — L'en-tête du tableau n'a de fond que lorsqu'il colle réellement (cf

Sans commentaire : `t50SetProg`, `top50Scan`, `top50SaveLocal`, `top50LoadLocal`, `getThr`, `calcProspectScore`, `guessRole`, `top50AddRoster`, `top50AddCrm`, `top50RenderTable`, `top50NextStatut`, `top50SetAge`, `top50SetNote`, `top50Remove`, `top50OpenSPES`, `top50ToggleView`, `top50Export`

## Outils de build

### Builds conseillés

Propose les meilleurs objets contre une équipe donnée.

`app.html` · ancre : `/* ══════════ THEORYCRAFT — calculateur de build et de runes`

Préfixe `bo*`. Charge `assets/theorycraft.js` à la demande.

- `boImgChamp` — Icônes officielles Data Dragon, comme partout ailleurs dans l'application (`ssChampImg`, avatars)
- `boRendreCompo` — Cinq emplacements adverses, chacun avec sa recherche
- `boChercher` — Recherche par nom AFFICHÉ
- `boMajPart` — La part physique s'affiche dès qu'un adversaire est posé : le coach voit le matchup se préciser au fur et à mesure, au lieu de découvrir le chiffre après coup

Sans commentaire : `tcCharger`, `boImgObjet`, `boOuvrir`, `boChoisir`, `boSetObjectif`, `boMajOr`, `boChercherBuilds`

### Builds joués en compétition

Montre les builds réellement joués par les pros.

`app.html` · ancre : `/* ══════════ BUILDS JOUÉS EN COMPÉTITION`

Préfixe `vsp*`.

- `vspCargo` — L'URL et son envoi vivent dans la MÊME fonction, et c'est délibéré
- `vspAgreger` — `lignes` : les objets `title` rendus par Cargo
- `vspHtml` — Le rendu. Deux partis pris d'affichage qui découlent de la nature des données : · le NOMBRE DE PARTIES est mis en avant, pas caché en note de bas de page — c'est lui…
- `vspAfficher` — Point d'entrée : appelé quand un champion est choisi dans le sélecteur

Sans commentaire : `vspCle`, `vspNoms`, `vspImg`, `boAfficher`

### Calculateur de build

Calcule les dégâts et la survie d’un build, et explique la méthode.

`app.html` · ancre : `/* ══════════ RUBRIQUE « LE MOTEUR »`

Préfixes `tc*` et `mo*`. Domaine `builds`.

- `tcMajHypothese` — Une hypothèse posée à ZÉRO n'est pas la même chose qu'une hypothèse absente : le moteur sert zéro dans le premier cas et refuse dans le second
- `tcMajPV` — Vos PV, en fraction
- `tcListerObjets` — Liste des objets FINIS : proposer les composants noierait le choix sous 218 entrées
- `tcRendre` — Rendu. Tout ce qui est affiché vient du moteur ; ce qu'il refuse est montré comme refus, jamais remplacé par une estimation
- `tcTrouverChampion` — Résout un nom saisi à la main vers un identifiant du moteur
- `tcRemplirDatalist` — Remplit la liste de suggestions du champ « Notre champion »
- `tcBasculerCompare` — Deux builds au maximum : au-delà, le tableau cesse d'être lisible et la question « lequel des deux » n'a plus de sens
- `tcComparaisonHtml` — Comparaison A/B

Sans commentaire : `moOuvrir`, `tcOuvrir`, `tcMajNiveau`, `tcMajFenetre`, `tcMajPart`, `tcBasculerObjet`, `tcListerRunes`, `tcBasculerRune`, `tcNormaliser`, `tcBuilds`, `tcBuildsEcrire`, `tcEnregistrer`, `tcAppliquer`, `tcSupprimer`, `tcListerBuilds`, `tcAxe`

### Atelier du moteur : 01_cibles.js

Fait correspondre les noms gol.gg aux identifiants Data Dragon, puis aux chemins .bin

`tools/theorycraft/01_cibles.js`

Fonctions : `norm`

### Atelier du moteur : 02_fetch.js

Télécharge les fichiers de données de jeu (.bin.json) des champions ciblés

`tools/theorycraft/02_fetch.js`

Fonctions : `url`, `un`

### Atelier du moteur : 03_resolveur.js

Résolveur des formules de sorts du fichier de jeu

`tools/theorycraft/03_resolveur.js`

- `creerContexte` — Les noms de DataValues ne sont pas cohérents en casse dans les fichiers de Riot : une formule référence « rAPCoefficient » quand la définition s'appelle parfois «…
- `empreinteFNV` — Empreinte FNV-1a 32 bits d'un nom en minuscules — c'est ainsi que le moteur du jeu référence une DataValue quand l'outil d'extraction n'a pas retrouvé son nom en clair
- `indexerDV` — Indexe les DataValues sous leur nom ET sous leur empreinte
- `motifDV` — Pourquoi une DataValue manque : l'alerte disait « absente » dans les deux cas, ce qui envoyait chercher au mauvais endroit
- `valeurParPaliers` — Valeur d'une croissance par paliers au niveau demandé
- `evalPart` — Évalue une part pour un rang donné
- `resoudreCalcul` — Résout une GameCalculation nommée en une liste de termes par rang
- `resoudreConditionnel` — Les deux branches d'une formule conditionnelle, quand la distinction compte
- `creerContexteObjet` — Contexte pour un OBJET

Sans commentaire : `rangsDe`, `lireDV`

### Atelier du moteur : 04_extraire.js

Extrait, pour chaque champion ciblé : statistiques de base + croissance, et les formules chiffrées de chaque sort (Q/W/E/R + passif)

`tools/theorycraft/04_extraire.js`

- `estBouclier` — Soin et bouclier étaient rangés sous la MÊME étiquette
- `ressource` — Ressource principale du champion
- `regeneration` — Régénération de vie et de mana, PAR SECONDE
- `typeDeDegats` — Physique, magique ou brut ?

Sans commentaire : `estDegats`, `estSoin`, `statsDeBase`

### Atelier du moteur : 05_rapport.js

Rend les formules extraites sous forme lisible, pour les confronter au jeu

`tools/theorycraft/05_rapport.js`

Fonctions : `rendre`

### Atelier du moteur : 06_diag.js

Pourquoi un sort n'a-t-il pas de calcul de dégâts ?

`tools/theorycraft/06_diag.js`

### Atelier du moteur : 07_bilan.js

`tools/theorycraft/07_bilan.js`

### Atelier du moteur : 08_sonde_runes.js

`tools/theorycraft/08_sonde_runes.js`

### Atelier du moteur : 09_runes.js

Extrait les runes : valeurs chiffrées (fichier de script du jeu) + libellés français et place dans l'arbre (données de client)

`tools/theorycraft/09_runes.js`

### Atelier du moteur : 10_diag_runes.js

`tools/theorycraft/10_diag_runes.js`

### Atelier du moteur : 11_rapport_runes.js

Rend les runes lisibles pour les confronter au jeu

`tools/theorycraft/11_rapport_runes.js`

Fonctions : `cle`, `fmt`, `ligne`

### Atelier du moteur : 12_diag_hash.js

Certaines clés du fichier de Riot ne sont pas résolues par CommunityDragon et restent sous forme de hash ({0bb7b933})

`tools/theorycraft/12_diag_hash.js`

Fonctions : `hash`

### Atelier du moteur : 13_dump.js

Sort les runes avec leurs clés ET leur description, pour encoder le déclenchement à partir du texte officiel plutôt que de mémoire

`tools/theorycraft/13_dump.js`

### Atelier du moteur : 14_moteur_runes.js

Moteur d'évaluation des runes

`tools/theorycraft/14_moteur_runes.js`

- `parNiveau` — Interpolation « X - Y selon le niveau » : linéaire du niveau 1 au niveau 18
- `statDe` — Contexte de calcul attendu : niveau, adBase, adBonus, ap, pvMax, pvBonus, vitesseAttaqueBonus, distance (true = champion à distance), cumuls, ames, soinsEtBoucliers

Sans commentaire : `valeurDe`, `evaluerRune`

### Atelier du moteur : 15_test_runes.js

Vérifie le moteur contre les valeurs ANNONCÉES dans les descriptions du jeu

`tools/theorycraft/15_test_runes.js`

Fonctions : `verifie`, `vrai`

### Atelier du moteur : 16_couverture_runes.js

Toutes les runes jouables passent-elles le moteur ?

`tools/theorycraft/16_couverture_runes.js`

### Atelier du moteur : 17_fetch_items.js

Télécharge les trois sources des objets

`tools/theorycraft/17_fetch_items.js`

Fonctions : `versionDDragon`, `un`

### Atelier du moteur : 18_sonde_items.js

Reconnaissance du fichier de script des objets

`tools/theorycraft/18_sonde_items.js`

### Atelier du moteur : 19_sonde_calc_items.js

Les objets portent-ils le MÊME arbre de formule typé que les sorts ?

`tools/theorycraft/19_sonde_calc_items.js`

Fonctions : `balayer`

### Atelier du moteur : 20_sonde_perimetre.js

Périmètre : le fichier porte TOUS les objets du jeu, Arena et TFT compris

`tools/theorycraft/20_sonde_perimetre.js`

### Atelier du moteur : 21_sonde_parts_neuves.js

Trois types de parts n'existaient pas chez les sorts

`tools/theorycraft/21_sonde_parts_neuves.js`

Fonctions : `balayer`

### Atelier du moteur : 22_extraire_items.js

Extrait les objets → items.json

`tools/theorycraft/22_extraire_items.js`

### Atelier du moteur : 23_rapport_items.js

Rendu lisible d'un objet, pour confronter à ce que le jeu affiche en boutique

`tools/theorycraft/23_rapport_items.js`

Fonctions : `terme`

### Atelier du moteur : 24_test_items.js

Vérifie les stats extraites du fichier de jeu contre DEUX sources indépendantes : 1

`tools/theorycraft/24_test_items.js`

- `texteContient` — Data Dragon n'expose ni l'accélération de compétence ni la létalité

Sans commentaire : `verifie`, `vrai`

### Atelier du moteur : 25_couverture_items.js

Où en est-on vraiment ?

`tools/theorycraft/25_couverture_items.js`

- `aPassif` — Un objet « à passif » se repère au vocabulaire du jeu : la boutique nomme ses effets (Passif, Actif, ou un nom propre suivi d'une phrase)

### Atelier du moteur : 26_modele_degats.js

Modèle de dégâts : transforme « ce sort a ce ratio » en « ce build inflige tant de dégâts à cette cible »

`tools/theorycraft/26_modele_degats.js`

- `croissance` — 1. Croissance par niveau Statistique = base + g × (n−1) × (0,7025 + 0,0175 × (n−1))
- `vitesseAttaque` — La vitesse d'attaque suit une formule DIFFÉRENTE : la croissance est un pourcentage, et tout bonus est multiplié par le ratio propre au champion
- `statsChampion` — Stats d'un champion nu au niveau demandé
- `vitesseDeplacement` — Vitesse de déplacement
- `recalculerDerivees` — Recalcule les stats qui ne s'additionnent pas mais se DÉRIVENT d'un bonus brut
- `profil` — 3. Profil complet : champion + niveau + objets
- `resistEffective` — 4. Résistances et pénétration L'ORDRE compte et n'est pas commutatif
- `multiplicateur` — Réduction des dégâts par une résistance
- `amplifier` — Dégâts réellement subis
- `mitiger` — `ctx` porte ce que ni le type ni la source ne disent : la TOUCHE lancée (l'Arcaniste axiomatique n'amplifie que l'ultime), la part de PV du porteur (Baroud d'honneur)…
- `pvManquants` — PV manquants du LANCEUR, jamais négatifs (un profil surchargé en PV temporaires donnerait sinon un bouclier négatif)
- `valeurTerme` — Multiplicateur porté par le calcul et qui dépend du PROFIL — presque toujours le coup moyen, « 1 + crit × (dégâts crit − 1) »
- `evaluerCalcul` — Évalue un calcul nommé d'un sort
- `degatsAttaque` — 6. Attaques de base Indispensable : sur une ADC, l'essentiel des dégâts ne vient pas des compétences
- `degatsSurFenetre` — Dégâts cumulés sur une fenêtre de temps
- `cibleChampion` — Cible « mannequin » : un champion nu au même niveau

Sans commentaire : `statsObjets`, `reductionsDeLAttaquant`, `valeurTermeSeule`, `rechargeReelle`

### Atelier du moteur : 27_test_modele.js

Vérifie le modèle de dégâts contre des valeurs calculables à la main

`tools/theorycraft/27_test_modele.js`

- `auCrit` — Et la progression est bien LINÉAIRE en chance de critique : à 50 %, exactement la moitié du chemin entre 0 % et 100 %

Sans commentaire : `verifie`, `vrai`

### Atelier du moteur : 28_comparer.js

Compare deux builds sur un champion, et classe les runes DANS ce build

`tools/theorycraft/28_comparer.js`

- `combo` — Dégâts d'un combo complet : une utilisation de chaque compétence infligeant des dégâts, au rang maximum
- `runesClassees` — Classement des pierres de fondation dans CE build

Sans commentaire : `lire`, `contexteRune`, `afficher`

### Atelier du moteur : 29_sonde_statmap.js

Re-dérive la correspondance mStat → caractéristique, empiriquement

`tools/theorycraft/29_sonde_statmap.js`

Fonctions : `noter`, `balayer`

### Atelier du moteur : 30_moteur_items.js

Moteur d'évaluation des passifs d'objet

`tools/theorycraft/30_moteur_items.js`

- `valeurTerme` — Multiplicateur porté par le calcul et dépendant du profil (cf
- `facteurCible` — Facteur porté par la CIBLE
- `pvActuels` — PV actuels de la cible
- `coupsAImpact` — Somme des passifs de coup à l'impact d'un build : ce qui s'ajoute à CHAQUE attaque de base
- `appliquerGain` — Stats accordées par les passifs d'objet (Manamune : 2 % du mana max en dégâts d'attaque ; Gage de Sterak : 50 % de l'AD de base)
- `reductionResistances` — RÉDUCTION DES RÉSISTANCES DE LA CIBLE Cinquième et dernière catégorie
- `couverture` — État de la modélisation, sans arrondi flatteur : combien d'objets finis portent un passif chiffré, et combien sont réellement appliqués aux dégâts

Sans commentaire : `valeurTermeSeule`, `evaluerPassif`, `statsAccordees`, `multiplicateursStat`, `amplification`

### Atelier du moteur : 31_test_passifs.js

Vérifie les passifs d'objet

`tools/theorycraft/31_test_passifs.js`

- `modeDe` — Le Fléau de liche ressortait à « 75 % de l'AD BONUS » alors que le wiki dit « 75 % de l'AD de BASE »
- `phraseDuPassif` — On isole la PHRASE du passif — repérée par son nom en jeu — au lieu de fouiller la description entière

Sans commentaire : `verifie`, `vrai`

### Atelier du moteur : 32_audit_stats.js

Audit dans le sens qui manquait

`tools/theorycraft/32_audit_stats.js`

- `blocStats` — La description commence par un bloc &lt;stats>…&lt;/stats> : c'est la ligne de caractéristiques, séparée des passifs
- `entrees` — Chaque entrée : un nombre (parfois en %) puis son libellé, qui court jusqu'au prochain chiffre ou au prochain « + »

Sans commentaire : `cleDe`

### Atelier du moteur : 33_audit_runes.js

Audit inverse des runes

`tools/theorycraft/33_audit_runes.js`

- `nombres` — Les nombres d'une description, tels qu'affichés
- `couvert` — Un nombre est « couvert » s'il apparaît dans les valeurs extraites, à l'une des échelles employées par Riot : brut, ×100 (fraction affichée en %), ou /100
- `couvertParModele` — Un nombre peut aussi venir du MODÈLE et non du fichier : valeur relevée sur une source externe, équivalent adaptatif en dégâts d'attaque (0,6 ×), ou palier d'une…

Sans commentaire : `nettoie`

### Atelier du moteur : 34_modele_survie.js

Modèle de SURVIE et d'UTILITAIRE — la moitié qui manquait

`tools/theorycraft/34_modele_survie.js`

- `pvEffectifs` — 1. PV EFFECTIFS Ce qu'il faut réellement infliger pour tuer, résistances comprises
- `defenses` — 1 bis. DÉFENSES QUI NE SONT NI PV NI RÉSISTANCE Trois objets réduisent les dégâts reçus sans toucher aux deux stats que `pvEffectifs` connaît, et un quatrième soigne…
- `gainSurvie` — Ce que l'objet suivant apporterait vraiment en survie, en PV effectifs et par pièce d'or
- `controle` — 2. TÉNACITÉ ET RÉSISTANCE AUX RALENTISSEMENTS La ténacité ne réduit PAS tous les contrôles : le wiki officiel exclut explicitement les projections (airborne), la…
- `drain` — 3. SOINS, BOUCLIERS, DRAIN Trois canaux distincts qu'il ne faut pas confondre : — vol de vie : ne s'applique qu'aux ATTAQUES DE BASE ; — omnivampirisme : s'applique à…
- `tauxSoinsRecus` — Amplification des soins REÇUS apportée par l'équipement
- `boucliers` — 3 bis. BOUCLIERS D'OBJET Un bouclier n'est pas un soin, et la distinction se paie cher : les dégâts sont réduits par les résistances AVANT d'entamer le bouclier (wiki…
- `autonomieMana` — 4. AUTONOMIE EN MANA Combien de cycles Q-W-E-R la réserve permet-elle, et en combien de temps la régénération la reconstitue-t-elle ?
- `ficheBuild` — 5. FICHE COMPLÈTE D'UN BUILD Tous les axes côte à côte, sans en privilégier un

Sans commentaire : `soinsDuChampion`

### Atelier du moteur : 35_test_survie.js

Vérification du modèle de survie et d'utilitaire

`tools/theorycraft/35_test_survie.js`

- `fen` — Contre-épreuve : si on la versait dans l'accélération générale, le Q en profiterait aussi — quatre fois l'effet réel

Sans commentaire : `vrai`, `verifie`, `stat`, `parNom`

### Atelier du moteur : 36_runes_profil.js

Pont RUNES → PROFIL

`tools/theorycraft/36_runes_profil.js`

- `versAdaptatif` — Force adaptative : 1 point donne 1 puissance OU 0,6 dégât d'attaque, selon la plus haute des deux stats BONUS du champion
- `statsDeRunes` — Stats apportées par une page de runes, dans le contexte d'un profil donné

Sans commentaire : `amplificationDeRunes`

### Atelier du moteur : 37_test_runes_profil.js

Vérification du pont RUNES → PROFIL

`tools/theorycraft/37_test_runes_profil.js`

- `amp` — `evaluerCalcul` ne remonte l'amplification que si elle a quelque chose à dire — un total non nul ou un refus

Sans commentaire : `vrai`, `verifie`, `val`, `calcDe`, `ampAt`

### Atelier du moteur : 38_runes_combat.js

Runes de DÉGÂTS et de SOIN sur une fenêtre de combat

`tools/theorycraft/38_runes_combat.js`

- `typeAdaptatif` — Le TYPE des dégâts adaptatifs suit la même règle que la force adaptative : magique du côté puissance, physique du côté dégâts d'attaque
- `surFenetre` — Dégâts et soins apportés par la page de runes sur une fenêtre donnée

Sans commentaire : `nombreDeDeclenchements`

### Atelier du moteur : 39_test_runes_combat.js

Vérification des runes de dégâts et de soin sur une fenêtre de combat

`tools/theorycraft/39_test_runes_combat.js`

Fonctions : `vrai`, `verifie`, `val`, `ligne`, `ecart`, `amp`

### Atelier du moteur : 40_legalite.js

LÉGALITÉ d'un build et d'une page de runes

`tools/theorycraft/40_legalite.js`

- `conflits` — Suggère les objets à retirer pour rendre un build légal : sur un groupe saturé, on propose d'écarter les moins chers d'abord — l'objet le plus cher est presque…

Sans commentaire : `libelle`, `buildLegal`, `pageLegale`

### Atelier du moteur : 41_test_legalite.js

Vérification des règles de LÉGALITÉ — objets et pages de runes

`tools/theorycraft/41_test_legalite.js`

Fonctions : `vrai`, `parNom`, `min`, `sec`, `frag`

### Atelier du moteur : 42_audit_couverture.js

AUDIT DE COUVERTURE — à relancer après chaque patch, avant de se fier au modèle

`tools/theorycraft/42_audit_couverture.js`

Fonctions : `ligne`

### Atelier du moteur : 44_optimiseur.js

OPTIMISEUR DE BUILD — « montre-moi les meilleurs objets contre CETTE équipe »

`tools/theorycraft/44_optimiseur.js`

- `estBotte` — LES BOTTES, absentes jusqu'ici Le seuil de 1 800 po les jetait toutes : les bottes finies coûtent de 900 à 1 250 po
- `profilChampion` — 0. L'IDENTITÉ DU CHAMPION, déduite au lieu d'être demandée Le modèle réclamait un « scénario de combat » : quelle part de vos attaques de base portent réellement
- `matchupDepuisCompo` — 1. Le matchup « En fonction du matchup » veut dire quelque chose de précis : la composition d'en face décide à la fois de CE QU'ON SUBIT (donc de l'armure ou de la…
- `valeurBuild` — 2. La valeur d'un build face à ce matchup Deux axes, jamais fondus sans le dire : ce qu'on inflige, ce qu'on encaisse
- `score` — 3. Le score, et l'aveu qu'il contient un choix Comparer des dégâts (en points) à des PV effectifs (en points aussi, mais qui ne veulent pas dire la même chose) demande…
- `chercherBuilds` — 4. La recherche
- `comparerBuilds` — Différence entre deux builds, terme à terme : ce qui manque à l'un, ce que l'autre a en trop, et ce que chaque objet distinct apporte
- `combinaisons` — 5. La page de runes Les règles du jeu découpent l'espace pour nous : une majeure, trois mineures de son arbre (une par emplacement), deux mineures d'UN autre arbre…
- `paliersDeConstruction` — LA COURBE DE CONSTRUCTION, et pourquoi elle manquait Le critère ci-dessus tenait la puissance de l'étape k CONSTANTE pendant qu'on farmait le prix de l'objet k+1

Sans commentaire : `parSlot`, `chercherRunes`, `valeurLigne`, `moteurAire`, `ordreAchat`

### Atelier du moteur : 45_test_optimiseur.js

Vérification de l'OPTIMISEUR DE BUILD

`tools/theorycraft/45_test_optimiseur.js`

- `statDe` — Les résistances vivent dans `stats`, pas à la racine de l'objet — la première version de ce test lisait `o.rm` et trouvait 0 partout : il aurait donc échoué même si…
- `apDe` — LE test qui compte : en combat serré, un mage doit sortir des objets de PUISSANCE
- `donneMana` — 4. Et la recherche elle-meme a change : elle prend desormais un objet de MANA pour Ahri, ce qu'elle ne faisait jamais en ne jugeant qu'au niveau 18

Sans commentaire : `vrai`, `verifie`, `nomsDe`, `rmDe`, `armDe`, `somme`, `permutations`, `critDe`, `moy`, `ligneDe`, `fightDe`, `estUneBotte`, `bottesDe`

### Atelier du moteur : 50_bundle_navigateur.js

Assemble le moteur pour le NAVIGATEUR → assets/theorycraft.js Le point capital : ce script ne RÉÉCRIT rien

`tools/theorycraft/50_bundle_navigateur.js`

Fonctions : `require`, `ko`

### Atelier du moteur : 52_noms_anglais.js

Génère `noms_en.json` : nom ANGLAIS d'objet → identifiant Riot

`tools/theorycraft/52_noms_anglais.js`

Fonctions : `main`

### Atelier du moteur : items_modeles.js

Modèles de comportement des passifs d'objet

`tools/theorycraft/items_modeles.js`

### Atelier du moteur : runes_modeles.js

Comportement des runes — encodé à la main À PARTIR DES DESCRIPTIONS OFFICIELLES (perks_fr.json), jamais de mémoire

`tools/theorycraft/runes_modeles.js`

### Atelier du moteur : sorts_modeles.js

Corrections déclarées, sort par sort — les 11 lacunes de l'audit de couverture

`tools/theorycraft/sorts_modeles.js`

## Structure des écrans

### Barre du haut et menu latéral

Le logo, le menu principal, le bouton clair/sombre et le menu déroulant.

`app.html` · ancre : `<body class="landing-active">`

Identifiants historiques : `nav-scout` = Players, `nav-crm` = Scouting.

### Écran d’accueil hérité

Ancienne page d’accueil intégrée à l’application.

`app.html` · ancre : `<div id="panel-landing" class="panel">`

`panel-landing`. La vraie vitrine est `index.html`.

### Écran Seasons

Le conteneur vide du calendrier ; son contenu est fabriqué par le module Seasons.

`app.html` · ancre : `<div id="panel-seasons" class="panel">`

`panel-seasons`, rempli par `renderSeasons()`.

### Écran Fiche joueur

Le formulaire de recherche, la notation et les cinq dimensions d’un joueur.

`app.html` · ancre : `<div id="panel-scout" class="panel">`

`panel-scout`. Contient aussi un petit script pour le choix du poste.

### Écran Dossier joueur

La mise en page du dossier complet d’un joueur.

`app.html` · ancre : `<div id="panel-results" class="panel">`

`panel-results` : déplacé dans `panel-scout` au démarrage. Ce n’est plus une destination.

### Écran Graphiques

Les emplacements des graphiques d’un joueur.

`app.html` · ancre : `<div id="panel-graphs" class="panel">`

`panel-graphs`.

### Écran Carte

La carte de la Faille et ses filtres.

`app.html` · ancre : `<div id="panel-map" class="panel">`

`panel-map`.

### Écran Top 30

Le tableau des meilleurs prospects.

`app.html` · ancre : `<div id="panel-top50" class="panel">`

`panel-top50` (nom historique).

### Écran Comparer

Les emplacements de comparaison entre joueurs.

`app.html` · ancre : `<div id="panel-analyse" class="panel">`

`panel-analyse`.

### Écran Historique

La liste des fiches sauvegardées.

`app.html` · ancre : `<div id="panel-history" class="panel">`

`panel-history`.

### Écran Scouting (pipeline)

Pipeline, candidatures, structures et matching.

`app.html` · ancre : `<div id="panel-crm" class="panel">`

`panel-crm`.

### Écran Analytics

Stats équipe, roster, analyse vidéo et timeline.

`app.html` · ancre : `<div id="panel-analytics" class="panel">`

`panel-analytics`, sous-vues `an-view-*`.

### Écran Studio vidéo

Le lecteur vidéo et ses outils d’annotation.

`app.html` · ancre : `<div id="panel-scrimlab" class="panel">`

`panel-scrimlab`. Chantier en pause.

### Écrans Calculateur, Builds et Moteur

Les trois écrans de l’outil de builds.

`app.html` · ancre : `<!-- ════ THEORYCRAFT — calculateur de build et de runes`

`panel-theorycraft`, `panel-builds`, `panel-moteur`.

### Mode présentation

L’écran plein format pour présenter un joueur.

`app.html` · ancre : `<!-- ══ MODE PRÉSENTATION COACH ══ -->`

## Apparence

### En-tête de page et police

Déclare la page, son icône et la police des titres.

`app.html`

Charge `draft-engine.js` avant tout le reste.

### Style de la maquette (.vsd)

Couleurs, cartes, boutons et animations de la charte actuelle, en clair et en sombre.

`app.html` · ancre : `<style id="vsd-design">`

Tout est confiné sous `.vsd`. Variables `--vs-*`.

### Style historique de l’application

Les styles des écrans plus anciens et la structure générale des pages.

`app.html` · ancre : `DESIGN SYSTEM`

Variables `--bg`, `--surf*`, `--text`. Mode sombre : `body.theme-dark`.

### Finitions visuelles

Derniers ajustements : en-tête, contours de sélection, palette de commandes, mobile.

`app.html` · ancre : `<style id="vs-finitions">`

Volontairement la dernière feuille : elle gagne par l’ordre, jamais par `!important`.

## Administration

### Apparence et page d’administration

La mise en page de /admin : trois onglets, comptes, équipes et joueurs.

`admin.html`

### Accès et comptes clients

Ouvre la page avec le secret et gère les comptes des clients.

`admin.html` · ancre : `function H(){ return { 'Content-Type':'application/json', 'X-Admin-Secre`

`/api/admin-users`. Le secret reste en mémoire, jamais enregistré.

Fonctions : `H`, `esc`, `setMsg`, `unlock`, `lock`, `loadUsers`, `renderUsers`, `createUser`, `setActive`, `setOrg`, `delUser`

### Base d’équipes

Ajoute et modifie les équipes, leurs joueurs et leurs comptes de jeu.

`admin.html` · ancre : `// ════════════════════════ Base d'équipes`

Enregistrée en bloc dans `vs_equipes` (`sauverBase`).

- `paysFrame` — Contenu de la frame « Pays » : drapeau + nom du pays, déduits de la ligue choisie
- `ligueOptions` — &lt;select> groupé continent → pays, pour choisir la ligue d'une équipe
- `eqNouvelleEquipe` — Ajout manuel : nom + ligue (le pays découle de la ligue)
- `eqSupprimerJoueur` — Retire le joueur d'un poste (le poste reste, vide) — le joueur reste dans la base de joueurs (sa fiche globale n'est pas supprimée), il est juste détaché de l'équipe
- `eqTeamLeague` — La ligue d'une équipe = son champ league (ou l'ancien competition)
- `eqMenuHtml` — Panneau de tri (continent → pays → ligues), construit depuis le référentiel

Sans commentaire : `ligueInfo`, `paysFlag`, `eqMsg`, `slug`, `montrerVue`, `lpJson`, `chargerBase`, `chercherEquipe`, `prefillIdx`, `resoudreLogo`, `prefill`, `renderFiche`, `majJoueur`, `majCompte`, `ajouterCompte`, `annulerFiche`, `eqImportOuvrir`, `eqImportFermer`, `eqImportRender`, `eqImportListe`, `eqImportChoisir`, `enregistrerEquipe`, `sauverBase`, `eqTeamInfo`, `escA`, `eqSelLabel`, `eqMatch`, `eqChoisir`, `eqToggleMenu`, `eqFermerMenu`, `renderListe`, `ligneEquipe`, `editerEquipe`, `supprimerEquipe`

### Base de joueurs

Les fiches joueurs et leurs statistiques en compétition et en SoloQ.

`admin.html` · ancre : `// ════════════════════════ Base de joueurs`

Préfixe `jr*`.

- `fichePhoto` — Photo du joueur (depuis sa fiche globale, clé = slug du pseudo) + rendu d'avatar
- `jrEcart` — Écart signé : vert si positif, rouge si négatif
- `jrCompHtml` — Grosse section COMPÉTITIVE : Résumé · Performance · Analyse avancée (import) · Champions
- `jrSoloqHtml` — Grosse section SOLOQ : Rang · Classement lolpros · Comptes · (par champion via import)

Sans commentaire : `jrMsg`, `jrKey`, `jrOpgg`, `jrLeaguepedia`, `avTint`, `avInner`, `jrKpi`, `jrSum`, `jrPosLabel`, `jrDiv`, `jrDur`, `jrRankLabel`

### Analyse SoloQ

Analyse les dernières parties d’un joueur à son poste.

`admin.html` · ancre : `/* ── Analyse SoloQ via l'API Riot`

Préfixe `sq*`, calculs dans `soloq-riot.js`.

- `sqLot` — Lit une liste en parallèle (5 de front), ou une par une pendant l'analyse de masse

Sans commentaire : `sqPoste`, `sqDodo`, `sqRiot`, `sqComptes`, `sqCollecter`, `sqTraiter`, `sqAnalyser`, `sqListeMasse`, `sqMasse`, `sqMasseRender`, `sqMaj`, `sqDateFr`, `sqRiotHtml`

### Liste, édition et ajout de joueurs

La liste filtrable et la fenêtre d’ajout.

`admin.html` · ancre : `function jrListe(){`

Préfixes `jr*` et `pl*`.

Fonctions : `jrListe`, `jrSetFiltre`, `jrFiltres`, `jrRender`, `jrCharger`, `jrSelect`, `jrRenderFiche`, `jrMajCompte`, `jrAjouterCompte`, `jrVersEquipe`, `jrNouvelAgent`, `plOuvrir`, `plRender`, `plMajCompte`, `plAjouterCompte`, `plFermer`, `plSave`, `jrEnregistrer`, `jrSupprimer`, `jrSauver`

### Calculs de l’analyse SoloQ

Transforme les parties brutes de Riot en statistiques lisibles.

`soloq-riot.js`

Fonctions pures, testées. Chargé par `admin.html`.

- `choisirComptes` — Comptes à interroger : les mieux classés, tous sur le serveur du premier retenu (les numéros de partie ne se comparent qu'à l'intérieur d'un même serveur)
- `fusionnerIds` — Fusionne les listes d'identifiants (« EUW1_7123456789 ») de plusieurs comptes, récentes d'abord
- `valable` — Valable : au poste actuel du joueur, sur un échantillon au moins aussi grand (une analyse faite du temps des 100 parties reste bonne : inutile de la recalculer)
- `lirePartie` — Une partie → une ligne normalisée, ou null (remake, joueur absent)
- `ecart15` — Écarts à 15 min contre l'adversaire direct
- `cadence` — Quota annoncé par Riot (« 20:1,100:120 ») → ms entre deux requêtes pour n'en prendre qu'une `part` (0,6 = 60 %) : les coachs connectés partagent la même clé

Sans commentaire : `nb`, `arr`, `pct`, `region`, `poidsRang`, `rangDepuisLigue`, `aRefaire`, `agreger`

## Serveur

### Sécurité et accès à la base

Chiffre les mots de passe, signe les sessions et parle à la base de données.

`api/_auth.js`

Le « _ » le sort du décompte des 12 fonctions.

- `hashPassword` — Hash de mot de passe (scrypt)
- `signToken` — Token de session signé HMAC (format data.signature, base64url)
- `getBearer` — Récupère le token Bearer depuis l'en-tête Authorization
- `ingestKey` — Code d'ingestion candidatures : stable, non devinable, dérivé du secret
- `orgOfUser` — Organisation (structure cliente) d'un compte Plusieurs comptes coach peuvent partager la même organisation : ce sont eux qui voient et modifient les mêmes données
- `upstash` — Commande Upstash Redis via REST (POST single-command)

Sans commentaire : `verifyPassword`, `verifyToken`, `orgOfToken`

### Connexion

Vérifie l’identifiant et le mot de passe.

`api/login.js`

8 échecs par adresse IP et par tranche de 10 min.

### Contrôle de session

Vérifie que le compte est toujours actif.

`api/session.js`

### Enregistrement des données

Garde les fiches, rosters, matchs et prospects de chaque structure, sans perte quand deux coachs écrivent ensemble.

`api/store.js`

Versions par domaine, écriture atomique, 409 en cas de conflit. Porte aussi la base d’équipes.

- `ecrireAvecRepli` — Repli NON atomique, si jamais l'exécution de script n'était pas disponible

Sans commentaire : `cleData`, `cleVersion`, `lireSoloqRiot`, `fusionnerFiche`, `fusionnerSeed`

### Passerelle vers Riot

Interroge Riot sans jamais exposer notre clé, et garde les parties en mémoire 30 jours.

`api/riot.js`

- `cibleDepuis` — Adresse cible

Sans commentaire : `cacheKeyFor`

### Passerelle vers Leaguepedia

Interroge la base des compétitions en la sollicitant le moins possible.

`api/lp.js`

Cache de 6 h.

- `cacheKey` — SHA1 de l'URL complète : aucune collision, aucune troncature (le nom d'équipe est en fin d'URL — l'ancienne clé base64 tronquée confondait les sous-équipes)

Sans commentaire : `redisGet`, `redisSet`

### Candidatures

Reçoit les réponses aux formulaires des structures.

`api/candidates.js`

### Envoi sur Discord

Publie la feuille de route dans le salon du staff.

`api/canal.js`

N’accepte que des webhooks Discord.

- `publier` — Un POST vers Discord, en respectant SON rythme

Sans commentaire : `cle`, `urlValide`, `decouper`, `lireCanal`

### Relevés d’équipe

Garde l’évolution des joueurs dans le temps.

`api/snapshots.js`

90 relevés par roster. Répond aussi à `/api/roster-track`.

Fonctions : `readSnaps`

### Relevé automatique quotidien

Chaque matin, note le niveau de tous les joueurs suivis.

`api/cron-snapshot.js`

6 h UTC. Budget d’appels Riot compté.

- `tagPropre` — Un tag enregistré « #0601 » (saisi avec son dièse) doit partir « 0601 » : le « # » ne fait pas partie du tag, et Riot ne trouve pas le compte avec
- `fetchPlayerRaw` — Récupère les stats brutes Solo Q d'un joueur (les entrées de calcProspectScore)

Sans commentaire : `sleep`, `riot`, `budgetRestant`, `fetchProspectLeger`, `todayUTC`

### Gestion des comptes clients

Crée, rattache, désactive et supprime les comptes.

`api/admin-users.js`

Secret administrateur exigé.

### Paiement (en sommeil)

Ouvrira une page de paiement Stripe.

`api/checkout.js`

503 tant que Stripe n’est pas configuré.

### Retour de paiement (en sommeil)

Activera un compte après paiement.

`api/stripe-webhook.js`

503 tant que Stripe n’est pas configuré.

- `verifyStripeSig` — Vérifie la signature Stripe (schéma officiel v1) sans dépendance

Sans commentaire : `readRaw`, `handler`, `setUserPlanActive`, `deactivate`

### Serveur temps réel des drafts

Fait vivre une salle de draft partagée entre plusieurs coachs.

`ws-server/src/index.js`

Cloudflare Worker, un Durable Object par salle.

Fonctions : `corsHeaders`

### Contrôle d’accès du temps réel

Vérifie la session avant d’entrer dans une salle.

`ws-server/src/auth.js`

Même token et même secret que `api/_auth.js`.

- `orgOfToken` — Même repli que côté API : les tokens émis avant l'ajout de `org` n'en ont pas, et leur porteur est alors sa propre structure

Sans commentaire : `base64urlEnBytes`, `verifyToken`

### Réglages de l’hébergement

Règles de sécurité, tâche quotidienne et adresses.

`vercel.json`

## Autres pages

### Page d’accueil

La vitrine publique et le formulaire de connexion.

`index.html`

GÉNÉRÉ : ne jamais l’éditer. Voir docs/EXPLOITATION.md.

### Page commerciale

La présentation d’une page à envoyer aux prospects.

`presentation.html`

### Page publique du calculateur

Explique au public la méthode du calculateur de builds.

`moteur.html`

### Ancienne page de connexion

Redirige vers l’accueil ou l’application.

`login.html`

## Tests et outillage

### Test : app-html.test.js

Vérifications STATIQUES sur app.html

`test/app-html.test.js`

- `rendre` — 4. L'ORDRE des blocs de conseil, en EXÉCUTANT le rendu Une page de runes se choisit AVANT le premier achat, et ne se rachète pas
- `resultat` — Un résultat minimal mais COMPLET : uniquement les champs que boAfficher lit
- `digestFns` — 6. LE DIGEST « CE QUI A CHANGÉ » La logique vit dans app.html, où il n'y a pas de runner
- `histo` — Fabrique d'historique : une valeur par jour, du plus ancien au plus récent
- `fusionFns` — 7. LA FUSION À TROIS SOURCES Le serveur détecte désormais le conflit (voir test/store.test.js)
- `proFns` — 14. Les builds joués en compétition L'optimiseur INVENTAIT des builds et se trompait : sur son objectif par défaut il donnait un build de tank à une ADC
- `blocStatsCompet` — 15. La draft ne doit pas se re-rendre en boucle Celui-ci FIGEAIT la page entière, onglet compris : plus aucun clic ne répondait et le navigateur affichait « Page ne…
- `rendusProvoques` — Fait tourner le bloc et compte les rendus
- `postesFns` — 16. Un poste déjà pourvu ne doit plus occuper le haut de la grille Une fois Rell posée, le coach n'a plus rien à chercher dans les 23 supports — ils restaient pourtant…
- `jouerConseil` — 17. Le conseil de pick ne propose rien qu'il ne puisse chiffrer Le panneau restait vide en fin de draft : il exigeait 3 picks relevés minimum, alors que la donnée…
- `rosterCompetFns` — Retrouver NOS joueurs sans rien faire ressaisir au staff Le pool de nos joueurs ne servait à rien tant qu'il dépendait d'un nom compétitif saisi poste par poste : un…
- `planningFns` — 18. Planning de la semaine Ce que le staff attend le lundi matin
- `demarrageFn` — 19. Démarrage guidé (Seasons) Deux invariants, et le second est une consigne explicite d'Enzo : le bandeau doit disparaître une fois les trois étapes faites, mais « +…

Sans commentaire : `crm`, `partie`, `jour`, `etatSeasons`, `extraireFonction`

### Test : canal.test.js

Canal d'équipe (/api/canal) — publier la feuille de route dans le salon Discord du staff

`test/canal.test.js`

- `mock` — Un seul faux `fetch` pour les deux mondes : Upstash (POST sur https://mock, commandes Redis en JSON) et Discord

Sans commentaire : `mockRes`, `jeton`, `req`

### Test : candidate.test.js

`test/candidate.test.js`

- `mockUpstash` — Faux Upstash : supporte les URLs REST (candidate.js legacy) ET le POST commande (via _auth)

Sans commentaire : `mockRes`

### Test : cron-snapshot.test.js

Le CRON de relevé quotidien — budget, mode léger, rotation

`test/cron-snapshot.test.js`

- `monter` — Faux Upstash + faux Riot sur le même global.fetch : on distingue par l'URL
- `vivier` — Un vivier de 30 prospects

Sans commentaire : `mockRes`, `appel`

### Test : docs.test.js

La documentation suit le code, ou ce fichier échoue

`test/docs.test.js`

Fonctions : `lire`, `lister`, `sansDoublon`

### Test : draft-engine.test.js

`test/draft-engine.test.js`

- `draftDemarree` — Raccourci : demarre une draft et enchaine des selections valides

Sans commentaire : `jouerGameComplete`

### Test : draft-historique.test.js

L'historique des drafts — vérifications sur les fonctions pures d'app.html

`test/draft-historique.test.js`

- `jouerGame` — Joue une game complète ; `vides` = index d'actions laissées au temps écoulé

Sans commentaire : `source`, `plat`, `draftTerminee`, `lignesDe`

### Test : draft-meta.test.js

Le moteur de méta de la salle de draft — vérifications sur les fonctions PURES extraites d'app.html

`test/draft-meta.test.js`

- `source` — Extraction par comptage d'accolades : app.html n'est pas un module, on ne peut pas l'importer

Sans commentaire : `ligne`, `jourIl_y_a`, `partie`, `lecture`

### Test : lp-admin.test.js

`test/lp-admin.test.js`

Fonctions : `mockRes`

### Test : org.test.js

`test/org.test.js`

- `mockUpstash` — Faux Upstash en mémoire, piloté via global.fetch (comme _auth.upstash)

Sans commentaire : `mockRes`

### Test : riot.test.js

`test/riot.test.js`

- `mockNet` — Simule Upstash (commande JSON en POST) ET l'API Riot (GET) sur global.fetch
- `mockCible` — Adresse cible : un seul décodage, et la clé ne part que chez Riot Vercel livre req.query DÉJÀ décodé : c'est cette forme-là que ces tests envoient

Sans commentaire : `mockRes`, `auth`

### Test : session.test.js

`test/session.test.js`

Fonctions : `mockRes`

### Test : soloq-riot.test.js

Analyse SoloQ (API Riot) : agrégation pure + ouverture du proxy et du stockage à /admin

`test/soloq-riot.test.js`

- `mockRes` — Serveur

Sans commentaire : `partie`, `lire`, `reseau`, `appel`

### Test : store.test.js

`test/store.test.js`

- `mockUpstash` — Faux Upstash en mémoire, piloté via global.fetch (comme _auth.upstash)

Sans commentaire : `mockRes`, `mockUpstashComplet`

### Test : ws-auth.test.js

`test/ws-auth.test.js`

- `signToken` — Fabrique un token au format exact de api/_auth.js : base64url(JSON).base64url(HMAC)

### Documentation : generer.js

Génère la carte du code à partir de modules.js

`tools/doc/generer.js`

- `phrase` — Première phrase d'un commentaire, débarrassée de ses décorations
- `fonctions` — Fonctions d'une tranche de lignes, avec le commentaire qui les précède ou les suit
- `decouper` — Découpe un fichier selon ses ancres

Sans commentaire : `lire`, `entier`, `construire`, `markdown`, `html`

### Documentation : modules.js

Carte des modules — écrite À LA MAIN, c'est la source de docs/CARTE-DU-CODE.md et de la page de visualisation (node tools/doc/generer.js)

`tools/doc/modules.js`

### Développement : serveur.js

Serveur de développement : le site complet sur son poste, sans aucun secret de production

`tools/dev/serveur.js`

Fonctions : `vivant`

### Base d'équipes : oracles-elixir.js

Ajoute aux fiches joueurs les stats de début de partie (écarts à 15 min, premier sang, multikills)

`tools/equipes/oracles-elixir.js`

- `parseLine` — parseur CSV conscient des guillemets (une ligne = un enregistrement, pas de newline embarqué)

Sans commentaire : `slug`, `num`

### Base d'équipes : soloq-lolpros.js

Rafraîchit le rang SoloQ, le bilan, les classements et les saisons des fiches, depuis lolpros.gg

`tools/equipes/soloq-lolpros.js`

Fonctions : `sleep`, `pretty`, `rk`, `prof`

## Fichiers générés ou tiers

- `api/_equipes-seed.js` — Équipes et joueurs LFL et LEC livrés avec le produit. Généré.
- `assets/theorycraft.js` — Moteur de calcul des builds. Généré depuis tools/theorycraft.
- `assets/vendor/` — Bibliothèques tierces, inchangées.
