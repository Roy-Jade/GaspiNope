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
