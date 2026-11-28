# Outillage, dépendances et CI

## Environnement

- **Node** : version LTS figée dans `.nvmrc` et le champ `engines` du `package.json` racine.
- **pnpm** : version figée par le champ `packageManager` (activée via Corepack). Workspaces : `apps/*`, `packages/*`.
- **Éditeur** : `.editorconfig` + extensions VS Code recommandées (`.vscode/extensions.json`).

## Dépendances

- Le fichier de verrouillage (`pnpm-lock.yaml`) est commité.
- **Tout ajout de dépendance est une décision** listée dans la cartographie du bloc, avec sa justification (besoin, maintenance du projet, taille, alternatives).
- Préférer la plateforme (API natives Node / navigateur) à une dépendance quand l'écart est faible.
- Mises à jour surveillées par **Dependabot** ; `pnpm audit` exécuté en CI.

## Lint et formatage

- **Prettier** : formatage (apparence du code). Pas de débat de style, appliqué à l'enregistrement.
- **ESLint** : détection de code problématique. Configuration : `typescript-eslint` (avec règles typées), `eslint-plugin-react-hooks`, `eslint-plugin-jsx-a11y`, `eslint-config-prettier` (désactive les règles de style qui feraient doublon avec Prettier).
- Aucun avertissement toléré en CI.

## CI — GitHub Actions

- **Sur chaque pull request** : vérification du formatage, lint, vérification des types, tests unitaires et d'intégration, e2e Playwright (Chromium, WebKit, Firefox), `pnpm audit`.
- **Sur chaque tag `vX.Y.Z`** : construction et publication de l'image Docker multi-architecture (arm64 + amd64).
- La CI doit être verte avant toute fusion.
- Toute création ou modification de workflow CI est expliquée en détail à l'utilisateur (axe de progression prioritaire).
