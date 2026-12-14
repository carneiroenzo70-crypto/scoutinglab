# VisionScore

Plateforme de suivi d'équipe et de scouting League of Legends pour les structures esport.
En ligne sur [visionscore.gg](https://visionscore.gg).

Un coach y note des joueurs, suit ses rosters, prépare ses matchs (draft en direct, feuille de route)
et gère son recrutement. Chaque structure cliente a ses propres données, partagées entre ses coachs.

## Démarrer en cinq minutes

Il faut [Node.js](https://nodejs.org) 20 ou plus. Rien d'autre : pas de `npm install`, pas de compilation.

```bash
git clone https://github.com/carneiroenzo70-crypto/scoutinglab
cd scoutinglab
node tools/dev/serveur.js
```

Ouvrir http://localhost:8790 et se connecter avec `demo@local.test` / `visionscore`.
La page http://localhost:8790/admin s'ouvre avec le secret `dev-local`.

Ce serveur fait tourner les vraies pages et le vrai code serveur avec une base de données en mémoire :
il n'a besoin d'aucun secret et ne peut pas toucher la production. Les imports de joueurs demandent
une clé Riot (`RIOT_API_KEY`), tout le reste fonctionne sans.

Lancer les tests :

```bash
node --test "test/*.test.js"
```

## Ce qu'il faut savoir avant de toucher au code

1. **Pousser sur `main` met en ligne.** Il n'y a ni étape de validation ni test automatique avant la mise
   en production : lancer les tests soi-même.
2. **`index.html` est généré.** Ne jamais l'éditer. Ses trois fichiers sources sont hors dépôt
   ([où les trouver](docs/EXPLOITATION.md#modifier-la-page-daccueil)).
3. **Ne pas ajouter de fichier dans `api/`.** L'hébergement accepte 12 fonctions et il y en a 12.
   Une treizième fait échouer toute la mise en ligne.
4. **Ce dépôt est public.** Aucun secret, aucun document commercial, aucune donnée de client.

## Documentation

| Document | Pour répondre à |
|---|---|
| [Reprendre le projet](docs/REPRISE.md) | Par où commencer, quels accès demander, quels sont les risques connus |
| [Architecture](docs/ARCHITECTURE.md) | Comment les morceaux s'emboîtent, et pourquoi ces choix |
| [L'application](docs/APP.md) | Comment s'y retrouver dans `app.html`, comment ajouter un écran ou une donnée |
| [API](docs/API.md) | Que fait chaque route serveur, que faut-il lui envoyer |
| [Données](docs/DONNEES.md) | Où est rangée chaque information, sous quelle forme |
| [Notation](docs/NOTATION.md) | Comment se calcule la note VisionScore |
| [Administration](docs/ADMIN.md) | La page `/admin`, la base d'équipes, l'analyse SoloQ |
| [Exploitation](docs/EXPLOITATION.md) | Mettre en ligne, variables d'environnement, pannes |
| [Carte du code](docs/CARTE-DU-CODE.md) | La liste des modules et de toutes les fonctions |
| [Glossaire](docs/GLOSSAIRE.md) | Le vocabulaire du jeu et les noms historiques du code |

Pour **voir le code** rangé par usage, avec une explication de chaque partie :

```bash
node tools/doc/generer.js
```

puis ouvrir `docs/carte-du-code.html`.

[CLAUDE.md](CLAUDE.md) contient les consignes données à l'assistant Claude Code. C'est aussi le journal des
pièges déjà rencontrés : à lire avant de modifier un module qu'il cite.
[docs/superpowers/](docs/superpowers/) garde les études faites avant chaque chantier. Elles expliquent les choix
de l'époque et ne sont pas tenues à jour.

## Organisation du dépôt

```
app.html            l'application (un seul fichier, c'est la source)
admin.html          /admin : comptes clients, équipes, joueurs
index.html          page d'accueil, GÉNÉRÉE
presentation.html   /presentation        moteur.html   /moteur
draft-engine.js     règles de la draft, partagées navigateur + serveur temps réel
soloq-riot.js       calculs de l'analyse SoloQ de /admin
api/                fonctions serveur (Vercel), sans dépendance
ws-server/          serveur temps réel des drafts (Cloudflare), déployé à part
assets/             polices, logos, bibliothèques tierces, moteur de builds généré
test/               tests automatiques
tools/dev/          serveur local
tools/doc/          générateur de la carte du code
tools/equipes/      mise à jour de la base d'équipes
tools/theorycraft/  atelier du moteur de builds
docs/               documentation
```
