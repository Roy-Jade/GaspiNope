# Architecture — vue d'ensemble

> Vue cible validée, complétée bloc par bloc. État réel du serveur, des routes et de la configuration : [server.md](server.md) ; CI : [ci.md](ci.md).

## Schéma général

```
[ iPhone / Android / desktop ]            [ Serveur du foyer : Pi, NAS, mini-PC, VM Freebox… ]
  PWA (React)  ── HTTPS ──>  reverse proxy / Tailscale  ──>  API Node (Fastify)  ──>  SQLite (fichier)
                                                                │
                                                                └──> Open Food Facts (sortant, scan)
                                                                └──> service push Apple/Google (sortant)
```

## Stack (ADR-0001, ADR-0002, ADR-0003, ADR-0013)

| Couche              | Choix                                                                                                                     |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Langage             | TypeScript 6.0 partout ; serveur exécuté nativement par Node (sans build)                                                 |
| Organisation        | Monorepo pnpm 12 (workspaces, catalogue) : `apps/web`, `apps/server`, `packages/shared` (consommé en source)              |
| Front               | React 19 + Vite 8, CSS natif. **À venir** : routeur, CSS Modules (premier bloc d'interface), PWA `vite-plugin-pwa` (type) |
| Back                | Node 26 LTS + Fastify 5 (`@fastify/static` pour le front), logs pino                                                      |
| Base de données     | SQLite (`better-sqlite3` 13, mode WAL) + Kysely 0.29 (`CamelCasePlugin`), migrations TypeScript appliquées au démarrage   |
| Validation partagée | Zod 4, schémas dans `packages/shared`, adaptateur Fastify maison                                                          |
| Erreurs             | Problem Details (RFC 9457), codes dans `packages/shared` (ADR-0015)                                                       |
| Scan code-barres    | Librairie WASM (type `zxing-wasm`) — pas d'API `BarcodeDetector` (absente de Safari et Firefox)                           |
| Tests               | Vitest 5 (unitaire, intégration), Playwright (e2e sur Chromium, WebKit, Firefox) + axe-core                               |
| Qualité             | ESLint 10 (typescript-eslint strict typé, jsx-a11y, react-hooks), Prettier ; CI GitHub Actions, Dependabot                |

> Les noms de librairies marqués « type » sont des pistes ; le choix définitif se fait dans le bloc concerné.

## Modèle de données

**État actuel (bloc 00)** : aucune table métier, aucune migration réelle (`apps/server/src/core/db/migrations/` vide). Seules existent les tables techniques de Kysely, `kysely_migration` et `kysely_migration_lock`, créées au premier démarrage.

**Esquisse cible** (précisée par chaque bloc) :

- `users` — comptes, rôle (`admin` | `member`), hash de mot de passe (argon2).
- `invitations` — code à usage unique, créateur, expiration, utilisation.
- `locations` — nom, indicateur `isFreezer`.
- `products` — nom, marque, code-barres optionnel, image optionnelle.
- `items` — un par unité physique : produit, emplacement, `expiresOn?`, `openedOn?`, état (en stock / sorti).
- `events` — journal append-only : exemplaire, type (`added`, `opened`, `consumed`, `discarded`, `deleted`), utilisateur, horodatage.

## Déploiement (ADR-0004, ADR-0005)

- Image Docker multi-architecture (arm64 + amd64), un seul conteneur servant l'API et les fichiers statiques de la PWA — **pas encore construite** (bloc « Livraison ») ; le serveur sait déjà servir le build du front (même origine).
- La base SQLite est un fichier dans un volume. **Pas de copie du fichier pendant que le serveur tourne** : sauvegarde à chaud de SQLite (`VACUUM INTO` ou API de backup), voir [data.md](../conventions/data.md#sauvegarde) — commande à fournir (bloc « Livraison » ou dédié).
- L'application parle HTTP ; **l'HTTPS est assuré par la couche de déploiement**, interchangeable :
  - Tailscale (`*.ts.net`, certificat automatique) — choix initial ;
  - CA locale (mkcert / Caddy) ;
  - domaine perso + Let's Encrypt (DNS-01).
- L'HTTPS est indispensable : installation PWA, caméra et Web Push l'exigent sur iOS.

## Points de vigilance connus

- **iOS / PWA** : le Web Push ne fonctionne que si la PWA est installée sur l'écran d'accueil (iOS 16.4+).
- **Saisie vocale** : `<input type="date">` sur iOS n'accepte pas la dictée → champ texte + interpréteur de dates en français.
- **Tests** : le WebKit de Playwright n'est pas Safari iOS. Caméra, installation PWA et push se valident manuellement sur iPhone réel.
