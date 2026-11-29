# Bloc 00 — Audit d'accessibilité

Périmètre : la page de démonstration du squelette traversant (`apps/web/index.html`, `apps/web/src/`), jugée comme **socle** des blocs d'interface suivants (CSS global, configuration `html`/`body`, couleurs, mode sombre, taille du texte, mouvement, langue, titre, repères). Niveau visé : WCAG 2.2 AA.

Hors constats (décisions déjà prises) : Dynamic Type / `-apple-system-body` reporté au premier bloc d'interface ; préfixes CSS écrits à la main jusqu'à l'arrivée d'Autoprefixer ; favicon SVG en ligne.

## Passe 1 — 2026-11-29

Commit audité : `3fea87e` (branche `block/00-foundation`).

### Ce qui a été vérifié

- **Tests automatisés** : `pnpm test:e2e` — 36/36 verts (Chromium « Pixel 7 », WebKit « iPhone 15 », Firefox 393 px). axe (`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`) sans violation, états « disponible » et « indisponible », clair et sombre, dans les 3 moteurs (TC-00.42). L'état d'attente « Vérification du serveur… » n'est pas passé à axe ; sans incidence ici (même élément, même style).
- **Mesures complémentaires** (script Playwright jetable, build de production servi par `vite preview`, 3 moteurs, largeurs 320 et 393 px, taille de texte racine à 100 / 200 / 300 % pour simuler le zoom de texte) : résultats identiques dans les 3 moteurs, voir A-1.1.
- **Contraste** (calculé) : clair `#1b1b1b` sur `#ffffff` ≈ 17,2:1 ; sombre `#f1f1f1` sur `#121212` ≈ 16,6:1. Largement au-dessus de 4,5:1 (1.4.3) et de 7:1 (1.4.6, AAA). Couleurs effectivement appliquées vérifiées dans les 3 moteurs.
- **Langue** : `<html lang="fr">` (3.1.1). **Titre** : `<title>GaspiNope</title>` (2.4.2). **Zoom** : `viewport` sans `user-scalable=no` ni `maximum-scale` (1.4.4). `text-size-adjust: 100%` n'empêche pas le zoom utilisateur.
- **Structure** : repère `main`, un seul `h1`, ordre de lecture = ordre visuel (1.3.1, 1.3.2). Pas d'élément interactif : rien à évaluer côté clavier, focus et zones tactiles pour ce bloc.
- **Annonces** : `role="status"` (région polie, `aria-atomic` implicite) sur un élément présent dès le premier rendu avec un texte d'attente — bonne pratique pour VoiceOver iOS (4.1.3). L'état est porté par le texte seul, pas par une couleur (1.4.1). Usage d'ARIA justifié : aucun équivalent HTML fiable (`<output>` est mal restitué par VoiceOver).
- **Mode sombre** : `<meta name="color-scheme">` (évite le flash blanc avant le CSS) + `color-scheme: light dark` + jetons de couleur redéfinis sous `prefers-color-scheme: dark`. Le fond du `body` se propage au canevas (pas de bande claire au défilement élastique).
- **Unités** : aucune taille de police fixée en `px` ; `line-height: 1.5` sans unité (1.4.12) ; largeur et marges en `rem`.

### Bloquant

Aucun.

### Important

- [A-1.1] `apps/web/src/core/styles/global.css:30-40` (rendu du `h1` de `apps/web/src/App.tsx:24`) — **Débordement horizontal quand le texte est agrandi.** Le mot « GaspiNope » ne peut pas passer à la ligne : à 200 % de taille de texte, le `h1` (64 px) mesure 325 px de contenu pour 256 px disponibles à 320 px de large, et la page défile horizontalement (`scrollWidth` 357 > 320). Sur un iPhone de 375 px (SE 2/3, 12/13 mini), l'espace disponible à 200 % est de 311 px (375 − 2 × 32 px de marge en `rem`) : même débordement. Sur iPhone 15 (393 px), ça passe à 200 % mais déborde à 300 % (maximum du zoom de texte Safari iOS). Mesures identiques dans Chromium, WebKit et Firefox. Conséquence : défilement dans deux dimensions et titre coupé à l'écran pour les utilisateurs qui agrandissent le texte (1.4.4 Redimensionnement du texte, 1.4.10 Redistribution). Comme c'est le CSS global, chaque bloc suivant en hérite : noms de produits longs, titres de vue, boutons. Piste : dans le CSS global, `overflow-wrap: break-word` sur `body` (hérité par tout le texte) ; envisager `hyphens: auto` avec `-webkit-hyphens: auto` pour Safari (`lang="fr"` est déjà présent, ce qui est nécessaire). Ajouter un cas de test e2e (via `test-writer` et validation de l'utilisateur) qui vérifie l'absence de défilement horizontal à 320 px avec 200 % de taille de texte.

### Mineur

