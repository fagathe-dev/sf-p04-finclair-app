# Chaîne front (SCSS, TypeScript, lint)

Ni AssetMapper, ni Symfony UX / Stimulus / Turbo, ni Webpack Encore : deux scripts Node repris de
`sf-p05-design-system` compilent les sources vers `public/`, et Twig inclut les fichiers avec
`asset()`.

## Chargement dans `base.html.twig`

```
<head>
  js/theme_switcher.js                          ← script classique BLOQUANT : thème avant le 1er rendu
  {{ DESIGN_SYSTEM_URL }}/assets/ds-icons.css   ← design system (CDN)
  {{ DESIGN_SYSTEM_URL }}/css/ds-ui-kit.css     ← design system (CDN)
  css/app.css                                   ← couche d'identité FinClair
</head>
<body>
  {{ DESIGN_SYSTEM_URL }}/js/main.js            ← interactions du DS (CDN)
  js/main.js                                    ← scripts de l'appli (module)
</body>
```

Le noyau du design system n'est **jamais modifié** : composants, tokens `--ds-*`, icônes et
interactions (`data-ds-toggle`, `data-ds-dismiss`, segmented control…) viennent du CDN ; FinClair ne
fait que surcharger des tokens et ajouter ses composants.

## Thème : `assets/ts/theme_switcher.ts`

- Mode `auto` | `light` | `dark`, **sombre par défaut** (mémorisé si aucune préférence).
- Même clé `localStorage` (`ds-theme`) et mêmes valeurs que le service de thème du DS.
- Sélecteur dans la barre de navigation : segmented control du DS `[data-theme-switcher]`
  (options `data-value`), clic ou flèches (événement `ds:change`) ; en `auto`, suit l'appareil.
- Script autonome (aucun import / export) chargé sans `type="module"` pour s'exécuter avant le rendu.

## SCSS

```
assets/scss/
├── abstracts/                 copie intacte de sf-p05-design-system (aucune sortie CSS, ne pas modifier)
├── themes/
│   ├── _finclair-tokens.scss  surcharge des --ds-* et tokens de marque --fc-* (clair / sombre)
│   └── _mixins.scss           sheet(), frame(), lift(), mono-label(), focus-visible-ring()
├── components/                _base, _brand, _navbar, _buttons, _simulator, _chart, _banners,
│                              _editorial, _preferences, _print
└── app.scss                   point d'entrée → public/css/app.css
```

### Identité visuelle : « Olive & Papier » (version douce)

Toutes les teintes viennent des palettes de `abstracts/_primitives.scss`, lues par
`themes/_finclair-tokens.scss` ; les composants n'utilisent que des `var(--ds-*)` et `var(--fc-*)`.

| Rôle | Clair | Sombre |
|---|---|---|
| Fond | taupe 100 `#f5f5f4` | taupe 950 `#0c0a09` |
| Cartes | blanc | taupe 900 `#1c1917` |
| Texte | taupe 900 (16,0:1 sur le fond) | taupe 50 (18,9:1) |
| Texte secondaire | taupe 600 (7,0:1 sur le fond) | taupe 400 (6,9:1 sur carte) |
| Primaire (liens, boutons, curseurs) | olive 900 `#30402b` (texte du bouton 10,6:1) | olive 400 `#93b387` (texte du bouton 7,0:1) |
| Accent (sur-titres) | amber 700 / 100 / 900 | amber 400 / 950 / 200 |
| Filet au survol `--fc-border-hover` | taupe 400 | taupe 500 |

### Règles

- **Papier mat** : surfaces opaques, ni dégradé, ni verre, ni halo. `sheet()` pour les cartes,
  `frame()` pour les blocs majeurs (simulateur, formulaire, modales), filets de 1px.
- **Ombres diffuses** `--fc-shadow-{sm,md,lg}`, discrètes ; `lift()` soulève légèrement un élément
  cliquable au survol.
- **Rayons** du design system : 16px (cartes), 12px (sous-blocs), 8px (champs), pilule (boutons, badges).
- **Typographie** : Inter pour la lecture, Fira Code pour sur-titres, libellés et valeurs de KPI ;
  texte limité à 68ch, interligne 1,65, `tabular-nums` sur montants, taux et champs numériques.
- **Liens** soulignés dans le texte courant : l'olive est trop proche de l'encre pour s'en distinguer seul.
- **États** (badges, alertes) : toujours un couple `--ds-color-{rôle}-container` /
  `--ds-color-on-{rôle}-container`, jamais un voile translucide.
- **Replis** : `prefers-reduced-motion`, feuille `@media print` (fond blanc, navigation masquée,
  tableaux dépliés) pour l'export PDF.
- Zéro marge externe sur les racines de composants (espacement par `gap`), imbrication ≤ 3 niveaux.
- Points d'entrée : tout `assets/scss/*.scss` sans `_` initial (le préfixe `ds-` est réservé au DS).

## TypeScript

```
assets/ts/
├── main.ts                    point d'entrée (module)
├── theme_switcher.ts          thème (script classique du <head>)
├── calculators/               moteurs purs, zéro DOM, testés (RG-02 à RG-11)
│   ├── CalculatorInterface.ts contrat calculate(input): output + seuils d'usure
│   ├── finance.ts             annuités, amortissement, résolution numérique
│   └── *Calculator.ts, *.test.ts
└── ui/
    ├── RatesProvider.ts       chargement typé de data-rates-url (/api/rates) + valeurs de repli
    ├── SimulatorMount.ts      hydratation [data-simulator], champs ↔ curseurs, pilules, URL, partage (core-ts)
    ├── simulators/            adaptateurs calculateur → vue (KPI, cartes, alertes, graphique, tableau)
    ├── ResultRenderer.ts      rendu de la vue (textContent uniquement)
    ├── ChartRenderer.ts       SVG : barre de répartition, courbes d'évolution
    ├── GlossaryModal.ts       <dialog> du glossaire ([data-glossary], /api/glossaire/{slug})
    ├── ContactFormUI.ts       champs par motif, validation client, brouillon local (core-ts)
    └── Navigation.ts          menu mobile, onglets ARIA
```

- `tsconfig.json` : `strict`, `noUncheckedIndexedAccess`, `lib` ES2022 ; alias `@/…`, `@calculators/…`, `@ui/…`.
- Les modules TS du DS ne sont pas importables (bundle CDN) : passer par ses attributs `data-ds-*`
  et ses événements `ds:*`.
- **Poids** : `main.js` ≈ 97 Ko minifié, dont ~65 Ko (non minifié) du parseur `marked`, embarqué
  parce que `core-ts` ne déclare pas `"sideEffects": false` et que son module presse-papier importe
  le barrel de la bibliothèque. Correctif à faire dans core-ts.

## Commandes

| Commande | Effet |
|---|---|
| `npm run dev` / `compile` / `build` | Compilation (watch / développement / production) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest (calculateurs) |
| `npm run lint` | typecheck + ESLint + Stylelint + `lint:container` / `lint:twig` / `lint:yaml` + PHPStan (niveau 6) |
| `npm run lint:fix` | Corrections automatiques ESLint et Stylelint |

Configurations : `eslint.config.mjs` (typescript-eslint `strictTypeChecked`), `.stylelintrc.json`
(`stylelint-config-standard-scss`, imbrication ≤ 3), `phpstan.dist.neon` (+ extension Symfony).

## Sorties de build (non versionnées)

`public/css/`, `public/js/`, `node_modules/`.
