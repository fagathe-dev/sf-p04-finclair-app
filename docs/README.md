# Documentation — Finclair

Plateforme éditoriale et interactive d'acculturation financière (emprunt, épargne) :
guides SEO en Markdown, simulateurs TypeScript alimentés par les taux officiels
(Banque de France — Webstat, INSEE — Melodi), sans base de données SQL.

| Document | Contenu |
|---|---|
| [specifications-plateforme-acculturation-financiere.md](specifications-plateforme-acculturation-financiere.md) | Spécifications fonctionnelles et techniques (source de vérité métier) |
| [installation.md](installation.md) | Prérequis, installation, commandes du quotidien, déploiement |
| [configuration.md](configuration.md) | Variables d'environnement, fichiers `config/`, clients HTTP, verrou, limiteur, admin statique |
| [assets.md](assets.md) | Chaîne front : design system en CDN, compilation SCSS / TypeScript, tests Vitest |
| [catalogue-ui.md](catalogue-ui.md) | Composants du design system, fonctions core-ts et briques core-php à réutiliser, mappés sur les besoins de la spec |
| [../SKILL.md](../SKILL.md) | Règles et workflow pour un agent IA qui développe dans ce dépôt |

## État du projet

Socle prêt pour le développement des features :

- Symfony 8.1 / PHP 8.4, sans Doctrine (bundle retiré), sans Messenger (e-mails envoyés en
  synchrone), sans AssetMapper / Stimulus / UX Turbo ;
- `fagathe-dev/core-php` (bundle : logger JSON, mailer, extensions Twig, commandes),
  `symfony/lock`, `symfony/rate-limiter`, `symfony/http-client` installés et configurés ;
- design system `sf-p05-design-system` consommé en CDN, styles et scripts de l'appli compilés
  par les scripts Node repris du design system ;
- administrateur statique (`admin`) pour la future zone `/admin` (templates d'e-mails, logs).

Reste à développer (spec §4.2) : contrôleurs, services (`Webstat/`, `Content/`, `Mail/`),
DTO, enum, commande de synchronisation, templates, calculateurs et contrôleurs DOM.

## Points de la spec à corriger

- **§4.3 tronquée** : le texte s'arrête au milieu de la description de `SimulatorMount.ts`.
- **§4.4, client HTTP scopé** : `max_retries` n'est pas une option du client dans Symfony 8.1,
  elle se déclare **sous** `retry_failed` (corrigé dans `config/packages/framework.yaml`).
- **RF-01.2, §4.3, §4.4 : `public/data/rates.json`** → décision : **aucun fichier JSON sous
  `public/`**. Toutes les données sont dans `config/data/` (`API_SAVE_PATH=config/data`) et le
  front les lit uniquement via le proxy `/api/...` (`data-rates-url` pointe vers l'endpoint).
