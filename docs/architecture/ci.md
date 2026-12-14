# CI, Dependabot et protection de `main`

> État au bloc 00. Fichiers commentés ligne à ligne : s'y reporter pour le détail.

## Workflows

| Fichier                          | Déclencheurs                                                               | Jobs (= noms des vérifications)                                               |
| -------------------------------- | -------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `.github/workflows/ci.yml`       | `pull_request` vers `main`, `push` sur `main`                              | `quality`, `unit`, `e2e (chromium)`, `e2e (webkit)`, `e2e (firefox)`, `audit` |
| `.github/workflows/pr-title.yml` | `pull_request` vers `main` : `opened`, `edited`, `synchronize`, `reopened` | `pr-title`                                                                    |

- **`quality`** : `pnpm format:check`, `pnpm lint`, `pnpm typecheck`.
- **`unit`** : `pnpm test` (Vitest, SQLite réelle).
- **`e2e`** : matrice des 3 moteurs, `fail-fast: false` ; navigateurs mis en cache par moteur et version de Playwright, dépendances système installées à chaque fois (`--with-deps`) ; `pnpm test:e2e --project=<moteur>` ; rapport HTML et traces publiés en artefact (7 jours) en cas d'échec.
- **`audit`** : `pnpm audit` affiché, puis échec sur `high` et `critical` (`--audit-level high`), dépendances de prod et de dev ; sans installation.
- **`pr-title`** : le titre devient le commit sur `main` (squash) ; expression Conventional Commits avec les types de [git.md](../conventions/git.md), sans point final, description d'un caractère acceptée. La limite de 72 caractères n'est **pas** vérifiée (recommandation seulement : les titres groupés de Dependabot la dépassent). Le titre passe par une variable d'environnement (pas d'injection de script). L'expression doit rester sur une seule ligne `pattern='…'` : le test `scripts/pr-title.test.ts` l'extrait du fichier. Workflow séparé de `ci.yml` pour se relancer à la modification du titre sans relancer les tests.

## Action composite `.github/actions/setup`

Utilisée par chaque job de `ci.yml` (après `actions/checkout`) : Node depuis `.nvmrc` (`actions/setup-node`), **pnpm installé via npm** à la version du champ `packageManager` (ADR-0013), cache du store pnpm indexé sur `pnpm-lock.yaml`, `pnpm install --frozen-lockfile`. Entrée `install: "false"` pour ne pas installer les dépendances (job `audit`).

## Sécurité des workflows

- `permissions: contents: read` partout (moindre privilège) ; `persist-credentials: false` au checkout.
- Jamais de déclencheur `pull_request_target` (il donnerait accès en écriture et aux secrets au code d'un fork).
- Actions tierces **épinglées par SHA de commit**, version en commentaire, mises à jour par Dependabot.
- `concurrency` : sur une PR, un nouveau push annule l'exécution en cours. Sur `main`, une exécution en cours n'est jamais annulée, mais GitHub ne garde qu'une exécution en attente par groupe : le dernier commit de `main` est toujours vérifié, pas forcément chaque fusion.
- Le contrôle d'intégrité des tests ne tourne pas en CI ; la CI exécute les tests commités sur un clone neuf (seconde ligne de défense, ADR-0012).

## Dependabot (`.github/dependabot.yml`)

- Écosystèmes `npm` (lit `pnpm-lock.yaml` et le catalogue) et `github-actions` (workflows et action composite).
- Hebdomadaire ; refroidissement de 3 jours (aligné sur `minimumReleaseAge`) ; mises à jour mineures et correctives groupées (`minor-and-patch`), majeures séparées.
- Titres préfixés `build(deps)` (npm) et `ci(deps)` (actions), conformes à `pr-title`.
- Le graphe de dépendances (_Insights → Dependency graph_) est **désactivé par défaut** : l'activer à la main (_Settings → Advanced Security_). Il lit bien le lockfile pnpm 12 (vérifié le 2026-12-14).

## Protection de `main` (manuelle, après la première exécution de la CI)

À configurer par l'utilisateur après fusion du bloc 00 (décision 45 de `docs/blocks/00-foundation/mapping.md`) : _Settings → Rules → Rulesets_, branche par défaut, _Restrict deletions_, _Block force pushes_, _Require a pull request before merging_ (0 approbation), _Require status checks to pass_ (les 7 vérifications ci-dessus), _Require linear history_ ; _Settings → General_ : squash merge seul, _Automatically delete head branches_.

## Pas encore en place

- Publication de l'image Docker sur tag `vX.Y.Z`, changelog, outil de release : bloc « Livraison ».
