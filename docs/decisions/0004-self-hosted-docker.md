# ADR-0004 — Auto-hébergement local, livraison Docker multi-architecture

- **Statut** : Acceptée
- **Date** : 2026-11-28

## Contexte

Pas de coût serveur externe, données confinées au foyer. L'utilisateur dispose d'une Freebox Delta (capable de faire tourner des VM ARM64). La plupart des box du marché ne peuvent pas exécuter de code tiers. Pour une distribution, le matériel doit être facile à trouver et à installer.

## Décision

Le serveur tourne sur une machine du foyer et est livré sous forme d'**image Docker multi-architecture (arm64 + amd64)**, un seul conteneur servant l'API et la PWA. Le support matériel cible pour la distribution sera choisi plus tard.

## Raisons

- Docker rend équivalents Raspberry Pi, NAS, mini-PC et VM Freebox.
- Un serveur doit rester allumé en permanence : un appareil basse consommation (Pi, mini-PC, NAS : 5-10 W) est plus adapté qu'un PC classique (veille, redémarrages, consommation).

## Conséquences

- Guides d'installation à écrire par support (Freebox Delta en premier).
- Le mode solo sans serveur (backend sur le téléphone impossible sous iOS) est reporté ; la couche d'accès aux données reste isolée pour ne pas l'empêcher.
- L'auto-hébergement limite l'audience aux foyers un peu technophiles : à reconsidérer si la distribution devient un objectif.
