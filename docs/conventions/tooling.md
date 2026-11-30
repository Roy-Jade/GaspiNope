# Outillage, dépendances et CI

## Environnement

- **Node 26** (LTS) : figé dans `.nvmrc` (`26`) et `engines` du `package.json` racine (`>=26 <27`). Le serveur est exécuté en TypeScript natif, sans build (ADR-0013).
- **pnpm 12** : version figée par le champ `packageManager` (`pnpm@12.23.0`), **installée globalement via npm** : `npm install --global pnpm@12.23.0`. Ni Corepack (plus fourni avec Node ≥ 25) ni le basculement automatique d'un pnpm plus ancien ne fonctionnent. Workspaces : `apps/*`, `packages/*`.
- **Éditeur** : `.editorconfig` ; VS Code : `.vscode/extensions.json` (ESLint, Prettier, Vitest, Playwright, EditorConfig) et `.vscode/settings.json` (formatage Prettier à l'enregistrement, TypeScript du dépôt).
- **Variables d'environnement** : un seul `.env` à la racine (ignoré par git), modèle commenté dans `.env.example`. Liste : [architecture/server.md](../architecture/server.md#configuration).

## Commandes (racine)

| Commande                 | Rôle                                                                                       |
| ------------------------ | ------------------------------------------------------------------------------------------ |
| `pnpm install`           | Installe les dépendances                                                                   |
| `pnpm e2e:install`       | Installe Chromium, WebKit et Firefox pour Playwright                                       |
| `pnpm dev`               | Serveur (`node --watch`, logs via `pino-pretty`) et Vite en parallèle ; Vite relaie `/api` |
| `pnpm build`             | Build du front (`apps/web/dist`)                                                           |
| `pnpm test`              | Vitest (tous les projets)                                                                  |
| `pnpm test:e2e`          | Playwright, 3 moteurs (`--project=webkit` pour un seul)                                    |
| `pnpm lint`              | ESLint, 0 avertissement toléré                                                             |
| `pnpm format` / `:check` | Prettier (écriture / vérification)                                                         |
| `pnpm typecheck`         | `tsc` de chaque paquet                                                                     |
| `pnpm check:tests <ref>` | Contrôle d'intégrité des fichiers protégés (voir [testing.md](testing.md))                 |

## Dépendances

- Le fichier de verrouillage (`pnpm-lock.yaml`) est commité.
- **Tout ajout de dépendance est une décision** listée dans la cartographie du bloc, avec sa justification (besoin, maintenance du projet, taille, alternatives).
- Préférer la plateforme (API natives Node / navigateur) à une dépendance quand l'écart est faible.
- **Catalogue pnpm** (`pnpm-workspace.yaml`) pour les versions partagées par plusieurs paquets (`typescript`, `zod`, `vitest`, `@types/node`) : `"catalog:"` dans les `package.json`.
- **Durcissement** (`pnpm-workspace.yaml`) : `minimumReleaseAge: 4320` (aucune version publiée depuis moins de 3 jours) ; aucun script d'installation autorisé (`allowBuilds: {}`, `strictDepBuilds: true`).
- **Dérogation en cours** : `eslint-plugin-jsx-a11y` 6.10.2 ne déclare pas ESLint 10 (`peerDependencyRules`) ; à retirer dès qu'une version officielle le prend en charge.
- **TypeScript** reste en 6.0.x tant que typescript-eslint ne prend pas en charge la 7.
- Mises à jour par **Dependabot** ; `pnpm audit` en CI (voir [architecture/ci.md](../architecture/ci.md)).

## Lint et formatage

- **Prettier** : réglages par défaut, sans plugin ; formate aussi le Markdown et le YAML. `pnpm-lock.yaml` exclu (`.prettierignore`).
- **ESLint** (flat config, `eslint.config.ts`, chargée via `jiti`) : `@eslint/js`, `typescript-eslint` `strictTypeChecked` + `stylisticTypeChecked` (analyse typée), `eslint-plugin-react-hooks` et `eslint-plugin-jsx-a11y` `strict` (+ `control-has-associated-label`) sur les `.tsx`, `eslint-config-prettier` en dernier.
- **Verrous** (ADR-0011) : `noInlineConfig` (un commentaire `eslint-disable` est ignoré et signalé), directives inutilisées en erreur, `@ts-ignore` / `@ts-expect-error` / `@ts-nocheck` interdits, `any` explicite interdit, `export default` interdit sauf fichiers `*.config.ts` et `types/**/*.d.ts`.
- Aucun avertissement toléré (`--max-warnings 0`). Pas de hook git avant commit : formatage à l'enregistrement et CI.

## CI — GitHub Actions

Détail des workflows, de Dependabot et de la protection de `main` : [architecture/ci.md](../architecture/ci.md).

- **Sur chaque pull request vers `main`** (et chaque push sur `main`) : formatage, lint, types, Vitest, e2e Playwright (Chromium, WebKit, Firefox), `pnpm audit` ; titre de PR vérifié.
- **Sur chaque tag `vX.Y.Z`** : construction et publication de l'image Docker multi-architecture — **pas encore en place** (bloc « Livraison »).
- La CI doit être verte avant toute fusion.
- Toute création ou modification de workflow CI est expliquée en détail à l'utilisateur (axe de progression prioritaire).
