# ADR-0003 — Client en PWA

- **Statut** : Acceptée
- **Date** : 2026-11-28

## Contexte

Le foyer de l'utilisateur est entièrement sous iOS, mais l'application pourra être partagée : elle doit fonctionner sur tous les navigateurs. Caméra (scan) et notifications sont souhaitées.

## Décision

Application web progressive (PWA), installable sur l'écran d'accueil, compatible WebKit, Chromium et Gecko.

## Raisons

- Un seul code pour toutes les plateformes, pas de publication sur les stores.
- Caméra accessible via `getUserMedia`, Web Push supporté sur iOS 16.4+ pour les PWA installées.

## Conséquences

- HTTPS obligatoire (voir ADR-0005).
- Pas d'API `BarcodeDetector` sur Safari/Firefox : le scan passe par une librairie WASM.
- Les fonctions iOS spécifiques (installation, caméra, push) se valident manuellement sur iPhone réel.
- Pas de fonctionnement hors ligne requis en V1 (le client interroge le serveur à la demande).
