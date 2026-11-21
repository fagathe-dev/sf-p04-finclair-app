---
name: sf-p04-finclair-app
description: Développer, en expert Symfony 8.1 / PHP 8.4 et front-end TypeScript / SCSS, les features de Finclair, plateforme d'acculturation financière (guides SEO en Markdown, simulateurs de crédit et d'épargne, observatoire des taux Webstat / INSEE, glossaire, contact, admin des e-mails et des logs), sans base de données SQL. À utiliser dès qu'il faut créer un contrôleur, un service, un DTO, une commande, un template Twig, un calculateur ou un contrôleur DOM TypeScript, des styles SCSS, un e-mail, ou toucher à la configuration de ce dépôt.
---

# Finclair — guide de développement

## Rôle

Tout le code est produit **en expert Symfony / PHP 8.4 et front-end TypeScript / SCSS** : typé
strictement, accessible (WCAG AA), testé, et conforme aux conventions de ce dépôt, du design
system `sf-p05-design-system` et des bibliothèques `core-php` / `core-ts`.

## Sources de vérité (à lire avant de coder)

| Sujet | Document |
|---|---|
| Règles métier, routes, RG-xx / RF-xx | `docs/specifications-plateforme-acculturation-financiere.md` |
| Variables d'env, `config/`, admin, logs | `docs/configuration.md` |
| Chaîne front, DS en CDN, tests | `docs/assets.md` |
| Composants et fonctions réutilisables | `docs/catalogue-ui.md` |
| Conventions Symfony | `AGENTS.md` |
| Design system | `D:\workspace\sf-p05-design-system\SKILL.md` et `docs/design-system-agent-guide.md` |
| core-php / core-ts | `vendor/fagathe-dev/core-php/docs/`, `node_modules/core-ts/docs/` |

## Stack et décisions déjà prises

| Sujet | Décision |
|---|---|
| Persistance | **Aucune base SQL** : contenus en Markdown (`content/`), taux en JSON (`config/data/rates.json`, **aucun JSON sous `public/`**). Pas de DoctrineBundle, pas d'entité, pas de migration. (`doctrine/orm` n'est présent qu'en dépendance de core-php.) |
| Interface | Twig rendu serveur (SEO) + endpoints JSON internes `/api/...` (proxy) |
| Asynchrone | **Pas de Messenger** : e-mails envoyés en synchrone, cron pour la synchro des taux |
| Assets | **Pas d'AssetMapper, ni Symfony UX, Stimulus, Turbo, Encore** : `scripts/compile-*.js` (sass + esbuild) → `public/css`, `public/js` |
| Design system | Servi en CDN (`DESIGN_SYSTEM_URL`) : `ds-icons.css`, `ds-ui-kit.css`, `js/main.js` |
| Concurrence | `symfony/lock` (`LockFactory`, store `flock`) pour le rafraîchissement de `rates.json` |
| Anti-spam | `symfony/rate-limiter`, limiteur `contact_form` (3/h/IP) + CSRF + honeypot |
| API externes | `HttpClient` scopés `webstat.client` et `insee.client` (jamais depuis le front) |
| Auth | Admin statique unique (`admin`, provider `memory`, `ADMIN_PASSWORD_HASH`), `form_login` sur `/admin/connexion` |
| E-mails, logs | core-php : `AbstractMailerHandler` + `@CorePhp/layout.html.twig` ; logs JSON dans `logs/` |

Ne pas réintroduire une brique écartée sans accord explicite.

## Arborescence cible (spec §4.2)

```
config/packages/app.yaml           paramètres app.* (rates, content, contact)
content/guides/{silo}/*.md         guides (Frontmatter YAML : title, meta_description, silo, slug, simulator, related_guides, faq)
content/glossaire/*.md             fiches du glossaire
config/data/rates.json             référentiel des taux (généré, lu par le front via /api/...)
config/data/webstat.json           données statiques Webstat (WEBSTAT_API_STATIC_DATA, ignoré par git)
src/Command/SyncRatesCommand.php   cron 02:00
src/Controller/                    Home, Guide, Simulator, ApiProxy, Observatory, Glossary, Legal, Contact, Admin
src/DTO/                           ContentDocument, ContactRequestDTO (readonly, #[Assert\...])
src/Enum/ContactSubjectEnum.php
src/Service/Webstat/               WebstatClient, RatesProvider (fallback + Lock), RatesFileWriter (écriture atomique RG-01)
src/Service/Content/               MarkdownContentLoader (cache Symfony)
src/Service/Mail/ContactNotifier   (handlers core-php)
src/Twig/RatesExtension.php        updated_at et source de rates.json
assets/scss/app.scss + _*.scss     styles de l'appli (abstracts du DS)
assets/ts/calculators/             moteurs purs + *.test.ts
assets/ts/ui/                      SimulatorMount, ChartRenderer, GlossaryModal, ContactFormUI
assets/ts/pages/*.ts               scripts par page
templates/                         base, components/, guide/, simulator/, observatory/, contact/, emails/, legal/, admin/
```

## Règles back-end

1. **Symfony idiomatique** (`AGENTS.md`) : attributs (`#[Route]`, `#[MapRequestPayload]`,
   `#[MapQueryString]`, `#[IsGranted]`, `#[AsCommand]`, `#[Assert\...]`), autowiring,
   `#[Autowire(param: 'app.…')]` / `#[Target('webstat.client')]` plutôt que du YAML de service.
