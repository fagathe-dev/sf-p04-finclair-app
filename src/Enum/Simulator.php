<?php

declare(strict_types=1);

namespace App\Enum;

/**
 * Démonstrateurs interactifs. La valeur est la clé utilisée par le front
 * (data-simulator="…") et par le Frontmatter des articles (demo_widget.key).
 */
enum Simulator: string
{
    case SavingsImpact = 'savings-impact';
    case SavingsLivretsPel = 'savings-livrets-pel';
    case CompoundInterest = 'compound-interest';
    case BorrowingCapacity = 'borrowing-capacity';
    case MortgageAmortization = 'mortgage-amortization';
    case TaegUsury = 'taeg-usury';
    case CashVsCredit = 'cash-vs-credit';
    case NotaryFees = 'notary-fees';
    case MortgageBuyback = 'mortgage-buyback';
    case ConsumerCredit = 'consumer-credit';
    case BridgeLoan = 'bridge-loan';
    case SavingsGoal = 'savings-goal';

    /** Outils mis en avant dans la boîte à outils (les autres sont listés ensuite) */
    public const FEATURED = [
        self::SavingsImpact, self::SavingsLivretsPel, self::CompoundInterest, self::BorrowingCapacity,
        self::MortgageAmortization, self::TaegUsury, self::CashVsCredit, self::NotaryFees,
    ];

    /**
     * Slug de la version complète /outils/<slug>/.
     */
    public function toolSlug(): string
    {
        return match ($this) {
            self::SavingsImpact => 'economies-mensuelles',
            self::SavingsLivretsPel => 'epargne-livrets-pel',
            self::CompoundInterest => 'interets-composes-inflation',
            self::BorrowingCapacity => 'capacite-emprunt-immobilier',
            self::MortgageAmortization => 'mensualite-amortissement',
            self::TaegUsury => 'taeg-taux-usure',
            self::CashVsCredit => 'cash-ou-credit',
            self::NotaryFees => 'frais-de-notaire',
            self::MortgageBuyback => 'rachat-credit-immobilier',
            self::ConsumerCredit => 'credit-consommation',
            self::BridgeLoan => 'pret-relais',
            self::SavingsGoal => 'objectif-epargne',
        };
    }

    /**
     * Article pédagogique de référence ("<pilier>/<slug>").
     */
    public function articlePath(): string
    {
        return match ($this) {
            self::SavingsImpact => 'budget-economies/auditer-charges-fixes',
            self::SavingsLivretsPel => 'epargne-fiscalite/livret-a-ou-pel-taux-brut-net',
            self::CompoundInterest => 'investir-long-terme/interets-composes',
            self::BorrowingCapacity => 'projets-credit/capacite-emprunt',
            self::MortgageAmortization => 'projets-credit/mensualite-amortissement',
            self::TaegUsury => 'projets-credit/taeg-taux-usure',
            self::CashVsCredit => 'projets-credit/payer-cash-ou-credit',
            self::NotaryFees => 'projets-credit/frais-notaire-apport',
            self::MortgageBuyback => 'projets-credit/renegociation-rachat',
            self::ConsumerCredit => 'projets-credit/pret-personnel-auto-travaux',
            self::BridgeLoan => 'projets-credit/pret-relais',
            self::SavingsGoal => 'epargne-fiscalite/epargne-de-precaution',
        };
    }

    public function title(): string
    {
        return match ($this) {
            self::SavingsImpact => 'Simulateur d\'économies mensuelles',
            self::SavingsLivretsPel => 'Livret A, LDDS, LEP, PEL et CEL : rendement brut et net',
            self::CompoundInterest => 'Intérêts composés et inflation',
            self::BorrowingCapacity => 'Simulateur de capacité d\'emprunt immobilier',
            self::MortgageAmortization => 'Mensualité et tableau d\'amortissement',
            self::TaegUsury => 'Calcul du TAEG et contrôle du taux d\'usure',
            self::CashVsCredit => 'Payer comptant ou à crédit : le comparateur',
            self::NotaryFees => 'Simulateur de frais de notaire et d\'apport',
            self::MortgageBuyback => 'Rachat et renégociation de crédit immobilier',
            self::ConsumerCredit => 'Simulateur de crédit à la consommation',
            self::BridgeLoan => 'Simulateur de prêt relais',
            self::SavingsGoal => 'Objectif d\'épargne : quel effort mensuel ?',
        };
    }

