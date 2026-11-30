# Code

## TypeScript

- `strict: true` + `noUncheckedIndexedAccess`.
- Pas de `any` : utiliser `unknown` puis valider.
- Types dérivés des schémas Zod (`z.infer`) plutôt que réécrits à la main.
- Exports nommés uniquement, pas d'`export default` (sauf fichiers de configuration d'outils qui l'exigent).
- Options de base dans `tsconfig.base.json` : aussi `noImplicitOverride`, `noFallthroughCasesInSwitch`, `verbatimModuleSyntax`, `erasableSyntaxOnly`, `isolatedModules`, `noEmit`. Pas d'`exactOptionalPropertyTypes`.
- **TypeScript exécuté nativement par Node** (ADR-0013) : extension `.ts` dans les imports, `import type` pour les types, ni `enum`, ni `namespace` à valeur, ni alias `paths`.

## Nommage

| Élément                          | Convention         | Exemple                         |
| -------------------------------- | ------------------ | ------------------------------- |
| Fichier                          | `kebab-case.ts`    | `item-service.ts`               |
| Composant React (fichier et nom) | `PascalCase.tsx`   | `ItemList.tsx`                  |
| Variable, fonction               | `camelCase`        | `expiresOn`, `markAsConsumed()` |
| Type, interface, classe          | `PascalCase`       | `Item`, `LocationRepository`    |
| Constante globale                | `UPPER_SNAKE_CASE` | `DEFAULT_ALERT_DAYS`            |

## Structure — par fonctionnalité

```
apps/
  server/src/
    modules/<feature>/      routes, service, repository, tests de la fonctionnalité
    core/                   transverse : config, base de données, erreurs, http, auth
  web/src/
    features/<feature>/     composants, hooks, appels API, tests de la fonctionnalité
    core/                   transverse : routage, client API, i18n, styles globaux
  web/e2e/                  tests Playwright
packages/
  shared/src/               schémas Zod, types, constantes partagés
```

- Seul le module `repository` d'une fonctionnalité accède à la base (couche d'accès isolée : future migration ou mode solo).
- Un fichier en trop ou manquant dans un module doit se voir à la lecture de l'arborescence.

## Commentaires

- Expliquer le **pourquoi**, pas le quoi.
- JSDoc sur ce qu'exporte `packages/shared`.

## Configuration

- Tout ce qui varie selon l'installation passe par une **variable d'environnement**.
- Les variables sont **validées par un schéma Zod au démarrage** : le serveur refuse de démarrer si la configuration est invalide, avec un message clair.
- `.env.example` commité et commenté ; les `.env` réels sont ignorés par git.
- Côté web, toute variable `VITE_*` est **publique** (incluse dans le bundle) : jamais de secret.

## Erreurs et logs

- Logs structurés (pino, intégré à Fastify), niveau par variable d'environnement.
- Jamais de mot de passe, cookie, jeton ou donnée personnelle dans les logs.
- Erreurs métier typées → réponse « Problem Details » (voir [api.md](api.md)). Erreurs imprévues → loggées, réponse 500 générique.

## Sécurité

- Validation **systématique côté serveur** de toute entrée, même déjà validée côté client.
- Mots de passe hachés en **Argon2id** (recommandation OWASP).
- Cookies de session `HttpOnly`, `Secure`, `SameSite=Lax` ; protection CSRF.
