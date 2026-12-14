# Bloc 00 — Statut

- **Statut** : terminé le 2026-11-30, en attente de fusion (pull request du bloc).
- **Branche** : `block/00-foundation`.
- **Documents** : [mapping.md](mapping.md) (47 décisions + décisions complémentaires en tête), [test-cases.md](test-cases.md) (TC-00.1 à TC-00.99), [review.md](review.md) (passes 1 à 3), [a11y-audit.md](a11y-audit.md) (passes 1 et 2).

## Résumé

Le socle sur lequel les blocs suivants dérouleront le cycle TDD par agents :

- **Monorepo pnpm 12** (`apps/server`, `apps/web`, `packages/shared`), Node 26, TypeScript 6.0 strict, serveur exécuté en TypeScript natif.
- **Qualité** : ESLint 10 (typé strict, jsx-a11y strict, react-hooks, verrous anti-contournement), Prettier (code et Markdown).
- **Tests** : Vitest (4 projets) et Playwright sur Chromium, WebKit, Firefox avec axe-core.
- **Squelette traversant** : page React → `GET /api/v1/health` (Fastify) → SQLite (Kysely, migrations au démarrage), schéma Zod partagé, socle d'erreurs Problem Details, service du build du front par Fastify, arrêt propre.
- **Contrôle d'intégrité des tests** : `scripts/check-test-integrity.ts` + `.protected-files`.
- **CI** : `ci.yml` (`quality`, `unit`, `e2e` ×3, `audit`), `pr-title.yml`, action composite `setup`, Dependabot.

État final (relecture passe 3, `fe43581`) : Vitest 133 tests verts (15 fichiers), e2e 48 verts (16 par moteur), types, lint (0 avertissement), formatage, build OK ; aucune vulnérabilité connue.

Documentation à jour : [architecture/overview.md](../../architecture/overview.md), [architecture/server.md](../../architecture/server.md) (nouveau), [architecture/ci.md](../../architecture/ci.md) (nouveau), conventions `testing`, `workflow`, `tooling`, `code`, `api`, `data`, `ui`, `git`.

## Décisions ayant une portée au-delà du bloc

| ADR                                                             | Objet                                                                                              |
| --------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| [ADR-0012](../../decisions/0012-test-integrity-threat-model.md) | Modèle de menace du contrôle d'intégrité, protections, exécution depuis la référence               |
| [ADR-0013](../../decisions/0013-runtime-and-data-access.md)     | Node 26 et TypeScript natif, TypeScript 6.0, pnpm 12 installé via npm, Kysely + `better-sqlite3`   |
| [ADR-0014](../../decisions/0014-forward-only-migrations.md)     | Migrations uniquement vers l'avant, une transaction par migration                                  |
| [ADR-0015](../../decisions/0015-http-error-policy.md)           | Politique des erreurs HTTP (4xx → statut conservé, `VALIDATION_ERROR` ; 404 hors dossier du front) |

Autres décisions notables (détail dans `mapping.md`) : limite de 72 caractères du titre de PR ramenée à une recommandation (`git.md`) ; délai maximal de 10 s sur l'appel de santé du front ; création du dossier parent de `DATABASE_PATH` ; titre « Gaspi<wbr>Nope » et filet `overflow-wrap` global ; `.gitignore` bloquant pour le contrôle d'intégrité.

## Écarts par rapport à la cartographie

- **Dépendances ajoutées** (validées en cours de bloc) : `@eslint/js`, `jiti` (chargement de `eslint.config.ts`).
- **pnpm** : figé en 12.23.0 et installé globalement via npm ; la décision 4 prévoyait un basculement automatique par pnpm, qui ne fonctionne pas depuis pnpm 10.
- **CI** : en plus de `ci.yml` et `dependabot.yml`, un workflow séparé `pr-title.yml` (relance à la modification du titre) et une action composite `.github/actions/setup/action.yml` (absents de l'arborescence prévue).
- **Contrôle d'intégrité** : bien au-delà de la décision 37 après trois passes de relecture (noms pointés, marquages d'index, exclusions locales, objets de remplacement, filtres git, `.gitignore` protégés) ; liste d'avertissement étendue (`types/**`, `.prettierignore`, `prettier.config.*`, `.npmrc`). Exception propre au bloc : script écrit et corrigé par `developer`, contrôlé à la main — terminée (ADR-0012).
- **Outillage** : projet Vitest `tooling` (tests des verrous ESLint, du script et du titre de PR) ; dossier `types/` (déclaration de `eslint-plugin-jsx-a11y`) ; deux `tsconfig` dans `apps/web`.
- **Serveur** : `server.ts` (`startServer`) distinct de `main.ts` ; dossier `core/http/` (front et adaptateur Zod) ; toute erreur 4xx traitée comme erreur client ; URL mal encodée et chemins encodés gérés.
- **Titre de PR** : 72 caractères non vérifiés (titres Dependabot plus longs).
- **Déroulé** : 3 passes de correction (la 3e, dernière autorisée) ; deux séries de cas ajoutées après relecture (TC-00.66 à 88, TC-00.89 à 99), chacune avec validation utilisateur et nouvelle référence d'intégrité (`006f9b6`, `49b00a8`, `1be5899`).

