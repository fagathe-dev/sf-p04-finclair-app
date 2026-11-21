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
| `LOCK_DSN` | `flock` | Store du composant Lock (fichiers, pas de base) |
| `APP_NAME` | `Finclair` | Titre, expéditeur et pied des e-mails |
| `LOGO_PATH`, `FAVICON_PATH` | `images/logo.webp`, `images/favicon.ico` | Relatifs à `public/` (logo et favicon provisoires repris du DS) |
| `DESIGN_SYSTEM_URL` | `https://design-system.example.com` | URL du design system en CDN, sans slash final |
| `DEFAULT_EMAIL_SENDER` | `no-reply@example.com` | Expéditeur par défaut des handlers core-php |
| `SUPPORT_EMAIL` | `support@example.com` | Bloc « Besoin d'aide ? » des e-mails (masqué si vide) |
| `CONTACT_RECIPIENT_EMAIL` | `contact@example.com` | Destinataire des messages `/contact/` (RG-14) |
| `ADMIN_PASSWORD_HASH` | `'$2y$13$abc…'` | Hash du mot de passe de l'admin statique |
| `API_SAVE_PATH` | `config/data` | Dossier des données JSON (`rates.json`…), relatif à la racine du projet. **Jamais sous `public/`** : le front passe par le proxy `/api/...` |
| `RATES_MAX_AGE` | `93600` (26 h) | Âge au-delà duquel `rates.json` est périmé (RF-01.3) |
| `WEBSTAT_API_URI` | `https://webstat.example.com/api/explore/v2.1` | API Webstat (Opendatasoft v2.1) |
| `WEBSTAT_API_KEY` | `abcdef0123…` | Clé Webstat (*Mon compte > Clés d'API*) |
| `WEBSTAT_API_STATIC_DATA` | `config/data/webstat.json` | Données statiques Webstat, relatif à la racine du projet ; fichier **ignoré par git** |
| `INSEE_API_URI` | `https://insee.example.com/melodi` | API Melodi (publique, sans clé) |

> Un hash bcrypt/argon contient des `$` : dans un fichier `.env`, l'entourer de quotes simples.

## Fichiers `config/packages/`

| Fichier | Contenu |
|---|---|
| `app.yaml` | Paramètres applicatifs : `app.rates.save_path`, `app.rates.file_name`, `app.rates.max_age`, `app.content.dir`, `app.content.guides_dir`, `app.content.glossary_dir`, `app.contact.recipient` |
| `framework.yaml` | Session + clients HTTP scopés `webstat.client` (en-tête `Authorization: Apikey …`) et `insee.client` : timeout 15 s, 3 retries (1 s, ×2) |
| `rate_limiter.yaml` | Limiteur `contact_form` : 3 envois / heure (fenêtre fixe), `no_limit` en test |
| `lock.yaml` | `framework.lock: '%env(LOCK_DSN)%'` |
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
    #[Autowire(param: 'app.rates.save_path')] private readonly string $savePath,
    #[Autowire(param: 'app.rates.max_age')] private readonly int $maxAge,
    private readonly LockFactory $lockFactory,                   // verrou du rafraîchissement
    #[Target('contact_form')] private readonly RateLimiterFactoryInterface $contactLimiter,
) {}
```

## Administration (utilisateur statique)

- Provider `memory` : un seul utilisateur, identifiant **`admin`**, rôle `ROLE_ADMIN`, mot de
  passe = `ADMIN_PASSWORD_HASH`. Sans hash, aucune connexion n'est possible.
  L'identifiant est une clé de configuration : il ne peut pas venir d'une variable d'env
  (le changer dans `security.yaml`).
- `form_login` sur `/admin/connexion` (CSRF activé), redirection vers `/admin` ;
  déconnexion `/admin/deconnexion` (route générée automatiquement).
- `login_throttling` : 5 tentatives par 15 minutes.
- `access_control` : `/admin/connexion` public, tout le reste de `/admin` en `ROLE_ADMIN`.

À développer avec les pages :

| Route | Rôle |
|---|---|
| `GET/POST /admin/connexion` | Formulaire de connexion (`AuthenticationUtils`, layout `auth` du DS) |
| `/admin` | Tableau de bord (layout `dashboard` du DS) |
| `/admin/emails` | Prévisualisation des templates `templates/emails/` via `Handler::createEmail($dto)` (sans envoi) |
| `/admin/logs` | Lecture des fichiers JSON de `logs/` (`JsonLogService::readLogs()`), rendu `generate_log()` |

## Logs

- **Logs métier** (core-php) : fichiers JSON dans `logs/` (paramètre `core_php.logger.logs_dir`),
  un fichier par canal et par jour, ex. `logs/mail/contact-notification-handler-21-11-2026.json`.
  Écriture via `LoggerTrait::generateLog()` ou `new Logger('canal')`. Clés sensibles masquées.
- **Logs techniques** Symfony : `var/log/dev.log` (monolog).
- Rétention : 30 jours (`core-php:log-file-rotation`).
