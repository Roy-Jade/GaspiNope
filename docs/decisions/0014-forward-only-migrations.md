# ADR-0014 — Migrations uniquement vers l'avant

- **Statut** : Acceptée
- **Date** : 2026-11-29

## Contexte

Les migrations sont appliquées automatiquement au démarrage du serveur (`data.md`). Kysely accepte une fonction `down` facultative par migration, que rien n'exécuterait ni ne testerait.

## Décision

- Une migration n'exporte **que** `up`. Une migration exportant `down` est refusée : `migrateToLatest` échoue avant d'en appliquer aucune, et le serveur ne démarre pas.
- Une erreur se corrige par une **nouvelle** migration, jamais par un retour arrière (et une migration fusionnée dans `main` n'est jamais modifiée).
- Chaque migration s'exécute dans sa propre transaction : une migration en échec ne laisse aucune trace, les précédentes restent appliquées.

## Raisons

- Un `down` jamais exécuté est du code mort non testé, qui donne une fausse impression de sécurité.
- Le retour arrière d'une installation passe par la sauvegarde de la base (`data.md`), pas par des migrations inverses.

## Conséquences

- Limite acceptée : Kysely enregistre une migration juste après le `COMMIT` de sa transaction ; un arrêt brutal à cet instant précis la laisserait appliquée mais non enregistrée.
- Les migrations vivent dans `apps/server/src/core/db/migrations/NNNN-short-name.ts`.
