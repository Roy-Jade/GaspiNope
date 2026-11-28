# Glossaire

Termes métier (FR) et leur nom dans le code (EN).

| Terme              | Code         | Définition                                                                                                     |
| ------------------ | ------------ | -------------------------------------------------------------------------------------------------------------- |
| Foyer              | `household`  | L'ensemble des utilisateurs partageant un même stock. Une installation = un foyer.                             |
| Utilisateur        | `user`       | Membre du foyer disposant d'un compte.                                                                         |
| Administrateur     | `admin`      | Utilisateur qui gère invitations, comptes et emplacements. Le premier compte créé l'est d'office.              |
| Invitation         | `invitation` | Code ou lien à usage unique permettant de créer un compte.                                                     |
| Produit            | `product`    | Fiche générique : « Yaourt nature Marque X 125 g ». Peut porter un code-barres (EAN).                          |
| Exemplaire         | `item`       | Une unité physique d'un produit en stock. Porte sa propre date de péremption, date d'ouverture et emplacement. |
| Emplacement        | `location`   | Lieu de stockage nommé par l'utilisateur. Peut être marqué « congélation ».                                    |
| Date de péremption | `expiresOn`  | Date imprimée sur l'emballage. Optionnelle (sel, produits ménagers…).                                          |
| Date d'ouverture   | `openedOn`   | Date à laquelle l'exemplaire a été entamé. Optionnelle.                                                        |
| Mouvement          | `event`      | Trace historique d'une action sur un exemplaire : ajout, ouverture, consommation, mise au rebut, suppression.  |
| Consommé           | `consumed`   | Sortie de stock : l'exemplaire a été utilisé.                                                                  |
| Jeté               | `discarded`  | Sortie de stock : l'exemplaire a été jeté (gaspillage).                                                        |
| Supprimé           | `deleted`    | Sortie de stock : erreur de saisie, à ne pas compter dans les statistiques.                                    |
