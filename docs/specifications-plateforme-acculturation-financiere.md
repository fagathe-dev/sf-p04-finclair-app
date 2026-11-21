# Spécifications Fonctionnelles et Techniques — Plateforme d’Acculturation Financière & Simulateurs

## Sommaire

1. [Vision produit et positionnement](#1-vision-produit-et-positionnement)
2. [Architecture éditoriale, silos SEO et arborescence](#2-architecture-éditoriale-silos-seo-et-arborescence)
3. [Spécifications fonctionnelles](#3-spécifications-fonctionnelles)
4. [Spécifications techniques](#4-spécifications-techniques)

---

## 1. Vision produit et positionnement

### 1.1 Objectif

Concevoir une plateforme web éditoriale et interactive dédiée à l’acculturation financière des particuliers sur deux verticales : **l’emprunt** (crédit immobilier et crédit à la consommation) et **l’épargne / le placement**.

Le site associe des guides pédagogiques optimisés pour le référencement naturel (SEO) à des simulateurs financiers alimentés quotidiennement par les taux officiels français.

### 1.2 Périmètre réglementaire

- **Positionnement strictement informatif :** le site ne collecte aucun dossier nominatif, ne réalise aucune mise en relation commerciale avec des établissements bancaires et n’exerce aucune activité d’intermédiation en opérations de banque et en services de paiement (hors périmètre IOBSP / ORIAS).
- **Transparence et fiabilité (YMYL) :** chaque simulateur affiche la mention *« Simulation indicative non contractuelle »*, la source officielle des taux (**Banque de France — Webstat** / **INSEE**) ainsi que l’horodatage de la dernière synchronisation.

---

## 2. Architecture éditoriale, silos SEO et arborescence

### 2.1 Vue d’ensemble des routes et silos

L’architecture repose sur :

- **3 silos sémantiques étanches** ;
- un **hub d’outils dédiés** ;
- un **observatoire des taux** ;
- un **glossaire** ;
- des **pages légales** ;
- une **page de contact**.

Profondeur maximale : 3 niveaux.

```text
/                                                 # Accueil : accès rapide aux simulateurs + taux officiels du jour
│
├── /credit-immobilier/                           # [Pilier Silo 1] Guide complet du prêt immobilier
│   ├── /credit-immobilier/capacite-emprunt/      # Règle HCSF 35 %, reste à vivre + simulateur embarqué
│   ├── /credit-immobilier/mensualite-amortissement/ # Capital vs intérêts + tableau d'amortissement
│   ├── /credit-immobilier/taeg-taux-usure/       # Taux nominal vs TAEG + contrôle seuil Banque de France
│   ├── /credit-immobilier/renegociation-rachat/  # IRA, frais de garantie, calcul du point mort
│   ├── /credit-immobilier/pret-relais/           # Sec vs adossé, quotité 60-80 %, intérêts intercalaires
│   ├── /credit-immobilier/frais-notaire-apport/  # DMTO ancien vs neuf + calcul d'apport minimal
│   └── /credit-immobilier/assurance-emprunteur/  # Loi Lemoine, quotité, délégation d'assurance
│
├── /credit-consommation/                         # [Pilier Silo 2] Comprendre les crédits conso
│   ├── /credit-consommation/pret-personnel-auto-travaux/ # Fonctionnement + contrôle taux d'usure par tranche
│   ├── /credit-consommation/rachat-regroupement-credits/ # Baisse mensualité vs surcoût total
│   ├── /credit-consommation/credit-renouvelable-pieges/  # Mécanique de la réserve et taux plafonds
│   └── /credit-consommation/payer-cash-ou-credit/        # Arbitrage coût du prêt vs rendement de l'épargne
│
├── /epargne-placements/                          # [Pilier Silo 3] Structurer son épargne par horizon
│   ├── /epargne-placements/livret-a-ldds/        # Règle des quinzaines, plafonds, fiscalité
│   ├── /epargne-placements/lep-eligibilite-rendement/    # Plafonds RFR + projection rendement net
│   ├── /epargne-placements/pel-cel/              # Taux historiques vs actuels, PFU 30 %, droits à prêt
│   ├── /epargne-placements/ou-placer-sa-tresorerie/      # Cascade optimale des livrets sans risque
│   ├── /epargne-placements/interets-composes-pea-assurance-vie/ # Effet boule de neige + rendement net d'inflation
│   └── /epargne-placements/objectif-apport-epargne/      # Effort d'épargne mensuel pour un projet cible
│
├── /simulateurs/                                 # [Hub Outils] Pages outils plein écran (requêtes directes)
│   ├── /simulateurs/capacite-emprunt-immobilier/
│   ├── /simulateurs/mensualite-credit-immobilier/
│   ├── /simulateurs/taeg-taux-usure/
│   ├── /simulateurs/rachat-credit-immobilier/
│   ├── /simulateurs/frais-de-notaire/
│   ├── /simulateurs/credit-consommation/
│   ├── /simulateurs/livret-a-ldds/
│   ├── /simulateurs/interets-composes/
│   └── /simulateurs/cash-ou-credit/
│
├── /observatoire-taux/                           # Tableau de bord dynamique généré depuis rates.json
├── /glossaire/                                   # Index alphabétique des termes financiers
│   └── /glossaire/<terme>/                       # Fiches définitions courtes (ex: /glossaire/taeg/)
├── /methodologie-sources/                        # Formules mathématiques, sources Open Data et transparence YMYL
├── /mentions-legales/                            # Mentions légales éditeur, hébergeur et clause non-ORIAS
├── /politique-confidentialite/                   # Conformité RGPD et politique de cookies
└── /contact/                                     # Formulaire de contact général et demandes de partenariat
```

### 2.2 Stratégie de maillage interne et anti-cannibalisation

**Navigation principale**

- Pointe uniquement vers les 3 pages piliers, le hub `/simulateurs/` et `/observatoire-taux/`.
- Les pages légales, la méthodologie et le contact sont accessibles depuis le pied de page global.

**Articulation guides ↔ simulateurs**

| Type de page | Cible SEO | Rôle du simulateur | Lien sortant |
|---|---|---|---|
| Guides (`/credit-immobilier/<slug>/`, etc.) | Requêtes d’apprentissage | Embarqué en mode **Compact** | Vers la version complète `/simulateurs/<slug>/` |
| Pages outils (`/simulateurs/<slug>/`) | Requêtes d’action directe | Mode **Plein Écran** au-dessus de la ligne de flottaison | Vers le guide détaillé correspondant |

**Étanchéité et ponts inter-silos**

- Chaque page fille remonte vers son pilier via le fil d’Ariane et suggère 2 pages du même silo.
- Les liens inter-silos sont limités aux transitions naturelles de décision (ex. : Objectif d’épargne apport → Frais de notaire et Capacité d’emprunt).

### 2.3 Format des fichiers éditoriaux (`content/guides/**/*.md`)

Chaque guide est versionné sous Git au format Markdown avec un en-tête YAML (Frontmatter) pilotant les métadonnées SEO, l’injection du simulateur et le maillage :

```yaml
---
title: "Calculer sa capacité d'emprunt immobilier en 2026"
meta_description: "Comprenez la règle des 35 % HCSF et estimez votre budget d'achat immobilier sur 15, 20 ou 25 ans avec les taux officiels."
silo: "credit-immobilier"
slug: "capacite-emprunt"
simulator:
  key: "borrowing-capacity"
  mode: "compact"
  full_page_slug: "capacite-emprunt-immobilier"
related_guides:
  - "credit-immobilier/frais-notaire-apport"
  - "credit-immobilier/taeg-taux-usure"
faq:
  - question: "Les revenus locatifs sont-ils pris en compte à 100 % ?"
    answer: "Non, les banques appliquent généralement une pondération de 70 % sur les loyers bruts pour couvrir la vacance locative et les charges."
---
```

---

## 3. Spécifications fonctionnelles

### 3.1 Module A — Synchronisation automatisée des taux (RF-01)

- **RF-01.1 — Collecte nocturne :** une commande planifiée (Cron à 02h00) interroge l’API Webstat v2.1 (Banque de France, jeux MIR1 et FM ; authentification par clé d’API, voir §4.4) et l’API Melodi (INSEE) pour récupérer les dernières valeurs publiées :
  - taux des livrets réglementés ;
  - taux moyen des nouveaux crédits à l’habitat ;
  - seuils d’usure trimestriels (immobilier et consommation) ;
  - taux de l’intérêt légal ;
  - inflation annuelle.
- **RF-01.2 — Publication statique :** les données normalisées sont enregistrées dans un fichier JSON plat (`public/data/rates.json`) directement consommable par les contrôleurs Symfony et le front-end TypeScript, sans base de données SQL.
- **RF-01.3 — Rafraîchissement à la demande (fallback) :** lorsqu’une donnée est requise (rendu d’une page, endpoint proxy), le backend applique la logique suivante :
  1. si le cron est déjà passé (fichier statique présent et à jour) → les données statiques stockées sont renvoyées telles quelles, sans appel externe ;
  2. si le cron n’est pas passé (fichier absent ou périmé) → le backend appelle l’API publique externe via `HttpClient`, puis enregistre les données normalisées dans les fichiers statiques (mêmes règles d’écriture que RG-01) avant de les renvoyer ;
  3. si l’API externe est indisponible → le dernier fichier statique connu est renvoyé et l’erreur est journalisée.
- **RG-01 — Écriture atomique et résilience :**
  1. le script écrit d’abord dans `rates.tmp.json` ;
  2. il valide la présence et le type numérique de chaque clé attendue ;
  3. il sauvegarde l’ancien fichier sous `rates.backup.json` ;
  4. il exécute un renommage atomique vers `rates.json`.

  En cas d’indisponibilité de l’API, le fichier existant reste intact et une erreur est journalisée.

### 3.2 Module B — Simulateurs et règles de gestion métiers (RF-02)

#### Double mode d’affichage

- **Mode Compact (guides) :** affiche les 3 à 4 paramètres essentiels, le résultat principal en temps réel et un bouton « Ouvrir le simulateur détaillé » redirigeant vers `/simulateurs/<slug>/` en conservant les valeurs saisies dans l’URL (query string).
- **Mode Plein Écran (`/simulateurs/*`) :** affiche l’intégralité des paramètres avancés, la visualisation graphique (répartition capital/intérêts ou courbe d’évolution), le tableau d’amortissement ou de projection détaillé et un bouton de partage de scénario par URL.

#### Règles de gestion métiers (RG-02 à RG-11)

| Identifiant | Simulateur | Règles de calcul et seuils applicables |
|---|---|---|
| RG-02 | Capacité d’emprunt (HCSF) | Taux d’endettement plafonné à 35 % (assurance incluse). Revenus locatifs pondérés à 70 %. Durée maximale : 25 ans (27 ans en VEFA ou ancien avec travaux ≥ 10 %). Calcul simultané sur 15, 20 et 25 ans et estimation du budget net vendeur. |
| RG-03 | Mensualité & Amortissement | Annuités constantes : $M = C \times \frac{t_m}{1 - (1 + t_m)^{-n}}$ avec $t_m = \frac{t_{\text{annuel}}}{12}$. Ventilation mensuelle capital amorti, intérêts et assurance. Gestion explicite du cas $t = 0\,\%$. |
| RG-04 | TAEG & Taux d’usure | Résolution numérique (Newton-Raphson / dichotomie) du TAEG actuariel incluant intérêts, assurance emprunteur, frais de dossier et frais de garantie. Alerte visuelle si le TAEG dépasse le plafond trimestriel Webstat de la tranche de durée correspondante. |
| RG-05 | Rachat / Renégociation | Calcul des Indemnités de Remboursement Anticipé : $\text{IRA} = \min(6 \text{ mois d’intérêts},\; 3\,\% \text{ du CRD})$, + nouveaux frais de garantie et de dossier. Calcul du gain net total et du point mort (en mois). |
| RG-06 | Prêt relais | Calcul de l’avance sur revente (60 % à 80 % de la valeur estimée du bien), estimation des intérêts intercalaires sur 12 à 24 mois et contrôle face au taux d’usure spécifique aux prêts relais. |
| RG-07 | Frais de notaire & Apport | Estimation forfaitaire des droits et émoluments : 7,5 % à 8 % dans l’ancien, 2,5 % à 3 % dans le neuf. Calcul du budget net vendeur accessible selon l’apport personnel. |
| RG-08 | Crédit consommation | Calcul mensualité et coût total. Contrôle automatique face aux 3 tranches d’usure consommation Webstat (< 3 000 €, 3 000 € à 6 000 €, > 6 000 €). |
| RG-09 | Arbitrage Cash vs Crédit | Compare le coût total des intérêts d’un emprunt avec le manque à gagner (intérêts composés nets perdus) d’un retrait équivalent sur un livret d’épargne. |
| RG-10 | Livret A, LDDS, LEP, PEL/CEL | Calcul des intérêts par quinzaine (1er et 16 du mois), capitalisation annuelle au 31 décembre et blocage des versements au-delà des plafonds légaux (22 950 € Livret A, 12 000 € LDDS, 10 000 € LEP). Vérification d’éligibilité RFR pour le LEP et application du PFU (30 %) sur les PEL/CEL fiscalisés. |
| RG-11 | Intérêts composés & Inflation | Projection sur 5 à 30 ans selon 3 profils (prudent, équilibré, dynamique) avec option d’affichage en euros constants (déflatés via l’indice des prix INSEE de `rates.json`). |

### 3.3 Module C — Acculturation interactive (RF-03)

- **RF-03.1 — Glossaire contextuel :** les termes techniques présents dans les libellés des simulateurs et les guides (TAEG, quotité, IRA, quinzaines, amortissement) sont cliquables et ouvrent une fenêtre native `<dialog>` affichant la définition courte, un exemple chiffré et un lien vers `/glossaire/<terme>/`.
- **RF-03.2 — Encarts de protection emprunteur :** chaque guide affiche un encart réglementaire contextualisé :
  - délai de réflexion Scrivener de 10 jours en immobilier ;
  - droit de rétractation de 14 jours en consommation ;
  - résiliation d’assurance emprunteur à tout moment via la loi Lemoine.

### 3.4 Module D — Transparence Open Data, bandeaux et conformité légale (RF-04)

#### RF-04.1 — Bandeaux d’information

**Bandeau « Sources Open Data & Valeur Indicative »** — affiché directement sous chaque simulateur (Compact et Plein Écran) ainsi qu’en tête de `/observatoire-taux/` :

- précise que les résultats sont fournis à titre purement indicatif et pédagogique et ne constituent ni une offre de prêt, ni un conseil en investissement ;
- affiche dynamiquement la source (Banque de France — Webstat / INSEE) et la date de mise à jour issue de `rates.json` (`updated_at`), accompagnées d’un lien vers `/methodologie-sources/` et d’un lien de signalement d’anomalie vers `/contact/?subject=bug&ref=...`.

#### RF-04.2 — Bandeau légal crédit (pied de page global)

Affiché de manière permanente dans le footer conformément à l’article L.312-5 du Code de la consommation :

> « Un crédit vous engage et doit être remboursé. Vérifiez vos capacités de remboursement avant de vous engager. »

#### RF-04.3 — Pages légales réglementaires

| Page | Contenu |
|---|---|
| `/mentions-legales/` | Identité de l’éditeur, coordonnées de l’hébergeur (o2switch), propriété intellectuelle, clause de non-responsabilité sur les calculs et API tierces, mention explicite d’absence d’activité d’intermédiation bancaire (hors périmètre ORIAS / IOBSP). |
| `/politique-confidentialite/` | Transparence RGPD (aucune donnée financière saisie dans les simulateurs n’est transmise ni stockée en base de données, calculs exécutés côté client), durée de conservation des messages de contact, politique de cookies limitée aux cookies techniques de session/CSRF. |
| `/methodologie-sources/` | Documentation publique des formules financières, liste des séries Open Data interrogées, règles d’identification des éventuels liens partenaires. |

### 3.5 Module E — Page contact et demandes de partenariat (RF-05)

#### RF-05.1 — Formulaire adaptatif (`/contact/`)

Les champs affichés s’adaptent dynamiquement au motif sélectionné (`ContactSubjectEnum`) :

| Motif de contact | Champs requis | Usage métier |
|---|---|---|
| Demande de partenariat / Affiliation | Nom/Prénom, Email pro, Société / Marque, URL du site, Type de partenariat (Affiliation banque/assurance, Article sponsorisé identifié, Partenariat data/API, Autre), Message. | Qualification des propositions commerciales et régies. |
| Signaler une erreur ou un bug | Nom/Prénom, Email, URL du simulateur ou guide concerné (pré-remplie via `?ref=...`), Message. | Remontée d’anomalies sur les formules ou taux. |
| Question éditoriale / Suggestion | Nom/Prénom, Email, Message. | Propositions de nouveaux guides ou calculettes. |
| Demande légale / RGPD / Presse | Nom/Prénom, Email, Organisation (optionnel), Message. | Exercice des droits RGPD ou demandes médias. |

#### Règles de gestion (RG-12 à RG-14)

- **RG-12 — Validation et consentement :** validation stricte côté client et serveur (email valide, URL en `https://` pour les partenariats, message de 20 à 3 000 caractères) et case à cocher obligatoire de consentement RGPD.
- **RG-13 — Protection anti-spam sans friction :** combinaison d’un jeton CSRF Symfony, d’un champ Honeypot masqué (rejet silencieux si rempli) et du composant Symfony RateLimiter plafonné à 3 soumissions par heure et par adresse IP.
- **RG-14 — Routage et notification email :** envoi d’un email HTML/texte structuré à l’administrateur via `core-php`, avec préfixe d’objet normalisé (`[PARTENARIAT]`, `[BUG]`, `[ÉDITORIAL]`, `[LÉGAL]`) et header `Reply-To` positionné sur l’adresse de l’expéditeur.

---

## 4. Spécifications techniques

### 4.1 Stack applicative et écosystème fagathe-dev

| Couche | Technologie |
|---|---|
| Backend | PHP 8.4 / Symfony 8.1 — architecture sans base de données SQL (contenus éditoriaux en Markdown versionnés sous Git, taux officiels en JSON statique) |
| Appels API externes | Composant Symfony `HttpClient` (URLs, identifiants et chemin de stockage fournis par variables d’environnement, voir §4.4) |
| Templating & SEO | Twig (rendu HTML complet côté serveur) |
| Frontend & styling | TypeScript strict, SCSS modulaire, bundler Vite / esbuild |

**Bibliothèques internes**

- `core-php` : utilitaires fichiers et dispatching d’emails via templates Twig. Les requêtes Webstat/INSEE (timeouts, retries) passent désormais par le `HttpClient` de Symfony et non plus par l’abstraction HTTP de `core-php`.
- `core-ts` : parseur Markdown sécurisé, gestion du presse-papier (partage d’URL de simulation) et stockage navigateur (`sessionStorage` / `localStorage` pour la sauvegarde locale de scénarios et brouillons de contact).
- `sf-p05-design-system` : tokens de couleurs (palette ardoise/bleu nuit `#0f172b`, `#162456`, bleu tech `#00529B`, accent indigo `#6366f1`), typographie, grilles responsives, composants natifs (`<dialog>`, formulaires, bandeaux d’alerte, tableaux).

### 4.2 Arborescence logique du projet

```text
├── config/
│   └── packages/
│       ├── app.yaml                       # Paramètres applicatifs (save_path des données statiques) lus depuis l'environnement
│       ├── framework.yaml                 # Client HTTP scopé webstat.client (base_uri, retries, header Authorization: Apikey)
│       └── rate_limiter.yaml              # Limiteur anti-spam pour /contact/
├── content/                               # Contenu éditorial versionné (Markdown + Frontmatter YAML)
│   ├── guides/
│   │   ├── credit-immobilier/
│   │   ├── credit-consommation/
│   │   └── epargne-placements/
│   └── glossaire/
├── public/
│   └── data/
│       └── rates.json                     # Référentiel généré par le cron nocturne
├── src/
│   ├── Command/
│   │   └── SyncRatesCommand.php           # Cron nocturne Webstat + INSEE
│   ├── Controller/
│   │   ├── HomeController.php
│   │   ├── GuideController.php            # Rendu des silos & guides
│   │   ├── SimulatorController.php        # Rendu des simulateurs plein écran
│   │   ├── ApiProxyController.php         # Endpoints AJAX internes (/api/...) servant de proxy vers les données
│   │   ├── ObservatoryController.php      # Observatoire des taux
│   │   ├── GlossaryController.php         # Glossaire
│   │   ├── LegalController.php            # /mentions-legales/, /politique-confidentialite/, /methodologie-sources/
│   │   └── ContactController.php          # GET/POST /contact/
│   ├── DTO/
│   │   ├── ContentDocument.php            # Métadonnées Frontmatter + HTML parsé
│   │   └── ContactRequestDTO.php          # Validation PHP 8.4 (#[Assert\...])
│   ├── Enum/
│   │   └── ContactSubjectEnum.php         # Enum typée des motifs de contact
│   ├── Service/
│   │   ├── Webstat/
│   │   │   ├── WebstatClient.php          # Appels API via Symfony HttpClient
│   │   │   ├── RatesProvider.php          # Logique fallback : fichier statique si à jour, sinon appel API + écriture
│   │   │   └── RatesFileWriter.php        # Écriture atomique + backup
│   │   ├── Content/
│   │   │   └── MarkdownContentLoader.php  # Lecture, parsing & cache Symfony
│   │   └── Mail/
│   │       └── ContactNotifier.php        # Envoi email via core-php
│   └── Twig/
│       └── RatesExtension.php             # Expose updated_at et source de rates.json globalement
├── assets/
│   ├── scss/
│   │   └── app.scss                       # Import du design-system + styles composants simulateurs
│   └── ts/
│       ├── calculators/                   # Moteurs mathématiques purs (SOLID / Strategy, zéro DOM)
│       │   ├── CalculatorInterface.ts
│       │   ├── BorrowingCapacityCalculator.ts
│       │   ├── MortgageAmortizationCalculator.ts
│       │   ├── TaegUsuryCalculator.ts
│       │   ├── SavingsFortnightCalculator.ts
│       │   └── CompoundInterestCalculator.ts
│       ├── ui/                            # Contrôleurs DOM liant le Design System aux moteurs
│       │   ├── SimulatorMount.ts
│       │   ├── ChartRenderer.ts           # Rendu graphique SVG léger et responsive
│       │   ├── GlossaryModal.ts           # Pilotage des balises <dialog> natives
│       │   └── ContactFormUI.ts           # Champs conditionnels partenariat + brouillon core-ts
│       └── main.ts
└── templates/
    ├── base.html.twig
    ├── components/
    │   ├── _simulator_embed.html.twig     # Conteneur hydraté côté client (data-simulator="...")
    │   ├── _info_banner.html.twig         # Bandeau Open Data & valeurs indicatives
    │   └── _legal_footer_notice.html.twig # Mention légale crédit (art. L.312-5)
    ├── guide/
    ├── simulator/
    ├── observatory/
    ├── contact/
    ├── emails/
    └── legal/
```

### 4.3 Contrats d’interfaces et découplage (principes SOLID)

- **Séparation moteur / interface (SRP & OCP) :** chaque calculateur dans `assets/ts/calculators/` implémente une interface unique `CalculatorInterface<TInput, TOutput>` et ne manipule aucun élément du DOM. Il est testé unitairement sur des cas limites (taux nul, dépassement de plafond, durée extrême) et réutilisé indifféremment en mode Compact ou Plein Écran.
- **Hydratation déclarative :** Twig rend un conteneur sémantique portant les attributs de configuration (`data-simulator="borrowing-capacity"`, `data-mode="compact"`, `data-rates-url="/data/rates.json"`). Au chargement, `SimulatorMount.ts` instan…

> ⚠️ **Fichier source tronqué** : le texte d’origine s’arrête en plein milieu de cette phrase (« `SimulatorMount.ts instan` »). Tout ce qui suit dans la section 4.3 (et d’éventuelles sections ultérieures) est à recoller depuis la version complète. La section 4.4 ci-dessous a été ajoutée ensuite : renumérotez-la si besoin.

### 4.4 Configuration, secrets et appels API

#### Variables d’environnement

- Les URLs de base, les identifiants de connexion, les secrets et le chemin de stockage des données statiques sont définis dans les variables d’environnement : clés vides dans `.env` (versionné), valeurs réelles dans `.env.local` (non versionné).
- Convention de nommage : `<SERVICE>_API_URI` et `<SERVICE>_API_KEY` par API (ex. `WEBSTAT_API_URI`, `WEBSTAT_API_KEY`), et `API_SAVE_PATH` pour le chemin de stockage des données statiques.
- Le chemin de stockage est exposé via `config/packages/app.yaml` :

```yaml
parameters:
    app.rates.save_path: "%env(API_SAVE_PATH)%"
```

- Les services (`WebstatClient`, `RatesFileWriter`, `RatesProvider`) reçoivent ces valeurs par injection de dépendances ; aucune URL, secret ni chemin n’est codé en dur.

#### API Webstat (Banque de France)

**Variables d’environnement**

```dotenv
###> banque-de-france/webstat ###
WEBSTAT_API_URI=https://webstat.banque-france.fr/api/explore/v2.1
WEBSTAT_API_KEY=
###< banque-de-france/webstat ###
```

- `WEBSTAT_API_URI` : URI de base de l’API REST Opendatasoft v2.1 de la Banque de France.
- `WEBSTAT_API_KEY` : clé générée depuis l’espace personnel sur [webstat.banque-france.fr](https://webstat.banque-france.fr) (*Mon compte > Clés d’API*), à renseigner dans `.env.local`.

**Authentification stateless**

Chaque requête embarque l’en-tête `Authorization` préfixé par `Apikey` (majuscule initiale, suivi d’un espace) :

```http
Authorization: Apikey $WEBSTAT_API_KEY
```

- Le passage de la clé en paramètre d’URL (`?apikey=...`) est réservé aux tests rapides. En production et dans le cron, l’en-tête est obligatoire pour que la clé n’apparaisse ni dans les logs d’accès HTTP ni dans les logs applicatifs.

**Client HTTP scopé** (`config/packages/framework.yaml`)

```yaml
framework:
    http_client:
        scoped_clients:
            webstat.client:
                base_uri: '%env(WEBSTAT_API_URI)%'
                timeout: 15
                max_retries: 3
                retry_failed:
                    delay: 1000
                    multiplier: 2
                headers:
                    Accept: 'application/json'
                    Authorization: 'Apikey %env(WEBSTAT_API_KEY)%'
```

`WebstatClient` reçoit ce client scopé (`webstat.client`) par injection de dépendances.

**Diagnostic des erreurs d’authentification**

L’API ne renvoie ni `401` ni `403` lorsque la clé est absente, invalide ou mal formatée : elle masque les jeux de données restreints et répond par une erreur de ressource introuvable.

```json
{
  "error_code": "NotFoundResource",
  "message": "The requested dataset observations does not exist."
}
```

- `WebstatClient` doit traiter cette réponse comme une **erreur d’authentification probable** (journalisation explicite, fichier statique existant conservé, cf. RG-01) et non comme une absence de données.
- Causes fréquentes : préfixe `Apikey ` oublié (ex. `Bearer` ou clé seule), variable d’environnement non chargée ou contenant des espaces superflus, clé révoquée ou expirée.

**Test rapide (cURL)** sur la série officielle du Livret A (`MIR1.M.FR.B.L23FRLA.D.R.A.2230U6.EUR.O`) :

```bash
curl -s -G "$WEBSTAT_API_URI/catalog/datasets/observations/records" \
  -H "Accept: application/json" \
  -H "Authorization: Apikey $WEBSTAT_API_KEY" \
  --data-urlencode 'select=series_key,time_period,obs_value' \
  --data-urlencode 'where=series_key="MIR1.M.FR.B.L23FRLA.D.R.A.2230U6.EUR.O"' \
  --data-urlencode 'order_by=time_period_start DESC' \
  --data-urlencode 'limit=1'
```

#### Règle d’étanchéité front / API externes

- **Aucun appel direct entre le front et une API externe**, publique ou non : les variables compilées par le bundler (Vite / esbuild) sont lisibles dans le JavaScript livré au navigateur.
- Tout appel AJAX du front cible exclusivement le backend Symfony (`/api/...`), qui joue le rôle de **proxy** : il lit les secrets côté serveur, appelle l’API externe si nécessaire (RF-01.3) et ne renvoie que les données normalisées.
- Aucun secret n’est préfixé pour exposition au front (pas de variable `VITE_*` contenant un identifiant ou un secret).

#### Points d’attention

- **Valeurs par défaut du dépôt :** commiter un `.env` avec des valeurs vides et documenter les clés attendues ; garder les valeurs réelles dans `.env.local` (dev) ou dans les variables du serveur / Symfony Secrets (production).
- **Chemin de stockage :** `API_SAVE_PATH` doit pointer vers un dossier accessible en écriture par PHP. Si `rates.json` reste consommé directement par le front via `data-rates-url`, ce dossier doit être sous `public/` ; sinon il est servi via un endpoint proxy.
- **Concurrence :** le rafraîchissement à la demande peut être déclenché par plusieurs requêtes simultanées ; prévoir un verrou (composant Symfony Lock) pour qu’un seul appel externe écrive le fichier.
