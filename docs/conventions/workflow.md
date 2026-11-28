# Workflow

Voir ADR-0010 pour les principes. Ce document décrit le déroulé concret d'un bloc.

## Cycle d'un bloc

0. **Branche** : l'utilisateur crée `block/NN-short-name` depuis `main`.
1. **Cartographie** (agent cartographe)
   Périmètre du bloc, impacts sur le modèle et l'API, nouvelles dépendances, **liste numérotée des décisions à prendre** avec une recommandation pour chacune.
   → L'utilisateur indique les décisions qu'il change ; le reste est validé.
2. **Cas de test** (agent rédacteur de tests)
   Liste des cas identifiés (`TC-NN.x`) : nominaux, limites, erreurs, accessibilité, compatibilité navigateurs, checklist manuelle iPhone si pertinent.
   → Validation par l'utilisateur.
3. **Tests** (agent rédacteur de tests)
   Écriture des tests validés, qui échouent (rouges).
4. **Code** (agent développeur)
   Code jusqu'à ce que les tests passent. **L'agent développeur ne modifie jamais les tests** : s'il en conteste un, il le signale et on repasse par l'étape 2.
5. **Relecture** (agent relecteur, + relecture accessibilité pour les blocs d'interface)
   Conformité au périmètre, aux conventions, aux décisions.
6. **Clôture**
   Mise à jour de la documentation (`product/`, `architecture/`, ADR éventuels, statut du bloc), proposition du message de commit et de la description de pull request.
7. **Fusion** : l'utilisateur ouvre / fusionne la pull request une fois la CI verte.

Chaque étape produit ou complète un fichier dans `docs/blocks/<NN-nom-du-bloc>/`.

## Git

Voir [git.md](git.md).

## Accompagnement pédagogique

L'utilisateur souhaite progresser sur les sujets suivants. Les expliquer **en situation**, sur le code du projet, au moment où ils apparaissent :

- **CI / GitHub Actions** (priorité) : détailler toute création ou modification de workflow.
- **Pull requests** : déroulé, relecture, squash merge.
- ESLint et Prettier en pratique.
- Playwright.
- Validation Zod partagée front / back.
- Fastify (et Hono) par rapport à Express.
- Logs structurés, gestion des erreurs.

## À définir

- Définition précise des agents (`.claude/agents/`).
- Agent documentaliste : pertinence à évaluer.
- Agent d'audit accessibilité : pertinence à évaluer.
