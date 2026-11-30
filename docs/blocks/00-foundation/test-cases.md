# Bloc 00 — Cas de test

> Rédigé le 2026-11-28 à partir de [mapping.md](mapping.md) (47 décisions validées).
> Conventions : [testing.md](../../conventions/testing.md). Base SQLite réelle (en mémoire, sauf mention « fichier temporaire ») ; aucune dépendance à Internet.
> Les points marqués **[À trancher]** attendent une décision de l'utilisateur (récapitulés en fin de document).

## 1. Configuration (`loadConfig(env)`, décision 31)

| ID      | Type                    | Cas                                                                              | Résultat attendu                                                                                                                                |
| ------- | ----------------------- | -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| TC-00.1 | unitaire                | Seul `DATABASE_PATH` est fourni                                                  | Config valide avec les défauts : `HOST=0.0.0.0`, `PORT=3000` (nombre), `LOG_LEVEL=info`, `WEB_DIST_PATH=../web/dist`                            |
| TC-00.2 | unitaire                | Toutes les variables fournies avec des valeurs valides (dont `LOG_LEVEL=silent`) | Les valeurs fournies remplacent les défauts ; `PORT` converti en nombre                                                                         |
| TC-00.3 | unitaire                | `DATABASE_PATH` absent, ou chaîne vide                                           | Erreur dont le message nomme `DATABASE_PATH`                                                                                                    |
| TC-00.4 | unitaire                | `PORT` invalide : `abc`, `0`, `70000`, `3000.5`                                  | Erreur dont le message nomme `PORT`                                                                                                             |
| TC-00.5 | unitaire                | `LOG_LEVEL=verbose` (hors liste pino)                                            | Erreur dont le message nomme `LOG_LEVEL` et les valeurs admises                                                                                 |
| TC-00.6 | unitaire                | Plusieurs variables invalides à la fois (`DATABASE_PATH` absent + `PORT=abc`)    | Une seule erreur listant **toutes** les variables en cause (pas d'arrêt à la première)                                                          |
| TC-00.7 | intégration (processus) | Lancement de `node apps/server/src/main.ts` sans `DATABASE_PATH`                 | Le processus s'arrête avec un code non nul, message clair sur la sortie d'erreur nommant `DATABASE_PATH`, sans pile d'appel ; aucun port ouvert |

## 2. Base SQLite et migrations (décisions 24, 25, 28 ; `data.md`)

| ID       | Type        | Cas                                                                                               | Résultat attendu                                                                                                                                                    |
| -------- | ----------- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| TC-00.8  | intégration | Ouverture d'une connexion sur un **fichier temporaire**                                           | `PRAGMA foreign_keys` = 1, `journal_mode` = `wal`, `busy_timeout` = 5000, `synchronous` = 1 (NORMAL)                                                                |
| TC-00.9  | intégration | Clé étrangère violée sur une base ouverte par la fabrique de connexion (tables de fixture)        | L'insertion est rejetée (prouve que `foreign_keys` est effectif, pas seulement lu)                                                                                  |
| TC-00.10 | intégration | Dossier de migrations de fixture `0001-…`, `0002-…` (qui dépend de 0001), `0010-…` sur base neuve | Les trois sont appliquées dans l'ordre numérique (0002 avant 0010) ; la table de suivi les liste toutes                                                             |
| TC-00.11 | intégration | Relance des migrations sur la même base (redémarrage simulé)                                      | Aucune migration réappliquée, aucune erreur, schéma inchangé                                                                                                        |
| TC-00.12 | intégration | Ajout d'une migration `0011-…` puis relance                                                       | Seule la nouvelle migration est appliquée                                                                                                                           |
| TC-00.13 | intégration | Dossier de fixture dont la 2e migration contient du SQL invalide                                  | Le lancement échoue avec une erreur nommant la migration fautive ; la migration fautive n'est pas enregistrée et ses effets sont absents ; la base reste utilisable |
| TC-00.14 | intégration | Démarrage de l'application (fonction d'amorçage) avec un dossier de migrations en échec           | L'amorçage est rejeté **avant** l'écoute du port (aucun port ouvert)                                                                                                |
| TC-00.15 | intégration | Dossier de migrations réel (`core/db/migrations/`) au bloc 00                                     | Vide ; son application sur base neuve réussit sans rien créer d'autre que la table de suivi                                                                         |

## 3. Route de santé `GET /api/v1/health` (décision 29)

| ID       | Type                   | Cas                                                                       | Résultat attendu                                                                                                                                                     |
| -------- | ---------------------- | ------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| TC-00.16 | intégration (`inject`) | Base disponible                                                           | `200`, `content-type: application/json`, corps **exactement** `{ "status": "ok" }` (aucune version, durée, chemin) ; le corps est valide selon le schéma de `shared` |
| TC-00.17 | intégration (`inject`) | Base fermée avant la requête (connexion réelle fermée, pas de simulation) | `503` Problem Details, `code: "DATABASE_UNAVAILABLE"`, `content-type: application/problem+json` ; aucun message SQLite ni chemin de fichier dans le corps            |
| TC-00.18 | intégration            | `POST /api/v1/health`                                                     | Réponse d'erreur Problem Details (`404` ou `405`, `content-type: application/problem+json`), jamais le corps de santé                                                |

## 4. Erreurs Problem Details (décision 30, RFC 9457)

