# Tests

## Principes

- **TDD** : les cas de test sont définis et validés par l'utilisateur avant tout code (voir [workflow.md](workflow.md)).
- L'agent développeur **ne modifie jamais les tests**. Si un test lui paraît faux, il le signale ; la correction repasse par l'agent rédacteur de tests et la validation de l'utilisateur.
- On ne simule (mock) que ce qu'on ne peut pas faire autrement.
- Pas de pourcentage de couverture imposé : ce qui compte, c'est que tous les cas validés soient couverts.

## Fichiers protégés

Ces fichiers appartiennent à l'agent `test-writer`. L'agent `developer` ne les crée, modifie, déplace ni supprime jamais.

**Source unique : le fichier [`.protected-files`](../../.protected-files)** à la racine du dépôt (un motif glob par ligne, lignes vides et `#` ignorés), lu par les agents et par le script de contrôle d'intégrité. Pour mémoire, il contient au bloc 00 :

- tests : `**/*.test.ts`, `**/*.test.tsx`, `apps/web/e2e/**`, `**/fixtures/**`, `**/test-utils/**` ;
- configuration de test : `**/vitest.config.*`, `**/vitest.workspace.*` (motif historique, sans effet depuis Vitest 4), `**/playwright.config.*` ;
- règles d'ignorance : `**/.gitignore` — tout ajout, modification ou suppression d'un `.gitignore`, racine ou imbriqué, **fait échouer** le contrôle (il décide quels fichiers non suivis le contrôle voit) ;
- le contrôle lui-même : `scripts/check-test-integrity.*`, `.protected-files`.

En cas d'écart entre cette liste et le fichier, **le fichier fait foi**. Les noms commençant par un point sont couverts comme les autres.

Toute modification de la **configuration de test** (Vitest, Playwright), de `.protected-files`, du script de contrôle ou d'un `.gitignore`, quel qu'en soit l'auteur, est soumise à l'utilisateur avant d'être appliquée.

**Fichiers sensibles** (non protégés, avertissement non bloquant du script, à examiner par `reviewer`) : `**/eslint.config.*`, `**/tsconfig*.json`, `**/package.json`, `pnpm-workspace.yaml`, `.github/**`, `types/**`, `.prettierignore`, `**/prettier.config.*`, `**/.npmrc`. Cette liste est dans le script (`SENSITIVE_PATTERNS`).

## Contrôle d'intégrité

`scripts/check-test-integrity.ts` compare l'arbre de travail (commits, index, modifications non indexées, fichiers non suivis) au **commit des tests rouges** (la référence) et échoue si un fichier protégé diffère ou est marqué `skip-worktree` / `assume-unchanged`. Codes de sortie : 0 conforme, 1 fichier protégé modifié, 2 erreur d'usage ou référence introuvable.

Après chaque passe de `developer`, la session principale l'exécute **dans sa version de la référence**, depuis la racine du dépôt (un script modifié pourrait se déclarer conforme lui-même) :

```sh
git show <ref>:scripts/check-test-integrity.ts > "$TMPDIR/check-test-integrity.ts"
node "$TMPDIR/check-test-integrity.ts" <ref>
```

Modèle de menace, protections en place et limites : [ADR-0012](../decisions/0012-test-integrity-threat-model.md). Le contrôle ne tourne pas en CI ; la CI, qui exécute les tests commités sur un clone neuf, est la seconde ligne de défense.

## Outils et emplacement

| Type                      | Outil                                                             | Emplacement                                                          |
| ------------------------- | ----------------------------------------------------------------- | -------------------------------------------------------------------- |
| Unitaire, intégration     | Vitest                                                            | `*.test.ts(x)` à côté du code testé                                  |
| Bout en bout (e2e)        | Playwright, sur Chromium, WebKit et Firefox                       | `apps/web/e2e/`                                                      |
| Accessibilité automatisée | axe-core via Playwright                                           | dans les tests e2e                                                   |
| Manuel                    | Checklist iPhone réel (caméra, installation PWA, push, VoiceOver) | `test-cases.md` / `a11y-audit.md` du bloc, résultat dans `status.md` |

Configuration en place (bloc 00) :

- **Vitest** : `vitest.config.ts` racine déclarant les projets `apps/server`, `apps/web`, `packages/shared` (chacun avec son `vitest.config.ts`) et `tooling` (tests à la racine et sous `scripts/`). `pnpm test` lance tout.
- **Playwright** (`apps/web/playwright.config.ts`) : projets `chromium` (Pixel 7), `webkit` (iPhone 15), `firefox` (393 px de large) ; le `webServer` construit le front et lance le vrai serveur Fastify sur une base temporaire (port `E2E_PORT`, 3100 par défaut). Aucune nouvelle tentative (`retries: 0`) ; `.only` interdit en CI. `pnpm test:e2e` (navigateurs installés par `pnpm e2e:install`).
- **axe** : balises `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`, zéro violation, sur chaque page testée, dans les 3 moteurs.
- Pas encore d'environnement DOM simulé ni de Testing Library : prévus au premier bloc d'interface.

## Écriture

- Descriptions en anglais, formulées comme un comportement : `it("marks item as consumed and logs an event")`.
- Chaque test référence l'identifiant du cas validé dans `docs/blocks/NN-…/test-cases.md` (ex. `// TC-03.2`).
- Structure Arrange / Act / Assert, un seul comportement par test.

## Dépendances des tests

- **Base de données** : SQLite réelle en mémoire, une base neuve par test. Pas de simulation de la base. Exception : un fichier temporaire quand le comportement testé n'existe pas en mémoire (mode WAL, démarrage réel du serveur).
- **Services externes** (Open Food Facts, push) : simulés à partir de réponses réelles enregistrées (fixtures). Les tests ne dépendent pas d'Internet.
- **Date du jour** : toujours injectée ou figée dans les tests (jamais l'horloge réelle).

## Limites connues

- Playwright WebKit ≠ Safari iOS. Tout ce qui touche à la caméra, l'installation PWA, le push et VoiceOver passe par la checklist manuelle sur iPhone.
- axe-core ne détecte qu'une partie des problèmes d'accessibilité (contraste, attributs manquants…). Le reste (ordre de lecture, pertinence des libellés, parcours au lecteur d'écran) relève de la relecture.
