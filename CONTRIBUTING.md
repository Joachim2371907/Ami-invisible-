# Contribuer à Ami Invisible

Merci de vouloir améliorer l'application ! Toute aide est la bienvenue : correction de bug, nouvelle fonction, traduction, texte plus clair.

## Proposer une modification

1. **Fork** le dépôt (bouton « Fork » en haut à droite sur GitHub).
2. Crée une branche : `git checkout -b ma-modification`
3. Installe et lance le projet :
   ```bash
   npm install
   npm run dev
   ```
   L'application tourne sur http://localhost:3000 avec une base locale (PGlite), sans rien configurer.
4. Fais ta modification, puis vérifie que tout passe :
   ```bash
   npm test
   npm run lint
   npx tsc --noEmit
   npm run build
   ```
5. Pousse ta branche et ouvre une **Pull Request** vers `main`. Le mainteneur est prévenu automatiquement et relira ta proposition.

Pour une grosse modification, ouvre d'abord une **Issue** pour en discuter.

## Règles importantes

- **Le secret du tirage est sacré.** Aucune page ne doit montrer à quelqu'un qui l'a tiré, ni le tirage complet, même à l'organisateur.
- **Pas de données personnelles inutiles.** Seuls les prénoms, les idées de cadeaux et, si besoin, les numéros WhatsApp (visibles uniquement par l'organisateur) sont stockés.
- **Ne commite jamais de secret** (`.env.local`, clés, `DATABASE_URL`) ni de vrai tirage.
- L'interface est en français et pensée d'abord pour le téléphone.

## Signaler un problème

Ouvre une Issue en expliquant ce que tu as fait, ce que tu attendais et ce qui s'est passé. Ne colle jamais de vrais liens d'organisateur ou de participant : ils donnent accès au groupe.
