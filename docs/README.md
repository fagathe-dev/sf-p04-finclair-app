# Documentation — FinClair

Plateforme éditoriale et interactive d'acculturation financière (emprunt, épargne) :
articles pédagogiques en Markdown (4 piliers), outils TypeScript alimentés par les taux officiels
(Banque de France — Webstat, INSEE — Melodi), sans base de données SQL.

| Document | Contenu |
|---|---|
| [specifications-plateforme-acculturation-financiere.md](specifications-plateforme-acculturation-financiere.md) | Spécifications fonctionnelles et techniques (source de vérité métier) |
| [installation.md](installation.md) | Prérequis, installation, commandes du quotidien, déploiement |
| [configuration.md](configuration.md) | Variables d'environnement, fichiers `config/`, taux officiels, admin, logs |
| [assets.md](assets.md) | Identité visuelle, thème, SCSS, TypeScript, lint |
| [catalogue-ui.md](catalogue-ui.md) | Composants du design system, fonctions core-ts et briques core-php à réutiliser |
| [../SKILL.md](../SKILL.md) | Règles et workflow pour un agent IA qui développe dans ce dépôt |

## État du projet

Application complète (spec §2 à §4) :

| Zone | Routes | Contenu |
|---|---|---|
| Accueil | `/` | 4 piliers, parcours par niveau, articles à la une, repères de taux, boîte à outils, notions du glossaire |
| Piliers | `/{pilier}/`, `/{pilier}/{slug}/` | 4 hubs (`budget-economies`, `epargne-fiscalite`, `projets-credit`, `investir-long-terme`) + 26 articles (`content/articles/`) : niveau, temps de lecture, essentiel, idée reçue / réalité, démonstrateur Compact, checklist, encart de protection, FAQ |
| Boîte à outils | `/outils/`, `/outils/{slug}/` | 8 outils essentiels + 4 complémentaires (rachat de crédit, crédit conso, prêt relais, objectif d'épargne) |
| Anciennes URL | `/credit-immobilier/…`, `/credit-consommation/…`, `/epargne-placements/…`, `/simulateurs/…` | Redirections 301 (`LegacyRedirectController`), query string conservée |
| Observatoire | `/observatoire-taux/` | 17 taux officiels groupés, bandeau Open Data |
| Glossaire | `/glossaire/`, `/glossaire/{slug}/` | 22 fiches (`content/glossaire/`), déclencheurs `<button class="fc-glossary-trigger" data-glossary>` et fenêtre `<dialog>` |
| Légal | `/mentions-legales/`, `/politique-confidentialite/`, `/methodologie-sources/` | Pages réglementaires (RF-04.3) |
| Contact | `/contact/` | Formulaire adaptatif, CSRF, honeypot, RateLimiter, e-mail core-php |
| API interne | `/api/rates`, `/api/glossaire/{slug}` | Seuls accès du front aux données |
| Admin | `/admin/…` | Connexion, tableau de bord, aperçu des e-mails, lecture des logs |
| SEO | `/sitemap.xml`, `public/robots.txt` | Plan du site, canonical, Open Graph, JSON-LD |

Qualité : 66 tests PHPUnit, 53 tests Vitest, `npm run lint` (ESLint, Stylelint, PHPStan niveau 6,
lint Symfony) au vert.

## Écarts assumés par rapport à la spec

- **§4.3 tronquée** : le texte s'arrête au milieu de la description de `SimulatorMount.ts`.
- **§4.4, client HTTP scopé** : `max_retries` se déclare **sous** `retry_failed` dans Symfony 8.1.
- **RF-01.2, §4.3, §4.4 : `public/data/rates.json`** → **aucun fichier JSON sous `public/`** et un
  seul fichier de données, `config/data/webstat.json` (`WEBSTAT_API_STATIC_DATA`). Le front lit les
  taux via `/api/rates` (`data-rates-url`), même origine, sans appel externe.
- **Clés des outils d'épargne** : `savings-impact` (économies mensuelles) et `savings-livrets-pel`
  (livrets par quinzaine, PEL au jour le jour, taux brut ET net après PFU).
- **Taux** : toujours dans `config/data/webstat.json`, servis par `/api/rates` ; Webstat est
  interrogé en un appel groupé (`series_key in (...)`, fenêtre de 7 mois), avec repli série par série.
- **Seuils de l'usure** : séries trimestrielles de la Banque de France (les séries mensuelles
  n'ont existé qu'en 2023).

## Points à valider par l'éditeur

- Plafonds RFR du LEP (`LEP_RFR_LIMITS`, valeurs 2025) et taux du PFU (30 %) : à mettre à jour à
  chaque loi de finances.
- Hypothèses de rendement des profils d'intérêts composés (2,5 / 4 / 6 %).
- Durée de conservation des messages de contact (`app.legal.contact_retention_months`, 12 mois).
- Identité de l'éditeur (`LEGAL_*` dans `.env.local`).
