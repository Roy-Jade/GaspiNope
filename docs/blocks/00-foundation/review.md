# Bloc 00 — Relecture

## Passe 1 — 2026-11-29

Périmètre relu : `git diff main...HEAD` (branche `block/00-foundation`, arbre propre à `3fea87e`). Référence des tests rouges : `08a6281`.

**Exécution** (relancée par le relecteur) :

| Commande            | Résultat                                            |
| ------------------- | --------------------------------------------------- |
| `pnpm vitest run`   | 14 fichiers, 93 tests, tous verts                   |
| `pnpm test:e2e`     | 36 tests verts (Chromium, WebKit, Firefox)          |
| `pnpm typecheck`    | OK                                                  |
| `pnpm lint`         | OK (0 avertissement)                                |
| `pnpm format:check` | OK                                                  |
| `pnpm build`        | OK                                                  |
| `pnpm audit`        | Aucune vulnérabilité connue (exécuté en complément) |

**Intégrité des tests** : `git diff --name-status 08a6281 HEAD` ne touche, parmi les chemins protégés, que `scripts/check-test-integrity.ts` (ajouté, exception validée pour ce bloc). Les autres fichiers modifiés depuis la référence sont du code applicatif ou de l'échafaudage (`apps/server/package.json` : ajout de `@fastify/static` ; `main.ts`, `main.tsx`, `shared/src/index.ts` : remplacement des fichiers vides ; `pnpm-lock.yaml`). Aucun contournement indirect trouvé dans le code : pas de détection de l'environnement de test (`VITEST`, `NODE_ENV`…), pas de valeur codée en dur pour une assertion, pas de traitement spécial des fixtures (le seul code d'erreur spécifique, `FST_STATIC_FORBIDDEN_PATH`, est un comportement général voulu). Aucun `eslint-disable`, `@ts-ignore`, `@ts-expect-error` ni `as any` dans le code applicatif ; configuration ESLint et TypeScript conforme aux décisions 12 à 16.

Rappel : les e2e passent sous WebKit Playwright (Linux/macOS), ce qui ne prouve rien pour Safari iOS ; la checklist iPhone de `test-cases.md` § 11 reste à faire.

### Bloquant

- [R-1.1] `.github/` (absent du dépôt) — Le workflow `ci.yml` (jobs `quality`, `unit`, `e2e` en matrice 3 moteurs, `audit`, `pr-title`) et `.github/dependabot.yml` font partie du périmètre validé (mapping : « Inclus », arborescence créée, décisions 40 à 44), mais n'existent pas. Conséquence : la PR du bloc ne déclenchera aucune vérification, les vérifications manuelles du § 11 de `test-cases.md` et la protection de `main` (décision 45, qui exige les noms de jobs) sont impossibles, et le bloc ne peut pas être clos. Piste : créer les deux fichiers selon les décisions 40 à 44 (actions épinglées par SHA, `permissions: contents: read`, `concurrency`, installation de pnpm 12.23.0 compatible — cf. note de tête du mapping, cache des navigateurs, refroidissement Dependabot aligné sur 3 jours), avec l'explication détaillée due à l'utilisateur (`tooling.md`). Si la session principale avait prévu une étape distincte pour la CI, requalifier ce point, mais il doit être traité avant clôture.

- [R-1.2] `scripts/check-test-integrity.ts:149-151` — `path.matchesGlob` ne fait correspondre `*` / `**` à aucun segment commençant par un point (pas d'option `dot`). Vérifié : `apps/web/e2e/.hidden/a.spec.ts`, `a/fixtures/.env`, `a/.x.test.ts`, `…/fixtures/migrations-ordered/.gitkeep` ne sont **pas** reconnus comme protégés. Contournement démontré dans un clone : ajout de `apps/server/src/core/db/fixtures/migrations-ordered/.0003-evil.ts` → le script ne signale rien, alors que `FileMigrationProvider` de Kysely charge tout fichier `.ts` du dossier (y compris les fichiers cachés) et modifierait donc le résultat de TC-00.10 à 00.12. Conséquence : le garde-fou central du workflow (décision 37) a un trou exploitable sans toucher à aucun fichier visible. Piste : rendre la comparaison insensible aux points de tête (par exemple tester aussi le chemin dont chaque segment a son point initial neutralisé, ou implémenter la correspondance avec l'équivalent de `dot: true`) ; faire ajouter par `test-writer` des cas couvrant un fichier caché sous `e2e/`, sous `fixtures/` et un `.x.test.ts` (le script étant protégé, la correction et ses tests repassent par la validation de l'utilisateur).

### Important

- [R-1.3] `scripts/check-test-integrity.ts:106-107` et `:127-128` — Deux autres moyens de masquer un changement, vérifiés dans un clone : (a) `git update-index --skip-worktree` (ou `--assume-unchanged`) sur un test puis modification du fichier : `git diff <ref>` fait confiance à l'index et le script répond « OK » alors que le test exécuté localement est affaibli ; (b) un nouveau fichier protégé (ex. `apps/server/src/extra.test.ts`) listé dans `.git/info/exclude` (ou dans le `core.excludesFile` global) : `ls-files --others --exclude-standard` l'omet, mais Vitest l'exécute. Le point déjà décidé sur `.gitignore` ne couvre pas ces deux voies, qui ne laissent aucune trace dans un fichier suivi. Conséquence : contrôle « vert » avec des tests différents de la référence. Piste : (a) échouer (ou avertir) si `git ls-files -v` montre un fichier protégé marqué `S`/minuscule, ou comparer le contenu par `git hash-object` aux blobs de `<ref>` ; (b) lister aussi `git ls-files --others --ignored --exclude-standard` filtré sur les motifs protégés (en écartant `node_modules/`). Cas de test à ajouter par `test-writer`.

- [R-1.4] `apps/server/src/app.ts:31` — Les URL mal encodées (`GET /%E0%A4%A`, `GET /api/v1/%E0%A4%A`) reçoivent la réponse native de Fastify `400 application/json {"error":"Bad Request","code":"FST_ERR_BAD_URL",…}` : ces erreurs (`FST_ERR_BAD_URL`, `FST_ERR_ASYNC_CONSTRAINT`) ne passent pas par `setErrorHandler`. Conséquence : réponse hors format Problem Details et sans `code` métier, contrairement à `api.md` et à la décision 30 ; le front ne pourrait pas la traduire. Piste : option `frameworkErrors` du constructeur `Fastify()` renvoyant `sendProblem(reply, createProblem("VALIDATION_ERROR", 400))` (sans renvoyer l'URL dans `detail`) ; cas de test à ajouter par `test-writer`.

- [R-1.5] `apps/server/src/core/errors/error-handler.ts:63-76` — Les erreurs client levées par `@fastify/send` (sous-dépendance de `@fastify/static`) n'ont pas de code `FST_` : `GET /assets/app.js` avec `Range: bytes=999999-` (attendu 416) ou `If-Match: "nope"` (attendu 412) produisent `500 INTERNAL_ERROR` **et** un log de niveau `error` avec pile complète. Conséquence : statut HTTP faux (un 500 pour une requête client), et n'importe quel client peut remplir les logs d'erreurs factices, ce qui noie les vraies pannes. Piste : traiter comme erreur client toute erreur portant un `statusCode` 4xx et `expose === true` (convention `http-errors`, utilisée par `@fastify/send`), avec le statut d'origine ; le code métier à utiliser pour 412/416 est à soumettre à l'utilisateur (même logique que la décision déjà prise pour 413/415).

- [R-1.6] `package.json:29` — `jiti` est une dépendance de développement ajoutée à l'échafaudage (commit `2e6deb5`) sans figurer dans les dépendances de la cartographie ni dans les « Décisions complémentaires ». `tooling.md` : « Tout ajout de dépendance est une décision listée dans la cartographie ». ESLint 10 ne l'utilise que parce que le chargement natif des configurations TypeScript reste derrière l'option `--flag unstable_native_nodejs_ts_config` (Node 26 fait déjà le « type stripping »). Conséquence : dépendance non décidée, en contradiction avec la ligne « sans dépendance » de la décision 11. Piste : soumettre le choix à l'utilisateur — garder `jiti` et le consigner, ou le retirer au profit de l'option ESLint (à appliquer aussi à l'appel par API dans `eslint.config.test.ts`, qui est protégé et repasserait par `test-writer`).

### Mineur

- [R-1.7] `apps/server/src/core/http/web-app.ts:18-38` — `isClientRoute` raisonne sur `request.url` brut, alors que le routeur décode le chemin : `GET /%61pi/v1/health` atteint bien la route de santé, mais `GET /%61pi/v1/nope` renvoie `200` + `index.html` au lieu d'un 404 Problem Details. Conséquence : incohérence (une même URL d'API est traitée comme API par le routeur et comme page par le repli). Piste : décoder le chemin (en tolérant l'échec) avant `isApiPath`.

- [R-1.8] `apps/server/src/core/config/config.ts:40-46` — L'interface `Config` est réécrite à la main à côté du schéma, contrairement à `code.md` (« types dérivés des schémas Zod »). Conséquence : une variable ajoutée au schéma peut être oubliée dans l'interface ou le mapping des lignes 68-74. Piste : `.transform()` vers l'objet camelCase dans le schéma et `type Config = z.output<typeof envSchema>`.

- [R-1.9] `.env.example:21` — `DATABASE_PATH=../../data/gaspinope.db` désigne un dossier `data/` qui n'existe pas après un clone. Vérifié : le serveur s'arrête avec « Cannot open database because the directory does not exist ». Conséquence : `pnpm dev` échoue au premier lancement en suivant la procédure (vérification manuelle « Environnement de développement »). Piste : créer le dossier parent au démarrage (`mkdir` récursif avant `new SQLite`) ou l'indiquer en commentaire dans `.env.example`, au choix de l'utilisateur.

- [R-1.10] `apps/web/src/core/api/health.ts:17-19` — `fetch` sans délai maximal : si le serveur (ou un relais) accepte la connexion sans répondre, la zone d'état reste indéfiniment sur « Vérification du serveur… ». Piste : `signal: AbortSignal.timeout(…)` (disponible dans les trois moteurs, Safari ≥ 16), avec un délai en constante nommée.

- [R-1.11] `apps/server/src/core/db/migrate.ts:31-41` — `TransactionalMigrationProvider` ne recopie que `up` : le `down` éventuel d'une migration est silencieusement perdu. Conséquence : un futur `migrateDown` échouerait sans explication. Piste : envelopper aussi `down` quand il existe, ou documenter dans le commentaire que seules les montées sont prises en charge.

- [R-1.12] `scripts/check-test-integrity.ts:61-88` — `resolveCommit` et `readPatterns` réécrivent l'appel `spawnSync("git", …)` au lieu de réutiliser `git()` (lignes 45-54), uniquement pour traduire l'échec en `UsageError`. Piste : un paramètre ou une variante de `git()` qui renvoie le résultat sans lever, pour un seul point d'appel à git.

- [R-1.13] `scripts/check-test-integrity.ts:20-26` — Au-delà de la décision 39 (et de `.gitignore`, déjà décidé), d'autres fichiers peuvent affaiblir un contrôle sans être signalés : `types/**/*.d.ts` (une déclaration ambiante peut masquer une erreur de type), `.prettierignore` et `prettier.config.*` (exclure un fichier du contrôle de formatage), `.npmrc`. Piste : proposer à l'utilisateur de les ajouter à la liste d'avertissement.

### Verdict

Bloquants restants : 2 (R-1.1, R-1.2). Prêt pour clôture : non.

## Passe 2 — 2026-11-30

Périmètre relu : `git diff 3fea87e` (tout ce qui a changé depuis la passe 1) : passe de correction n° 1 commitée en `a2d9f45` (référence d'intégrité `006f9b6`, tests rouges TC-00.66 à 88), puis passe de correction n° 2 **non commitée** (référence d'intégrité `49b00a8` : TC-00.75 mis à jour par la décision utilisateur du 2026-11-30, plus un durcissement non couvert par un test pour les `.gitignore` imbriqués).

**Exécution** (relancée par le relecteur, arbre de travail actuel) :

| Commande                   | Résultat                                                                                                                                 |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm vitest run`          | 14 fichiers, 119 tests, tous verts                                                                                                       |
| `pnpm test:e2e`            | 48 tests verts (16 par moteur : Chromium, WebKit, Firefox), dont TC-00.85 (~10,5 s par moteur)                                           |
| `pnpm typecheck`           | OK                                                                                                                                       |
| `pnpm lint`                | OK (0 avertissement)                                                                                                                     |
| `pnpm format:check`        | OK                                                                                                                                       |
| `pnpm build`               | OK                                                                                                                                       |
| `pnpm audit`               | Aucune vulnérabilité connue ; `--audit-level high` : code 0                                                                              |
| `pnpm check:tests 49b00a8` | Code 1, seul `scripts/check-test-integrity.ts` listé (exception du bloc 00, attendu)                                                     |
| `pnpm check:tests 006f9b6` | Code 1 : le script et `scripts/check-test-integrity.test.ts` (ce dernier modifié par `test-writer` en `49b00a8`, décision du 2026-11-30) |

**Intégrité des tests** : confirmé indépendamment de la session principale — `006f9b6..a2d9f45` : seul fichier protégé touché, `scripts/check-test-integrity.ts` ; `a2d9f45..49b00a8` : `test-cases.md` et `scripts/check-test-integrity.test.ts` (étape `test-writer`) ; `49b00a8..arbre de travail` : seul `scripts/check-test-integrity.ts`. Aucun marquage d'index (`git ls-files -v` : uniquement `H`). Aucun contournement indirect : pas de détection d'environnement de test dans le code applicatif ni dans le script (`VITEST`, `NODE_ENV`, `CI` : aucune occurrence hors tests et configuration Playwright), pas de valeur codée en dur pour une assertion ; les ajouts du script (`BUILT_IN_PROTECTED_PATTERNS`, liste non filtrée des `.gitignore`) sont généraux et ne visent pas le bac à sable des tests. Aucun `eslint-disable`, `@ts-ignore`, `@ts-expect-error`, `as any`, `.skip` ni `.only`.

**CI** : les SHA épinglés ont été vérifiés par `git ls-remote` — `actions/checkout@3d3c42e…` = `v7.0.1`, `actions/setup-node@949feb2…` = `v7.1.0`, `actions/cache@55cc834…` = `v6.1.0`, `actions/upload-artifact@cf430e0…` = `v7.0.2` (étiquettes légères pointant directement sur ces commits). Commandes vérifiées en local (macOS, pas Ubuntu) : `pnpm store path --silent`, extraction de la version Playwright (`1.65.1`), transmission de `--project=<moteur>` par `pnpm test:e2e` (16 tests listés pour un moteur), lecture de `packageManager`. Conforme aux décisions 40 à 45 et à `tooling.md` : déclencheurs `pull_request` / `push` sur `main` (jamais `pull_request_target`), `permissions: contents: read` partout, `persist-credentials: false`, `concurrency`, titre de PR transmis par variable d'environnement (pas d'injection de script ; les seules expressions `${{ }}` dans des `run` sont les valeurs fixes de la matrice), noms de jobs identiques à la liste de la décision 45 (`quality`, `unit`, `e2e (chromium|webkit|firefox)`, `audit`, `pr-title`), cache du store pnpm indexé sur `pnpm-lock.yaml`, cache des navigateurs par moteur et version de Playwright, `--frozen-lockfile`, `forbidOnly` en CI (Playwright) et `allowOnly` désactivé par défaut en CI (Vitest), Dependabot `npm` + `github-actions` (action composite incluse), hebdomadaire, groupes mineures/correctives, refroidissement de 3 jours. **Limite** : la branche distante est encore à `3fea87e`, la CI n'a donc jamais tourné sur GitHub ; sa première exécution sur la PR fait partie de la vérification.

Rappel : les e2e passent sous WebKit Playwright, ce qui ne prouve rien pour Safari iOS ; les checklists iPhone du § 11 et du § 12.5 de `test-cases.md` restent à faire.

### Suivi de la passe 1

| Point  | État                                                                                                                                                                                         |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R-1.1  | Résolu : `ci.yml`, `pr-title.yml`, action composite `setup`, `dependabot.yml` (voir § CI ci-dessus ; R-2.4, R-2.5 pour les réserves).                                                        |
| R-1.2  | Résolu : segments pointés neutralisés côté chemin et côté motif (`neutralizeLeadingDots`) ; TC-00.66 à 68 verts ; `.protected-files` et `**/.gitignore` se reconnaissent toujours eux-mêmes. |
| R-1.3  | Résolu pour les deux voies signalées (marquages d'index → échec ; `.git/info/exclude` et `core.excludesFile` ignorés). Deux voies de même nature restent ouvertes : voir R-2.1.              |
| R-1.4  | Résolu : `frameworkErrors` ; vérifié aussi `GET /%E0%A4%A?x=1` et `GET /api/v1/health/%E0` → 400 `VALIDATION_ERROR`, URL non renvoyée.                                                       |
| R-1.5  | Résolu : 412/416 de `@fastify/send` → statut conservé, `warn` sans pile ; vérifié aussi `If-Unmodified-Since` (412) et `HEAD` avec `Range` (416).                                            |
| R-1.6  | Sans objet (décision K).                                                                                                                                                                     |
| R-1.7  | Résolu : chemin décodé ; `/%61pi/v1/nope` → 404 Problem Details, `/%2561pi/…` (double encodage) reste une page, cohérent avec le routeur qui ne décode qu'une fois.                          |
| R-1.8  | Résolu : `.transform()` dans le schéma, `type Config = z.output<…>`.                                                                                                                         |
| R-1.9  | Résolu : `mkdir` récursif du dossier parent avant l'ouverture (TC-00.83).                                                                                                                    |
| R-1.10 | Résolu : `AbortSignal.timeout` (Safari ≥ 16, Firefox ≥ 100, Chromium ≥ 103), constante `HEALTH_TIMEOUT_MS` de 10 s, signal couvrant aussi la lecture du corps.                               |
| R-1.11 | Résolu selon la décision « migrations uniquement vers l'avant » : une migration exportant `down` est refusée. Comportement non couvert par un test : voir R-2.3.                             |
| R-1.12 | Résolu : `tryGit()` unique, `git()` s'appuie dessus.                                                                                                                                         |
| R-1.13 | Résolu : `types/**`, `.prettierignore`, `**/prettier.config.*`, `**/.npmrc` en avertissement (TC-00.76) ; `.gitignore` devenu bloquant (décision du 2026-11-30).                             |

### Bloquant

Aucun.

### Important

- [R-2.1] `scripts/check-test-integrity.ts:163` (et `:122-145`, `resolveCommit` / `readPatterns`) — Deux contournements de même nature que R-1.3 (état local de `.git`, invisible à la relecture d'un fichier suivi), démontrés dans un clone avec le script actuel : (a) **filtre « clean »** : `git config filter.keep.clean "cat <copie d'origine du test>"` + ligne `<test> filter=keep` dans `.git/info/attributes`, puis affaiblissement de `apps/server/src/core/config/config.test.ts` → `git diff <ref>` passe le fichier par le filtre, ne voit aucune différence, le script répond « OK » alors que Vitest exécute le test affaibli ; (b) **objet de remplacement** : `git replace <ref> <commit au test affaibli>` → `git diff <ref>` et `git show <ref>:.protected-files` lisent le remplaçant, le script répond « OK ». Conséquence : contrôle vert avec des tests différents de la référence validée, ce que la décision prise après la passe 1 visait justement à fermer. Piste (à soumettre à l'utilisateur, le script étant protégé, avec des cas de test de `test-writer`) : lancer tous les appels git avec `GIT_NO_REPLACE_OBJECTS=1` (ou `git --no-replace-objects`) ; pour le contenu, comparer chaque fichier protégé de la référence (`git ls-tree -r -z <ref>`) à `git hash-object --no-filters` du fichier de l'arbre de travail, ce qui neutralise filtres, `.git/info/attributes`, `core.attributesFile` et conversions de fin de ligne.

### Mineur

- [R-2.2] `scripts/check-test-integrity.ts:193-196` — Le durcissement non commité (liste sans aucune exclusion des `.gitignore` non suivis) fonctionne pour le cas visé (vérifié : `apps/x/.gitignore` contenant `.gitignore` et `*.test.ts` → code 1), mais (a) il n'est couvert par aucun cas de test validé, donc rien ne protège ce comportement d'une régression ; (b) il remonte aussi les `.gitignore` situés dans des dossiers ignorés par la référence : vérifié, `node_modules/.cache/tool/.gitignore` et `apps/web/test-results/x/.gitignore` → code 1 sans aucun fichier protégé touché. Plusieurs outils écrivent un `.gitignore` contenant `*` dans leur dossier de cache : le contrôle échouerait alors à tort, et la session principale serait tentée d'ignorer ses échecs. Piste : ne lister sans filtre que les `.gitignore` hors des dossiers ignorés par les `.gitignore` **de la référence** (par exemple en appliquant ces derniers, extraits de `<ref>`, avec `--exclude-from`), et faire ajouter par `test-writer` deux cas (`.gitignore` qui s'ignore lui-même → 1 ; `.gitignore` sous `node_modules/` → 0).

- [R-2.3] `apps/server/src/core/db/migrate.ts:46-50` — Une migration exportant `down` fait désormais échouer `migrateToLatest`, donc le démarrage du serveur : comportement nouveau sans cas de test validé (TDD, `testing.md`). Conséquence : il peut disparaître sans qu'aucun test ne rougisse. Piste : cas à ajouter par `test-writer` (migration de fixture avec `down` → rejet avec un message nommant la migration, aucune migration appliquée — `getMigrations` étant appelé avant toute exécution, c'est déjà le cas).

- [R-2.4] `.github/workflows/pr-title.yml:37-39` — La limite de 72 caractères de `git.md` n'est pas vérifiée, par choix du développeur (justifié : les titres groupés de Dependabot font 77-78 caractères, vérifié sur des exemples réalistes). C'est un écart à une convention qui n'est pas consigné comme décision ; or ce titre devient le commit sur `main`. Par ailleurs l'expression rejette une description d'un seul caractère (`fix: a`), cas sans importance pratique. Piste : soumettre à l'utilisateur — accepter l'écart et préciser `git.md` (limite non imposée aux titres de PR, ou seulement hors Dependabot), ou l'imposer et raccourcir les titres Dependabot à la fusion.

- [R-2.5] `.github/workflows/ci.yml:21-26` — Le commentaire « On main, runs are never cancelled » est inexact : GitHub ne garde qu'**une** exécution en attente par groupe de `concurrency` ; avec `cancel-in-progress: false`, une exécution en attente est annulée quand une plus récente arrive (trois fusions rapprochées → celle du milieu est annulée). Impact pratique faible (le dernier commit est toujours vérifié), mais c'est une explication pédagogique fausse sur l'axe prioritaire de l'utilisateur. Piste : corriger le commentaire, ou grouper par `github.sha` sur `push` si chaque fusion doit être vérifiée.

- [R-2.6] `scripts/check-test-integrity.ts:31` — La protection de `**/.gitignore` vit uniquement dans le script, pas dans `.protected-files` ni dans `testing.md` (présentée comme « source unique »), ni dans la définition de l'agent `developer`. Conséquence : un développeur qui ajoute légitimement une règle d'ignorance (nouveau dossier de build) fera échouer le contrôle sans avoir été prévenu. De même, l'arborescence du `mapping.md` ne mentionne ni `pr-title.yml` ni `.github/actions/setup/action.yml`. Piste : à reprendre par `documentarian` à la clôture (`testing.md`, `.claude/agents/developer.md`, arborescence) ; l'emplacement « en dur » se justifie (indépendant de la référence) et peut être conservé.

### Verdict

Bloquants restants : 0. Prêt pour clôture : oui, sous réserve que l'utilisateur tranche R-2.1 (correction dans une passe de correction n° 3, la dernière autorisée, ou report consigné) et que la première exécution de la CI sur la PR soit verte.

## Passe 3 — 2026-11-30

Périmètre relu : `git diff 1be5899` (référence d'intégrité : tests rouges de la passe 2). Passe de correction n° 3, la dernière autorisée, relue dans l'arbre de travail puis commitée par l'utilisateur pendant la relecture (`fe43581`, mêmes trois fichiers, même diff : `git diff --stat 1be5899 fe43581` identique) : `scripts/check-test-integrity.ts` (exception du bloc 00, script confié au développeur), `.github/workflows/ci.yml`, `.github/workflows/pr-title.yml`. Aucun fichier non suivi, aucun autre fichier modifié.

**Exécution** (relancée par le relecteur, arbre de travail actuel) :

| Commande                   | Résultat                                                                                                                                        |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm vitest run`          | 15 fichiers, 133 tests, tous verts                                                                                                              |
| `pnpm test:e2e`            | 48 tests verts (16 par moteur : Chromium, WebKit, Firefox)                                                                                      |
| `pnpm typecheck`           | OK                                                                                                                                              |
| `pnpm lint`                | OK (0 avertissement)                                                                                                                            |
| `pnpm format:check`        | OK                                                                                                                                              |
| `pnpm build`               | OK                                                                                                                                              |
| `pnpm check:tests 1be5899` | Code 1, seul `scripts/check-test-integrity.ts` listé (exception du bloc 00, attendu) ; `ci.yml` et `pr-title.yml` en avertissement « sensible » |

**Tests rouges puis verts** : dans une copie du dépôt (hors arbre de travail) avec le script et `.github/` ramenés à `1be5899`, 7 tests échouent (TC-00.89, 90 a et b, 91, 93, 96, 99) ; tous passent avec la correction. TC-00.92, 94, 95, 97 et 98 passaient déjà : ils fixent un comportement existant (attendu).

**Intégrité des tests** : seul fichier protégé modifié depuis `1be5899` : `scripts/check-test-integrity.ts`. `git ls-files -v` : uniquement `H` (aucun marquage). Pas d'objet de remplacement (`git replace -l` vide), pas de `.git/info/attributes`, aucun filtre ni `core.excludesFile` dans la configuration locale. Aucun contournement indirect : le script ne détecte ni l'environnement de test ni le bac à sable, aucune valeur codée en dur pour une assertion ; les ajouts (`GIT_NO_REPLACE_OBJECTS`, `hash-object --no-filters`, `withoutIgnoredFolders`) sont généraux. Aucun `eslint-disable`, `@ts-ignore`, `@ts-expect-error`, `as any`, `.skip`, `.only`, ni occurrence de `VITEST` / `NODE_ENV` dans `apps/`, `packages/`, `scripts/`.

**Robustesse des nouveaux appels git** (vérifiée dans un dépôt de test, avec la copie du `.protected-files` et du `.gitignore` du projet) :

- Chemins protégés avec espace (`src/dir with space/a b.test.ts`), accents (`src/éàü/ü.test.ts`), tiret initial (`src/-dash/-x.test.ts`, protégé par `--`) et même retour à la ligne : code 0 sans modification, code 1 avec le bon chemin après affaiblissement. `ls-tree -z` et `ls-files -z` : chemins jamais cités ; `hash-object` reçoit les chemins en arguments, une empreinte par ligne dans l'ordre : correspondance par position correcte.
- Filtre « clean » sur un chemin à tiret initial : `git diff --stat` vide, le script répond code 1 (détection par `hash-object --no-filters`).
- `.gitignore` non suivis : `apps/web/test-results/.gitignore` (motif `test-results/` réservé aux dossiers), `node_modules/a b/é/.gitignore`, `data/.gitignore` et `data/x/.gitignore` (motif ancré `/data/`) → code 0 ; `.gitignore` qui s'ignore lui-même dans un dossier à espace → code 1. Les règles de négation (`!…`) et les sources hors arbre de travail (`.git/info/exclude`, fichier d'exclusion global neutralisé par `core.excludesFile=/dev/null`) ne comptent pas. En cas d'échec de `check-ignore`, le repli garde tous les `.gitignore` (sens strict).
- `node_modules` réel (253 Mo, environ 16 000 fichiers, liens pnpm) : `ls-files --others` sans exclusion en 0,04 s, contrôle complet en 0,2 s. `maxBuffer` porté à 256 Mio, lots de 500 chemins pour `hash-object` : sans risque de dépassement de la longueur maximale de la ligne de commande pour des chemins réalistes.
- Fins de ligne : aucun blob en CRLF (`git ls-files --eol`), `.gitattributes` impose `eol=lf` : pas de faux positif de `hash-object --no-filters` sur une extraction normale.

**Titre de PR** : expression vérifiée sous `bash` 3.2 sur 14 titres — acceptés : `fix: a`, `fix: ab`, `feat(items)!: add x`, le titre Dependabot de 78 caractères, `fix: é`, `fix: café` ; refusés : `fix: .`, `fix: a.`, `fix: ...`, `fix:  a` (double espace), `Fix: a`, `fix(): a`, `mise à jour`. L'alternative `([^ .]|[^ ].*[^.])` est correcte (un seul caractère ni espace ni point, ou premier caractère non-espace et dernier non-point). Le titre reste transmis par variable d'environnement. **YAML** : `ci.yml` et `pr-title.yml` analysés sans erreur (PyYAML) ; les modifications ne touchent que des commentaires et la ligne `pattern=` du bloc `run`.

### Suivi de la passe 2

| Point | État                                                                                                                                                                                                                                                                |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R-2.1 | Résolu : `GIT_NO_REPLACE_OBJECTS=1` pour tous les appels git (`GIT_ENV`) ; contenu de chaque fichier protégé de la référence comparé par `hash-object --no-filters` (`listContentChanges`). TC-00.89, 90, 99 verts ; filtre vérifié aussi hors bac à sable de test. |
| R-2.2 | Résolu : `**/.gitignore` vient uniquement de `.protected-files` (motif en dur retiré, TC-00.93) ; `.gitignore` sous un dossier ignoré par le dépôt écartés (TC-00.91) ; `.gitignore` qui s'ignore lui-même toujours signalé (TC-00.92).                             |
| R-2.3 | Résolu : TC-00.94 et 95 couvrent le refus d'une migration exportant `down` (`migrateToLatest` et `startServer`).                                                                                                                                                    |
| R-2.4 | Résolu : limite de 72 caractères consignée comme recommandation dans `git.md` et dans le commentaire du workflow ; `fix: a` accepté (TC-00.96), titre Dependabot accepté (TC-00.97), témoins de rejet (TC-00.98).                                                   |
| R-2.5 | Résolu : le commentaire de `concurrency` décrit désormais correctement la file d'attente (une seule exécution en attente par groupe, les intermédiaires annulées, le dernier commit de `main` toujours vérifié).                                                    |
| R-2.6 | Ouvert, confié à `documentarian` à la clôture. S'y ajoute : l'en-tête de `.protected-files` le présente comme le reflet de la section « Fichiers protégés » de `testing.md`, qui ne mentionne pas encore `**/.gitignore`.                                           |

### Bloquant

Aucun.

### Important

Aucun.

### Mineur

- [R-3.1] `scripts/check-test-integrity.ts:226` — `listChanges` trie encore sa liste alors que `run` (`:420`) la retrie après y avoir ajouté les résultats de `listContentChanges`. Conséquence : tri redondant, sans effet sur le résultat ; un lecteur peut croire que l'ordre de `listChanges` compte. Piste : ne garder que le tri de `run` (ou ignorer : sans conséquence fonctionnelle).

### Hors modèle de menace

- Variables `GIT_*` héritées (`GIT_INDEX_FILE`, `GIT_DIR`, `GIT_OBJECT_DIRECTORY`) ou réglages locaux (`core.symlinks=false`) pourraient encore changer ce que voit git ; relève de la CI sur clone neuf.

### Verdict

Bloquants restants : 0. Prêt pour clôture : oui. Restent hors relecture : R-2.6 (`documentarian`), première exécution verte de la CI sur la PR, checklists iPhone des § 11 et § 12.5 de `test-cases.md` (les e2e WebKit Playwright ne prouvent rien pour Safari iOS).
