# ADR-0010 — Méthode de travail : blocs, TDD, agents

- **Statut** : Acceptée
- **Date** : 2026-11-28

## Décision

- **Rôles** : le code est à Claude, les décisions techniques à l'utilisateur, la réflexion est commune.
- **Blocs** : le travail avance par blocs, généralement une fonctionnalité par bloc, validés un à un.
- **TDD** : pour chaque bloc, cartographie → établissement des cas de test → validation par l'utilisateur → code.
- **Décisions** : la cartographie liste toutes les décisions à prendre ; l'utilisateur indique celles qu'il veut changer, le reste est considéré comme validé.
- **Agents** : cartographe, rédacteur de tests, développeur, relecteur. Un agent documentaliste est envisagé.
- **Git** : l'utilisateur fait init, commits, push, pull, merge ; Claude propose les messages de commit.
- **Documentation** : dossier `docs/` indexé, pour que chaque agent ne lise que ce qui le concerne.

## Conséquences

Le détail opérationnel est dans [../conventions/workflow.md](../conventions/workflow.md).
