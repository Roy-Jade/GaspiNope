# Serveur et front : état actuel

> État au bloc 00 (squelette traversant). Mis à jour à chaque bloc qui change routes, configuration ou démarrage.

## Démarrage (`apps/server/src/main.ts` → `server.ts`)

1. Lecture et validation de la configuration (`loadConfig(process.env)`, schéma Zod). Invalide → message listant chaque variable fautive sur la sortie d'erreur, code de sortie 1, sans pile.
2. Création du dossier parent de `DATABASE_PATH` s'il manque, ouverture de SQLite avec les réglages de [data.md](../conventions/data.md).
3. Migrations en attente appliquées ([data.md](../conventions/data.md#migrations), ADR-0014). Échec → le serveur ne démarre pas, le port n'est jamais ouvert.
4. Construction de l'application Fastify (`buildApp`, testable sans port par `inject()`), puis écoute.
5. Arrêt propre sur `SIGTERM` / `SIGINT` : fermeture de Fastify puis de la base (ce qui supprime les fichiers `-wal` / `-shm`) ; abandon au bout de 10 s.

Lancement : `node --env-file-if-exists=../../.env src/main.ts` (`.env` racine chargé nativement par Node, sans `dotenv`).

## Configuration

Variables d'environnement du serveur (modèle commenté : `.env.example`). Aucune variable `VITE_*` : le front appelle `/api` en relatif.

| Variable        | Défaut             | Rôle                                                                           |
| --------------- | ------------------ | ------------------------------------------------------------------------------ |
| `HOST`          | `0.0.0.0`          | Interface d'écoute                                                             |
| `PORT`          | `3000`             | Port HTTP (entier 1–65535) ; lu aussi par le proxy de Vite en dev              |
| `LOG_LEVEL`     | `info`             | Niveau pino : `fatal`, `error`, `warn`, `info`, `debug`, `trace`, `silent`     |
| `DATABASE_PATH` | aucun, obligatoire | Fichier SQLite ; chemin relatif résolu depuis le dossier de travail du serveur |
| `WEB_DIST_PATH` | `../web/dist`      | Build du front servi par Fastify ; absent → avertissement, API seule           |

Variable propre aux tests : `E2E_PORT` (port du serveur lancé par Playwright, 3100 par défaut).

## Routes

| Méthode      | Chemin                                                                       | Réponse                                                                                                                            |
| ------------ | ---------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `GET`        | `/api/v1/health`                                                             | `200 {"status":"ok"}` après `SELECT 1` (schéma `healthResponseSchema` de `shared`) ; base injoignable → `503 DATABASE_UNAVAILABLE` |
| tout         | autre chemin sous `/api`                                                     | `404 NOT_FOUND`                                                                                                                    |
| `GET`/`HEAD` | fichier du build du front                                                    | le fichier (`@fastify/static`)                                                                                                     |
| `GET`/`HEAD` | hors `/api`, dernier segment sans extension, inexistant                      | `index.html` (repli pour un futur routeur côté client)                                                                             |
| tout         | autre (fichier avec extension absent, chemin hors du dossier, autre méthode) | `404 NOT_FOUND`                                                                                                                    |

Le chemin est décodé avant de décider s'il relève de l'API (`/%61pi/v1/nope` → 404 Problem Details). La réponse de santé ne divulgue ni version, ni durée de fonctionnement, ni chemin.

## Erreurs et validation

- Toute erreur → Problem Details (ADR-0015, [api.md](../conventions/api.md)). Erreur métier : lever `AppError(code, status, { detail })` (`core/errors/problem.ts`).
- Validation Zod par un adaptateur maison (`core/http/zod-type-provider.ts`) : entrée invalide → `400 VALIDATION_ERROR` ; réponse non conforme à son schéma → jamais envoyée (erreur 500), clés inconnues retirées. Les routes déclarent `schema` avec des schémas de `packages/shared` et `withTypeProvider<ZodTypeProvider>()`.

## Organisation du code

```
apps/server/src/
  main.ts            point d'entrée (config, démarrage, signaux)
  server.ts          startServer : base, migrations, écoute
  app.ts             buildApp : Fastify, Zod, erreurs, routes /api/v1, front
  core/config/       loadConfig (schéma Zod)
  core/db/           openDatabase, migrateToLatest, migrations/
  core/errors/       Problem Details, gestionnaire d'erreurs
  core/http/         service du front, adaptateur Zod
  modules/health/    route et accès base de la santé
packages/shared/src/ health.ts, problem.ts (codes d'erreur), index.ts
```

## Front (`apps/web`)

React 19 + Vite 8, sans routeur ni librairie de requêtes. Une page (`App.tsx`) : titre « GaspiNope » et zone `role="status"` présente dès le premier rendu (« Vérification du serveur… » → « Serveur disponible » / « Serveur indisponible »). Appel de santé par `fetch` avec délai maximal de 10 s (`AbortSignal.timeout`, constante `HEALTH_TIMEOUT_MS` ; Safari ≥ 16), réponse validée par le schéma partagé. Textes dans `core/i18n/fr.ts`, CSS global natif dans `core/styles/global.css` (voir [ui.md](../conventions/ui.md)). En dev, Vite relaie `/api` vers le serveur (même origine, pas de CORS).
