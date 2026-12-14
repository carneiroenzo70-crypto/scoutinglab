# Reprendre le projet

Pour la personne qui prend la suite, et pour les fondateurs qui préparent le passage de relais.

## Première semaine

1. Lancer le site en local ([README](../README.md#démarrer-en-cinq-minutes)) et faire le tour des écrans.
2. Lire [Architecture](ARCHITECTURE.md), puis [L'application](APP.md).
3. Générer la carte du code et parcourir les modules Seasons et Players, les deux plus utilisés.
4. Lire [CLAUDE.md](../CLAUDE.md) : chaque avertissement y correspond à un incident réel.
5. Obtenir les accès ci-dessous et vérifier chacun d'eux **avant** que l'ancien responsable ne parte.
6. Faire une première modification minuscule, sur une branche, et suivre la
   [mise en ligne](EXPLOITATION.md#mettre-en-ligne) de bout en bout.

## Accès à transmettre

Rien de tout cela n'est dans le dépôt. La colonne « Détenteur » est à compléter par les fondateurs,
ailleurs qu'ici : ce dépôt est public.

| Service | À quoi il sert | Sans lui | Détenteur |
|---|---|---|---|
| GitHub `carneiroenzo70-crypto/scoutinglab` | Le code ; pousser met en ligne | Plus aucune modification possible | |
| Vercel | Hébergement, variables d'environnement, tâche quotidienne | Plus de mise en ligne ni de secrets | |
| Upstash | La base de données de tous les clients | Données inaccessibles | |
| Cloudflare (Worker `visionscore-draft`) | Salles de draft partagées | La draft ne fonctionne plus à plusieurs | |
| Portail développeur Riot | La clé d'API | Plus aucun import de joueur | |
| Bureau d'enregistrement de `visionscore.gg` | Le nom de domaine | Le site disparaît à l'expiration | |
| Messagerie `@visionscore.gg` | Contact et demandes de mot de passe oublié | Demandes clients perdues | |
| Calendly et Web3Forms | Prise de rendez-vous et formulaire de démo de l'accueil | Prospects perdus | |
| Adobe Fonts (kit `cin3zub`) | Police chargée par l'application | Police de repli | |
| Google Search Console | Référencement | Pas d'impact sur le site | |
| Stripe | Paiement, pas encore activé | Aucun | |

Après un changement de responsable, renouveler `ADMIN_SECRET`, `CRON_SECRET`, le jeton Upstash et la clé
Riot. Renouveler `SESSION_SECRET` a deux conséquences, décrites dans
[Exploitation](EXPLOITATION.md#changer-session_secret) : le prévoir.

## Ce qui n'est pas dans le dépôt

| Élément | Où | Gravité si perdu |
|---|---|---|
| Sources de la page d'accueil (`_landing_markup.html`, `_design_ref.html`, `_assemble_index.js`) | Archive `VisionScore-sources-vitrine.zip`, chez les fondateurs | L'accueil ne serait plus modifiable que par édition directe du fichier généré |
| `vs-studio` (port 4747) et `vs-replay` (port 3131) | Programmes locaux, introuvables dans le dépôt et son historique | Le pilotage de replay et la vue 3D de l'analyse vidéo ne marchent pas sans eux. Ce chantier est en pause |
| Script qui a créé les statistiques Leaguepedia de la base d'équipes (`comp`) | Perdu | Les chiffres restent, mais ne peuvent pas être rafraîchis sans réécrire ce script |
| Documents commerciaux (`commercial/`) | Chez les fondateurs | Aucun impact technique |

## Risques connus

Aucun n'empêche le site de fonctionner aujourd'hui.

⚠️ Les points touchant à la sécurité, aux sauvegardes et aux contrats ne sont **pas** ici, le dépôt étant
public. Ils sont dans `RISQUES-PRIVES.md`, à demander aux fondateurs **avant de commencer**.

**Le plafond de 12 fonctions est atteint.** Toute nouvelle route doit être fusionnée dans une existante, ou
demande une offre Vercel supérieure.

**La clé Riot est une clé Personnelle** : 100 requêtes toutes les 2 minutes, partagées entre tous les clients
et l'administration. La demande de clé Production est en cours.

**La base d'équipes approche de sa limite.** `/admin` enregistre la base entière en une fois. Le socle pèse
environ 580 Ko, pour un maximum de 1 Mo par enregistrement. Au-delà, l'enregistrement est refusé. Il
faudra la découper avant d'ajouter beaucoup de ligues.

## Dette technique

- `app.html` fait près de 27 000 lignes en un seul fichier. Le découper demanderait une étape de compilation,
  que le projet n'a pas. Les modules sont bien séparés par préfixe de fonction, ce qui rend ce découpage
  possible plus tard.
- Deux barèmes de notation coexistent ([détail](NOTATION.md#deux-barèmes-encore-différents)) : un même joueur
  peut avoir deux notes selon l'écran.
- Trois couches de style se superposent dans `app.html` (historique, maquette, finitions).
- `PUT /api/store` accepte encore une écriture sans numéro de version, pour d'anciens onglets. À retirer.
- Environ deux fonctions sur trois n'ont pas de commentaire. Les noms et les préfixes aident ; commenter au
  fil des modifications, la [carte du code](CARTE-DU-CODE.md) s'enrichit toute seule.

## Chantiers ouverts ou en pause

| Chantier | État |
|---|---|
| Analyse vidéo et scrims | En pause. Ne pas relancer sans demande explicite des fondateurs |
| Paiement Stripe | Code en place, non activé ([guide](STRIPE_SETUP.md)) |
| Barème unique fiche joueur / Top 30 | À faire |
| Clé Riot Production | Demande en cours auprès de Riot |
