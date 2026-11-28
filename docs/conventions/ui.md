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
- Respect de `prefers-reduced-motion`, des tailles de texte système (unités relatives) et du mode sombre.
- Vérifications : `eslint-plugin-jsx-a11y` (statique), axe-core (e2e), relecture dédiée, VoiceOver sur iPhone (manuel).

## Textes

- Interface en français, textes regroupés dans un fichier de traductions, jamais en dur dans les composants.

## CSS

- Préférence de l'utilisateur : **CSS natif**, SCSS seulement si nécessaire. Tailwind écarté (lourd en solo).
- Piste : CSS Modules (du CSS natif limité au composant, supporté nativement par Vite) + variables CSS pour les couleurs, espacements, tailles. Choix définitif dans le premier bloc d'interface.
- Compatibilité WebKit / Chromium / Gecko : Autoprefixer pour les préfixes, vérification du support des propriétés récentes dans les trois moteurs.