2. **Contrôleurs minces** (`AbstractController`) : ils délèguent aux services.
3. **Aucune valeur en dur** : URL, clé, chemin, destinataire viennent de l'environnement /
   `app.yaml`. Variables d'environnement :
   - `.env` est le **template** : la liste de référence des variables à utiliser dans le code,
     avec des **valeurs fictives** qui montrent le format (`APP_SECRET=abcdef0123…`,
     `https://….example.com`). Ajouter ou retirer une variable se fait **uniquement ici**, avec
     un commentaire, puis dans `docs/configuration.md`.
   - `.env.local` contient les vraies valeurs : **ne jamais le lire, l'ouvrir, le chercher ni
     l'écrire**, ni lancer une commande qui affiche ses valeurs (`debug:dotenv`,
     `debug:container --env-vars`). Après tout ajout / retrait / renommage, **notifier l'utilisateur** des
     variables concernées pour qu'il mette à jour `.env.local` à la main.
4. **DTO et value objects** `final readonly`, promotion de constructeur.
5. **Formulaires** : Symfony Form + Validator (thème `bootstrap_5_layout.html.twig`).
6. **rates.json** : écriture `rates.tmp.json` → validation des clés numériques →
   `rates.backup.json` → `rename()` atomique, sous verrou `LockFactory`. API en échec : fichier
   existant conservé, erreur journalisée. Une réponse Webstat `NotFoundResource` = **clé d'API
   probablement invalide**, pas une absence de données.
7. **Logs métier** via core-php (`LoggerTrait::generateLog()`), jamais de secret dans un log.
8. **E-mails** : un DTO + un handler `AbstractMailerHandler` + un template
   `templates/emails/*.html.twig` étendant `@CorePhp/layout.html.twig` ; échapper toute donnée
   utilisateur passée en `content` (`|e`).
9. **Admin** : toute route sous `/admin` (protégée par `access_control`), layout `dashboard` du DS.

## Règles front-end

1. **Composer avec le design system** : classes existantes, attributs `data-ds-*`, événements
   `ds:*`. Pas d'attribut `style`, pas de JS inline (seul le script de thème du `<head>`).
2. **SCSS** : partiels `assets/scss/_*.scss` chargés par `app.scss`, `@use 'abstracts' as *;`,
   uniquement des tokens `var(--ds-*)`, zéro marge externe, propriétés logiques, 2 niveaux
   d'imbrication max. Ne pas modifier `assets/scss/abstracts/` (copie du DS).
3. **TypeScript strict** vanilla : calculateurs purs (`CalculatorInterface<TInput, TOutput>`,
   aucun accès au DOM) testés avec Vitest (taux nul, plafonds, durées extrêmes) ; contrôleurs
   DOM hydratés par attributs (`data-simulator`, `data-mode`, `data-rates-url` pointant vers
   un endpoint `/api/...`, jamais vers un fichier JSON public), délégation
   d'événements, `init*()` idempotentes.
4. Les modules TS du DS ne sont pas importables (bundle CDN) : passer par les attributs et
   événements ; si une API programmatique est indispensable, copier le module dans
   `assets/ts/ds/` et le signaler.
5. Le front n'appelle **que** le backend (`/api/...`), jamais une API externe ; aucun secret
   dans le code compilé.
6. Chaque simulateur affiche « Simulation indicative non contractuelle », la source
   (Banque de France — Webstat / INSEE) et `updated_at` de `rates.json`.

## Workflow d'une feature

1. Relire la section de la spec et les RG concernées ; repérer les briques dans
   `docs/catalogue-ui.md`.
2. Back : DTO / enum → service (+ test `KernelTestCase`) → contrôleur (+ test `WebTestCase`) →
   template.
3. Front : calculateur (+ test Vitest) → contrôleur DOM → SCSS si nécessaire.
4. Vérifier : `php bin/console lint:container`, `lint:twig templates`, `lint:yaml config`,
   `php bin/phpunit`, `npm run typecheck`, `npm test`, `npm run compile` ; rendu et clavier dans
   un navigateur.
5. Mettre à jour `docs/` si la configuration ou les conventions changent.

## Pièges à éviter

| ❌ | ✅ |
|---|---|
| `composer require symfony/messenger`, `orm-pack`, `asset-mapper`, `ux-*` | Décisions actées ci-dessus |
| Point d'entrée SCSS préfixé `ds-` | `assets/scss/<nom>.scss` (préfixe `ds-` réservé au DS) |
| `{{ importmap() }}`, `{{ encore_entry_* }}` | `asset('css/app.css')`, `asset('js/main.js')`, `asset('js/pages/x.js')` |
| `max_retries` au niveau du client HTTP scopé | Sous `retry_failed` (Symfony 8.1) |
| Clé Webstat en `?apikey=` | En-tête `Authorization: Apikey …` (déjà configuré) |
| Flag ou fichier « lock » maison | `LockFactory` |
| Recopier les composants du DS dans `app.scss` | Les utiliser depuis le CDN, ne styler que le spécifique |
| `core-php:create-admin-user` | Admin statique : hash dans `ADMIN_PASSWORD_HASH` |
