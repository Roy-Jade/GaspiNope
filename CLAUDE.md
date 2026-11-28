# GaspiNope — instructions pour Claude et les agents

Application de suivi des stocks de consommables (surtout alimentaires) d'un foyer, auto-hébergée sur le réseau local, utilisée depuis le mobile en PWA.

## Avant toute tâche

Lire [docs/README.md](docs/README.md) : c'est l'index de la documentation. Il indique quel document lire selon la tâche. Ne charger que les documents pertinents.

## Répartition des rôles

- **Le code** est écrit par Claude (et ses agents).
- **Les décisions techniques** appartiennent à l'utilisateur. Toute décision non triviale lui est soumise ; une fois prise, elle est consignée dans [docs/decisions/](docs/decisions/).
- **La réflexion** est commune : proposer, argumenter, recommander — ne pas trancher seul.
- **Git** : l'utilisateur fait les commits, push, pull et merge. Claude propose les messages de commit, ne commite pas et ne pousse pas.

## Règles permanentes

- Interface utilisateur en **français** ; code, identifiants, commentaires et messages de commit en **anglais**.
- Développement en **TDD**, bloc par bloc, par agents orchestrés depuis la session principale (voir [docs/conventions/workflow.md](docs/conventions/workflow.md), qui liste aussi les garde-fous).
- Compatibilité navigateurs **WebKit (Safari iOS en priorité), Chromium et Gecko**. Un test qui passe sous Chromium seul ne prouve rien pour Safari : le signaler.
- Tout ce qui peut varier selon l'installation (adresses, ports, chemins, seuils, clés, fuseau horaire…) passe par des **variables d'environnement**, jamais en dur. Exception : les textes de l'interface (traduction reportée, mais textes regroupés).
- Toute décision prise en cours de travail est documentée (quoi et pourquoi) avant de passer à la suite.
