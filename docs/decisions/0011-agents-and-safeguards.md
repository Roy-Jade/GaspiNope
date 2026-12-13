# ADR-0011 — Agents et garde-fous

- **Statut** : Acceptée
- **Date** : 2026-11-28

## Contexte

Le travail est confié à des agents spécialisés (ADR-0010). Un LLM qui échoue de façon répétée peut finir par contourner les sécurités (modifier un test, désactiver une règle) pour « réussir ». Les garde-fous doivent être aussi déterministes que possible, et les situations de blocage doivent revenir à un jugement humain.

## Décision

- Six agents dans `.claude/agents/` : `cartographer`, `test-writer`, `developer`, `reviewer`, `a11y-auditor` (blocs d'interface), `documentarian`. Tous héritent du modèle de la session.
- La session principale orchestre (un agent ne peut pas en lancer un autre).
- Les fichiers de test, fixtures, utilitaires et configuration de test appartiennent à `test-writer` ; `developer` n'y touche jamais. Vérification par un script comparant ces fichiers au commit des tests rouges, puis par `reviewer` (y compris contournements indirects).
- Toute modification de la configuration de test est soumise à l'utilisateur.
- Aucune désactivation de contrôle sans accord explicite de l'utilisateur.
- Au plus **3 passes de correction** par bloc ; au-delà, rapport et décision humaine.
- Toute dépendance ou décision imprévue interrompt l'agent et remonte à l'utilisateur.
- Sécurité intégrée à `reviewer`, complétée par `/security-review` sur les blocs sensibles.

## Raisons

- Le contrôle par diff scripté est déterministe : il détecte toute modification, sans interprétation.
- Rien n'est commité sans l'utilisateur : une violation détectée se rattrape simplement.
- Limiter les passes évite les boucles et la dérive vers des contournements.

## Conséquences

- Script de contrôle d'intégrité à créer dans le bloc 00.
- Un hook bloquant (prévention plutôt que détection) pourra être ajouté si des écarts apparaissent à l'usage.
- Un commit par étape du bloc, pour disposer de la référence du contrôle et de points de retour.
