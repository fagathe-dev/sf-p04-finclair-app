# Catalogue des briques réutilisables

Inventaire de ce qu'apportent les trois projets internes, et correspondance avec les besoins de
la spec. **Réutiliser avant de créer** : une brique absente ici se crée dans l'appli (SCSS dans
`assets/scss/_*.scss`, TS dans `assets/ts/`), jamais en dupliquant un composant existant.

Sources : `D:\workspace\sf-p05-design-system` (doc vivante : `/ui/docs/{catégorie}/{composant}`,
guide `docs/design-system-agent-guide.md`), `D:\workspace\core-ts\docs\`,
`D:\workspace\core-php\docs\`.

---

## 1. Design system `sf-p05-design-system` (CDN)

Classes en kebab-case, sans préfixe `.ds-` ; rôles de couleur `primary`, `secondary`,
`tertiary`, `success`, `warning`, `info`, `danger` ; thème clair / sombre via
`<html data-ui-theme>`.

### Composants SCSS

| Domaine | Composants (classes racines) |
|---|---|
| Layout | `.layout-app` (site public), `.layout-auth` (connexion), `.layout-dashboard` (admin), `.container`, `.row` / `.col-*`, `.footer` |
| Components | `.accordion`, `.badge`, `.box`, `.btn-close`, `.btn` (solid, soft, outline, ghost, tailles, `.btn-pill`), `.card`, `.collapse`, `.dropdown`, `.hero`, `.jumbotron`, `.list-group` |
| Content | `.avatar`, `.code-block` / `code`, `.figure`, `.gallery`, `.img-*`, `.table` (`.table-hover`, `.table-striped`, `.table-responsive`), typographie |
| Forms | `.form-control`, `.form-select` (combobox ARIA), `.form-check` (radio, checkbox, switch), `.form-floating`, `.form-range` (curseur + `<output>`), `.segmented-control`, `.selectable-card`, `.chip`, validation (`.is-invalid`, `.invalid-feedback`), `.md-editor`, previewer |
| Navigation | `.breadcrumb`, `.nav` / `.nav-tabs`, `.navbar` (+ `.navbar-end`, `.navbar-dropdown`), `.pagination`, `.sidebar` |
| Feedback | `.alert` (`.alert-soft-{rôle}`, `.alert-solid-{rôle}`, `.alert-dismissible`), `.toast`, `dialog.modal` |
| Utilities | background, border, columns, display, flex, gap, grid, icons, link, object-fit, shadow, sizing, spacing, text |

Icônes : Remix Icon `ri-*` (à privilégier), MDI, Boxicons, Line Awesome.

### Interactions (main.js du CDN, par attributs)

| Attribut | Effet |
|---|---|
| `data-ds-toggle="collapse\|accordion\|dropdown\|sidebar"` + `data-ds-target="#id"` | Bascules |
| `data-ds-toggle="modal"` + `data-ds-target="#id"` sur un `<dialog class="modal">` | `showModal()` + backdrop, émet `ds:open` |
| `data-ds-dismiss="alert\|toast\|modal\|dialog\|sidebar"` | Fermetures (+ Échap) |
| `input.form-range[type=range]` + `<output class="form-range-value" for="id" data-range-value>` | Remplissage de piste, `data-range-format="{value} €"`, émet `ds:change` (`detail.value: number`) |
| `select.form-select` | Combobox ARIA, émet `ds:change` (`data-ds-native` pour garder le natif) |
| `.segmented-control` (options `role="radio"` `data-value`) | Sélection clavier, émet `ds:change` (`detail.value: string`) |
| `[data-ds-theme-switch]` | Sélecteur de thème `auto` / `light` / `dark` |
| `[data-copy-target]` | Copie dans le presse-papier (via core-ts) |
| `[data-markdown]` | Conversion Markdown → HTML côté client |

### Templates Twig du DS à reprendre (lors de la création des pages)

`templates/layouts/{app,auth,dashboard}.html.twig`, `templates/fragments/_navbar_app`,
`_footer_app`, `_flash_messages`, `_sidebar_dashboard`, `_navbar_dashboard`,
`_navbar_auth_dropdown` : à copier dans `templates/` et adapter (liens `path()`, retirer les
conditions `app.environment == 'dev'`).

---

## 2. core-ts (`import { … } from 'core-ts'`)

| Module | API | Usage dans Finclair |
|---|---|---|
| Presse-papier | `copyToClipboard`, `copyWithButtonFeedback`, `copyElementContent`, `isClipboardSupported`, `initClipboardHandlers` | Bouton « Partager ce scénario » (URL de simulation) |
| URL | `addQueryParams`, `removeQueryParams`, `getQueryParams`, `getCurrentUrl`, `getCurrentPath` | Valeurs du simulateur dans la query string (Compact → Plein Écran, partage) |
| Stockage | `StorageService` (local / session, quota géré), `CookieHelper` | Sauvegarde locale de scénarios, brouillon du formulaire de contact |
| Formulaires | `FormManager`, `SelectableField`, `fill*`, `get*`, `clear*` (dont `clearValidation`, `clearFeedback`) | Champs conditionnels du contact (motif), validation client |
| Requêtes | `fetchGET`, `fetchPOST`, `createApiClient`, `ApiError`, `HTTP_STATUS`, `handleApiResponse` | Appels au proxy `/api/...` uniquement (jamais d'API externe) |
| DOM | `$`, `createElement`, `insertElementToDOM` | Rendu des résultats, tableaux d'amortissement, SVG |
| Markdown | `convertMarkdownToHtml` | Usage ponctuel côté client ; les articles sont rendus côté serveur (SEO) |
| Dates | `DateFormatter`, `DateCalculator`, `ensureDate` | Horodatage `updated_at`, quinzaines du Livret A |
| Chaînes / fichiers | `string`, `FileSizeFormatter`… | Selon besoin |

Hors périmètre : `locator` (géolocalisation), `drag-n-drop`, `FileUploader`.

---

## 3. core-php (`Fagathe\CorePhp\…`, bundle Symfony)

| Brique | Classes / services | Usage dans Finclair |
|---|---|---|
| Mailer | `Mailer\AbstractMailerHandler` (DTO + handler + template), `EmailDeliverabilityChecker`, exceptions `InvalidEmailDataException`, `RecipientUnreachableException`, `EmailSendingException` | `ContactNotifier` (RG-14) : un handler par e-mail, `getReplyTo()` sur l'expéditeur, préfixe d'objet `[PARTENARIAT]`… ; `createEmail($dto)` pour la prévisualisation admin |
| Templates d'e-mails | `@CorePhp/layout.html.twig`, `@CorePhp/components/_text`, `_button`, `_alert`, `_details`, `_box`, `_card`, `_section`, `_link`, `_list`, `_divider`, `_code` ; globale `email_theme` | `templates/emails/*.html.twig` (tokens du thème clair du DS) |
| Logger | `Logger\Logger`, `JsonLogService` (`readLogs()`), `Log`, `LoggerTemplate`, `Trait\LoggerTrait::generateLog()` | Journalisation métier (erreurs Webstat, clé invalide, envois d'e-mails) dans `logs/` ; lecture dans l'admin |
| Twig | `generate_log()`, `generate_breadcrumb()`, `ds_code()`, `typeof`, `word_wrap` | Admin des logs, fil d'Ariane des piliers |
| Breadcrumb | `Breadcrumb`, `BreadcrumbItem`, `BreadcrumbGenerator` | Fil d'Ariane pilier → page fille (spec §2.2) |
| Fichiers | `File\JsonFileHandler`, `FileHandler` | Lecture / écriture JSON génériques. L'écriture atomique RG-01 du fichier des taux est faite par `App\Service\Webstat\RatesFileWriter` |
| Utils | `IPChecker`, `DetectDevice`, `Generator\RefGenerator`, `TokenGenerator` | Contexte des logs, référence de signalement (`?ref=`) |
| Commandes | `core-php:log-file-rotation` | Cron de purge des logs |

Hors périmètre : `Uploader`, `Http\NativeSession` / `Cookie`, `EntityManagerTrait`,
`PaginationTrait` (pas de base de données), `core-php:create-admin-user` (admin statique).

> La spec indique que les appels Webstat / INSEE passent par le `HttpClient` de Symfony et
> **non** par l'abstraction HTTP de core-php.

---

## 4. Correspondance besoins de la spec → briques

| Besoin (spec) | Briques |
|---|---|
| Simulateur Compact / Plein Écran (RF-02) | `.card`, `.form-control`, `.form-range` + `<output>`, `.segmented-control`, `.form-select` ; core-ts URL + presse-papier ; SCSS/TS propres pour le graphique SVG |
| Tableau d'amortissement / projection | `.table.table-hover` dans `.table-responsive` |
| Alerte TAEG > usure (RG-04, RG-08) | `.alert.alert-soft-danger` / `-warning` |
| Glossaire contextuel `<dialog>` (RF-03.1) | `dialog.modal` + `data-ds-toggle="modal"`, `data-ds-dismiss="modal"` |
| Encarts de protection emprunteur (RF-03.2) | `.alert.alert-soft-info` ou `.box` |
| Bandeau Open Data (RF-04.1) et mention L.312-5 (RF-04.2, sous les simulateurs de crédit et sur l'observatoire uniquement : `Simulator::isCredit()`, `components/_credit_notice.html.twig`) | `.alert` / `.box` |
| Fil d'Ariane, maillage | `.breadcrumb` (+ `generate_breadcrumb`), `.card`, `.list-group` |
| Observatoire des taux | `.table`, `.badge`, `.card` |
| Formulaire de contact adaptatif (RF-05) | Symfony Form (thème Bootstrap 5), `.form-*`, validation DS ; core-ts `FormManager` + `StorageService` (brouillon) ; core-php Mailer ; RateLimiter `contact_form` |
| Admin (e-mails, logs) | layouts `auth` / `dashboard` du DS, `.accordion` (rendu `generate_log`) |
