# ADR-0002 — SQLite comme base de données

- **Statut** : Acceptée
- **Date** : 2026-11-28

## Contexte

Une base par foyer, quelques utilisateurs, volume faible (au plus quelques milliers d'exemplaires). L'utilisateur connaît PostgreSQL mais pas SQLite.

## Décision

SQLite (mode WAL), accédé via `better-sqlite3` et un ORM / query builder léger, avec migrations versionnées.

## Raisons

- Un simple fichier : pas de service à installer ni administrer, idéal en auto-hébergement.
- Sauvegarde par copie du fichier.
- Largement suffisant en performances et en concurrence (WAL) pour un foyer.

## Conséquences

- Le schéma doit rester portable autant que possible (migration future vers PostgreSQL non exclue, mais non prévue).
- Ouvre la voie au futur mode solo (SQLite en WASM dans le navigateur).