    public function shortTitle(): string
    {
        return match ($this) {
            self::SavingsImpact => 'Économies mensuelles',
            self::SavingsLivretsPel => 'Livrets & PEL',
            self::CompoundInterest => 'Intérêts composés & inflation',
            self::BorrowingCapacity => 'Capacité d\'emprunt',
            self::MortgageAmortization => 'Mensualité & amortissement',
            self::TaegUsury => 'TAEG & taux d\'usure',
            self::CashVsCredit => 'Cash ou crédit',
            self::NotaryFees => 'Frais de notaire',
            self::MortgageBuyback => 'Rachat de crédit',
            self::ConsumerCredit => 'Crédit à la consommation',
            self::BridgeLoan => 'Prêt relais',
            self::SavingsGoal => 'Objectif d\'épargne',
        };
    }

    public function description(): string
    {
        return match ($this) {
            self::SavingsImpact => 'Chiffrez ce que rapporte une baisse de vos dépenses mensuelles sur 1, 3, 5 et 10 ans, laissée sur le compte courant ou placée sur un livret.',
            self::SavingsLivretsPel => 'Projetez les intérêts de vos livrets et de votre PEL ou CEL : quinzaines, plafonds, et surtout taux brut contre taux net après PFU de 30 %.',
            self::CompoundInterest => 'Visualisez l\'effet boule de neige des intérêts composés sur 5 à 30 ans, en euros courants ou corrigés de l\'inflation.',
            self::BorrowingCapacity => 'Estimez votre capacité d\'emprunt sur 15, 20 et 25 ans selon la règle des 35 % du HCSF, votre reste à vivre et votre budget net vendeur.',
            self::MortgageAmortization => 'Calculez la mensualité d\'un prêt immobilier, son coût total et la répartition capital, intérêts et assurance, année par année.',
            self::TaegUsury => 'Calculez le TAEG d\'une offre (intérêts, assurance, frais) et vérifiez qu\'il respecte le seuil de l\'usure de la Banque de France.',
            self::CashVsCredit => 'Comparez le coût d\'un crédit avec le manque à gagner d\'un retrait sur votre épargne pour financer un achat.',
            self::NotaryFees => 'Estimez les frais de notaire dans l\'ancien ou le neuf et le budget d\'achat accessible selon votre apport.',
            self::MortgageBuyback => 'Mesurez le gain net d\'une renégociation ou d\'un rachat de prêt immobilier : indemnités, frais et point mort.',
            self::ConsumerCredit => 'Calculez la mensualité et le coût d\'un prêt personnel, auto ou travaux, et contrôlez le taux d\'usure de sa tranche.',
            self::BridgeLoan => 'Estimez l\'avance sur la vente de votre bien et le coût des intérêts intercalaires d\'un prêt relais.',
            self::SavingsGoal => 'Calculez l\'effort d\'épargne mensuel nécessaire pour constituer une épargne de précaution ou un apport à une date donnée.',
        };
    }

    public function icon(): string
    {
        return match ($this) {
            self::SavingsImpact => 'ri-scissors-cut-line',
            self::SavingsLivretsPel => 'ri-safe-2-line',
            self::CompoundInterest => 'ri-line-chart-line',
            self::BorrowingCapacity => 'ri-scales-3-line',
            self::MortgageAmortization => 'ri-calendar-schedule-line',
            self::TaegUsury => 'ri-percent-line',
            self::CashVsCredit => 'ri-hand-coin-line',
            self::NotaryFees => 'ri-file-paper-2-line',
            self::MortgageBuyback => 'ri-exchange-funds-line',
            self::ConsumerCredit => 'ri-shopping-cart-2-line',
            self::BridgeLoan => 'ri-route-line',
            self::SavingsGoal => 'ri-flag-2-line',
        };
    }

    /**
     * Outil de simulation de crédit : affiche la mention « Un crédit vous engage… » (art. L.312-5 C. conso.).
     */
    public function isCredit(): bool
    {
        return \in_array($this, [
            self::BorrowingCapacity, self::MortgageAmortization, self::TaegUsury, self::CashVsCredit,
            self::MortgageBuyback, self::ConsumerCredit, self::BridgeLoan,
        ], true);
    }

    public function pillar(): Pillar
    {
        return Pillar::from(explode('/', $this->articlePath())[0]);
    }

    public static function fromToolSlug(string $slug): ?self
    {
        foreach (self::cases() as $case) {
            if ($case->toolSlug() === $slug) {
                return $case;
            }
        }

        return null;
    }

    /**
     * Outils dans l'ordre de la boîte à outils : les 8 outils phares, puis les autres.
     *
     * @return list<self>
     */
    public static function ordered(): array
    {
        return [...self::FEATURED, ...array_values(array_filter(self::cases(), static fn (self $case): bool => !\in_array($case, self::FEATURED, true)))];
    }
}
