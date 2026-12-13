# ADR-0007 — Journal des mouvements dès la V1

- **Statut** : Acceptée
- **Date** : 2026-11-28

## Contexte

Des statistiques anti-gaspillage sont envisagées à terme. Sans historique enregistré dès le départ, les données antérieures à leur mise en place seraient perdues.

## Décision

Enregistrer dès la V1 un journal append-only des mouvements (`added`, `opened`, `consumed`, `discarded`, `deleted`), avec utilisateur et horodatage. Aucune interface de statistiques en V1.

## Raisons

- Coût d'implémentation faible.
- Distinguer « consommé », « jeté » et « supprimé » (erreur de saisie) est indispensable pour des statistiques justes.

## Conséquences

- Toute nouvelle information ajoutée au journal est documentée (quoi et pourquoi).
- Une sortie de stock ne détruit pas l'exemplaire : son état change et un mouvement est enregistré.
