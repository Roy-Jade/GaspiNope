# Architecture — vue d'ensemble

> État cible validé. Les détails (schéma exact, routes d'API) sont fixés bloc par bloc.

## Schéma général

```
[ iPhone / Android / desktop ]            [ Serveur du foyer : Pi, NAS, mini-PC, VM Freebox… ]
  PWA (React)  ── HTTPS ──>  reverse proxy / Tailscale  ──>  API Node (Fastify)  ──>  SQLite (fichier)
                                                                │
                                                                └──> Open Food Facts (sortant, scan)
                                                                └──> service push Apple/Google (sortant)
```

## Stack (ADR-0001, ADR-0002, ADR-0003)

| Couche              | Choix                                                                                           |
| ------------------- | ----------------------------------------------------------------------------------------------- |
| Langage             | TypeScript partout                                                                              |
| Organisation        | Monorepo pnpm workspaces : `apps/web`, `apps/server`, `packages/shared`                         |
| Front               | React + Vite + `vite-plugin-pwa`                                                                |
| Back                | Node LTS + Fastify                                                                              |
| Base de données     | SQLite (`better-sqlite3`, mode WAL), ORM léger type Drizzle, migrations versionnées             |
| Validation partagée | Zod, schémas dans `packages/shared`, utilisés par le front et le back                           |
| Scan code-barres    | Librairie WASM (type `zxing-wasm`) — pas d'API `BarcodeDetector` (absente de Safari et Firefox) |
| Tests               | Vitest (unitaire, intégration), Playwright (e2e sur Chromium, WebKit, Firefox)                  |

> Les noms de librairies marqués « type » sont des pistes ; le choix définitif se fait dans le bloc concerné.

## Modèle de données (esquisse)

- `users` — comptes, rôle (`admin` | `member`), hash de mot de passe (argon2).
- `invitations` — code à usage unique, créateur, expiration, utilisation.
- `locations` — nom, indicateur `isFreezer`.
- `products` — nom, marque, code-barres optionnel, image optionnelle.
- `items` — un par unité physique : produit, emplacement, `expiresOn?`, `openedOn?`, état (en stock / sorti).
- `events` — journal append-only : exemplaire, type (`added`, `opened`, `consumed`, `discarded`, `deleted`), utilisateur, horodatage.

## Déploiement (ADR-0004, ADR-0005)

- Image Docker multi-architecture (arm64 + amd64), un seul conteneur servant l'API et les fichiers statiques de la PWA.
- La base SQLite est un fichier dans un volume : sauvegarde par simple copie.
- L'application parle HTTP ; **l'HTTPS est assuré par la couche de déploiement**, interchangeable :
  - Tailscale (`*.ts.net`, certificat automatique) — choix initial ;
  - CA locale (mkcert / Caddy) ;
  - domaine perso + Let's Encrypt (DNS-01).
- L'HTTPS est indispensable : installation PWA, caméra et Web Push l'exigent sur iOS.

## Points de vigilance connus

- **iOS / PWA** : le Web Push ne fonctionne que si la PWA est installée sur l'écran d'accueil (iOS 16.4+).
- **Saisie vocale** : `<input type="date">` sur iOS n'accepte pas la dictée → champ texte + interpréteur de dates en français.
- **Tests** : le WebKit de Playwright n'est pas Safari iOS. Caméra, installation PWA et push se valident manuellement sur iPhone réel.
