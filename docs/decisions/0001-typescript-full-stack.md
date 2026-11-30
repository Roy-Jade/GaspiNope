# ADR-0001 — TypeScript de bout en bout (React / Node)

- **Statut** : Acceptée
- **Date** : 2026-11-28

## Contexte

L'utilisateur maîtrise React/Node en TypeScript (et un peu Python/FastAPI). Le code est écrit par Claude, mais l'utilisateur doit pouvoir le relire et le reprendre. Une alternative Go ou Rust (binaire unique, ~10-20 Mo de RAM contre ~60-100 Mo pour Node) a été examinée.

## Décision

TypeScript pour le front (React + Vite) et le back (Node LTS + Fastify), en monorepo avec un paquet partagé (types et schémas Zod).

## Raisons

- Code relisible et maintenable par l'utilisateur.
- Types et validation partagés front/back : une source de vérité, moins de bugs d'interface.
- Les cibles matérielles (Pi 4/5, NAS, mini-PC, VM Freebox) supportent Node sans difficulté ; le gain de Go/Rust ne serait décisif que sur du très petit matériel.
- Fastify plutôt qu'Express : validation de schémas intégrée, meilleures performances, bon support TypeScript, Express étant vieillissant.

## Conséquences

- Une réécriture du serveur en Go ou Rust reste envisageable plus tard si le besoin apparaît (l'API et le schéma de base restent les contrats).
- Points pédagogiques à expliquer au fil des blocs : Playwright, Zod partagé, Fastify vs Express.
