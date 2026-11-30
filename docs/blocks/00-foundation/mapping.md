# Bloc 00 — Socle technique

> Cartographie rédigée le 2026-11-28. Versions vérifiées ce jour sur le registre npm et les sites officiels (voir [Sources](#sources)).
>
> **Validée par l'utilisateur le 2026-11-28 : les 47 décisions sont acceptées telles que recommandées.** Le déroulé adapté de la décision 1 est une **exception propre au bloc 00** : les blocs suivants suivent le cycle standard de [workflow.md](../../conventions/workflow.md).
>
> **Décisions complémentaires validées pendant l'échafaudage (2026-11-28)** :
>
> - pnpm figé en **12.23.0** (12.24.0 trop récente au regard de la décision 5). pnpm 10 ne sait pas basculer vers pnpm 12 (scripts d'installation non exécutés) : pnpm 12 installé globalement via npm. La CI devra installer pnpm de façon compatible.
> - **G** — ajout de `@eslint/js` (règles de base d'ESLint).
> - **I** — `eslint-plugin-jsx-a11y` au niveau `strict`.
> - **J** — Prettier formate aussi le Markdown ; un passage unique de mise en forme mécanique de `docs/` et `.claude/` est autorisé à cette étape.
> - **L** — `apps/web` : deux `tsconfig` distincts (code navigateur / configuration et e2e côté Node), sans project references.
> - **K** — `jiti` ajouté en dépendance de développement pour charger `eslint.config.ts` (voie officielle d'ESLint, préférée à l'option instable `unstable_native_nodejs_ts_config`).
> - `jsx-a11y/control-has-associated-label` activée explicitement (désactivée par le preset `strict`).
> - `apps/web/tsconfig.json` (côté Node) inclut la lib DOM : requis par les types Playwright / axe-core et par les callbacks `page.evaluate`. Le code applicatif garde sa configuration navigateur seule.
>
> **Décisions validées après l'étape 4 (2026-11-29)** :
>
> - Chemins sortant du dossier du front : **404** `NOT_FOUND` (une 403 révélerait l'existence d'une ressource).
> - Erreurs client de Fastify (413, 415…) : statut réel conservé, code `VALIDATION_ERROR`.
> - Migrations non atomiques avec leur enregistrement par Kysely : limite acceptée et documentée.
> - Favicon SVG en ligne, préfixes CSS écrits à la main en attendant Autoprefixer, type `Database` provisoire : acceptés.
> - `@fastify/static` en `^11.0.0` ; `.gitignore` ajouté aux fichiers « sensibles » du script d'intégrité.
>
> **Décisions validées après la relecture passe 1 (2026-11-29)** — voir `review.md` et `a11y-audit.md` :
>
> - Toutes les recommandations acceptées : correction de R-1.1 à R-1.5, R-1.7 à R-1.10, R-1.12, R-1.13 et A-1.1. R-1.6 sans objet (`jiti` décidé, voir K).
> - Script d'intégrité : noms commençant par un point traités comme les autres ; échec si un fichier protégé est marqué `skip-worktree` ou `assume-unchanged` ; fichiers non suivis évalués avec les seuls `.gitignore` du dépôt (pas `.git/info/exclude` ni l'exclusion globale).
> - Toute erreur portant un statut 4xx est une erreur client : statut conservé, code `VALIDATION_ERROR`, log de niveau avertissement. URL mal encodée : 400 `VALIDATION_ERROR`.
> - Le serveur crée le dossier parent de `DATABASE_PATH` s'il n'existe pas.
> - Délai maximal sur l'appel de santé côté web, puis « Serveur indisponible ».
> - **Migrations uniquement vers l'avant** : pas de fonction `down`.
> - A-1.1 : le titre « GaspiNope » peut se couper entre « Gaspi » et « Nope » (`<wbr>`), avec en filet de sécurité global une coupure automatique des mots trop longs.
> - Déroulé : nouveaux cas de test (`test-writer`, validation utilisateur), nouveaux tests et **nouvelle référence d'intégrité**, puis passe de correction n° 1 (`developer`), qui inclut la CI et Dependabot (décisions 40 à 44).
>
> **Décisions validées après la passe de correction n° 1 (2026-11-30)** :
>
> - Toute modification d'un `.gitignore` (racine ou imbriqué ; modifié, ajouté, supprimé) fait **échouer** le contrôle d'intégrité (TC-00.75).
> - Le message des erreurs client reste dans les logs (niveau avertissement, sans pile) ; la 400 pour un JSON mal formé sur une route inexistante est acceptée.
>
> **Décisions validées après la relecture passe 2 (2026-11-30)** — voir `review.md` et `a11y-audit.md` :
>
> - **Modèle de menace** : le contrôle d'intégrité vise la dérive d'un agent, pas un attaquant expert de git. La CI, qui exécute les tests commités sur un clone neuf, constitue la seconde ligne de défense. On arrête d'empiler les protections ; ce choix sera consigné dans un ADR à la clôture.
> - R-2.1 : le script désactive les remplacements d'objets git (`GIT_NO_REPLACE_OBJECTS=1`) **et** compare le contenu des fichiers protégés de l'arbre de travail sans appliquer de filtre git (`git hash-object --no-filters`), ce qui ferme aussi le contournement par filtre « clean » (précision utilisateur du 2026-11-30).
> - R-2.2 : `**/.gitignore` ajouté à `.protected-files` (source unique, plus de motif en dur dans le script) ; un `.gitignore` situé dans un dossier ignoré par le dépôt (ex. `node_modules/`) n'est pas signalé ; un nouveau `.gitignore` qui s'ignore lui-même l'est. Avec tests.
> - R-2.3 : test du refus d'une migration exportant `down`.
> - R-2.4 : la limite de 72 caractères du titre de PR devient une recommandation non vérifiée (titres Dependabot plus longs) ; `git.md` mis à jour ; les titres courts valides (`fix: a`) sont acceptés.
> - R-2.5 : commentaire de `concurrency` corrigé. R-2.6 : à la clôture (`documentarian`). A-2.1 : premier bloc d'interface.
> - Passe de correction n° 3 : **dernière passe** ; tout point restant ensuite est soumis à l'utilisateur.

## Objectif

Poser le socle sur lequel tous les blocs suivants dérouleront le cycle TDD par agents : monorepo pnpm, TypeScript strict, lint et formatage, Vitest et Playwright (3 moteurs + axe), CI GitHub Actions, Dependabot, script de contrôle d'intégrité des tests. Un **squelette traversant** (« walking skeleton ») minimal prouve que toute la chaîne fonctionne : page React → route de santé Fastify → SQLite, avec un schéma Zod partagé.

## Périmètre

**Inclus**

- Monorepo `apps/server`, `apps/web`, `packages/shared` ; fichiers d'environnement : `.nvmrc`, `engines`, `packageManager`, `pnpm-workspace.yaml`, `.editorconfig`, `.gitattributes`, `.gitignore`, `.env.example`, `.vscode/extensions.json` (+ `settings.json`, décision 9).
- TypeScript (config de base partagée), ESLint (flat config), Prettier.
- Vitest (projets), Playwright Chromium / WebKit / Firefox avec `@axe-core/playwright`.
- Serveur : config validée par Zod, connexion SQLite (réglages de `data.md`), mécanisme de migrations, socle d'erreurs Problem Details, route `GET /api/v1/health`, logs pino, arrêt propre, service des fichiers statiques du front.
- Web : une page React minimale et accessible affichant l'état du serveur.
- Shared : schéma Zod de la réponse de santé + codes d'erreur de base.
- Script de contrôle d'intégrité des fichiers protégés.
- CI : workflow de pull request, vérification du titre de PR, `pnpm audit`, Dependabot.
- Procédure (manuelle) de protection de la branche `main`.

**Exclu (et où ce sera traité)**

| Sujet                                                                                     | Bloc prévu                                                                                   |
| ----------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Dockerfile multi-arch, workflow de publication sur tag, `CHANGELOG.md`, outil de release  | Bloc « Livraison » (avant la première installation réelle sur la Freebox) — décisions 46, 47 |
| PWA installable (manifest, icônes, service worker, `vite-plugin-pwa`)                     | Premier bloc d'interface ou bloc « PWA installable » — décision 34                           |
| Routeur, CSS Modules et variables CSS, tests de composants (Testing Library + DOM simulé) | Premier bloc d'interface — décision 20                                                       |
| Tables métier, UUIDv7, en-têtes de sécurité (helmet), cookies, CSRF                       | Blocs fonctionnels / bloc authentification                                                   |
| Commande de sauvegarde à chaud (`VACUUM INTO`)                                            | Bloc « Livraison » ou bloc dédié                                                             |
| Variable `TZ` et calcul d'« aujourd'hui »                                                 | Premier bloc manipulant des dates de péremption                                              |
| Hook Claude Code bloquant l'écriture des fichiers protégés                                | Seulement si le contrôle a posteriori s'avère insuffisant (workflow.md)                      |
| Découpage de la feuille de route V1                                                       | À faire après la clôture du bloc 00                                                          |

## Impacts

**Arborescence créée**

```
package.json  pnpm-workspace.yaml  pnpm-lock.yaml  tsconfig.base.json
eslint.config.ts  prettier.config.ts  vitest.config.ts  .protected-files
.nvmrc .editorconfig .gitattributes .gitignore .env.example
.vscode/  .github/workflows/ci.yml  .github/dependabot.yml
scripts/check-test-integrity.ts (+ tests)
apps/server/src/{main.ts, app.ts, core/{config, db, errors}/, modules/health/}
apps/web/{index.html, vite.config.ts, src/{main.tsx, App.tsx, core/{api, i18n}/}, e2e/, playwright.config.ts}
packages/shared/src/{index.ts, health.ts, problem.ts}
```

**Modèle de données** — aucune table métier. Le dossier des migrations réelles est créé vide ; le mécanisme est testé avec des migrations de test (fixtures). Table technique de suivi des migrations créée par l'outil (`kysely_migration` si décision 24 validée).

**API**

| Méthode | Chemin                  | Sortie                                                  | Erreurs                                                                    |
| ------- | ----------------------- | ------------------------------------------------------- | -------------------------------------------------------------------------- |
| `GET`   | `/api/v1/health`        | `200 { "status": "ok" }` (après `SELECT 1` sur la base) | `503` Problem Details `DATABASE_UNAVAILABLE`                               |
| tout    | chemin `/api/*` inconnu | —                                                       | `404` `NOT_FOUND`                                                          |
| tout    | entrée invalide (futur) | —                                                       | `400` `VALIDATION_ERROR`                                                   |
| tout    | erreur imprévue         | —                                                       | `500` `INTERNAL_ERROR` (message générique, détail seulement dans les logs) |

Réponses d'erreur en `application/problem+json` (RFC 9457, `api.md`). Hors `/api/*`, le serveur sert le build du front.

**Interface** — une page `lang="fr"` : titre « GaspiNope », zone d'état (`role="status"`) « Serveur disponible » / « Serveur indisponible », respect du mode sombre (`color-scheme`) et des tailles de texte système. Textes dans `apps/web/src/core/i18n/fr.ts`.

**Configuration (variables d'environnement serveur)**

| Variable        | Défaut              | Rôle                                     |
| --------------- | ------------------- | ---------------------------------------- |
| `HOST`          | `0.0.0.0`           | Interface d'écoute                       |
| `PORT`          | `3000`              | Port HTTP                                |
| `LOG_LEVEL`     | `info`              | Niveau pino (`fatal`…`trace`, `silent`)  |
| `DATABASE_PATH` | aucun (obligatoire) | Chemin du fichier SQLite                 |
| `WEB_DIST_PATH` | `../web/dist`       | Dossier du build front servi par Fastify |

Aucune variable `VITE_*` : le front appelle `/api` en relatif (même origine).

**Configuration GitHub (manuelle, par l'utilisateur, après fusion du bloc 00)** — décision 45.

## Nouvelles dépendances

Versions = dernière stable au 2026-11-28. « Maint. » = date de la dernière version.

**Exécution (embarquées dans l'image)**

| Paquet               | Version | Besoin                                     | Alternatives                                        | Maint.           | Taille / deps                                               | Licence |
| -------------------- | ------- | ------------------------------------------ | --------------------------------------------------- | ---------------- | ----------------------------------------------------------- | ------- |
| `fastify`            | 5.12    | Serveur HTTP (ADR-0001)                    | Hono, Express                                       | active           | 3 Mo, 15 deps                                               | MIT     |
| `@fastify/static`    | 11.0    | Servir le build du front (décision 26)     | Vite preview en e2e ; reverse proxy                 | officiel Fastify | 0,5 Mo, 7 deps                                              | MIT     |
| `zod`                | 4.6     | Validation partagée (ADR-0001)             | —                                                   | active           | 6 Mo, 0 dep                                                 | MIT     |
| `kysely`             | 0.29    | Requêtes typées + migrations (décision 24) | Drizzle, SQL brut                                   | active           | 1,8 Mo, 0 dep                                               | MIT     |
| `better-sqlite3`     | 13.2    | Pilote SQLite (ADR-0002, décision 25)      | `node:sqlite` (natif, encore « release candidate ») | 14/11/2026       | 28 Mo (binaires précompilés de 8 plateformes inclus), 1 dep | MIT     |
| `react`, `react-dom` | 19.3    | Front (ADR-0001)                           | —                                                   | active           | 8 Mo                                                        | MIT     |

**Développement uniquement**

| Paquet                                                                          | Version                        | Besoin                                                | Licence                                                                        |
| ------------------------------------------------------------------------------- | ------------------------------ | ----------------------------------------------------- | ------------------------------------------------------------------------------ |
| `typescript`                                                                    | **6.0.x** (pas 7, décision 10) | Typage                                                | Apache-2.0                                                                     |
| `@types/node`, `@types/react`, `@types/react-dom`, `@types/better-sqlite3`      | —                              | Types                                                 | MIT                                                                            |
| `vite`, `@vitejs/plugin-react`                                                  | 8.4 / 6.3                      | Build et dev du front                                 | MIT                                                                            |
| `vitest`                                                                        | 5.1                            | Tests unitaires et d'intégration                      | MIT                                                                            |
| `@playwright/test`                                                              | 1.65                           | E2E sur 3 moteurs                                     | Apache-2.0                                                                     |
| `@axe-core/playwright`                                                          | 4.14                           | Accessibilité automatisée                             | **MPL-2.0** (copyleft faible, par fichier : sans impact pour un usage en test) |
| `eslint`, `typescript-eslint`                                                   | 10.16 / 8.74                   | Lint (règles typées)                                  | MIT                                                                            |
| `eslint-plugin-react-hooks`, `eslint-plugin-jsx-a11y`, `eslint-config-prettier` | 7.1 / 6.10 / 10.1              | Lint React et accessibilité                           | MIT                                                                            |
| `prettier`                                                                      | 3.10                           | Formatage                                             | MIT                                                                            |
| `pino-pretty`                                                                   | 13.2                           | Logs lisibles en dev, en sortie de pipe (décision 32) | MIT                                                                            |

**Écartées volontairement (« sans dépendance »)** : `dotenv` (Node charge `.env` nativement, décision 31), `tsx` / build `tsc` du serveur (exécution TypeScript native de Node, décision 11), `fastify-type-provider-zod` (décision 27), `globals` (inutile avec typescript-eslint), librairie de glob pour le script d'intégrité (`path.matchesGlob` natif, stable depuis Node 24.8), husky / lefthook / commitlint (décisions 18, 43).

## Décisions à prendre

### Méthode propre au bloc 00

1. **Déroulé TDD adapté** — Les tests ne peuvent pas « échouer pour la bonne raison » tant que Vitest et Playwright ne sont pas installés, et le script d'intégrité n'existe pas encore. Options : (a) cycle standard ; (b) **étape 1 bis « échafaudage »** par `developer` : monorepo, dépendances, TypeScript, ESLint, Prettier, fichiers d'environnement (tout ce qui n'est pas testable en TDD, vérifié en lançant les commandes) — puis `test-writer` écrit les configs de test + tests rouges, puis `developer` code le squelette et le script ; pour ce bloc, le contrôle des fichiers protégés est fait à la main (`git diff` par la session principale). **Recommandation : (b)**, seule voie cohérente sans affaiblir les garde-fous.

2. **Squelette traversant dans le bloc 00** — (a) outillage seul ; (b) **outillage + squelette minimal** (santé, config, BDD, migrations, Problem Details, page). **Recommandation : (b)** : prouve que TS natif, workspace, SQLite natif, 3 navigateurs et CI fonctionnent ensemble avant tout bloc métier, et donne au CI quelque chose de réel à tester.

### Environnement et monorepo

3. **Version de Node** — Node 26 est **Active LTS depuis le 28/10/2026** (fin de vie avril 2029) ; Node 24 est passé en **Maintenance le 20/10/2026** (fin avril 2028). **Recommandation : Node 26**, `.nvmrc` = `26`, `engines.node` = `>=26 <27`. Action : installer Node 26 localement (actuel : 24.13).

4. **Version de pnpm et activation** — pnpm 12 est la version courante (réécriture du cœur en Rust, sept. 2026, même format de lockfile que 11) ; 10.x et 11.x existent encore. Corepack **n'est plus fourni avec Node ≥ 25** ; pnpm sait lui-même basculer sur la version du champ `packageManager`. **Recommandation : pnpm 12 (dernière 12.x) dans `packageManager`, sans dépendre de Corepack.** Point à vérifier à la première passe de Dependabot (voir Risques).

5. **Durcissement pnpm** — `minimumReleaseAge` (n'installe pas une version publiée depuis moins de N minutes : protège des paquets compromis retirés rapidement) et refus des scripts d'installation non approuvés (comportement par défaut depuis pnpm 10). **Recommandation : `minimumReleaseAge` = 3 jours** (4320 min), liste blanche de scripts vide (aucune dépendance retenue n'en a besoin, `better-sqlite3` 13 n'a pas de script d'installation).

6. **Catalogues pnpm** — Déclarer une fois dans `pnpm-workspace.yaml` les versions utilisées par plusieurs paquets (`typescript`, `zod`, `@types/node`…). **Recommandation : oui** (une seule version à monter ; supporté par Dependabot).

7. **Paquet `shared` consommé en source** — (a) **exporter directement `src/index.ts`** (Vite et Node le lisent tels quels) ; (b) le compiler. **Recommandation : (a)** : zéro étape de build, modifications visibles immédiatement.

8. **Emplacement du `.env`** — **Recommandation : un seul `.env` à la racine** (ignoré par git), `.env.example` commenté à côté.

9. **Paramètres VS Code commités** — `.vscode/extensions.json` (ESLint, Prettier, Vitest, Playwright, EditorConfig) est prévu par `tooling.md` ; faut-il aussi commiter `settings.json` (formatage à l'enregistrement par Prettier, ESLint en flat config) ? **Recommandation : oui**, minimal.

### TypeScript

10. **Version de TypeScript** — TypeScript 7 (compilateur réécrit en Go, ~10× plus rapide) est sorti, mais typescript-eslint ne supporte que `>=4.8.4 <6.1.0`. **Recommandation : TypeScript 6.0.x**, passage à 7 quand typescript-eslint le supportera.

11. **Exécution du serveur** — Node 26 exécute le TypeScript nativement (« type stripping », **stable** depuis 24.12 / 25.2). (a) **natif** : `node --watch src/main.ts` en dev, `node src/main.ts` en prod, aucun build ; (b) `tsx` ; (c) compilation `tsc`. **Recommandation : (a)**. Contraintes acceptées : extensions `.ts` obligatoires dans les imports, pas d'`enum` ni de `namespace` à valeur ni d'alias `paths` (option `erasableSyntaxOnly` pour que le compilateur l'impose), `import type` obligatoire pour les types. Le `.tsx` n'est pas supporté nativement : sans impact, il n'existe que dans `apps/web` (Vite).

12. **Options TypeScript de base** — Imposées par `code.md` : `strict`, `noUncheckedIndexedAccess`. Ajouts proposés : `verbatimModuleSyntax`, `erasableSyntaxOnly`, `allowImportingTsExtensions` + `noEmit`, `noImplicitOverride`, `noFallthroughCasesInSwitch`, `isolatedModules`. `exactOptionalPropertyTypes` (distingue « absent » de « `undefined` ») : plus strict mais source de friction avec React et certaines librairies. **Recommandation : ajouts proposés oui, `exactOptionalPropertyTypes` non.**

13. **Project references TypeScript** — Utiles surtout quand on compile. Avec `noEmit` partout, chaque paquet est vérifié par `tsc --noEmit` (`pnpm -r typecheck`). **Recommandation : pas de project references**, un `tsconfig.base.json` étendu par chaque paquet.

### Lint et formatage

14. **ESLint 10 et `jsx-a11y`** — ESLint 9 est en fin de vie depuis le 06/08/2026. `eslint-plugin-jsx-a11y` 6.10.2 (dernière version, oct. 2024) déclare seulement ESLint ≤ 9 ; une PR ajoutant ESLint 10 est ouverte. Options : (a) **ESLint 10 + jsx-a11y avec dérogation de dépendance pair** (`peerDependencyRules.allowedVersions` de pnpm) ; (b) ESLint 10 + fork `eslint-plugin-jsx-a11y-x` (0.2.0, jeune) ; (c) ESLint 9 (fin de vie). **Recommandation : (a)**, avec un cas de test vérifiant qu'une règle a11y se déclenche bien (ex. `<img>` sans `alt`) ; retirer la dérogation dès qu'une version officielle sort.

15. **Niveau de règles typescript-eslint** — `recommendedTypeChecked` < `strictTypeChecked` (+ `stylisticTypeChecked`). **Recommandation : `strictTypeChecked` + `stylisticTypeChecked`**, analyse typée via `projectService`. Pas d'autre plugin pour l'instant (`eslint-plugin-playwright`, `@vitest/eslint-plugin` : à reconsidérer si des erreurs typiques apparaissent).

16. **Verrous déterministes dans la config ESLint** (garde-fous ADR-0011) — `linterOptions.noInlineConfig: true` (tout commentaire `eslint-disable` est **ignoré** et signalé : impossible de désactiver une règle depuis le code), `reportUnusedDisableDirectives: "error"`, `@typescript-eslint/ban-ts-comment` (interdit `@ts-ignore` / `@ts-expect-error`), `no-explicit-any`, interdiction de `export default` (`code.md`) sauf fichiers de configuration qui l'exigent (`vite.config.ts`, `playwright.config.ts`…). **Recommandation : oui pour tous.**

17. **Prettier** — **Recommandation : réglages par défaut**, aucun plugin. Exécuté en CI (`prettier --check`) et à l'enregistrement dans VS Code.

18. **Hooks git avant commit** (lefthook / husky + lint-staged) — **Recommandation : non pour l'instant** : formatage à l'enregistrement + CI suffisent, et c'est l'utilisateur qui commite. À reconsidérer si des PR échouent souvent sur le formatage.

### Tests

19. **Configuration Vitest** — `vitest.workspace.*` est supprimé depuis Vitest 4 : on déclare `test.projects` dans un `vitest.config.ts` racine, plus un `vitest.config.ts` par paquet. **Recommandation : oui** ; la documentation (`testing.md`) pourra retirer la mention `vitest.workspace` à la clôture (le motif reste inoffensif).

20. **Tests de composants React** (Testing Library + jsdom ou happy-dom) — non nécessaires pour une page affichée en e2e. **Recommandation : reporter au premier bloc d'interface.**

21. **Cible des tests e2e** — (a) **le serveur Fastify servant le build du front** (même origine, comme en production) lancé par le `webServer` de Playwright avec une base temporaire ; (b) le serveur de dev Vite + Fastify. **Recommandation : (a)** : teste ce qui sera livré, sans CORS ni proxy (nécessite la décision 26).

22. **Navigateurs en CI** — Repo **public** : minutes GitHub Actions gratuites, macOS compris. (a) **Chromium, WebKit, Firefox sous Linux** ; (b) + WebKit sous macOS. **Recommandation : (a)** dès maintenant, (b) seulement si un écart Linux/macOS apparaît. Dans les deux cas, WebKit Playwright ≠ Safari iOS : checklist manuelle iPhone inchangée.

23. **Règles axe** — **Recommandation : balises `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`, zéro violation tolérée**, vérifiées sur chaque page testée en e2e, dans les 3 navigateurs.

### Serveur (squelette)

24. **Accès à la base** — (a) **Kysely 0.29** : constructeur de requêtes typé proche du SQL, 0 dépendance, migrations en TypeScript appliquées par l'application, `CamelCasePlugin` pour exposer `expires_on` en `expiresOn` ; inconvénient : les types des tables sont écrits à la main en parallèle des migrations (compensé par les tests sur base réelle). (b) Drizzle : schéma en TypeScript, migrations SQL générées par `drizzle-kit` — mais la version stable est 0.45 alors que la **1.0 est en release candidate (rc.6) avec des changements cassants** sur le format du dossier de migrations et l'API de casse : partir sur 0.45 impose une migration prochaine, partir sur la RC expose à l'instabilité. (c) SQL brut + migrations maison. **Recommandation : (a) Kysely** : stable, transparent pour quelqu'un qui connaît PostgreSQL, portable (ADR-0002), sans outil de génération.

25. **Pilote SQLite** — (a) **`better-sqlite3` 13** (ADR-0002) : depuis la v13, le paquet utilise Node-API et **embarque ses binaires précompilés** (darwin-arm64, linux-arm64/x64, glibc et musl) : indépendant de la version de Node, pas de compilation ni de script d'installation. (b) `node:sqlite` natif : supprime une dépendance, mais encore « release candidate » (stabilité 1.2) dans Node 26. **Recommandation : (a)** ; `node:sqlite` à reconsidérer quand il sera stable (couche d'accès isolée).

26. **Fichiers statiques servis par Fastify dès le bloc 00** (`@fastify/static`) — **Recommandation : oui** : indispensable au conteneur unique (ADR-0004) et à la décision 21.

27. **Validation Fastify ↔ Zod** — (a) `fastify-type-provider-zod` 7 : pratique, mais déclare `@fastify/swagger` et `openapi-types` comme dépendances pair obligatoires ; (b) **petit adaptateur maison** (~40 lignes testées : `setValidatorCompiler` / `setSerializerCompiler` avec Zod 4 + un « type provider » de quelques lignes). **Recommandation : (b)** ; bonus pédagogique (on voit comment Fastify valide).

28. **Migrations** — Fichiers `apps/server/src/core/db/migrations/NNNN-short-name.ts`, ordonnés, appliqués **au démarrage** avant l'écoute du port ; le serveur refuse de démarrer si une migration échoue. Dossier réel vide au bloc 00 ; tests avec des migrations de fixtures. **Recommandation : oui.**

29. **Route de santé** — `GET /api/v1/health` sous le préfixe API, vérifie la base par `SELECT 1`, réponse décrite par un schéma Zod de `shared` et validée côté front. Servira aussi au `HEALTHCHECK` Docker. **Recommandation : oui** (pas de version, uptime ni détail interne dans la réponse : rien d'utile à un attaquant).

30. **Socle d'erreurs Problem Details dès le bloc 00** — gestionnaires 404 / 400 / 500 / 503, `content-type: application/problem+json`, codes dans `shared`. **Recommandation : oui** : chaque bloc suivant s'appuiera dessus.

31. **Variables d'environnement** — Liste et défauts du tableau « Configuration » ; validation Zod au démarrage, message clair et arrêt si invalide ; fonction pure `loadConfig(env)` testable ; chargement du `.env` par l'option native `node --env-file-if-exists` (pas de `dotenv`). Défauts seulement pour ce qui est sans risque ; `DATABASE_PATH` obligatoire pour que l'emplacement des données soit toujours un choix explicite. **Recommandation : oui.**

32. **Logs en dev** — pino (intégré à Fastify) écrit du JSON. **Recommandation : `pino-pretty` en devDependency, utilisé uniquement en sortie de pipe dans le script `dev`** (aucun code applicatif n'en dépend). Arrêt propre sur `SIGTERM` / `SIGINT` (fermeture Fastify puis base) inclus.

### Web (squelette)

33. **Contenu de la page** — React 19 + Vite 8, sans routeur, sans librairie de requêtes (`fetch` natif), textes dans un simple objet `fr.ts`, CSS natif minimal (`color-scheme: light dark`, unités relatives). **Recommandation : oui.**

34. **PWA (manifest, icônes, service worker)** — **Recommandation : reporter** (bloc « PWA installable » ou premier bloc d'interface) : le service worker interfère avec les tests et le cache tant que l'interface n'existe pas ; aucun besoin hors ligne en V1 (ADR-0003).

35. **Développement local** — `pnpm dev` lance Vite et le serveur en parallèle ; Vite relaie `/api` vers le serveur (proxy), donc même origine, pas de CORS. **Recommandation : oui.**

### Contrôle d'intégrité des tests

36. **Source unique de la liste des fichiers protégés** — `testing.md` est aujourd'hui la source unique, mais un script ne doit pas analyser du Markdown. **Recommandation : fichier `.protected-files` à la racine** (un motif glob par ligne), lu par le script ; `testing.md` y renvoie (mise à jour par `documentarian` à la clôture).

37. **Fonctionnement du script** — `pnpm check:tests <ref>` : compare l'arbre de travail au commit de référence (`<ref>` = hash du commit des tests rouges, **obligatoire**, fourni par la session principale) ; détecte modifications, suppressions, renommages **et nouveaux fichiers non suivis** correspondant aux motifs ; code de sortie 1 et liste des fichiers en cause. TypeScript exécuté nativement, `git` via `child_process`, `path.matchesGlob` natif : **aucune dépendance**. **Recommandation : oui.**

38. **Exécution du contrôle** — (a) **local, par la session principale après chaque passe de `developer`** ; (b) aussi en CI. En CI, la référence n'est pas connue de façon fiable (une PR contient légitimement les commits de tests du bloc). **Recommandation : (a)** ; une variante CI pourra s'appuyer plus tard sur un tag posé par l'utilisateur.

39. **Protection du script lui-même et signalement des fichiers sensibles** — Un développeur bloqué pourrait affaiblir le script ou la config. **Recommandation :** ajouter `scripts/check-test-integrity.*` et `.protected-files` aux fichiers protégés (toute modification soumise à l'utilisateur) ; le script affiche en plus un **avertissement non bloquant** si `eslint.config.*`, `tsconfig*.json`, `package.json`, `pnpm-workspace.yaml` ou `.github/**` ont changé, à examiner par `reviewer`.

### CI et GitHub

40. **Structure du workflow `ci.yml`** — Déclencheurs : `pull_request` vers `main` et `push` sur `main`. Jobs parallèles : `quality` (Prettier, ESLint, types), `unit` (Vitest), `e2e` (matrice Chromium / WebKit / Firefox, navigateurs mis en cache), `audit`. `concurrency` pour annuler un run rendu obsolète par un nouveau push ; `permissions: contents: read` (moindre privilège). **Recommandation : oui.**

41. **Épinglage des actions GitHub** — (a) par tag majeur (`actions/checkout@v7`) ; (b) **par SHA de commit avec la version en commentaire**, mises à jour par Dependabot. **Recommandation : (b)** : un tag peut être déplacé par un attaquant, pas un SHA.

42. **Politique `pnpm audit`** — **Recommandation : échec sur `high` et `critical`** (dépendances de prod et de dev), `moderate` et en dessous affichés sans bloquer.

43. **Vérification du titre de PR** (il devient le commit sur `main`, `git.md`) — (a) **petit job bash avec une expression régulière Conventional Commits**, sans dépendance ; (b) action tierce ; (c) rien. **Recommandation : (a).**

44. **Dependabot** — Écosystèmes `npm` (gère pnpm) et `github-actions` ; fréquence hebdomadaire ; mises à jour mineures et correctives **groupées** en une PR, majeures séparées ; délai de refroidissement aligné sur la décision 5. **Recommandation : oui.**

45. **Protection de `main`** (repo public : « rulesets » gratuits) — À configurer **après la fusion du bloc 00** (les noms des vérifications n'existent qu'après un premier passage du CI). Étapes : _Settings → Rules → Rulesets → New branch ruleset_ ; cible : branche par défaut ; règles : _Restrict deletions_, _Block force pushes_, _Require a pull request before merging_ (0 approbation requise : travail solo), _Require status checks to pass_ (`quality`, `unit`, `e2e (chromium)`, `e2e (webkit)`, `e2e (firefox)`, `audit`, `pr-title`), _Require linear history_ ; puis _Settings → General_ : n'autoriser que le **squash merge** (titre = titre de la PR), cocher _Automatically delete head branches_. **Recommandation : oui.**

### Reports

46. **Docker et publication sur tag** — **Recommandation : reporter au bloc « Livraison »**, avant la première installation sur la Freebox. Le risque technique principal (binaire SQLite arm64) est levé par la décision 25.

47. **Changelog et outil de release** (release-please, git-cliff, commit-and-tag-version) — **Recommandation : reporter au bloc « Livraison »**, choix à faire à ce moment-là.

## Risques et points de vigilance

- **Navigateurs** : WebKit de Playwright sous Linux ≠ Safari iOS ; la page du bloc ne touche à rien de spécifique (pas de caméra, push, installation), mais la checklist manuelle iPhone doit au moins vérifier l'affichage et VoiceOver sur la zone d'état. Les tests Chromium seuls ne valent rien pour Safari (à rappeler dans les rapports).
- **Accessibilité** : la zone d'état doit être annoncée par les lecteurs d'écran sans être bavarde (`role="status"` sur un élément présent dès le chargement, sinon iOS VoiceOver peut ne rien annoncer).
- **ESLint 10 + jsx-a11y hors plage déclarée** (décision 14) : vérifier par un cas de test que les règles s'exécutent réellement.
- **pnpm 12 et Dependabot** : une source secondaire (non confirmée par GitHub) signale que les lockfiles pnpm 12 de projets épinglant la version de pnpm ne seraient pas lus par le graphe de dépendances (alertes de sécurité absentes). Vérifier après la première exécution (_Insights → Dependency graph_) ; repli possible : pnpm 11.
- **Type stripping et workspace** : Node refuse le TypeScript situé sous `node_modules`. Les paquets du workspace sont des liens symboliques résolus vers `packages/shared/src`, ce qui devrait fonctionner — c'est précisément ce que le squelette doit prouver.
- **SQLite en mémoire** : `journal_mode=WAL` n'existe pas pour `:memory:` (la valeur reste `memory`). Le test des réglages doit utiliser un fichier temporaire ; les autres tests gardent une base en mémoire (`testing.md`).
- **Incohérence documentaire** : `architecture/overview.md` (« sauvegarde par simple copie ») contredit `data.md` (jamais de copie pendant l'écriture). À corriger par `documentarian`.
- **Repo public** : aucun secret ni `.env` réel commité (`.gitignore` dès le premier commit) ; les workflows ne doivent jamais exposer de secret aux PR externes (déclencheur `pull_request`, jamais `pull_request_target`).
- **Sécurité** : la route de santé ne divulgue ni version ni chemin ; les erreurs 500 ne renvoient jamais la pile d'appel.
- **Taille de `better-sqlite3`** (28 Mo de binaires toutes plateformes) : sans effet en dev ; à élaguer dans l'image Docker (bloc « Livraison »).

## Pédagogie

À expliquer en situation, dans cet ordre :

1. **GitHub Actions** (priorité) : anatomie de `ci.yml` (déclencheurs, jobs, steps, runners), jobs parallèles et matrice (les 3 navigateurs), cache des dépendances et des navigateurs, `concurrency`, `permissions` et principe du moindre privilège, épinglage par SHA, lecture d'un run en échec et relance.
2. **Pull requests** : la PR du bloc 00 sera la première à déclencher le CI — l'utiliser pour montrer les vérifications obligatoires, le squash merge et pourquoi le titre de PR devient le commit ; puis configuration du ruleset (décision 45) et effet visible sur la PR suivante.
3. **Dependabot** : lire et fusionner une PR de mise à jour, différence mineure / majeure, groupes.
4. **ESLint et Prettier** : rôle de chacun, flat config, règles typées (exemple concret d'une promesse non attendue détectée), `noInlineConfig` comme garde-fou.
5. **Playwright** : `webServer`, projets par navigateur, sélecteurs accessibles (`getByRole`), mode UI et trace en cas d'échec, axe-core.
6. **Fastify vs Express** : plugins et encapsulation, `inject()` pour tester sans ouvrir de port, validation par schéma, logs pino intégrés.
7. **Validation Zod partagée** : un schéma dans `shared`, utilisé par le serveur (réponse) et le front (lecture de la réponse), type dérivé par `z.infer`.
8. **Logs structurés et erreurs** : JSON pino vs `pino-pretty`, niveaux, Problem Details.
9. **SQLite** (nouveau pour l'utilisateur) : réglages `PRAGMA`, WAL et ses fichiers `-wal` / `-shm`, différences notables avec PostgreSQL.
10. **TypeScript exécuté nativement par Node** : ce que fait le « type stripping » et pourquoi il interdit `enum`.

## Sources

- Calendrier Node.js (Node 26 Active LTS le 2026-10-28, Node 24 Maintenance le 2026-10-20) : https://github.com/nodejs/Release/blob/main/schedule.json
- Fin de distribution de Corepack à partir de Node 25 : https://socket.dev/blog/node-js-tsc-votes-to-stop-distributing-corepack — https://nodejs.org/download/release/v25.8.0/docs/api/corepack.html
- Type stripping stable, limites : https://nodejs.org/api/typescript.html
- `node:sqlite` en stabilité 1.2 (release candidate) : https://nodejs.org/api/sqlite.html
- `path.matchesGlob` stable depuis 24.8 : https://nodejs.org/api/path.html
- Versions, licences, dépendances pair : registre npm (`https://registry.npmjs.org/<paquet>`), consulté le 2026-11-28 ; binaires précompilés inclus dans l'archive npm de `better-sqlite3` 13.2.0 (dossier `prebuilds/`).
- Plage TypeScript de typescript-eslint : https://typescript-eslint.io/users/dependency-versions/
- Support des versions d'ESLint (v9 fin de vie 2026-08-06) : https://eslint.org/version-support/
- jsx-a11y et ESLint 10 : https://github.com/jsx-eslint/eslint-plugin-jsx-a11y/pull/1081 — https://github.com/jsx-eslint/eslint-plugin-jsx-a11y/issues/1075
- Drizzle v0 → v1 (changements cassants) : https://orm.drizzle.team/docs/v0-v1-changes
- Vitest : `workspace` remplacé par `projects` : https://v4.vitest.dev/guide/migration
- pnpm 12 : https://pnpm.io/blog/releases/12.0 — https://infoq.com/news/2026/09/pnpm-12-rust
- Dependabot et pnpm 11/12 : https://github.blog/changelog/2025-01-09-dependabot-now-supports-npm-12-pnpm-11-and-12-and-bun-1-4/
- Rulesets GitHub (gratuits pour les repos publics) : https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/about-rulesets
