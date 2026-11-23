# Configuration

## Principe

- **`.env` (versionné) est un template** : il liste **toutes** les variables utilisées par
  l'application, avec des **valeurs fictives** qui montrent le format attendu. C'est la
  référence pour savoir quelles variables utiliser dans le code.
- **`.env.local` (non versionné) contient les vraies valeurs** ; en production, `.env.local`
  du serveur ou Symfony Secrets. Il n'est **jamais lu ni modifié par un agent IA** : toute
  variable ajoutée, retirée ou renommée dans `.env` est signalée, puis reportée à la main.
- Aucun service ne contient d'URL, de secret ou de chemin en dur : tout passe par
  `%env(...)%`, les paramètres de `config/packages/app.yaml` et l'injection de dépendances.
- Aucune variable n'est exposée au front : les appels externes passent par le proxy `/api/...`.

## Variables d'environnement

| Variable | Exemple (`.env`) | Rôle |
|---|---|---|
| `APP_ENV`, `APP_SECRET` | `dev`, `abcdef0123456789abcdef0123456789` | Framework |
| `DEFAULT_URI` | `https://finclair.example.com` | URL de l'appli : génération d'URL en CLI, logo absolu des e-mails (core-php) |
| `MAILER_DSN` | `smtp://user:password@smtp.example.com:587` | Transport mailer, **synchrone** (pas de Messenger) |
| `LOCK_DSN` | `flock://%kernel.project_dir%/var/lock` | Store des verrous (rafraîchissement des taux), lu avec `resolve:` |
| `APP_NAME` | `FinClair` | Titre, expéditeur et pied des e-mails |
| `LOGO_PATH`, `FAVICON_PATH` | `images/logo.webp`, `images/favicon.ico` | Relatifs à `public/` (logo FC origami : `images/logo.svg` / `logo-dark.svg`, `logo-icon*.svg`, `favicon.svg` ; `logo.webp` et `favicon.ico` restent à régénérer) |
| `DESIGN_SYSTEM_URL` | `https://design-system.example.com` | URL du design system en CDN, sans slash final |
| `DEFAULT_EMAIL_SENDER` | `no-reply@example.com` | Expéditeur par défaut des handlers core-php |
| `SUPPORT_EMAIL` | `support@example.com` | Bloc « Besoin d'aide ? » des e-mails (masqué si vide) |
| `CONTACT_RECIPIENT_EMAIL` | `contact@example.com` | Destinataire des messages `/contact/` (RG-14) |
| `ADMIN_PASSWORD_HASH` | `'$2y$13$abc…'` | Hash du mot de passe de l'admin statique |
| `LEGAL_PUBLISHER_NAME`, `LEGAL_PUBLISHER_STATUS`, `LEGAL_PUBLISHER_ADDRESS`, `LEGAL_PUBLISHER_SIRET`, `LEGAL_PUBLISHER_EMAIL`, `LEGAL_PUBLICATION_DIRECTOR` | `"Jean Exemple"`… | Identité de l'éditeur (mentions légales, politique de confidentialité) |
| `RATES_MAX_AGE` | `93600` (26 h) | Âge au-delà duquel le fichier des taux est périmé (RF-01.3) |
| `WEBSTAT_API_URI` | `https://webstat.example.com/api/explore/v2.1` | API Webstat (Opendatasoft v2.1), avec ou sans `/` final (processeur `trailing_slash:`) |
| `WEBSTAT_API_KEY` | `abcdef0123…` | Clé Webstat (*Mon compte > Clés d'API*) |
| `WEBSTAT_API_STATIC_DATA` | `%kernel.project_dir%/config/data/webstat.json` | **Fichier unique des taux normalisés** (Webstat + INSEE), chemin absolu (`%kernel.project_dir%` résolu), jamais sous `public/` ; ignoré par git avec ses `.tmp.json` / `.backup.json`. En test : `var/test/webstat.json` |
| `INSEE_API_URI` | `https://insee.example.com/melodi` | API Melodi (publique, sans clé) |

> Un hash bcrypt/argon contient des `$` : dans un fichier `.env`, l'entourer de quotes simples.

### Lecture dans la configuration

- Variables de l'application : `%env(resolve:MA_VAR)%`, pour que les paramètres présents dans la valeur
  (`%kernel.project_dir%`) soient résolus. Exceptions : secrets bruts (`APP_SECRET`, `WEBSTAT_API_KEY`,
  `ADMIN_PASSWORD_HASH`).
- `base_uri` des clients HTTP : `%env(trailing_slash:resolve:MA_VAR)%`
  (`App\DependencyInjection\TrailingSlashEnvVarProcessor`). Sans `/` final, la RFC 3986 fait perdre le
  dernier segment de la base (`…/v2.1` + `catalog/…` → `…/catalog/…`).
- Vérifier qu'une variable est bien surchargée par `.env.local` **sans en afficher la valeur** : la comparer
  à la valeur fictive du template (jamais `debug:dotenv`, qui affiche les valeurs).

## Fichiers `config/packages/`

| Fichier | Contenu |
|---|---|
| `app.yaml` | Paramètres applicatifs : `app.rates.file`, `app.rates.max_age`, `app.rates.retry_delay` (900 s), `app.content.dir`, `app.content.guides_dir`, `app.content.glossary_dir`, `app.contact.recipient` |
| `framework.yaml` | Session + clients HTTP scopés `webstat.client` (en-tête `Authorization: Apikey …`) et `insee.client` : timeout 15 s, 3 retries (1 s, ×2). En test : transport hors ligne (`App\Tests\Http\OfflineResponseFactory`) et retries désactivés |
| `rate_limiter.yaml` | Limiteur `contact_form` : 3 envois / heure (fenêtre fixe), actif aussi en test (stockage vidé avant chaque test) |
| `lock.yaml` | `framework.lock: '%env(resolve:LOCK_DSN)%'` |
| `security.yaml` | Admin statique, `form_login`, `login_throttling`, `access_control` sur `/admin` |
| `twig.yaml` | Thème de formulaire Bootstrap 5 (balisage du DS) et globales `APP_NAME`, `DEFAULT_URI`, `APP_LOGO`, `APP_FAVICON`, `DESIGN_SYSTEM_URL` |
| `mailer.yaml` | `MAILER_DSN` |
| `monolog.yaml` | Logs techniques Symfony (`var/log/`), distincts des logs JSON métier de core-php (`logs/`) |

`config/services.yaml` enregistre en plus `JsonFileHandler` et les extensions Twig de core-php
(`generate_log`, `generate_breadcrumb`, `ds_code`, `typeof`, `word_wrap`), et coupe le contrôle
DNS des destinataires en test (`core_php.email.check_deliverability: false`).

## Injection dans les services

```php
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\DependencyInjection\Attribute\Target;
use Symfony\Component\Lock\LockFactory;
use Symfony\Component\RateLimiter\RateLimiterFactoryInterface;
use Symfony\Contracts\HttpClient\HttpClientInterface;

public function __construct(
    #[Target('webstat.client')] private readonly HttpClientInterface $webstatClient,
    #[Target('insee.client')] private readonly HttpClientInterface $inseeClient,
    #[Autowire(param: 'app.rates.file')] private readonly string $ratesFile,
    #[Autowire(param: 'app.rates.max_age')] private readonly int $maxAge,
    private readonly LockFactory $lockFactory,                   // verrou du rafraîchissement
    #[Target('contact_form')] private readonly RateLimiterFactoryInterface $contactLimiter,
) {}
```

## Taux officiels (Module A)

| Élément | Rôle |
|---|---|
| `App\Enum\RateKey` | Catalogue des 17 taux : clé JSON, clé de série Webstat, libellé, unité, source |
| `App\Service\Webstat\WebstatClient` | Dernière observation d'une série (`observations/records`), `NotFoundResource` → `WebstatAuthenticationException` |
| `App\Service\Insee\InseeClient` | IPC Melodi `DS_IPC_PRINC` (France, ensemble) : glissement annuel (`YOY`) et indice (`IX`) |
| `App\Service\Webstat\RatesCollector` | Interroge toutes les séries, construit le document ; une source en échec n'est plus interrogée |
| `App\Service\Webstat\RatesFileWriter` | RG-01 : `.tmp.json` → validation → `.backup.json` → renommage atomique |
| `App\Service\Webstat\RatesProvider` | RF-01.3 : fichier à jour → servi ; périmé → rafraîchi sous verrou ; échec → dernier fichier connu, pause de `app.rates.retry_delay` |
| `app:sync-rates` | Rafraîchissement forcé (cron 02h00) |
| `GET /api/rates` | Document JSON pour le front (cache public 10 min), `503` si aucune donnée |
| Twig | `rates_updated_at()`, `rates_sources()`, `rate('livret_a')` |

Séries Webstat : livrets et taux habitat mensuels (`MIR1.M…`), seuils de l'usure **trimestriels** (`MIR1.Q…` : les séries mensuelles n'ont existé qu'en 2023), intérêt légal semestriel (`FM.H…`), PEL : taux des contrats nouveaux.

Journal : `logs/rates/provider-<date>.json` (succès, échecs par série, erreur d'authentification Webstat en `critical`).

Format du document :

```json
{
  "version": 1,
  "updated_at": "2026-11-21T02:00:00+00:00",
  "sources": { "webstat": { "label": "Banque de France — Webstat", "url": "https://webstat.banque-france.fr" },
               "insee": { "label": "INSEE — Melodi", "url": "https://www.insee.fr" } },
  "rates": {
    "livret_a": { "value": 1.5, "unit": "percent", "period": "2026-10", "source": "webstat",
                  "series": "MIR1.M.FR.B.L23FRLA.D.R.A.2230U6.EUR.O", "label": "Taux du Livret A" }
  }
}
```

Clés de `rates` : `livret_a`, `ldds`, `lep`, `pel`, `cel`, `housing_loan_average`,
`usury_mortgage_under_10y`, `usury_mortgage_10_20y`, `usury_mortgage_20y_plus`,
`usury_mortgage_variable`, `usury_bridge_loan`, `usury_consumer_up_to_3000`,
`usury_consumer_3000_6000`, `usury_consumer_over_6000`, `legal_interest_rate`, `inflation` (%),
`consumer_price_index` (indice base 2025).

## Administration (utilisateur statique)

- Provider `memory` : un seul utilisateur, identifiant **`admin`**, rôle `ROLE_ADMIN`, mot de
  passe = `ADMIN_PASSWORD_HASH`. Sans hash, aucune connexion n'est possible.
  L'identifiant est une clé de configuration : il ne peut pas venir d'une variable d'env
  (le changer dans `security.yaml`).
- `form_login` sur `/admin/connexion` (CSRF activé), redirection vers `/admin` ;
  déconnexion `/admin/deconnexion` (route générée automatiquement).
- `login_throttling` : 5 tentatives par 15 minutes.
- `access_control` : `/admin/connexion` public, tout le reste de `/admin` en `ROLE_ADMIN`.

Pages (`App\Controller\Admin\*`, layout `templates/layouts/admin.html.twig`) :

| Route | Rôle |
|---|---|
| `GET/POST /admin/connexion` | Formulaire de connexion (`AuthenticationUtils`, layout `auth` du DS) |
| `/admin` | Tableau de bord (layout `dashboard` du DS) |
| `/admin/emails`, `/admin/emails/{id}` | Prévisualisation HTML (iframe `sandbox`) et texte des e-mails, données d'exemple (`EmailPreviewCatalog`, sans envoi) |
| `/admin/logs`, `/admin/logs/fichier?path=…` | Liste et lecture des fichiers JSON de `logs/` (`LogFileRepository`, protégé contre la traversée de répertoire), filtre par niveau. Rendu Twig propre au DS : `LoggerTemplate` de core-php produit du balisage Bootstrap (`data-bs-*`) non géré par le DS |

## Logs

- **Logs métier** (core-php) : fichiers JSON dans `logs/` (paramètre `core_php.logger.logs_dir`),
  un fichier par canal et par jour, ex. `logs/mail/contact-notification-handler-21-11-2026.json`.
  Écriture via `LoggerTrait::generateLog()` ou `new Logger('canal')`. Clés sensibles masquées.
- **Logs techniques** Symfony : `var/log/dev.log` (monolog).
- Rétention : 30 jours (`core-php:log-file-rotation`).
