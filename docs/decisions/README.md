# Décisions (ADR)

Une décision par fichier, numérotée. Un ADR n'est jamais réécrit : s'il est remplacé, on en crée un nouveau et on met à jour le statut de l'ancien.

## Format

```markdown
# ADR-XXXX — Titre

- **Statut** : Proposée | Acceptée | Remplacée par ADR-YYYY
- **Date** : AAAA-MM-JJ

## Contexte

## Décision

## Raisons

## Conséquences
```

## Index

| N°                                          | Titre                                                          | Statut   |
| ------------------------------------------- | -------------------------------------------------------------- | -------- |
| [0001](0001-typescript-full-stack.md)       | TypeScript de bout en bout (React / Node)                      | Acceptée |
| [0002](0002-sqlite.md)                      | SQLite comme base de données                                   | Acceptée |
| [0003](0003-pwa-client.md)                  | Client en PWA                                                  | Acceptée |
| [0004](0004-self-hosted-docker.md)          | Auto-hébergement local, livraison Docker multi-architecture    | Acceptée |
| [0005](0005-https-at-deployment-layer.md)   | HTTPS géré par le déploiement, Tailscale par défaut            | Acceptée |
| [0006](0006-one-item-per-unit.md)           | Un exemplaire par unité physique                               | Acceptée |
| [0007](0007-event-log.md)                   | Journal des mouvements dès la V1                               | Acceptée |
| [0008](0008-auth-accounts-invitations.md)   | Comptes avec mot de passe, admin et invitations                | Acceptée |
| [0009](0009-languages.md)                   | Interface en français, code en anglais                         | Acceptée |
| [0010](0010-working-method.md)              | Méthode de travail : blocs, TDD, agents                        | Acceptée |
| [0011](0011-agents-and-safeguards.md)       | Agents et garde-fous                                           | Acceptée |
| [0012](0012-test-integrity-threat-model.md) | Contrôle d'intégrité des tests : modèle de menace et exécution | Acceptée |
| [0013](0013-runtime-and-data-access.md)     | Socle d'exécution : TypeScript natif, pnpm 12, Kysely          | Acceptée |
| [0014](0014-forward-only-migrations.md)     | Migrations uniquement vers l'avant                             | Acceptée |
| [0015](0015-http-error-policy.md)           | Politique des erreurs HTTP                                     | Acceptée |
