# Blocs

Un dossier par bloc : `NN-nom-du-bloc/`, contenant :

- `mapping.md` — cartographie et décisions du bloc (`cartographer`) ;
- `test-cases.md` — cas de test validés (`test-writer`) ;
- `review.md` — rapports de relecture, par passe (`reviewer`) ;
- `a11y-audit.md` — audit accessibilité, blocs d'interface (`a11y-auditor`) ;
- `status.md` — bilan et notes de clôture (`documentarian`).

Une fois le bloc fermé, ces fichiers sont des archives : on ne les modifie plus.

## Feuille de route V1

Découpage du [périmètre V1](../product/vision.md), validé le 2026-12-14. Principe : de petits blocs, et une application utilisable au plus tôt (livraison avant le scan), quitte à être imparfaite.

| N°  | Bloc                                       | Contenu principal                                                                                                                                                                                        | Statut                |
| --- | ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- |
| 00  | [Socle technique](00-foundation/status.md) | Monorepo, outillage, tests, CI, squelette traversant                                                                                                                                                     | Fusionné (2026-12-13) |
| 01  | Socle d'interface                          | Routeur, CSS Modules, Autoprefixer, DOM simulé + Testing Library, focus, `prefers-reduced-motion`, titre et `h1` par vue, gabarit des messages d'erreur, navigateurs cibles (points reportés du bloc 00) | À faire               |
| 02  | Premier lancement et connexion             | Création protégée du compte admin, connexion, déconnexion, session par cookie, routes protégées                                                                                                          | À faire               |
| 03  | Invitations et membres                     | Invitation à usage unique, inscription par code, liste des membres, réinitialisation du mot de passe par l'admin                                                                                         | À faire               |
| 04  | Emplacements                               | Gestion réservée à l'admin (ADR-0008), indicateur « congélation »                                                                                                                                        | À faire               |
| 05  | Produits (saisie manuelle)                 | Création, modification, recherche                                                                                                                                                                        | À faire               |
| 06  | Interpréteur de dates                      | Champ texte tolérant en français, compatible dictée ; variable `TZ` et calcul d'« aujourd'hui »                                                                                                          | À faire               |
| 07  | Exemplaires et journal                     | Ajout (dont en masse), dates, emplacement ; journal des mouvements dès ce bloc (ADR-0007)                                                                                                                | À faire               |
| 08  | Mouvements de stock                        | Ouverture, consommé, jeté, supprimé, tous journalisés                                                                                                                                                    | À faire               |
| 09  | Vue « bientôt périmé »                     | Tri par date, seuil fixe (variable d'environnement)                                                                                                                                                      | À faire               |
| 10  | Livraison                                  | Image Docker multi-arch, publication sur tag, changelog, sauvegarde à chaud                                                                                                                              | À faire               |
| 11  | PWA                                        | Manifest, icônes, service worker, installation                                                                                                                                                           | À faire               |
| 12  | Scan et Open Food Facts                    | Lecture de code-barres (WASM), caméra, enrichissement des produits                                                                                                                                       | À faire               |
| 13  | Notifications push                         | Dernier bloc de la V1, rien n'en dépend                                                                                                                                                                  | À faire               |

Après le bloc 09, l'application couvre l'usage quotidien ; les blocs 10 et 11 la rendent installable chez le foyer.
