# ADR-0012 — Contrôle d'intégrité des tests : modèle de menace et exécution

- **Statut** : Acceptée
- **Date** : 2026-11-30

## Contexte

ADR-0011 prévoit un script comparant les fichiers protégés au commit des tests rouges. Écrit au bloc 00 (`scripts/check-test-integrity.ts`, `pnpm check:tests <ref>`), il a été durci à chaque passe de relecture : chaque passe trouvait un nouveau moyen, de plus en plus pointu, de masquer une modification par l'état local de `.git` (marquages d'index, exclusions locales, objets de remplacement, filtres). Sans limite fixée, cette course n'a pas de fin.

## Décision

- **Modèle de menace** : le contrôle vise la **dérive d'un agent** (un `developer` qui modifie un test, une fixture ou la configuration de test pour « réussir »), pas un attaquant expert de git.
- **Seconde ligne de défense** : la CI, qui exécute les tests **commités** sur un clone neuf, sans rien de l'état local de `.git`. Elle n'exécute pas le contrôle d'intégrité lui-même (la référence n'y est pas connue de façon fiable).
- **Protections en place** (bloc 00) :
  - motifs lus dans le `.protected-files` **de la référence** (retirer un motif ne masque rien) ; ce fichier, le script et tous les `.gitignore` sont eux-mêmes protégés ;
  - modifications commitées, indexées, non indexées, non suivies, suppressions et renommages détectés ;
  - noms commençant par un point traités comme les autres ;
  - fichier protégé marqué `skip-worktree` ou `assume-unchanged` → échec ;
  - fichiers non suivis masqués seulement par les `.gitignore` du dépôt (ni `.git/info/exclude`, ni `core.excludesFile`) ; un `.gitignore` situé dans un dossier ignoré par le dépôt (ex. `node_modules/`) n'est pas signalé ;
  - objets de remplacement git désactivés (`GIT_NO_REPLACE_OBJECTS=1`) ;
  - contenu des fichiers protégés comparé à la référence sans filtre git (`git hash-object --no-filters`) ;
  - avertissement non bloquant sur les fichiers de configuration sensibles, à examiner par `reviewer` ;
  - relecture humaine et par `reviewer` des contournements indirects (code qui détecte l'environnement de test, valeurs codées en dur…).
- **On arrête d'empiler les protections.** Restent explicitement hors périmètre : variables `GIT_*` héritées (`GIT_INDEX_FILE`, `GIT_DIR`…), réglages locaux comme `core.symlinks=false`. Un nouveau durcissement n'est envisagé que si une dérive réelle d'agent le justifie.
- **Exécution** (à partir du bloc 01) : après chaque passe de `developer`, la session principale exécute le script **tel qu'il est dans le commit de référence**, depuis la racine du dépôt, jamais la version de l'arbre de travail :

  ```sh
  git show <ref>:scripts/check-test-integrity.ts > "$TMPDIR/check-test-integrity.ts"
  node "$TMPDIR/check-test-integrity.ts" <ref>
  ```

  Code 0 : conforme ; 1 : fichier protégé modifié ou marqué ; 2 : erreur d'usage ou référence introuvable. `pnpm check:tests <ref>` reste disponible pour un usage manuel.

- **Fin de l'exception du bloc 00** : au bloc 00, le script (pourtant protégé) a été écrit et corrigé par `developer`, avec contrôle manuel par `git diff`. Désormais il suit la règle commune : toute modification passe par `test-writer` et la validation de l'utilisateur.

## Raisons

- Un agent qui dérive emprunte les voies simples (modifier ou supprimer un test, l'exclure) : elles sont toutes fermées.
- Les contournements restants demandent une manipulation délibérée de `.git`, visible dans le rapport d'un agent, et sans effet sur la CI.
- Un script modifié pourrait se déclarer conforme lui-même : seule la version de la référence fait foi.

## Conséquences

- La CI verte sur la pull request reste une condition de fusion (`git.md`) : c'est elle qui garantit que les tests validés passent réellement.
- Un `developer` qui doit ajouter une règle d'ignorance (nouveau dossier de build…) fait échouer le contrôle : la modification d'un `.gitignore` est soumise à l'utilisateur.
- Le hook bloquant envisagé par ADR-0011 reste une évolution possible, non prévue.
