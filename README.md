# Ami Invisible

Application web de tirage au sort de cadeaux (Secret Santa) pour les familles et les associations.
Plusieurs groupes peuvent l'utiliser en même temps, sans compte ni mot de passe : tout passe par des liens secrets.

## Ce que fait l'application

- **Création d'un groupe** en 3 étapes : informations (nom, budget et devise, date de l'échange, date limite d'inscription), participants, exclusions.
- **Invitation** par lien, code (ex. `NOEL-7K2`), WhatsApp ou QR code.
- **Inscription** des participants avec leur prénom. Chacun reçoit un lien personnel secret.
- **Liste d'envies** : idées de cadeaux avec lien et prix facultatifs.
- **Tirage** : personne ne se tire soi-même, chacun offre et reçoit un seul cadeau, et les exclusions marchent dans les deux sens.
  - **Manuel** : l'organisateur appuie sur « Lancer le tirage maintenant ».
  - **Automatique** : à la date limite d'inscription. S'il échoue (moins de 3 personnes, ou exclusions impossibles), les inscriptions restent ouvertes et l'organisateur est prévenu sur son tableau de bord.
- **Révélation** : le participant touche le cadeau pour découvrir son ami invisible et sa liste d'envies, puis voit un compte à rebours jusqu'au jour J.
- **Suivi organisateur** : qui a rempli sa liste, qui a vu son résultat, liens personnels à renvoyer, génération d'un nouveau lien en cas de perte, réouverture des inscriptions pour un retardataire (le tirage est alors refait pour tout le monde).
- **Secret garanti** : l'organisateur ne voit jamais qui a tiré qui.

## Les pages

| Adresse | Écran |
|---|---|
| `/` | Accueil, saisie d'un code (avec l'erreur « code invalide ») |
| `/creer` | Création du groupe en 3 étapes |
| `/o/<lien-organisateur>/cree` | Groupe créé : lien d'invitation, WhatsApp, QR code |
| `/o/<lien-organisateur>` | Tableau de bord : avant le tirage, tirage automatique échoué, après le tirage |
| `/o/<lien-organisateur>/liens` | Liens personnels des participants |
| `/rejoindre/<code>` | Inscription, ou « Inscriptions fermées » |
| `/p/<lien-personnel>` | Inscription confirmée, liste d'envies, révélation, jour J |

## Lancer l'application sur ton ordinateur

Il faut [Node.js](https://nodejs.org) version 22 ou plus.

```powershell
npm install
npm run dev
```

Ouvre ensuite http://localhost:3000. En local, les données sont enregistrées dans le dossier `.data/` (une base PostgreSQL intégrée, rien à installer).

Pour lancer les tests de l'algorithme de tirage :

```powershell
npm test
```

## Mettre l'application en ligne (gratuit)

L'application a besoin d'une base de données PostgreSQL en ligne. Recette conseillée : **Neon** (base de données) et **Vercel** (hébergement). Les deux ont une offre gratuite.

1. **Mettre le code sur GitHub** : crée un dépôt et envoie-y ce dossier.
2. **Créer la base de données** : sur https://neon.tech, crée un projet, puis copie la « connection string » (elle commence par `postgresql://`).
3. **Déployer** : sur https://vercel.com, clique sur « Add New → Project » et importe ton dépôt GitHub.
4. Avant de cliquer sur « Deploy », ajoute dans **Environment Variables** :
   - `DATABASE_URL` : la connection string de Neon ;
   - `APP_URL` (facultatif) : l'adresse finale du site, par exemple `https://ami-invisible.vercel.app`. Elle sert à construire les liens partagés.
5. Clique sur **Deploy**. Les tables sont créées automatiquement au premier lancement.

Tu peux ensuite brancher ton propre nom de domaine dans Vercel (Settings → Domains).

> Sans `DATABASE_URL`, l'application utilise la base intégrée locale. Ça marche sur ton ordinateur, mais pas sur Vercel, qui ne conserve pas les fichiers.

## Bon à savoir

- **Le tirage automatique** se déclenche dès que quelqu'un ouvre une page du groupe après la date limite : le tableau de bord, un lien personnel ou le lien d'invitation. Personne ne peut voir de résultat sans ouvrir une page, donc l'effet est le même qu'un tirage pile à l'heure.
- **Les liens sont la seule clé d'accès.** Le lien organisateur permet de tout gérer, et le lien personnel montre l'ami invisible. Il faut donc les envoyer en privé, jamais dans un groupe WhatsApp.
- **Aucune notification n'est envoyée** (ni e-mail ni SMS). L'organisateur relance les participants avec les boutons WhatsApp.

## Organisation du code

- `src/lib/draw.ts` : algorithme de tirage (testé dans `tests/draw.test.ts`)
- `src/lib/db.ts` : connexion à la base (PostgreSQL en ligne ou PGlite en local) et schéma des tables
- `src/lib/groups.ts` : lecture des données et exécution du tirage
- `src/lib/actions.ts` : toutes les actions (créer, rejoindre, ajouter une idée, lancer le tirage…)
- `src/app/` : les pages
- `src/components/` : les éléments d'interface

## Importer un tirage déjà fait

Page `/importer` : colle ou charge un fichier CSV avec une ligne par personne, `qui offre;à qui;numéro WhatsApp` (le numéro est facultatif). L'application vérifie que le tirage est complet : chacun offre et reçoit un seul cadeau, et personne ne se tire soi-même. Chaque participant reçoit un code secret à 4 chiffres.

- `/o/<token>/envoyer` : envoi en série des codes en message privé WhatsApp (un appui par personne, le message est déjà écrit).
- `/rejoindre/<code>` : le lien du groupe, qu'on peut partager à tous. Chacun choisit son prénom et tape son code. Après 5 codes faux, le prénom est bloqué ; l'organisateur le débloque sur la page des liens.
- Les numéros de téléphone ne sont visibles que par l'organisateur.

## Contribuer

Le projet est open source (licence MIT). Tu peux le récupérer, l'améliorer et proposer tes changements par Pull Request : voir [CONTRIBUTING.md](CONTRIBUTING.md).
