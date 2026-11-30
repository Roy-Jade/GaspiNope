# ADR-0005 — HTTPS géré par le déploiement, Tailscale par défaut

- **Statut** : Acceptée
- **Date** : 2026-11-28

## Contexte

Sur iOS, installation PWA, caméra et Web Push exigent un contexte sécurisé avec un certificat reconnu. Une adresse `http://192.168.x.x` ne suffit pas. Options étudiées :

- **Tailscale** : nom `*.ts.net` avec certificat valide automatique, accès hors domicile en bonus. Offre Personal gratuite, 6 utilisateurs, usage non commercial (un foyer l'est, même si GaspiNope est vendu). Chaque utilisateur doit installer l'app Tailscale.
- **CA locale** (mkcert / Caddy) : 100 % local, mais profil de certificat à approuver sur chaque iPhone.
- **Domaine perso + Let's Encrypt (DNS-01)** : certificat valide sans app à installer, mais coût et configuration DNS.
- (Futur) **domaine éditeur** délivrant un certificat par installation (modèle Plex / Home Assistant) : nécessite un service central.

## Décision

L'application ne gère pas TLS elle-même : elle sert du HTTP derrière une couche de déploiement interchangeable. Pour l'usage de l'utilisateur en V1 : **Tailscale**.

## Raisons

- Tailscale est la solution la plus simple pour un HTTPS valide sur iPhone.
- Découpler l'HTTPS du code permet de changer de solution sans modifier l'application, et de documenter plusieurs options pour d'autres foyers.

## Conséquences

- Le code ne doit pas supposer d'origine ou de nom d'hôte fixe (configuration par variables d'environnement).
- L'accès hors domicile n'est pas une exigence, mais reste possible via Tailscale.
- Dépendance aux conditions d'un tiers ; porte de sortie : Headscale (serveur de coordination open source) ou les autres options ci-dessus.