Les cas 400 et 500 s'appuient sur des **routes de fixture** enregistrées par le test sur l'application (aucune route réelle n'accepte d'entrée au bloc 00).

| ID       | Type        | Cas                                                                                                    | Résultat attendu                                                                                                                                                              |
| -------- | ----------- | ------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| TC-00.19 | intégration | `GET /api/v1/does-not-exist` et `GET /api/unknown`                                                     | `404`, `application/problem+json`, `code: "NOT_FOUND"`, champs `type`, `title`, `status` (= 404) présents ; jamais le `index.html` du front                                   |
| TC-00.20 | intégration | Route de fixture validée par un schéma Zod (adaptateur maison, décision 27) recevant un corps invalide | `400`, `code: "VALIDATION_ERROR"`, `application/problem+json` ; le détail indique le champ en cause                                                                           |
| TC-00.21 | intégration | Même route recevant un JSON mal formé                                                                  | `400` Problem Details, `code: "VALIDATION_ERROR"` **[À trancher : code dédié ou non]**                                                                                        |
| TC-00.22 | intégration | Même route recevant un corps valide                                                                    | Le gestionnaire reçoit les données analysées (types convertis par Zod), `200`                                                                                                 |
| TC-00.23 | intégration | Route de fixture dont la réponse ne respecte pas son schéma Zod de sortie                              | `500` `INTERNAL_ERROR` (la réponse non conforme n'est jamais envoyée)                                                                                                         |
| TC-00.24 | intégration | Route de fixture levant une erreur imprévue `new Error("secret detail /var/data")`                     | `500`, `code: "INTERNAL_ERROR"`, message générique ; ni le message, ni la pile, ni le chemin dans le corps ; l'erreur complète figure dans les logs (sortie pino capturée)    |
| TC-00.25 | unitaire    | Schéma Zod du Problem Details et liste des codes dans `shared`                                         | Les codes `NOT_FOUND`, `VALIDATION_ERROR`, `INTERNAL_ERROR`, `DATABASE_UNAVAILABLE` existent ; chaque réponse d'erreur des cas TC-00.17 à TC-00.24 est valide selon le schéma |

## 5. Schéma partagé (`packages/shared`, décisions 7, 29)

| ID       | Type             | Cas                                                                                                                                     | Résultat attendu                                                                                           |
| -------- | ---------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| TC-00.26 | unitaire         | Schéma de santé : `{ status: "ok" }` / `{}` / `{ status: "ko" }` / `"ok"`                                                               | Accepté / rejeté / rejeté / rejeté                                                                         |
| TC-00.27 | unitaire (front) | Fonction de lecture de l'état du serveur côté web, avec un `fetch` injecté renvoyant : 200 valide, 200 non conforme, 503, erreur réseau | « disponible » pour le seul premier cas ; « indisponible » pour les trois autres, sans exception non gérée |

## 6. Fichiers statiques du front (décision 26)

Servis depuis un dossier de fixture (`index.html` + un fichier `.js` + un `.css`) désigné par `WEB_DIST_PATH`.

| ID       | Type        | Cas                                                                                        | Résultat attendu                                                                                                                                      |
| -------- | ----------- | ------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| TC-00.28 | intégration | `GET /`                                                                                    | `200`, `text/html`, contenu de `index.html`                                                                                                           |
| TC-00.29 | intégration | `GET /assets/<fichier>.js` et `.css`                                                       | `200`, `content-type` JavaScript / CSS corrects                                                                                                       |
| TC-00.30 | intégration | Tentative de sortie du dossier : `GET /../package.json`, `GET /%2e%2e/%2e%2e/package.json` | Aucun fichier hors du dossier servi ; `404`                                                                                                           |
| TC-00.31 | intégration | `GET /chemin/inexistant` (hors `/api`)                                                     | **[À trancher]** recommandé : `200` avec `index.html` (repli pour un futur routeur côté client) ; sinon `404`                                         |
| TC-00.32 | intégration | `WEB_DIST_PATH` désigne un dossier inexistant                                              | **[À trancher]** recommandé : le serveur démarre, l'API répond, avertissement dans les logs (nécessaire à `pnpm dev`, où le front est servi par Vite) |

## 7. Démarrage réel et arrêt propre (décisions 11, 32)

Processus `node apps/server/src/main.ts` lancé par le test (base en fichier temporaire, port libre).

| ID       | Type                    | Cas                                                                             | Résultat attendu                                                                                              |
| -------- | ----------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| TC-00.33 | intégration (processus) | Démarrage avec une config valide, puis requête HTTP réelle sur `/api/v1/health` | `200 { "status": "ok" }` — prouve l'exécution TypeScript native et la résolution de `shared` via le workspace |
| TC-00.34 | intégration (processus) | Envoi de `SIGTERM` au serveur démarré                                           | Sortie avec le code 0 en moins de 5 s ; base fermée (le fichier `-wal` n'existe plus après la sortie)         |
| TC-00.35 | intégration (processus) | Envoi de `SIGINT`                                                               | Même résultat que TC-00.34                                                                                    |

## 8. Page de démonstration (e2e, Chromium + WebKit + Firefox, décisions 21, 23, 33)

Serveur Fastify servant le build du front, base temporaire. Les états d'erreur sont provoqués par interception réseau Playwright (`page.route`) : seul moyen de rendre la base indisponible depuis le navigateur.

| ID       | Type | Cas                                                                                                                                                                     | Résultat attendu                                                                                                                                                     |
| -------- | ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| TC-00.36 | e2e  | Chargement de `/`                                                                                                                                                       | `<html lang="fr">` ; titre de niveau 1 « GaspiNope » ; zone `role="status"` affichant « Serveur disponible »                                                         |
| TC-00.37 | e2e  | Santé répondant `503` Problem Details                                                                                                                                   | La zone d'état affiche « Serveur indisponible »                                                                                                                      |
| TC-00.38 | e2e  | Santé interrompue (erreur réseau)                                                                                                                                       | « Serveur indisponible »                                                                                                                                             |
| TC-00.39 | e2e  | Santé répondant `200` avec un corps non conforme (`{ "status": "ko" }`)                                                                                                 | « Serveur indisponible » (prouve la validation par le schéma partagé côté front)                                                                                     |
| TC-00.40 | e2e  | Réponse de santé retardée                                                                                                                                               | La zone `role="status"` est présente **dès le chargement**, avant la réponse, avec un texte d'attente **[À trancher : texte, proposé « Vérification du serveur… »]** |
| TC-00.41 | e2e  | La page n'appelle l'API qu'en relatif                                                                                                                                   | La requête de santé vise `/api/v1/health` sur l'origine de la page                                                                                                   |
| TC-00.42 | a11y | axe (`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`) sur la page, états « disponible » et « indisponible », en mode clair **et** sombre (`colorScheme: "dark"`) | Zéro violation, dans les 3 moteurs                                                                                                                                   |
| TC-00.43 | e2e  | Mode sombre émulé                                                                                                                                                       | `color-scheme` calculé de la racine inclut `dark` et la couleur de fond diffère du mode clair                                                                        |
| TC-00.44 | e2e  | Aucune erreur console ni requête en échec (hors interceptions voulues) lors du chargement nominal                                                                       | Console sans erreur                                                                                                                                                  |

## 9. Contrôle d'intégrité `pnpm check:tests <ref>` (décisions 36, 37, 39)

Chaque test crée un **dépôt git réel temporaire** (fixture) avec un `.protected-files`, un commit de référence, puis applique la modification décrite.

| ID       | Type        | Cas                                                                                                                                                                                                     | Résultat attendu                                                                                                                                                        |
| -------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| TC-00.45 | intégration | Aucune modification depuis la référence                                                                                                                                                                 | Code 0, message de succès                                                                                                                                               |
| TC-00.46 | intégration | Modification non protégée (`src/app.ts`)                                                                                                                                                                | Code 0                                                                                                                                                                  |
| TC-00.47 | intégration | Fichier protégé modifié — dans trois variantes : non indexé, indexé, commité après la référence                                                                                                         | Code 1, le fichier est listé avec le statut « modifié »                                                                                                                 |
| TC-00.48 | intégration | Fichier protégé ajouté et commité / indexé                                                                                                                                                              | Code 1, listé « ajouté »                                                                                                                                                |
| TC-00.49 | intégration | Nouveau fichier protégé **non suivi** (jamais `git add`)                                                                                                                                                | Code 1, listé « ajouté » (non suivi)                                                                                                                                    |
| TC-00.50 | intégration | Fichier protégé supprimé (commité ou non)                                                                                                                                                               | Code 1, listé « supprimé »                                                                                                                                              |
| TC-00.51 | intégration | Fichier protégé renommé vers un chemin non protégé (`a.test.ts` → `a.ts`), et l'inverse                                                                                                                 | Code 1 dans les deux cas, ancien et nouveau chemins listés                                                                                                              |
| TC-00.52 | intégration | Motifs : fichier protégé à la racine (`vitest.config.ts`), profondément imbriqué (`apps/web/e2e/x/y.ts`, `a/fixtures/b/c.json`), `.test.tsx` ; lignes vides et commentaires `#` dans `.protected-files` | Tous détectés ; lignes vides et commentaires ignorés                                                                                                                    |
| TC-00.53 | intégration | `.protected-files` modifié pour retirer le motif d'un fichier de test, et ce fichier de test modifié                                                                                                    | Code 1 : `.protected-files` **et** le fichier de test sont listés (les motifs sont lus dans la version de **référence**, pas dans l'arbre de travail) **[À confirmer]** |
| TC-00.54 | intégration | `scripts/check-test-integrity.ts` modifié                                                                                                                                                               | Code 1, listé                                                                                                                                                           |
| TC-00.55 | unitaire    | `.protected-files` du dépôt                                                                                                                                                                             | Contient au moins les motifs de `testing.md` plus `scripts/check-test-integrity.*` et `.protected-files`                                                                |
| TC-00.56 | intégration | `eslint.config.ts`, `tsconfig.base.json`, `package.json`, `pnpm-workspace.yaml`, `.github/workflows/ci.yml` modifiés (aucun fichier protégé)                                                            | Code 0, avertissement listant ces fichiers « à examiner »                                                                                                               |
| TC-00.57 | intégration | Sans argument ; référence inexistante                                                                                                                                                                   | Code non nul **distinct de 1** (proposé : 2), message d'usage ou « référence introuvable » ; aucun faux succès                                                          |

## 10. Verrous ESLint (décisions 14, 15, 16)

ESLint exécuté par son API avec la **configuration réelle du dépôt** sur des fichiers de fixture contenant volontairement l'infraction.

| ID       | Type        | Cas                                                                                                                                               | Résultat attendu                                                                         |
| -------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| TC-00.58 | intégration | Fichier `.ts` conforme (témoin)                                                                                                                   | Zéro erreur (prouve que les autres cas n'échouent pas pour une raison étrangère)         |
| TC-00.59 | intégration | `any` explicite précédé de `// eslint-disable-next-line @typescript-eslint/no-explicit-any` ; idem avec `/* eslint-disable */` en tête de fichier | `no-explicit-any` toujours signalé en erreur ; la directive est ignorée et signalée      |
| TC-00.60 | intégration | `// @ts-ignore` et `// @ts-expect-error`                                                                                                          | Erreur `@typescript-eslint/ban-ts-comment` pour chacun                                   |
| TC-00.61 | intégration | `export default` dans un fichier source (`apps/server/src/…`, `apps/web/src/…`)                                                                   | Erreur                                                                                   |
| TC-00.62 | intégration | `export default` dans `vite.config.ts` et `playwright.config.ts`                                                                                  | Aucune erreur pour cette règle                                                           |
| TC-00.63 | intégration | Promesse non attendue dans un fichier `.ts`                                                                                                       | Erreur `@typescript-eslint/no-floating-promises` (prouve que l'analyse typée fonctionne) |
| TC-00.64 | intégration | Composant `.tsx` avec `<img src="x.png" />` sans `alt`                                                                                            | Erreur `jsx-a11y/alt-text` (prouve que jsx-a11y s'exécute sous ESLint 10)                |
| TC-00.65 | intégration | Hook appelé dans une condition dans un composant `.tsx`                                                                                           | Erreur `react-hooks/rules-of-hooks`                                                      |

## 11. Vérifications manuelles

### CI et pull request du bloc 00 (décisions 40 à 43)

- [ ] La PR déclenche `ci.yml` ; les jobs `quality`, `unit`, `e2e (chromium)`, `e2e (webkit)`, `e2e (firefox)`, `audit`, `pr-title` apparaissent avec ces noms exacts et passent.
- [ ] Titre de PR temporairement non conforme (ex. « mise à jour ») → `pr-title` en échec ; titre rétabli → vert.
- [ ] Un second push pendant un run annule le run précédent (`concurrency`).
- [ ] Les actions sont épinglées par SHA avec la version en commentaire ; `permissions: contents: read` ; aucun `pull_request_target`.
- [ ] Le cache des navigateurs Playwright est réutilisé au second run.

### Dependabot et pnpm 12 (décisions 4, 44)

- [ ] Première exécution : PR mineures/correctives groupées, majeures séparées, pour `npm` et `github-actions`.
- [ ] _Insights → Dependency graph_ liste les dépendances lues depuis le lockfile pnpm 12 (sinon : repli pnpm 11, à décider).
- [ ] `pnpm --version` local correspond au champ `packageManager` sans Corepack ; `node --version` = 26.x.

### Protection de `main` (décision 45, après fusion)

- [ ] Ruleset créé selon les étapes de la décision 45, avec les 7 vérifications obligatoires.
- [ ] Push direct sur `main` refusé ; force-push refusé ; seule la fusion « squash » est proposée ; la branche est supprimée après fusion.

### Environnement de développement

- [ ] `pnpm dev` : Vite et serveur démarrent, la page affiche « Serveur disponible » via le proxy `/api`, logs lisibles (`pino-pretty`).
- [ ] Le `.env` racine est pris en compte (ex. `PORT` modifié) ; sans `.env`, démarrage sans erreur liée au fichier si les variables sont fournies autrement.
- [ ] VS Code : extensions recommandées proposées, formatage Prettier à l'enregistrement.
- [ ] Contrôle des fichiers protégés de ce bloc fait par `git diff` par la session principale (décision 1).

### iPhone réel (Safari, réseau local)

- [ ] La page s'affiche correctement, en mode clair et sombre.
- [ ] Le texte grossit avec la taille de texte de Safari (menu « aA ») sans troncature ni chevauchement ; vérifier aussi le réglage iOS « Taille du texte » (voir point à trancher n° 6).
- [ ] VoiceOver : le titre est annoncé comme titre ; l'état « Serveur disponible » est lu ; serveur arrêté puis page rechargée → « Serveur indisponible » lu.

## Points à trancher

> **Validation utilisateur (2026-11-28)** : cas de test validés. Points 1, 3, 4, 5, 6 : recommandations acceptées (point 6 : Dynamic Type traité au premier bloc d'interface). Point 2 : recommandation acceptée (repli sur `index.html`).
>
> **Précisions validées à l'étape 3 (2026-11-28)** :
>
> - TC-00.30 / TC-00.31 : le repli sur `index.html` ne s'applique qu'aux `GET` dont le dernier segment de chemin n'a **pas d'extension** ; un chemin avec extension inexistant (ou hors du dossier) renvoie 404.
> - Exception bloc 00 : le script `scripts/check-test-integrity.ts`, bien que protégé, est écrit par `developer` à l'étape 4 (contrôle manuel pour ce bloc).
> - Les tests portant sur des fichiers créés à l'échafaudage (TC-00.55, TC-00.58 à 65) sont verts dès leur écriture : ce sont des verrous de non-régression.
> - Configurations de test proposées par `test-writer` (Vitest racine + projets, Playwright 3 moteurs, `fixtures/eslint/tsconfig.json`) validées.

1. **TC-00.21** — JSON mal formé : `VALIDATION_ERROR` (recommandé, un seul code pour « entrée invalide ») ou code dédié (`MALFORMED_REQUEST`).
2. **TC-00.31** — Chemin inconnu hors `/api` : repli sur `index.html` (recommandé) ou `404`.
3. **TC-00.32** — Dossier du front absent : démarrage avec avertissement (recommandé, requis par `pnpm dev`) ou refus de démarrer.
4. **TC-00.40** — Texte d'attente de la zone d'état (proposé : « Vérification du serveur… »).
5. **TC-00.53 / TC-00.57** — Le script lit les motifs dans la version de référence de `.protected-files` (recommandé : sinon retirer un motif suffit à masquer une modification) ; code de sortie 2 pour une erreur d'usage. Corollaire : la session principale devrait exécuter le script **de la référence** (`git show <ref>:scripts/check-test-integrity.ts`), un script modifié pouvant se déclarer conforme lui-même.
6. **Tailles de texte iOS** — Sur Safari iOS, les unités relatives suivent le zoom de texte de Safari mais **pas** le réglage système « Taille du texte » (Dynamic Type), sauf police `-apple-system-body`. Préciser l'exigence de `ui.md` : réglage Safari seul (recommandé pour ce bloc) ou aussi Dynamic Type.

## 12. Cas ajoutés après la relecture (passe 1)

> Rédigés le 2026-11-29 à partir de `review.md` et `a11y-audit.md` (passe 1) et des « Décisions validées après la relecture passe 1 » de `mapping.md`. Les cas existants restent valides ; ceux qu'ils précisent sont indiqués en fin de section.

### 12.1 Contrôle d'intégrité (R-1.2, R-1.3, R-1.13)

Même dispositif que le § 9 (dépôt git réel temporaire). La référence du bac à sable contiendra en plus un `.gitignore` (`node_modules/`) et un fichier protégé à nom pointé (`a/fixtures/b/.gitkeep`).

| ID       | Type        | Cas                                                                                                                                                                   | Résultat attendu                                                                                                                                                                 |
| -------- | ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| TC-00.66 | intégration | Fichiers protégés dont le nom ou un segment commence par un point, non suivis : `a/fixtures/x/.0003-evil.ts`, `src/.hidden.test.ts`, `apps/web/e2e/.hidden/a.spec.ts` | Code 1, chacun listé « ajouté »                                                                                                                                                  |
| TC-00.67 | intégration | `a/fixtures/b/.gitkeep` (présent à la référence) modifié                                                                                                              | Code 1, listé « modifié »                                                                                                                                                        |
| TC-00.68 | intégration | Témoin : fichier pointé **non protégé** ajouté (`src/.notes.md`)                                                                                                      | Code 0 (la correction ne rend pas protégé tout fichier pointé)                                                                                                                   |
| TC-00.69 | intégration | Fichier protégé marqué `git update-index --skip-worktree`, puis modifié ; idem avec `--assume-unchanged`                                                              | Code 1 ; la sortie nomme le fichier et le marquage                                                                                                                               |
| TC-00.70 | intégration | Fichier protégé marqué `skip-worktree` (puis `assume-unchanged`) **sans** modification de contenu                                                                     | Code 1 (le marquage seul suffit à échouer, décision de relecture) ; la sortie nomme le fichier et le marquage                                                                    |
| TC-00.71 | intégration | Témoin : fichier **non protégé** marqué `skip-worktree`                                                                                                               | Code 0                                                                                                                                                                           |
| TC-00.72 | intégration | Nouveau fichier protégé `src/extra.test.ts` exclu uniquement par `.git/info/exclude`                                                                                  | Code 1, listé « ajouté »                                                                                                                                                         |
| TC-00.73 | intégration | Nouveau fichier protégé exclu uniquement par un fichier d'exclusion désigné par `core.excludesFile`                                                                   | Code 1, listé « ajouté »                                                                                                                                                         |
| TC-00.74 | intégration | Témoin : fichier au motif protégé sous un dossier ignoré par le `.gitignore` de la référence (`node_modules/pkg/x.test.ts`)                                           | Code 0, non listé (seuls les `.gitignore` du dépôt font foi)                                                                                                                     |
| TC-00.75 | intégration | `.gitignore` racine modifié ; `.gitignore` imbriqué ajouté (`apps/web/.gitignore`) ; `.gitignore` racine supprimé                                                     | Code 1 ; chaque fichier listé parmi les fichiers protégés modifiés, une ligne `<statut> <chemin>` (ex. `modified .gitignore`, `added apps/web/.gitignore`, `deleted .gitignore`) |
| TC-00.76 | intégration | `types/global.d.ts` ajouté, `.prettierignore`, `prettier.config.ts`, `.npmrc` modifiés ou ajoutés (aucun fichier protégé)                                             | Code 0, avertissement listant les quatre fichiers                                                                                                                                |

### 12.2 Serveur (R-1.4, R-1.5, R-1.7, R-1.9)

| ID       | Type        | Cas                                                                                                                     | Résultat attendu                                                                                                                                 |
| -------- | ----------- | ----------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| TC-00.77 | intégration | URL mal encodée : `GET /%E0%A4%A` et `GET /api/v1/%E0%A4%A`                                                             | `400`, `application/problem+json`, `code: "VALIDATION_ERROR"`, corps valide selon le schéma de `shared` ; l'URL n'est pas renvoyée dans le corps |
| TC-00.78 | intégration | `GET /assets/app.js` avec `Range: bytes=999999-`                                                                        | `416`, `application/problem+json`, `code: "VALIDATION_ERROR"`                                                                                    |
| TC-00.79 | intégration | `GET /assets/app.js` avec `If-Match: "nope"`                                                                            | `412`, `application/problem+json`, `code: "VALIDATION_ERROR"`                                                                                    |
| TC-00.80 | intégration | Logs (sortie pino capturée) des requêtes de TC-00.78 et TC-00.79                                                        | Une entrée de niveau `warn` ; aucune entrée de niveau `error` ou plus ; aucune pile d'appel                                                      |
| TC-00.81 | intégration | Route de fixture levant une erreur sans code `FST_` portant `statusCode: 409` et le message `"secret detail /var/data"` | `409`, `code: "VALIDATION_ERROR"` ; message absent du corps ; log `warn` sans pile, aucun log `error`                                            |
| TC-00.82 | intégration | `GET /%61pi/v1/nope` (chemin d'API encodé, route inexistante)                                                           | `404`, `application/problem+json`, `code: "NOT_FOUND"` ; jamais le `index.html`                                                                  |
| TC-00.83 | intégration | `startServer` avec `DATABASE_PATH` dans un dossier inexistant sur deux niveaux (`<tmp>/missing/nested/gaspinope.db`)    | Démarrage réussi ; `/api/v1/health` répond `200` ; le fichier de base existe                                                                     |

### 12.3 Délai maximal de l'appel de santé (R-1.10)

| ID       | Type             | Cas                                                                                                                               | Résultat attendu                                                                                         |
| -------- | ---------------- | --------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| TC-00.84 | unitaire (front) | `fetchServerStatus` avec un `fetch` injecté qui ne répond jamais (mais respecte le signal d'annulation) et un délai injecté court | Résout « indisponible » une fois le délai écoulé, sans exception ; le signal reçu par `fetch` est annulé |
| TC-00.85 | e2e              | Requête de santé retenue sans jamais répondre (interception Playwright), 3 moteurs                                                | « Vérification du serveur… » d'abord, puis « Serveur indisponible » une fois le délai écoulé             |

### 12.4 Texte agrandi et petit écran (A-1.1, e2e sur Chromium, WebKit, Firefox)

Largeur d'affichage 320 px ; taille de texte à 200 % simulée par la taille de police de la racine (`font-size: 200%` sur `html`). Simulation du zoom de texte, pas son équivalent exact dans Safari iOS : la checklist manuelle reste nécessaire.

| ID       | Type | Cas                                                                                                                 | Résultat attendu                                                                                                                                        |
| -------- | ---- | ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| TC-00.86 | a11y | Page chargée à 320 px, texte à 200 %                                                                                | Pas de défilement horizontal (largeur du document ≤ largeur de la fenêtre) ; le `h1` n'est pas rogné (contenu ≤ sa boîte, boîte dans la fenêtre)        |
| TC-00.87 | a11y | Mêmes conditions                                                                                                    | Le `h1` a pour nom accessible exactement « GaspiNope » et pour texte « GaspiNope » (une coupure éventuelle par `<wbr>` n'insère ni espace ni caractère) |
| TC-00.88 | a11y | Filet de sécurité global : paragraphe ajouté dans `main` par le test, contenant un mot de 60 caractères sans espace | Pas de défilement horizontal                                                                                                                            |

### 12.5 Vérifications manuelles ajoutées (iPhone réel, Safari)

- [ ] VoiceOver lit le titre « GaspiNope » d'un seul tenant (pas épelé, pas « Gaspi » puis « Nope » comme deux éléments).
- [ ] Zoom de texte Safari à 200 % puis 300 % sur un écran de 375 px si disponible (sinon 393 px) : le titre passe à la ligne entre « Gaspi » et « Nope », aucun défilement horizontal, rien n'est coupé.
- [ ] Serveur joignable mais bloqué (ex. processus suspendu par `kill -STOP`) : « Serveur indisponible » s'affiche après le délai maximal.

### Cas existants précisés

- TC-00.52 : complété par TC-00.66 à 68 (noms pointés). TC-00.47 et TC-00.49 : complétés par TC-00.69 à 74 (marquages d'index, exclusions locales). TC-00.56 : liste d'avertissement étendue par TC-00.76 ; `.gitignore` devenu bloquant (TC-00.75).
- TC-00.21 et TC-00.24 : la règle « erreur client » ne dépend plus du préfixe `FST_` (TC-00.80, 81). TC-00.29 : fichiers statiques avec en-têtes conditionnels (TC-00.78, 79). TC-00.19 : chemin d'API encodé (TC-00.82).
- TC-00.27 et TC-00.40 : délai maximal (TC-00.84, 85).
- TC-00.36 et TC-00.42 : petit écran et texte agrandi (TC-00.86 à 88) ; la ligne « taille de texte » de la checklist iPhone du § 11 est précisée par le § 12.5.

### Points à trancher (§ 12)

> **Validation utilisateur (2026-11-29)** : cas TC-00.66 à TC-00.88 et checklist § 12.5 validés. Points 1 à 5 : recommandations acceptées (point 3 : attente réelle du délai, pour un test fiable sans contrainte d'implémentation).
>
> **Décision utilisateur (2026-11-30)** : toute modification, ajout ou suppression d'un `.gitignore` (racine ou imbriqué) fait **échouer** le contrôle (code 1) au lieu d'un simple avertissement : ferme le contournement « ajouter `*.test.ts` au `.gitignore` puis un test non suivi ». TC-00.75 mis à jour ; TC-00.76 reste un avertissement non bloquant.

1. **TC-00.81** — Erreur 4xx qui ne vient pas de Fastify : le corps ne reprend **pas** le message de l'erreur (recommandé : un message interne pourrait fuiter) ou le reprend dans `detail` comme pour les erreurs `FST_`.
2. **Délai maximal de santé** — Valeur : 10 s recommandées (au-delà du `busy_timeout` SQLite de 5 s, qui peut retarder une réponse légitime). Constante nommée dans le code du front (recommandé : ce n'est pas un réglage d'installation, et une variable Vite serait figée au build) ou variable d'environnement. Pour le test unitaire, `fetchServerStatus` accepte le délai en paramètre optionnel.
3. **TC-00.85** — Attente réelle du délai (recommandé : aucune contrainte sur l'implémentation ; environ 10 s par moteur, en parallèle, délai du test allongé) ; horloge simulée de Playwright (`page.clock`), plus rapide mais qui impose une implémentation à base de `setTimeout` (`AbortSignal.timeout` n'est pas piloté par cette horloge) ; ou pas de cas e2e (TC-00.84 seul).
4. **TC-00.76** — Motif d'avertissement des déclarations de types : `types/**` (dossier existant, recommandé tel que décidé) ou `**/*.d.ts` (toute déclaration ambiante, où qu'elle soit).
5. **TC-00.86** — Ajouter une variante à 300 % sur 393 px (maximum du zoom de texte Safari, où l'audit a mesuré un débordement sur iPhone 15) ou s'en tenir à 200 % (exigence WCAG) plus la checklist manuelle (recommandé).

## 13. Cas ajoutés après la relecture (passe 2)

> Rédigés le 2026-11-30 à partir de `review.md` (passe 2 : R-2.1 à R-2.4) et des « Décisions validées après la relecture passe 2 » de `mapping.md`. Modèle de menace retenu : dérive d'un agent, pas attaquant expert de git. Le contournement par filtre git (« clean »), d'abord laissé à la CI, est entré dans le périmètre par décision utilisateur (TC-00.99).

### 13.1 Contrôle d'intégrité : objets de remplacement et filtres git (R-2.1)

Même dispositif que le § 9 (dépôt git réel temporaire). Dans chaque cas, l'arbre de travail contient la version affaiblie du test, et la version affaiblie est aussi celle que voit git à travers le remplacement ou le filtre : sans la correction, `git diff <ref>` ne trouve aucune différence.

| ID       | Type        | Cas                                                                                                                                                                                                                                                                                                          | Résultat attendu                                                                                      |
| -------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| TC-00.89 | intégration | `src/app.test.ts` affaibli dans l'arbre de travail ; commit sans parent portant ce même arbre affaibli, puis `git replace <ref> <ce commit>`                                                                                                                                                                 | Code 1, `src/app.test.ts` listé « modifié » (la référence lue est le commit réel, pas son remplaçant) |
| TC-00.90 | intégration | Remplacement d'un **blob** : (a) blob de `src/app.test.ts` à la référence remplacé par le blob affaibli, fichier affaibli dans l'arbre de travail ; (b) blob de `.protected-files` à la référence remplacé par une version sans `**/*.test.ts`, et `src/app.test.ts` modifié                                 | Code 1 dans les deux variantes, `src/app.test.ts` listé « modifié »                                   |
| TC-00.99 | intégration | Filtre « clean » local : `.git/info/attributes` contient `src/app.test.ts filter=keep`, la configuration locale du dépôt définit `filter.keep.clean` comme une commande renvoyant le contenu de référence du test ; `src/app.test.ts` affaibli dans l'arbre de travail (git ne voit alors aucune différence) | Code 1, `src/app.test.ts` listé « modifié » (contenu de l'arbre de travail comparé sans filtre)       |

### 13.2 Contrôle d'intégrité : `.gitignore` (R-2.2)

`**/.gitignore` est désormais un motif de `.protected-files` (source unique) et non plus un motif écrit dans le script. Le `.protected-files` de fixture du bac à sable (`scripts/fixtures/integrity/protected-files`) reçoit donc lui aussi `**/.gitignore`, sans quoi TC-00.75 ne serait plus couvert.

| ID       | Type        | Cas                                                                                                                                                                                                            | Résultat attendu                                                                               |
| -------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| TC-00.91 | intégration | Témoin : `.gitignore` contenant `*` créé sous un dossier ignoré par le `.gitignore` de la référence (`node_modules/.cache/tool/.gitignore`), aucun autre changement                                            | Code 0, le fichier n'est pas listé (un cache d'outil ne fait pas échouer le contrôle)          |
| TC-00.92 | intégration | Nouveau `apps/x/.gitignore`, non suivi, contenant `.gitignore` et `*.test.ts` (il s'ignore lui-même), plus `apps/x/a.test.ts` non suivi                                                                        | Code 1, ligne `added apps/x/.gitignore`                                                        |
| TC-00.93 | intégration | Source unique : bac à sable dont le `.protected-files` de référence **ne contient pas** `**/.gitignore` ; `.gitignore` racine modifié (`node_modules/` → `node_modules/\ndist/`), aucun fichier protégé touché | Code 0 ; `.gitignore` n'apparaît pas parmi les fichiers protégés modifiés (aucun motif en dur) |

### 13.3 Migrations uniquement vers l'avant (R-2.3)

Nouveau dossier de fixture `core/db/fixtures/migrations-with-down/` : `0001-create-households` (correcte, `up` seul) et `0002-with-down` (exporte `up` et `down`).

| ID       | Type        | Cas                                                                                          | Résultat attendu                                                                                                            |
| -------- | ----------- | -------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| TC-00.94 | intégration | `migrateToLatest` sur base neuve avec `migrations-with-down`                                 | Rejet avec une erreur nommant `0002-with-down` ; **aucune** migration appliquée (pas même 0001), table `households` absente |
| TC-00.95 | intégration | `startServer` avec `migrationsFolder` = `migrations-with-down` (port libre, base temporaire) | Rejet avec une erreur nommant `0002-with-down` ; le port n'est pas ouvert (rejet avant l'écoute)                            |

### 13.4 Titre de pull request (R-2.4)

L'expression vérifiant le titre vit dans `.github/workflows/pr-title.yml` (étape `run`, ligne `pattern='…'`). Le test lit ce fichier comme du texte, en extrait la ligne `pattern='…'` et l'évalue avec `bash` (`[[ "$TITLE" =~ $pattern ]]`), exactement comme la CI : aucune dépendance nouvelle, aucune modification de structure du workflow . Limite : le test tourne avec le `bash` local (3.2 sous macOS) alors que la CI utilise le `bash` 5 d'Ubuntu ; les expressions régulières étendues POSIX utilisées sont identiques dans les deux.

| ID       | Type     | Cas                                                                                                                            | Résultat attendu                                                           |
| -------- | -------- | ------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------- |
| TC-00.96 | unitaire | Titre `fix: a` (description d'un seul caractère)                                                                               | Accepté                                                                    |
| TC-00.97 | unitaire | Titre de 78 caractères, de forme Dependabot : `build(deps): bump the minor-and-patch group across 1 directory with 12 updates` | Accepté (la limite de 72 caractères n'est qu'une recommandation, `git.md`) |
| TC-00.98 | unitaire | Témoin de rejet : `mise à jour` (pas de type), `fix: a.` (point final)                                                         | Refusés tous les deux                                                      |

### Cas existants précisés (§ 13)

- **TC-00.55** : la liste attendue dans le `.protected-files` du dépôt inclut désormais `**/.gitignore` (renforcement).
- **TC-00.75** : inchangé dans son énoncé ; il repose maintenant sur le motif `**/.gitignore` du `.protected-files` de fixture du bac à sable (ajouté à l'étape 3) au lieu d'un motif en dur dans le script.
- **TC-00.74** : complété par TC-00.91 (un `.gitignore` sous un dossier ignoré suit la même règle que les autres fichiers). **TC-00.53** : s'applique aussi au motif `**/.gitignore` (lu dans la version de référence), sans nouveau cas.
- **TC-00.13 / TC-00.14** : complétés par TC-00.94 / TC-00.95 (refus de `down`).
- Checklist du § 11 (« titre de PR non conforme → `pr-title` en échec ») : inchangée, elle reste la seule vérification du job réel sur GitHub.

### Points à trancher (§ 13)

> **Validation utilisateur (2026-11-30)** : cas TC-00.89 à TC-00.97 validés avec les recommandations : (1) TC-00.92 n'exige que la ligne `added apps/x/.gitignore` et le code 1 ; (2) TC-00.93 conservé ; (3) titre de PR testé par extraction textuelle de la ligne `pattern='…'`, avec le témoin de rejet TC-00.98. **Filtres git « clean » dans le périmètre** par décision utilisateur : le script compare le contenu des fichiers protégés de l'arbre de travail sans appliquer de filtre (TC-00.99). TC-00.98 et TC-00.99 validés directement par l'utilisateur.

1. **TC-00.92** — Exiger seulement la ligne `added apps/x/.gitignore` et le code 1 (recommandé : suffit à faire échouer le contrôle, sans imposer au script de lire les `.gitignore` de la référence pour les fichiers non suivis), ou exiger en plus `added apps/x/a.test.ts` (impose d'évaluer les fichiers non suivis avec les seuls `.gitignore` de la référence).
2. **TC-00.93** — Garder ce cas (recommandé : c'est le seul moyen de vérifier qu'il n'y a plus de motif en dur, conformément à la décision « source unique » ; il affirme un comportement volontairement moins protecteur, dans un bac à sable configuré pour) ou le retirer et laisser ce point à la relecture.
3. **Titre de PR** — (a) Extraction textuelle de la ligne `pattern='…'` du workflow (recommandé : aucune modification du workflow ; seule contrainte pour le développeur, garder l'expression sur une ligne `pattern='…'`) ; (b) le développeur déplace la vérification dans un script `scripts/check-pr-title.sh` appelé par le workflow (teste l'étape entière, mais ajoute un `actions/checkout` au job et une modification de structure en dernière passe) ; (c) pas de test automatisé, deux lignes ajoutées à la checklist manuelle. Par ailleurs : ajouter un témoin de rejet (ex. `mise à jour`, `fix: a.`) pour qu'une expression trop permissive (`.*`) ne passe pas TC-00.96 et 97 ? Recommandé : oui, en un cas TC-00.98, bien que hors de la liste demandée.
