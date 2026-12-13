# ADR-0013 — Socle d'exécution : TypeScript natif, pnpm 12, Kysely

- **Statut** : Acceptée
- **Date** : 2026-11-28

## Contexte

ADR-0001 et ADR-0002 fixent TypeScript, Node, SQLite et `better-sqlite3`, en laissant ouverts l'exécution du serveur, le gestionnaire de paquets et la couche d'accès aux données (« ORM léger type Drizzle »). Ces choix ont été faits au bloc 00 (`docs/blocks/00-foundation/mapping.md`, décisions 3, 4, 10, 11, 24, 25) et contraignent tous les blocs suivants.

## Décision

- **Node 26** (LTS), figé par `.nvmrc` et `engines` (`>=26 <27`).
- **Serveur exécuté en TypeScript natif** par Node (« type stripping »), sans étape de build : `node src/main.ts`. Le front reste construit par Vite.
- **TypeScript 6.0.x** (TypeScript 7 attendra son support par typescript-eslint).
- **pnpm 12** figé par `packageManager` (`pnpm@12.23.0`), **installé globalement via npm** (`npm install --global pnpm@12.23.0`), en local comme en CI. Ni Corepack (plus fourni avec Node ≥ 25) ni le basculement automatique de pnpm 10 (qui n'exécute pas le script d'installation de pnpm 12) ne fonctionnent.
- **Kysely 0.29** (constructeur de requêtes typé, migrations en TypeScript) sur **`better-sqlite3` 13** (binaires précompilés, sans script d'installation). Drizzle écarté (1.0 encore en release candidate, changements cassants).

## Raisons

- Aucun build serveur : moins d'outillage, le code exécuté est celui qu'on lit.
- Kysely reste proche du SQL (l'utilisateur connaît PostgreSQL), sans générateur, sans dépendance.
- pnpm 12 est la version courante ; l'installer via npm est la seule voie qui fonctionne partout de la même façon.

## Conséquences

- Contraintes du TypeScript natif, imposées par le compilateur (`erasableSyntaxOnly`, `verbatimModuleSyntax`) : extensions `.ts` obligatoires dans les imports, `import type` pour les types, ni `enum`, ni `namespace` à valeur, ni alias `paths`. Le `.tsx` n'existe que dans `apps/web`.
- Les types des tables Kysely sont écrits à la main à côté des migrations (type `Database` de `apps/server/src/core/db/database.ts`) ; les tests sur base réelle compensent.
- Mise à jour de pnpm : modifier `packageManager`, puis réinstaller pnpm via npm (la CI lit le champ). À surveiller : lecture du lockfile pnpm 12 par le graphe de dépendances de GitHub (repli possible : pnpm 11).
- `node:sqlite` pourra remplacer `better-sqlite3` quand il sera stable (couche d'accès isolée).
