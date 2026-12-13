# Interface et accessibilité

## Mobile d'abord

- Conception pour l'écran de téléphone, puis adaptation aux écrans plus larges.
- Zones tactiles d'au moins 44 × 44 px.
- Penser à l'usage d'une main, debout devant un placard.

## Accessibilité (objectif : maximal)

- Niveau visé : **WCAG 2.2 AA** au minimum.
- HTML sémantique d'abord (`button`, `label`, `nav`, titres hiérarchisés) ; ARIA seulement quand le HTML ne suffit pas.
- Tout champ a un libellé, toute image informative un texte alternatif.
- Navigation complète au clavier, focus toujours visible.
- Respect de `prefers-reduced-motion` et du mode sombre (`color-scheme: light dark`, jetons de couleur redéfinis sous `prefers-color-scheme: dark`).
- **Taille du texte** : unités relatives partout (`rem`, `line-height` sans unité), jamais de police en `px`. Sur Safari iOS, cela suit le **zoom de texte de Safari** (menu « Aa ») mais **pas** le réglage système « Taille du texte » (Dynamic Type), qui demande la police `-apple-system-body` : prise en charge prévue au premier bloc d'interface.
- **Texte long** : le CSS global applique `overflow-wrap: break-word` au `body` (aucun défilement horizontal à 200 % sur 320 px). Ce filet **ne couvre pas** les enfants de conteneurs `flex` / `grid` (largeur minimale intrinsèque) : y ajouter `min-width: 0` ou `overflow-wrap: anywhere` sur les éléments portant du texte libre.
- Vérifications : `eslint-plugin-jsx-a11y` (statique), axe-core (e2e), relecture dédiée, VoiceOver sur iPhone (manuel).

## Textes

- Interface en français, textes regroupés dans un fichier de traductions, jamais en dur dans les composants.

## CSS

- Préférence de l'utilisateur : **CSS natif**, SCSS seulement si nécessaire. Tailwind écarté (lourd en solo).
- Piste : CSS Modules (du CSS natif limité au composant, supporté nativement par Vite) + variables CSS pour les couleurs, espacements, tailles. Choix définitif dans le premier bloc d'interface.
- État actuel (bloc 00) : un seul fichier global, `apps/web/src/core/styles/global.css` (variables `--color-*`, `--space-*`).
- Compatibilité WebKit / Chromium / Gecko : Autoprefixer pour les préfixes (**pas encore installé** : préfixes écrits à la main d'ici le premier bloc d'interface), vérification du support des propriétés récentes dans les trois moteurs.
