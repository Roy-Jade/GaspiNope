# Workflow

Voir ADR-0010 pour les principes. Ce document décrit le déroulé concret d'un bloc.

## Cycle d'un bloc

1. **Cartographie** (agent cartographe)
   Périmètre du bloc, impacts sur le modèle et l'API, **liste numérotée des décisions à prendre** avec une recommandation pour chacune.
   → L'utilisateur indique les décisions qu'il change ; le reste est validé.
2. **Cas de test** (agent rédacteur de tests)
   Liste des cas (nominaux, limites, erreurs, compatibilité navigateurs), rédigée à partir du périmètre validé.
   → Validation par l'utilisateur.
3. **Tests puis code** (agent développeur)
   Écriture des tests validés (rouges), puis du code jusqu'à ce qu'ils passent.
4. **Relecture** (agent relecteur)
   Vérification de la conformité au périmètre, aux conventions et aux décisions.
5. **Clôture**
   Mise à jour de la documentation (`product/`, `architecture/`, ADR éventuels, statut du bloc), proposition du message de commit.

Chaque étape produit un fichier dans `docs/blocks/<NN-nom-du-bloc>/`.

## Git

- L'utilisateur gère le dépôt (commits, push, pull, merge).
- Claude propose les messages de commit (format à fixer dans [README.md](README.md)).

## À définir

- Définition précise des agents (`.claude/agents/`).
- Agent documentaliste : pertinence à évaluer.
