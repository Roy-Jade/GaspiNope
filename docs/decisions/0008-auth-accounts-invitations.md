# ADR-0008 — Comptes avec mot de passe, admin et invitations

- **Statut** : Acceptée
- **Date** : 2026-11-28

## Contexte

Plusieurs utilisateurs par foyer, extensible. Une authentification est requise, idéalement avec validation manuelle des nouveaux membres, sans pour autant développer une console d'administration séparée.

## Décision

- Comptes identifiant + mot de passe (hachage argon2), session longue par cookie sécurisé (`HttpOnly`, `Secure`, `SameSite`).
- Le premier compte créé sur une installation devient **administrateur**.
- Inscription uniquement via un **code / lien d'invitation** à usage unique généré par l'admin.
- L'administration (invitations, utilisateurs, emplacements, réinitialisation de mot de passe) est une section réservée de la même PWA.

## Raisons

- Validation manuelle des membres sans application dédiée.
- Pas de dépendance à un service d'e-mail (le mot de passe oublié est réinitialisé par l'admin).

## Conséquences

- Rôles `admin` et `member` dès le départ.
- Le processus de premier lancement (création du compte admin) doit être protégé contre une prise de contrôle par un tiers sur le réseau : à traiter dans le bloc authentification.
