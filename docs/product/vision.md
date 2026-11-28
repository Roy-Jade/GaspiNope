# Vision et périmètre

## But

Permettre à un foyer de savoir ce qu'il a en stock, où, et jusqu'à quand — pour consommer avant péremption et réduire le gaspillage.

## Utilisateurs

- Un foyer de plusieurs personnes (au moins trois), avec possibilité d'en ajouter.
- Usage principal sur mobile (majorité iOS), au retour des courses et devant le frigo ou le placard.
- Un administrateur par foyer (le premier compte créé), qui invite les autres.

## Périmètre V1

- **Comptes** : identifiant + mot de passe, premier compte = admin, inscription uniquement sur invitation (ADR-0008).
- **Produits** : création manuelle ; création par scan de code-barres enrichie via Open Food Facts.
- **Exemplaires** : un exemplaire par unité physique (ADR-0006), avec date de péremption optionnelle et date d'ouverture optionnelle. Ajout en masse (« +8 »).
- **Emplacements** : définis par l'utilisateur (frigo, cave…), avec un indicateur « congélation ».
- **Sorties de stock** : consommé, jeté, supprimé (erreur de saisie).
- **Historique** : chaque mouvement est enregistré (ADR-0007), sans interface de statistiques.
- **Vue « bientôt périmé »** : triée par date, seuil fixe.
- **Saisie de date** : champ texte tolérant, compatible avec la dictée du clavier du téléphone.
- **Notifications push** : dernier bloc de la V1, rien n'en dépend.

## Hors périmètre V1 (évolutions envisagées)

- Mode solo sans serveur (stockage local dans la PWA).
- Lecture de la date de péremption par photo (OCR).
- Statistiques anti-gaspillage (exploitant l'historique).
- Catégories / tags.
- Prolongation de la durée de conservation affichée pour les produits congelés.
- Distinction DLC / DDM.
- Seuil d'alerte réglable (par produit ou global).

## Exclus

- Liste de courses, suggestions de recettes, gestion de budget.
- Notifications par e-mail.
