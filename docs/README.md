# Documentation — index

Lire uniquement les documents utiles à la tâche en cours.

| Besoin                                                 | Document                                                   |
| ------------------------------------------------------ | ---------------------------------------------------------- |
| Comprendre le but, le périmètre V1 et ce qui est exclu | [product/vision.md](product/vision.md)                     |
| Vocabulaire métier (produit, exemplaire, emplacement…) | [product/glossary.md](product/glossary.md)                 |
| Stack, modèle de données, déploiement                  | [architecture/overview.md](architecture/overview.md)       |
| Démarrage, configuration (variables), routes d'API     | [architecture/server.md](architecture/server.md)           |
| CI, Dependabot, protection de `main`                   | [architecture/ci.md](architecture/ci.md)                   |
| Fichiers protégés, contrôle d'intégrité des tests      | [conventions/testing.md](conventions/testing.md)           |
| Savoir pourquoi un choix a été fait                    | [decisions/README.md](decisions/README.md) (index des ADR) |
| Façon de travailler (blocs, TDD, agents, garde-fous)   | [conventions/workflow.md](conventions/workflow.md)         |
| Définition d'un agent                                  | [`.claude/agents/`](../.claude/agents/)                    |
| Conventions de code, tests, commits                    | [conventions/README.md](conventions/README.md)             |
| Travailler sur un bloc précis                          | [blocks/README.md](blocks/README.md)                       |

## Organisation

```
docs/
  product/        vision, périmètre, glossaire
  architecture/   vue d'ensemble, serveur (état réel), CI
  decisions/      une décision par fichier (ADR), numérotées, jamais réécrites
  conventions/    workflow, code, tests, commits
  blocks/         un dossier par bloc : cartographie, cas de test, relecture, statut
```

## Règles de maintenance

- Une décision nouvelle = un nouvel ADR. Une décision remplacée = nouvel ADR qui la remplace, l'ancien passe au statut « Remplacée par ADR-XXXX ».
- Les documents de `product/` et `architecture/` reflètent l'état **actuel** : les mettre à jour quand un bloc les modifie.
- Garder les documents courts et ciblés : mieux vaut un fichier de plus qu'un fichier trop long.
