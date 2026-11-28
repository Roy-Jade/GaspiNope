# ADR-0006 — Un exemplaire par unité physique

- **Statut** : Acceptée
- **Date** : 2026-11-28

## Contexte

Un produit peut être présent en plusieurs exemplaires aux dates différentes. Un modèle « lot avec quantité » a été envisagé, mais un lot de 8 bouteilles de lait évolue de façon trop variable (ouvertures, consommations, dates) pour rester fiable. Les quantités sont comptées en unités ; une unité peut être ouverte (date d'ouverture) sans suivi de quantité restante.

## Décision

Chaque unité physique est un enregistrement `item` distinct, avec sa date de péremption (optionnelle), sa date d'ouverture (optionnelle) et son emplacement. L'interface regroupe les exemplaires par produit et par date, et propose un ajout en masse.

## Raisons

- Ouverture, consommation ou rebut d'une unité = action sur une ligne, sans logique de scission de lot.
- Historique précis par unité (ADR-0007).
- Volume négligeable pour SQLite, même avec de grandes quantités (yaourts).

## Conséquences

- La gestion des packs scannés (code-barres du pack ≠ code-barres de l'unité, contenance « 8 x 125 g » plus ou moins fiable dans Open Food Facts) sera étudiée dans le bloc scan à partir de retours réels.
