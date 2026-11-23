# Installation et commandes

## Prérequis

| Outil | Version |
|---|---|
| PHP | ≥ 8.4 (extensions `ctype`, `iconv`, `intl`) |
| Composer | 2.x, avec un accès SSH à `github.com:fagathe-dev/core-php` (dépôt VCS privé) |
| Node.js / npm | Node ≥ 22, npm ≥ 12 (dépendance Git `core-ts` autorisée par `.npmrc`) |
| Symfony CLI | facultatif (`symfony serve -d`) |

## Installation

```bash
composer install
npm install
cp .env .env.local         # puis renseigner les valeurs réelles (voir configuration.md)
npm run compile            # génère public/css/app.css et public/js/main.js
symfony serve -d           # ou vhost Laragon pointant sur public/
```

Mot de passe de l'administrateur :

```bash
php bin/console security:hash-password
# copier le hash dans .env.local, entre quotes simples :
# ADMIN_PASSWORD_HASH='$2y$13$...'
```

## Commandes du quotidien

| Commande | Effet |
|---|---|
| `npm run dev` | Watch SCSS + TS (source maps, recompilation incrémentale) |
| `npm run compile` | Compilation unique, mode développement |
| `npm run build` | Compilation de production (minifiée, code de sortie 1 en cas d'erreur) |
| `npm run typecheck` | Vérification TypeScript stricte (`tsc --noEmit`) |
| `npm test` | Tests Vitest (`assets/ts/**/*.test.ts`) |
| `npm run lint` / `npm run lint:fix` | Typecheck, ESLint, Stylelint, lint Symfony (container, Twig, YAML) et PHPStan / corrections automatiques |
| `php bin/console app:sync-rates` | Synchronisation manuelle des taux officiels (Webstat + INSEE) |
| `php bin/phpunit` | Tests PHP (`WebTestCase` / `KernelTestCase`) |
| `php bin/console lint:container` / `lint:yaml config` / `lint:twig templates` | Validation avant exécution |
| `php bin/console core-php:log-file-rotation` | Purge des logs JSON de plus de 30 jours (`logs/`) |

> `core-php:create-admin-user` est enregistrée par le bundle mais **inutilisable ici** : elle
> suppose une persistance des utilisateurs. L'administrateur est statique (voir configuration.md).

## Tâches planifiées (production)

```cron
# RF-01.1 : synchronisation nocturne des taux
0 2 * * * cd /chemin/app && php bin/console app:sync-rates --no-interaction
# Rotation des logs core-php
0 3 * * * cd /chemin/app && php bin/console core-php:log-file-rotation --no-interaction
```

## Déploiement (o2switch)

```bash
composer install --no-dev --optimize-autoloader
npm ci && npm run build
php bin/console cache:clear --env=prod
```

- Variables réelles : `.env.local` sur le serveur ou `bin/console secrets:set` (Symfony Secrets).
- Dossiers accessibles en écriture par PHP : `var/`, `logs/`, `config/data/` (fichier des taux `WEBSTAT_API_STATIC_DATA`).
- Aucun `asset-map:compile` : les fichiers compilés sont servis tels quels depuis `public/`.
