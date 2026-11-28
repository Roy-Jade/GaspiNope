# Workflow

Voir ADR-0010 (méthode) et ADR-0011 (agents et garde-fous).

## Orchestration

Les agents sont définis dans [`.claude/agents/`](../../.claude/agents/). Un agent ne pouvant pas en lancer un autre, **la session principale orchestre** : elle lance chaque agent, transmet ses livrables à l'utilisateur, recueille les décisions et enchaîne. L'utilisateur n'échange qu'avec la session principale.

| Agent           | Étape                 | Écrit                                                                         |
| --------------- | --------------------- | ----------------------------------------------------------------------------- |
| `cartographer`  | 1                     | `mapping.md`                                                                  |
| `test-writer`   | 2, 3                  | `test-cases.md`, fichiers protégés (voir [testing.md](testing.md))            |
| `developer`     | 4, corrections        | code applicatif, jamais les fichiers protégés                                 |
| `reviewer`      | 5                     | `review.md`                                                                   |
| `a11y-auditor`  | 5 (blocs d'interface) | `a11y-audit.md`                                                               |
| `documentarian` | 6                     | `docs/` (hors archives des blocs), `status.md`, brouillons de commit et de PR |

## Cycle d'un bloc

0. **Branche** — l'utilisateur crée `block/NN-short-name` depuis `main`.
1. **Cartographie** (`cartographer`) — périmètre, impacts, dépendances, décisions numérotées avec recommandations.
   → L'utilisateur indique les décisions qu'il change ; le reste est validé. _Commit._
2. **Cas de test** (`test-writer`) — cas `TC-NN.x`, dont checklist manuelle iPhone si pertinent.
   → Validation par l'utilisateur. _Commit._
3. **Tests rouges** (`test-writer`) — tests écrits, échouant pour la bonne raison. _Commit_ — c'est la **référence du contrôle d'intégrité**.
4. **Code** (`developer`) — jusqu'à ce que les tests passent.
   → Contrôle d'intégrité des fichiers protégés (script). _Commit._
5. **Relecture** (`reviewer`, + `a11y-auditor` si interface ; + `/security-review` pour les blocs sensibles).
   - Rapport → passe de correction (`developer`) → contrôle d'intégrité → nouvelle relecture.
   - **Au plus 3 passes de correction.** S'il reste des points bloquants après la 3e, arrêt et rapport à l'utilisateur, qui décide.
   - Les points mineurs peuvent être reportés sur décision de l'utilisateur. _Commit._
6. **Clôture** (`documentarian`) — docs à jour, ADR éventuels, `status.md`, message de commit et description de PR. _Commit._
7. **Fusion** — l'utilisateur ouvre la pull request et la fusionne (squash) une fois la CI verte.

## Fichiers d'un bloc

`docs/blocks/NN-nom-du-bloc/` : `mapping.md`, `test-cases.md`, `review.md`, `a11y-audit.md` (si interface), `status.md`.

## Garde-fous (tous agents)

- **Tests intouchables** par le développeur, y compris par contournement indirect. Vérifié par script puis par `reviewer`.
- **Configuration de test** : toute modification est proposée à l'utilisateur, jamais appliquée directement.
- **Aucune désactivation de contrôle** (`eslint-disable`, `@ts-ignore`, `@ts-expect-error`, `as any`, règle ou seuil assoupli, `.skip`, sécurité retirée) sans accord explicite de l'utilisateur.
- **Imprévu = arrêt** : dépendance ou décision absente de la cartographie → question à l'utilisateur, pas de choix unilatéral.
- **Blocage = rapport** : après plusieurs tentatives infructueuses, un agent s'arrête et rend compte plutôt que d'essayer des voies détournées.

## Git

Voir [git.md](git.md). Un commit par étape (proposé par la session principale) ; le squash merge garde `main` propre.

## Accompagnement pédagogique

L'utilisateur souhaite progresser sur les sujets suivants. Les expliquer **en situation**, sur le code du projet, au moment où ils apparaissent :

- **CI / GitHub Actions** (priorité) : détailler toute création ou modification de workflow.
- **Pull requests** : déroulé, relecture, squash merge.
- ESLint et Prettier en pratique.
- Playwright.
- Validation Zod partagée front / back.
- Fastify (et Hono) par rapport à Express.
- CSS Modules.
- Logs structurés, gestion des erreurs.

## Évolutions possibles

- Hook Claude Code bloquant l'écriture des fichiers protégés par `developer`, si le contrôle a posteriori s'avère insuffisant à l'usage.
