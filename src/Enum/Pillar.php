<?php

declare(strict_types=1);

namespace App\Enum;

/**
 * Les 4 piliers d'apprentissage : un dossier content/articles/<pilier>/ chacun,
 * dont index.md est la page hub.
 */
enum Pillar: string
{
    case BudgetEconomies = 'budget-economies';
    case EpargneFiscalite = 'epargne-fiscalite';
    case ProjetsCredit = 'projets-credit';
    case InvestirLongTerme = 'investir-long-terme';

    public function label(): string
    {
        return match ($this) {
            self::BudgetEconomies => 'Budget & Économies',
            self::EpargneFiscalite => 'Épargne & Fiscalité',
            self::ProjetsCredit => 'Projets & Crédit',
            self::InvestirLongTerme => 'Investir à long terme',
        };
    }

    /** Libellé court de la navigation */
    public function shortLabel(): string
    {
        return match ($this) {
            self::BudgetEconomies => 'Budget',
            self::EpargneFiscalite => 'Épargne',
            self::ProjetsCredit => 'Projets & Crédit',
            self::InvestirLongTerme => 'Investir',
        };
    }

    public function icon(): string
    {
        return match ($this) {
            self::BudgetEconomies => 'ri-wallet-3-line',
            self::EpargneFiscalite => 'ri-safe-2-line',
            self::ProjetsCredit => 'ri-home-4-line',
            self::InvestirLongTerme => 'ri-line-chart-line',
        };
    }

    /**
     * Encart de protection du consommateur affiché en bas de chaque article du pilier.
     *
     * @return array{title: string, text: string, icon: string}
     */
    public function protectionNotice(): array
    {
        return match ($this) {
            self::BudgetEconomies => [
                'title' => 'Frais bancaires et fragilité financière',
                'text' => 'Si vous êtes en situation de fragilité financière, votre banque doit vous proposer une offre spécifique à 3 € par mois au plus, et vos frais d\'incidents sont plafonnés. En cas de difficultés durables, la commission de surendettement de la Banque de France peut être saisie gratuitement.',
                'icon' => 'ri-hand-heart-line',
            ],
            self::EpargneFiscalite => [
                'title' => 'Épargne de précaution d\'abord',
                'text' => 'Avant tout placement bloqué ou risqué, constituez une épargne de précaution disponible à tout moment (3 à 6 mois de dépenses) sur des livrets réglementés, garantis et exonérés d\'impôt.',
                'icon' => 'ri-umbrella-line',
            ],
            self::ProjetsCredit => [
                'title' => 'Vos droits d\'emprunteur',
                'text' => 'Crédit immobilier : délai de réflexion de 10 jours après réception de l\'offre (l\'offre ne peut être acceptée avant le 11e jour). Crédit à la consommation : droit de rétractation de 14 jours. Assurance emprunteur : résiliable à tout moment, sans frais (loi Lemoine).',
                'icon' => 'ri-shield-check-line',
            ],
            self::InvestirLongTerme => [
                'title' => 'Risque de perte en capital',
                'text' => 'Les actions, unités de compte, PER investis en supports risqués et SCPI ne garantissent pas le capital, et les performances passées ne préjugent pas des performances futures. FinClair n\'est pas conseiller en investissements financiers : ce contenu est purement éducatif.',
                'icon' => 'ri-error-warning-line',
            ],
        };
    }
}
