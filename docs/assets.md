# Chaîne front (SCSS, TypeScript)

Ni AssetMapper, ni Symfony UX / Stimulus / Turbo, ni Webpack Encore : deux scripts Node repris de
`sf-p05-design-system` compilent les sources vers `public/`, et Twig inclut les fichiers avec
`asset()`.

## Chargement dans `base.html.twig`

```
<head>
  script de thème en ligne (seul script inline autorisé)
  {{ DESIGN_SYSTEM_URL }}/assets/ds-icons.css   ← design system (CDN)
  {{ DESIGN_SYSTEM_URL }}/css/ds-ui-kit.css     ← design system (CDN)
  css/app.css                                   ← styles de l'appli
</head>
<body>
  {{ DESIGN_SYSTEM_URL }}/js/main.js            ← interactions du DS (CDN)
  js/main.js                                    ← scripts de l'appli
  {% block javascripts %}                       ← js/pages/<page>.js si besoin
</body>
```

Le design system n'est **pas** recopié : composants, tokens `--ds-*`, icônes et interactions
(`data-ds-toggle`, `data-ds-dismiss`, `<dialog>`, thème, presse-papier) viennent du CDN.

## SCSS

```
assets/scss/
├── abstracts/   copie de sf-p05-design-system/assets/scss/abstracts (aucune sortie CSS)
└── app.scss     point d'entrée → public/css/app.css
```

- `scripts/compile-scss.js` : **tout fichier `assets/scss/*.scss` qui ne commence pas par `_`**
  est un point d'entrée (le préfixe `ds-` est réservé au design system). Les partiels `_*.scss`
  et les sous-dossiers sont importés, jamais compilés seuls.
- Chaque partiel commence par `@use 'abstracts' as *;` (ou `'../abstracts'` dans un
  sous-dossier) et n'utilise que des tokens `var(--ds-*)` et les helpers du DS
  (`media-up()`, `type()`, `focus-ring`, `state-layer()`, `effects()`, `spatial()`…).
- `abstracts/` est à resynchroniser depuis le DS quand celui-ci évolue ; ne pas le modifier ici.

## TypeScript

```
assets/ts/
├── main.ts          point d'entrée chargé partout → public/js/main.js
├── calculators/     moteurs de calcul purs (CalculatorInterface<TInput, TOutput>, zéro DOM)
├── ui/              contrôleurs DOM (SimulatorMount, ChartRenderer, GlossaryModal, ContactFormUI)
└── pages/*.ts       un point d'entrée par page → public/js/pages/*.js
```

- `scripts/compile-ts.js` (esbuild, identique au DS) : `main.ts` + `pages/*.ts`, ESM, code
  partagé extrait dans `public/js/chunks/`, fichiers obsolètes supprimés à chaque build.
  L'avertissement `empty-glob` disparaît dès le premier fichier dans `pages/`.
- Alias (`tsconfig.json`, lus par esbuild et Vitest) : `@/…`, `@calculators/…`, `@ui/…`.
- Bibliothèque utilitaire : `core-ts` (dépendance Git, `import { … } from 'core-ts'`).
- Les modules TypeScript du DS (`openDialog`, `Toast`, `themeService`…) ne sont **pas**
  importables : le DS est un bundle CDN, pas un paquet npm. Piloter le DS par ses attributs
  `data-ds-*` et écouter ses événements `ds:*` (`ds:change`, `ds:open`, `ds:close`,
  `ds:theme-change`). Si une API programmatique devient indispensable, copier le module
  concerné dans `assets/ts/ds/` en le signalant.

## Tests

- Vitest + jsdom : fichiers `assets/ts/**/*.test.ts` (`npm test`).
- Chaque calculateur est testé sur ses cas limites (taux nul, plafond dépassé, durée extrême),
  conformément à la spec §4.3.

## Sorties de build (non versionnées)

`public/css/`, `public/js/`, `node_modules/`.
