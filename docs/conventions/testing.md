# Tests

## Principes

- **TDD** : les cas de test sont définis et validés par l'utilisateur avant tout code (voir [workflow.md](workflow.md)).
- L'agent développeur **ne modifie jamais les tests**. Si un test lui paraît faux, il le signale ; la correction repasse par l'agent rédacteur de tests et la validation de l'utilisateur.
- On ne simule (mock) que ce qu'on ne peut pas faire autrement.
- Pas de pourcentage de couverture imposé : ce qui compte, c'est que tous les cas validés soient couverts.

## Fichiers protégés

Ces fichiers appartiennent à l'agent `test-writer`. L'agent `developer` ne les crée, modifie, déplace ni supprime jamais. Cette liste est la **source unique** utilisée par les agents et par le script de contrôle d'intégrité.

- `**/*.test.ts`, `**/*.test.tsx`
- `apps/web/e2e/**`
- `**/fixtures/**`
- `**/test-utils/**`
- `**/vitest.config.*`, `**/vitest.workspace.*`, `**/playwright.config.*`

Toute modification de la **configuration de test** (Vitest, Playwright), quel qu'en soit l'auteur, est soumise à l'utilisateur avant d'être appliquée.

**Contrôle d'intégrité** : après chaque passe du développeur, un script compare les fichiers protégés au commit des tests rouges ; toute différence fait échouer le contrôle. (Script à créer dans le bloc 00.)

## Outils et emplacement

| Type                      | Outil                                                             | Emplacement                         |
| ------------------------- | ----------------------------------------------------------------- | ----------------------------------- |
| Unitaire, intégration     | Vitest                                                            | `*.test.ts(x)` à côté du code testé |
| Bout en bout (e2e)        | Playwright, sur Chromium, WebKit et Firefox                       | `apps/web/e2e/`                     |
| Accessibilité automatisée | axe-core via Playwright                                           | dans les tests e2e                  |
| Manuel                    | Checklist iPhone réel (caméra, installation PWA, push, VoiceOver) | `docs/blocks/NN-…/status.md`        |

## Écriture

- Descriptions en anglais, formulées comme un comportement : `it("marks item as consumed and logs an event")`.
- Chaque test référence l'identifiant du cas validé dans `docs/blocks/NN-…/test-cases.md` (ex. `// TC-03.2`).
- Structure Arrange / Act / Assert, un seul comportement par test.

## Dépendances des tests

- **Base de données** : SQLite réelle en mémoire, une base neuve par test. Pas de simulation de la base.
- **Services externes** (Open Food Facts, push) : simulés à partir de réponses réelles enregistrées (fixtures). Les tests ne dépendent pas d'Internet.
- **Date du jour** : toujours injectée ou figée dans les tests (jamais l'horloge réelle).

## Limites connues

- Playwright WebKit ≠ Safari iOS. Tout ce qui touche à la caméra, l'installation PWA, le push et VoiceOver passe par la checklist manuelle sur iPhone.
- axe-core ne détecte qu'une partie des problèmes d'accessibilité (contraste, attributs manquants…). Le reste (ordre de lecture, pertinence des libellés, parcours au lecteur d'écran) relève de la relecture.
