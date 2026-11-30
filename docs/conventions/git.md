# Git, pull requests et versions

## Rôles

- L'utilisateur : commits, push, pull, merge.
- Claude : propose les messages de commit et rédige les descriptions de pull request.

## Messages de commit — Conventional Commits

```
type(scope): short imperative description

Optional body explaining WHY the change was made,
wrapped at 72 characters.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

- En anglais, à l'impératif (« add », pas « added »), titre ≤ 72 caractères recommandé (non vérifié par la CI : les titres de Dependabot sont plus longs), sans point final.
- **Types** : `feat` (fonctionnalité), `fix` (correction), `test`, `refactor` (sans changement de comportement), `docs`, `chore` (maintenance), `build` (build, dépendances), `ci`, `perf`.
- **Scope** : zone (`server`, `web`, `shared`) ou fonctionnalité (`auth`, `items`, `locations`…). Optionnel.
- Changement cassant : `!` après le type (`feat(api)!: …`) et ligne `BREAKING CHANGE:` dans le corps.

## Branches

- `main` : toujours stable. Pas de push direct.
- Une branche par bloc : `block/NN-short-name` (ex. `block/03-locations`).
- Hors blocs : `fix/…`, `chore/…`, `docs/…`.
- Noms en anglais, minuscules, tirets, sans accents.

## Pull requests

- Toute branche est fusionnée dans `main` par une **pull request GitHub**.
- La CI doit être verte avant fusion ; le titre est vérifié par le job `pr-title` ([architecture/ci.md](../architecture/ci.md)).
- Fusion en **squash merge** : un commit propre par bloc sur `main`. Le titre de la PR devient ce commit, il suit donc le format Conventional Commits.
- Description de PR (rédigée par Claude) : résumé, lien vers `docs/blocks/NN-…/`, décisions prises, points à vérifier manuellement (iPhone…).
- Après fusion : supprimer la branche distante et locale.

## Versions

- **SemVer** : `0.x.y` pendant la construction, `1.0.0` à la V1.
- Un tag `vX.Y.Z` par version publiée ; il déclenche la construction de l'image Docker.
- `CHANGELOG.md` généré à partir des commits conventionnels.
- Tags, image Docker, changelog et outil de release : **pas encore en place** (bloc « Livraison »).
