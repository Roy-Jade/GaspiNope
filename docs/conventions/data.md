# Données : base, migrations, dates

## Nommage

- Tables au pluriel, en `snake_case` : `items`, `locations`.
- Colonnes en `snake_case` : `expires_on`, `created_at`. Kysely les expose en `camelCase` dans le code (`CamelCasePlugin`).
- Les types des tables sont déclarés à la main dans l'interface `Database` (`apps/server/src/core/db/database.ts`), à côté de chaque migration (ADR-0013).

## Migrations

- Fichiers `apps/server/src/core/db/migrations/NNNN-short-name.ts`, appliqués dans l'ordre des noms, automatiquement au démarrage du serveur, avant l'ouverture du port ; une migration en échec empêche le démarrage.
- **Uniquement vers l'avant** (ADR-0014) : une migration n'exporte que `up` ; une migration exportant `down` est refusée.
- Chaque migration s'exécute dans sa propre transaction.
- **Une migration fusionnée dans `main` n'est jamais modifiée** : on en ajoute une nouvelle.
- Suivi par les tables techniques de Kysely (`kysely_migration`, `kysely_migration_lock`).

## Réglages SQLite (appliqués à l'ouverture, `openDatabase`)

| Réglage        | Valeur   | Raison                                                                                   |
| -------------- | -------- | ---------------------------------------------------------------------------------------- |
| `foreign_keys` | `ON`     | Désactivées par défaut dans SQLite : sans ça, les clés étrangères ne sont pas vérifiées. |
| `journal_mode` | `WAL`    | Lectures et écriture simultanées sans blocage.                                           |
| `busy_timeout` | `5000`   | Attendre un verrou au lieu d'échouer immédiatement.                                      |
| `synchronous`  | `NORMAL` | Recommandé avec WAL : bon compromis sécurité / performance.                              |

## Sauvegarde

- Ne jamais copier le fichier pendant que le serveur écrit : utiliser la sauvegarde à chaud de SQLite (`VACUUM INTO` ou API de backup), exposée par une commande documentée (pas encore fournie : bloc « Livraison » ou dédié).

## Dates et fuseaux horaires

| Donnée                                        | Format                                       | Exemple                |
| --------------------------------------------- | -------------------------------------------- | ---------------------- |
| Date de péremption, d'ouverture               | Date calendaire **sans heure**, `YYYY-MM-DD` | `2026-12-12`           |
| Horodatages techniques (création, mouvements) | ISO 8601 **UTC**                             | `2026-11-28T09:57:00Z` |

- Une date calendaire n'est jamais convertie en horodatage (risque de décalage d'un jour).
- « Aujourd'hui » (périmé, bientôt périmé) est calculé dans le **fuseau du foyer**, fourni par la variable d'environnement `TZ` (ex. `Europe/Paris`) — ni celui du serveur par défaut, ni celui du téléphone. Variable pas encore en place : premier bloc manipulant des dates de péremption.
