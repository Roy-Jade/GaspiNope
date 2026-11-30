# Workflow

Voir ADR-0010 (méthode) et ADR-0011 (agents et garde-fous).

## Orchestration

Les agents sont définis dans [`.claude/agents/`](../../.claude/agents/). Un agent ne pouvant pas en lancer un autre, **la session principale orchestre** : elle lance chaque agent, transmet ses livrables à l'utilisateur, recueille les décisions et enchaîne. L'utilisateur n'échange qu'avec la session principale.

| Agent           | Étape                  | Écrit                                                                         |
| --------------- | ---------------------- | ----------------------------------------------------------------------------- |
| `cartographer`  | 1                      | `mapping.md`                                                                  |
| `test-writer`   | 2, 3, 5 (nouveaux cas) | `test-cases.md`, fichiers protégés (voir [testing.md](testing.md))            |
| `developer`     | 4, corrections         | code applicatif, jamais les fichiers protégés                                 |
| `reviewer`      | 5                      | `review.md`                                                                   |
| `a11y-auditor`  | 5 (blocs d'interface)  | `a11y-audit.md`                                                               |
| `documentarian` | 6                      | `docs/` (hors archives des blocs), `status.md`, brouillons de commit et de PR |

## Cycle d'un bloc

0. **Branche** — l'utilisateur crée `block/NN-short-name` depuis `main`.
1. **Cartographie** (`cartographer`) — périmètre, impacts, dépendances, décisions numérotées avec recommandations.
   → L'utilisateur indique les décisions qu'il change ; le reste est validé. _Commit._
2. **Cas de test** (`test-writer`) — cas `TC-NN.x`, dont checklist manuelle iPhone si pertinent.
   → Validation par l'utilisateur. _Commit._
3. **Tests rouges** (`test-writer`) — tests écrits, échouant pour la bonne raison. _Commit_ — c'est la **référence du contrôle d'intégrité**.
4. **Code** (`developer`) — jusqu'à ce que les tests passent.
   → **Contrôle d'intégrité** par la session principale : script exécuté dans sa version de la référence (voir [testing.md](testing.md#contrôle-dintégrité)). Code 1 = arrêt et rapport à l'utilisateur. _Commit._
5. **Relecture** (`reviewer`, + `a11y-auditor` si interface ; + `/security-review` pour les blocs sensibles).
   - Rapport → décisions de l'utilisateur sur chaque point → passe de correction (`developer`) → contrôle d'intégrité → nouvelle relecture.
   - **Un comportement nouveau ou modifié demande d'abord de nouveaux cas de test** : `test-writer` les ajoute à `test-cases.md` (nouvelle section par passe) → validation par l'utilisateur → tests rouges → _commit_, qui devient la **nouvelle référence d'intégrité** pour la passe de correction suivante. Le développeur ne livre jamais un comportement non couvert par un cas validé.
   - **Au plus 3 passes de correction.** La 3e est la dernière : s'il reste des points (bloquants ou non) après elle, arrêt et rapport à l'utilisateur, qui décide.
   - Les points mineurs peuvent être reportés sur décision de l'utilisateur (consignés dans `status.md`). _Commit._
6. **Clôture** (`documentarian`) — docs à jour, ADR éventuels, `status.md`, message de commit et description de PR. _Commit._
7. **Fusion** — l'utilisateur ouvre la pull request et la fusionne (squash) une fois la CI verte. Les vérifications manuelles (iPhone, CI) sont reportées dans `status.md`.

Toute décision prise en cours de bloc est ajoutée en tête de `mapping.md` (« Décisions validées après … ») avant de passer à la suite.

## Fichiers d'un bloc

`docs/blocks/NN-nom-du-bloc/` : `mapping.md`, `test-cases.md`, `review.md`, `a11y-audit.md` (si interface), `status.md`.

## Garde-fous (tous agents)

- **Tests intouchables** par le développeur, y compris par contournement indirect. Vérifié par script (modèle de menace : [ADR-0012](../decisions/0012-test-integrity-threat-model.md)) puis par `reviewer`, et par la CI sur clone neuf.
- **Règles d'ignorance** : un `.gitignore` ajouté, modifié ou supprimé fait échouer le contrôle d'intégrité ; un besoin de nouvelle règle est soumis à l'utilisateur.
- **Configuration de test** : toute modification est proposée à l'utilisateur, jamais appliquée directement.
- **Aucune désactivation de contrôle** (`eslint-disable`, `@ts-ignore`, `@ts-expect-error`, `as any`, règle ou seuil assoupli, `.skip`, sécurité retirée) sans accord explicite de l'utilisateur. Verrous déterministes en place : ESLint ignore et signale tout commentaire `eslint-disable` (`noInlineConfig`), interdit `@ts-ignore` / `@ts-expect-error` et `any` explicite ; aucun avertissement toléré.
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
