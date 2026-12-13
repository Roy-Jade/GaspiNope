# ADR-0015 — Politique des erreurs HTTP

- **Statut** : Acceptée
- **Date** : 2026-11-29

## Contexte

`api.md` impose le format Problem Details (RFC 9457) avec un `code` métier stable. Au bloc 00, la relecture a montré que des erreurs venaient d'ailleurs que du code applicatif : Fastify (JSON mal formé, corps trop gros, URL mal encodée avant routage), `@fastify/static` et `@fastify/send` (412, 416, chemins non canoniques), sans format commun ni statut toujours juste.

## Décision

- Toute réponse d'erreur est en `application/problem+json`, avec un `code` de `packages/shared` (`errorCodeSchema`). Codes de base : `NOT_FOUND`, `VALIDATION_ERROR`, `INTERNAL_ERROR`, `DATABASE_UNAVAILABLE`.
- **Toute erreur portant un statut 4xx est une erreur client** : statut d'origine conservé, code `VALIDATION_ERROR` (un seul code pour « entrée invalide », JSON mal formé compris), sauf 404 → `NOT_FOUND`.
- Le message de l'erreur n'est renvoyé dans `detail` que pour les erreurs propres à Fastify (code `FST_…`) et les erreurs de validation Zod ; tout autre message peut contenir des données internes et reste dans les logs.
- Erreur client : log de niveau **avertissement**, sans pile. Erreur imprévue : `500 INTERNAL_ERROR` générique, détail et pile dans les logs (niveau erreur).
- Chemin sortant du dossier du front : **404** `NOT_FOUND`, pas 403 (qui révélerait l'existence d'une ressource). URL mal encodée : `400 VALIDATION_ERROR`, sans renvoyer l'URL.
- Erreur métier attendue : levée par `AppError(code, status, { detail })` ; `detail` est envoyé au client.

## Raisons

- Le front ne traduit que des codes : un format unique, même pour les erreurs des dépendances.
- Un 500 pour une faute du client fausse le diagnostic, et des logs d'erreur déclenchables par n'importe quel client noient les vraies pannes.
- Ne jamais exposer de message interne (chemin, requête SQL) à un client.

## Conséquences

- Un bloc qui a besoin d'un code plus précis (`ITEM_NOT_FOUND`…) l'ajoute à `errorCodeSchema` et le lève par `AppError`.
- Une requête au JSON mal formé reçoit 400 même sur une route inexistante (l'analyse du corps précède la recherche de route) : accepté.