## Points reportés

| Point                                                                                                                                                  | Cible                                    |
| ------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------- |
| A-1.2 Style de focus global (`:focus-visible`, jeton `--color-focus`)                                                                                  | Premier bloc d'interface                 |
| A-1.3 Règle de base `prefers-reduced-motion`                                                                                                           | Premier bloc d'interface (1re animation) |
| A-1.4 Titre de page et `h1` par vue, focus au changement de vue                                                                                        | Premier bloc d'interface (routeur)       |
| A-1.5 Messages d'erreur « ce qui s'est passé + quoi faire », sans jargon                                                                               | Premier bloc d'interface                 |
| A-2.1 Débordement de texte long dans les rangées `flex` / `grid` (`min-width: 0` ou `overflow-wrap: anywhere`, cas e2e, commentaire du CSS à préciser) | Premier bloc d'interface                 |
| Dynamic Type (`-apple-system-body`) ; `ui.md` corrigé en ce sens à la clôture                                                                          | Premier bloc d'interface                 |
| Autoprefixer (préfixes CSS écrits à la main d'ici là)                                                                                                  | Premier bloc d'interface                 |
| Environnement DOM simulé + Testing Library (décision 20), routeur, CSS Modules                                                                         | Premier bloc d'interface                 |
| PWA : manifest, icônes, service worker (décision 34)                                                                                                   | Premier bloc d'interface ou bloc « PWA » |
| Dockerfile multi-arch, publication sur tag (décision 46)                                                                                               | Bloc « Livraison »                       |
| Changelog et outil de release (décision 47)                                                                                                            | Bloc « Livraison »                       |
| Commande de sauvegarde à chaud (`VACUUM INTO`)                                                                                                         | Bloc « Livraison » ou dédié              |
| Variable `TZ` et calcul d'« aujourd'hui »                                                                                                              | Premier bloc avec dates de péremption    |
| Dérogation `peerDependencyRules` de `eslint-plugin-jsx-a11y` ; passage à TypeScript 7                                                                  | Dès qu'une version compatible sort       |
| R-3.1 Tri redondant dans `listChanges` du script d'intégrité                                                                                           | Accepté tel quel (sans effet)            |
| Hors modèle de menace : variables `GIT_*` héritées, `core.symlinks` (ADR-0012)                                                                         | Non prévu                                |

Points à confirmer : `AbortSignal.timeout` exige Safari iOS ≥ 16 (sinon la page affiche « Serveur indisponible ») — cible navigateurs à fixer au premier bloc d'interface. ADR-0002 mentionne une « sauvegarde par copie du fichier » : `data.md` et `architecture/overview.md` font foi (sauvegarde à chaud, jamais de copie pendant l'écriture).

## Vérifications manuelles

Résultats consignés avant fusion (2026-12-13).

- [x] **Première exécution de la CI sur la PR** (utilisateur) : les 7 vérifications (`quality`, `unit`, `e2e (chromium)`, `e2e (webkit)`, `e2e (firefox)`, `audit`, `pr-title`) apparaissent avec ces noms et passent ; titre non conforme → `pr-title` rouge, titre rétabli → vert ; second push → run précédent annulé ; cache Playwright restauré au second run.
- [x] **Environnement de développement** (session principale, clone neuf de la branche) : `pnpm install --frozen-lockfile` avec pnpm 12.23.0, `pnpm dev` démarre Vite et le serveur, santé OK en direct et via le proxy `/api`, logs lisibles, dossier de la base créé automatiquement ; seul avertissement : dossier du front compilé absent (attendu en développement). `pnpm --version` = 12.23.0 et `node --version` = 26.13 sur le poste de l'utilisateur. Extensions VS Code non vérifiées.
- [x] **iPhone réel, Safari** (utilisateur, réseau local, build de production puis Vite + serveur) : checklists du § 11, du § 12.5 de `test-cases.md` et VoiceOver de `a11y-audit.md` parcourues « au mieux » ; résultats jugés convenables, aucune anomalie signalée. Le détail point par point n'a pas été consigné.
- [x] **Dependabot et pnpm 12** (utilisateur, 2026-12-14) : deux premières PR groupées comme prévu (`minor-and-patch` côté actions GitHub, 9 mises à jour côté npm) ; _Dependency graph_, désactivé par défaut, activé à la main : 430 dépendances lues, lockfile pnpm 12 compris (pas de repli pnpm 11).
- [x] **Ruleset de `main`** (utilisateur, 2026-12-14 ; décision 45, [architecture/ci.md](../../architecture/ci.md)) : push direct refusé (vérifié). Force-push, squash seul et suppression de la branche après fusion : non testés séparément, ils relèvent du même ruleset.

## Suite

Découper la feuille de route V1 en blocs ([blocks/README.md](../README.md)). À partir du bloc 01, cycle standard de [workflow.md](../../conventions/workflow.md), contrôle d'intégrité exécuté depuis la référence (ADR-0012).
