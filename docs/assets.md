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
  .fc-ambient-canvas (halos décoratifs)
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
│   └── _mixins.scss           glass(), reading-surface(), pill-states(), focus-visible-ring()
├── components/                _base, _brand, _navbar, _buttons, _simulator, _chart, _banners,
│                              _editorial, _preferences, _print
└── app.scss                   point d'entrée → public/css/app.css
```

### Identité visuelle

| Rôle | Clair | Sombre |
|---|---|---|
| Primaire (texte, liens) | `#4b3fd8` (7,0:1 sur blanc) | `#a5b4fc` (8,9:1 sur `#0f172b`) |
| Indigo non textuel (curseurs, focus, graphiques) | `#6366f1` | `#6366f1` |
| Boutons pleins | dégradé `#5b52e6 → #7c3aed`, texte blanc ≥ 5,5:1 | idem |
| Secondaire éditoriale (épargne, validation) | `#0f766e` (5,5:1) | `#14b8a6` / `#10b981` |
| Fond | `#f1f5f9` | `#0f172b` |

> `#6366f1` sous du texte blanc ne donne que 4,47:1 : il est réservé aux éléments non textuels (seuil 3:1).

### Règles

- **Verre maîtrisé** : `backdrop-filter: blur(18px) saturate(140%)`, bordures spéculaires 1px, rayons
  24px (cartes majeures), 12px (sous-blocs), 9999px (pilules, micro-morphing au clic).
- **Lisibilité** : zones de lecture (articles, glossaire, mentions légales, tableaux) à haute opacité
  (`--fc-surface-reading` : 86 % en sombre, 94 % en clair), texte limité à 68ch, interligne 1,65,
  `font-variant-numeric: tabular-nums` sur montants, taux et champs numériques.
- **Replis** : `@supports not (backdrop-filter…)`, `prefers-reduced-transparency`, `prefers-reduced-motion`,
  feuille `@media print` (fond blanc, navigation et halos masqués, tableaux dépliés) pour l'export PDF.
- Zéro marge externe sur les racines de composants (espacement par `gap`), imbrication ≤ 3 niveaux,
  calques d'état via `color-mix()`.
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