- [A-1.2] `apps/web/src/core/styles/global.css` — **Aucun style de focus défini dans le socle.** Rien à corriger aujourd'hui (aucun élément focalisable), mais le premier bloc d'interface s'appuiera sur l'anneau par défaut du navigateur, différent selon le moteur et parfois peu visible sur des fonds colorés. Piste : prévoir dès le premier bloc d'interface un jeton (`--color-focus`) et une règle `:focus-visible` globale (contour d'au moins 2 px, contraste ≥ 3:1 avec les deux fonds, en clair et en sombre, `outline-offset`) ; ne jamais retirer `outline` sans le remplacer (2.4.7, 2.4.11, 1.4.11).
- [A-1.3] `apps/web/src/core/styles/global.css` — **Pas de règle de base pour `prefers-reduced-motion`.** Aucune animation aujourd'hui, donc rien à corriger. À poser avec la première transition ou animation (par ex. retour visuel après « consommé », défilement doux) : animations désactivées ou réduites sous `prefers-reduced-motion: reduce`, y compris `scroll-behavior` (2.3.3, AAA ; exigence explicite de `ui.md`).
- [A-1.4] `apps/web/index.html:13`, `apps/web/src/App.tsx:24` — **Stratégie de titre de page et de `h1` à fixer avant le routeur.** Aujourd'hui `<title>` et `h1` valent tous deux « GaspiNope », ce qui convient à une page unique. Dès qu'il y aura plusieurs vues : `document.title` propre à chaque vue (« Stock — GaspiNope »), `h1` décrivant la vue et non l'application, et focus déplacé (ou annonce) au changement de vue (2.4.2, 2.4.6, 2.4.3). À consigner dans le premier bloc d'interface avec le choix du routeur.
- [A-1.5] `apps/web/src/core/i18n/fr.ts` — **Message d'erreur sans piste d'action.** « Serveur indisponible » est clair dans le contexte de cette page de démonstration ; pour les messages réels destinés à l'utilisateur, prévoir un modèle « ce qui s'est passé + quoi faire » (par ex. « Impossible de joindre GaspiNope. Vérifiez que vous êtes sur le Wi-Fi de la maison. ») sans jargon technique (« serveur »). À retenir comme convention de rédaction, pas à corriger dans ce bloc (3.3.3, par analogie).

### Verdict

Bloquants restants : 0. Importants : 1 (A-1.1). Prêt pour clôture : oui, sous réserve de corriger A-1.1, qui porte sur le CSS global dont hériteront tous les blocs suivants. A-1.2 à A-1.5 sont des points d'attention pour le premier bloc d'interface.

Limite : les mesures et tests automatisés tournent sous Playwright WebKit, qui n'est pas Safari iOS. Le comportement réel de VoiceOver et du zoom de texte Safari reste à confirmer par la checklist ci-dessous.

## Checklist manuelle iPhone (VoiceOver)

À faire sur un iPhone réel, Safari, page servie par le serveur Fastify (build de production).

- [ ] Ouverture de la page avec VoiceOver actif : le titre de page « GaspiNope » est annoncé, puis la lecture continue (balayage vers la droite) sur « GaspiNope, en-tête de niveau 1 », puis sur le texte d'état.
- [ ] Langue : la synthèse vocale lit la page avec la voix française (pas d'accent anglais sur « Serveur disponible »).
- [ ] « Vérification du serveur… » : les points de suspension ne sont pas lus littéralement (« points de suspension ») ou, s'ils le sont, c'est jugé acceptable.
- [ ] Annonce de l'état : recharger la page avec VoiceOver actif ; le passage de « Vérification du serveur… » à « Serveur disponible » est annoncé automatiquement, une seule fois, sans interrompre la lecture du titre de façon gênante.
- [ ] Serveur arrêté (ou Wi-Fi coupé) puis rechargement : « Serveur indisponible » est annoncé automatiquement.
- [ ] Rotor « Titres » : un seul titre, « GaspiNope », niveau 1. Rotor « Repères » : un repère « principal ».
- [ ] Mode sombre (Réglages > Luminosité) : fond sombre et texte clair dès le chargement, sans flash blanc ; le texte reste lisible.
- [ ] « Augmenter le contraste » (Réglages > Accessibilité > Affichage et taille du texte) activé : le texte reste lisible en clair et en sombre.
- [ ] Zoom de texte Safari (menu « Aa », jusqu'à 300 %) : le texte grandit, aucun contenu n'est coupé et la page ne défile pas horizontalement (aujourd'hui en échec attendu tant que A-1.1 n'est pas corrigé, en particulier sur un écran de 375 px).
- [ ] Zoom au pincement : autorisé et fonctionnel.
- [ ] Rotation en paysage : la taille du texte ne change pas brutalement et rien ne déborde.
- [ ] **Limite connue (décidée)** : le réglage système « Taille du texte » (Dynamic Type) n'est **pas** suivi par la page pour l'instant ; seul le zoom de texte de Safari l'est. Prise en charge reportée au premier bloc d'interface (`-apple-system-body`). Vérifier simplement que l'activation des grandes tailles Dynamic Type ne casse rien.
