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

## Passe 2 — 2026-11-30

Commit audité : `49b00a8` (branche `block/00-foundation`) ; changements depuis la passe 1 : `git diff 3fea87e -- apps/web`. A-1.2 à A-1.5 sont reportés au premier bloc d'interface (décision prise) et ne sont pas repris comme constats.

### Ce qui a été vérifié

- **Tests automatisés** : `pnpm test:e2e` — 48/48 verts (16 par moteur : Chromium « Pixel 7 », WebKit « iPhone 15 », Firefox 393 px), dont TC-00.85 (délai réel d'environ 10 s attendu, puis « Serveur indisponible »), TC-00.86 (ni défilement horizontal ni titre coupé à 320 px / 200 %), TC-00.87 (nom accessible du `h1` exactement « GaspiNope » à 320 px / 200 %), TC-00.88 (mot de 60 caractères replié). axe toujours sans violation (TC-00.42, clair et sombre, disponible et indisponible).
- **A-1.1, mesures propres** (script Playwright jetable, supprimé ensuite ; build de production servi par `vite preview`, réponse santé simulée ; taille de texte racine forcée) — résultats identiques dans Chromium, WebKit et Firefox :

  | Largeur | Texte | `scrollWidth` page | `h1` contenu / boîte | Rendu du titre                                                                    |
  | ------- | ----- | ------------------ | -------------------- | --------------------------------------------------------------------------------- |
  | 320 px  | 100 % | 320 = 320          | 288 / 288            | une ligne                                                                         |
  | 320 px  | 200 % | 320 = 320          | 256 / 256            | « Gaspi » / « Nope », coupure à `<wbr>`                                           |
  | 375 px  | 200 % | 375 = 375          | 311 / 311            | « Gaspi » / « Nope », coupure à `<wbr>`                                           |
  | 375 px  | 300 % | 375 = 375          | 279 / 279            | « Gaspi » / « Nope », coupure à `<wbr>`                                           |
  | 393 px  | 200 % | 393 = 393          | 329 / 329            | une ligne (326 px de texte pour 329 px)                                           |
  | 393 px  | 300 % | 393 = 393          | 297 / 297            | « Gaspi » / « Nope », coupure à `<wbr>`                                           |
  | 320 px  | 300 % | 320 = 320          | 224 / 224            | 4 lignes : chaque moitié coupée au milieu par `overflow-wrap` (filet de sécurité) |

  Aucun défilement horizontal, aucun texte rogné, dans tous les cas. Le cas 320 px / 300 % va au-delà de l'exigence (200 %, 1.4.4) et ne correspond à aucun iPhone pris en charge par un iOS récent (375 px minimum) : la coupure en milieu de mot y est le comportement attendu du filet, sans perte d'information.

- **Nom accessible du titre** : arbre d'accessibilité (instantané ARIA Playwright) identique dans les 3 moteurs : `heading "GaspiNope" [level=1]`. `<wbr>` n'ajoute ni espace ni caractère ; le texte est toujours dans `fr.ts` (`appNameParts`), pas en dur. `<title>` inchangé. La restitution réelle par VoiceOver iOS (un seul élément lu « GaspiNope », pas « Gaspi » puis « Nope ») reste à confirmer sur l'appareil, voir la checklist.
- **CSS global** : `word-wrap` puis `overflow-wrap: break-word` sur `body`, hérité par tout le texte, ordre correct (la propriété standard l'emporte). Pris en charge sans préfixe par les 3 moteurs. Pas d'effet sur le contraste, le mode sombre ni l'espacement (1.4.12).
- **Annonce du délai dépassé** (4.1.3) : la même région `role="status"`, présente dès le premier rendu, passe de « Vérification du serveur… » à « Serveur indisponible » au bout de 10 s ; aucune région ajoutée ou recréée, un seul changement de texte, donc une seule annonce polie. Après le délai, la requête est annulée (`AbortSignal.timeout`) : pas de second changement d'état tardif si le serveur finit par répondre (le résultat est définitif, et le composant ignore toute réponse après démontage). L'état reste porté par le texte (1.4.1). Pas de limite de temps imposée à l'utilisateur (2.2.1 non concerné : c'est le délai d'attente de l'application, pas un temps de lecture ou d'action).
- **Non-régression** : structure (`main`, un `h1`, ordre de lecture), langue, titre, `viewport`, contrastes, mode sombre, unités relatives : inchangés et vérifiés par les tests. Aucun élément interactif ajouté.

### Bloquant

Aucun.

### Important

Aucun. **A-1.1 est résolu** : la page ne défile plus horizontalement et le titre n'est plus rogné à 200 % (et à 300 % sur les largeurs d'iPhone réelles), dans les 3 moteurs ; le nom accessible est conservé ; le cas est couvert par TC-00.86 à TC-00.88.

### Mineur

- [A-2.1] `apps/web/src/core/styles/global.css:32-37` — **Le filet `overflow-wrap: break-word` ne protège pas les éléments flexibles ou de grille.** `break-word` ne réduit pas la largeur minimale intrinsèque (`min-content`) d'un élément ; or un enfant de conteneur `flex`/`grid` ne descend pas sous cette largeur (`min-width: auto`). Mesuré (script jetable, 320 px) : un mot de 60 caractères dans une rangée `display: flex` (texte + bouton) produit un `scrollWidth` de 455 à 459 px dans les 3 moteurs avec `break-word`, contre 320 px avec `overflow-wrap: anywhere`. Rien à corriger sur la page actuelle (flux en bloc uniquement, TC-00.88 vert), mais le premier bloc d'interface mettra très probablement des noms de produits dans des rangées flexibles (nom + bouton d'action) : c'est exactement le cas que le commentaire du CSS présente comme couvert (« Inherited by all text »). Piste, au choix du premier bloc d'interface : `min-width: 0` sur les éléments flexibles qui portent du texte libre, ou `overflow-wrap: anywhere` sur ces éléments (Safari ≥ 15.4) ; et un cas e2e de type TC-00.88 dans une rangée flexible réelle (1.4.10). Préciser au passage le commentaire du CSS pour ne pas laisser croire à une protection générale.

### Remarque hors accessibilité (pour la revue)

`AbortSignal.timeout` (Safari iOS ≥ 16, Chrome ≥ 103, Firefox ≥ 100) est appelé dans le `try` de `apps/web/src/core/api/health.ts` : sur un navigateur qui ne le connaît pas, l'exception est absorbée et la page affiche « Serveur indisponible » alors que le serveur répond. Sans incidence si la cible est iOS 16 ou plus ; à confirmer avec la cible navigateurs du projet.

### Verdict

Bloquants restants : 0. Importants : 0 (A-1.1 résolu). Mineurs : 1 (A-2.1, point d'attention pour le premier bloc d'interface). Prêt pour clôture : **oui**.

Limite : mesures et tests sous Playwright WebKit, qui n'est pas Safari iOS ; la taille de texte est simulée par la taille de police racine, pas par le zoom de texte « Aa » de Safari ni par Dynamic Type. La checklist ci-dessous reste à passer sur un iPhone réel.

## Checklist manuelle iPhone (VoiceOver)

À faire sur un iPhone réel, Safari, page servie par le serveur Fastify (build de production). Mise à jour en passe 2.

- [ ] Ouverture de la page avec VoiceOver actif : le titre de page « GaspiNope » est annoncé, puis la lecture continue (balayage vers la droite) sur « GaspiNope, en-tête de niveau 1 », puis sur le texte d'état.
- [ ] Titre d'un seul tenant : l'en-tête est lu en **un seul** élément, « GaspiNope », prononcé comme un mot, et non « Gaspi » puis « Nope » sur deux balayages (vérifier aussi avec le zoom de texte à 200 %, quand le titre est visuellement sur deux lignes).
- [ ] Langue : la synthèse vocale lit la page avec la voix française (pas d'accent anglais sur « Serveur disponible »).
- [ ] « Vérification du serveur… » : les points de suspension ne sont pas lus littéralement (« points de suspension ») ou, s'ils le sont, c'est jugé acceptable.
- [ ] Annonce de l'état : recharger la page avec VoiceOver actif ; le passage de « Vérification du serveur… » à « Serveur disponible » est annoncé automatiquement, une seule fois, sans interrompre la lecture du titre de façon gênante.
- [ ] Serveur arrêté (ou Wi-Fi coupé) puis rechargement : « Serveur indisponible » est annoncé automatiquement.
- [ ] Serveur figé (par ex. `kill -STOP <pid>` du processus Fastify, puis rechargement ; `kill -CONT <pid>` ensuite) : « Vérification du serveur… » reste affiché environ 10 s, puis « Serveur indisponible » est annoncé automatiquement, une seule fois ; aucune annonce supplémentaire après la reprise du serveur.
- [ ] Rotor « Titres » : un seul titre, « GaspiNope », niveau 1. Rotor « Repères » : un repère « principal ».
- [ ] Mode sombre (Réglages > Luminosité) : fond sombre et texte clair dès le chargement, sans flash blanc ; le texte reste lisible.
- [ ] « Augmenter le contraste » (Réglages > Accessibilité > Affichage et taille du texte) activé : le texte reste lisible en clair et en sombre.
- [ ] Zoom de texte Safari (menu « Aa », jusqu'à 300 %) : le texte grandit, le titre passe sur deux lignes « Gaspi » / « Nope » sans être coupé au milieu d'un mot, aucun contenu n'est rogné et la page ne défile pas horizontalement. Si possible sur un écran de 375 px (iPhone SE 2/3, 12/13 mini), le plus exigeant.
- [ ] Zoom au pincement : autorisé et fonctionnel.
- [ ] Rotation en paysage : la taille du texte ne change pas brutalement et rien ne déborde.
- [ ] **Limite connue (décidée)** : le réglage système « Taille du texte » (Dynamic Type) n'est **pas** suivi par la page pour l'instant ; seul le zoom de texte de Safari l'est. Prise en charge reportée au premier bloc d'interface (`-apple-system-body`). Vérifier simplement que l'activation des grandes tailles Dynamic Type ne casse rien.
