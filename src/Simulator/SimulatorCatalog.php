<?php

declare(strict_types=1);

namespace App\Simulator;

use App\Enum\RateKey;
use App\Enum\Simulator;
use App\Simulator\SimulatorField as F;

/**
 * Paramètres de chaque simulateur. Les noms des champs sont le contrat avec les moteurs
 * TypeScript (assets/ts/ui/simulators/) et avec la query string de partage de scénario.
 */
final class SimulatorCatalog
{
    private const PROPERTY_TYPES = ['old' => 'Ancien (~8 % de notaire)', 'new' => 'Neuf / VEFA (~2,5 %)'];
    private const NOMINAL_RATE = ['min' => 0, 'max' => 15, 'step' => 0.01, 'sliderMax' => 7];

    /**
     * @return list<SimulatorField>
     */
    public function fields(Simulator $simulator): array
    {
        $r = self::NOMINAL_RATE;

        return match ($simulator) {
            Simulator::BorrowingCapacity => [
                new F('income', 'Revenus nets mensuels du foyer', F::TYPE_NUMBER, 3400, 0, 100000, 50, '€/mois', glossary: 'taux-endettement', sliderMax: 15000),
                new F('charges', 'Charges et crédits en cours', F::TYPE_NUMBER, 250, 0, 50000, 25, '€/mois', sliderMax: 5000),
                new F('contribution', 'Apport personnel disponible', F::TYPE_NUMBER, 25000, 0, 5000000, 1000, '€', glossary: 'apport', sliderMax: 250000),
                new F('rate', 'Taux nominal', F::TYPE_NUMBER, 3.19, $r['min'], $r['max'], 0.05, '%', glossary: 'taux-nominal', defaultRate: RateKey::HousingLoanAverage, sliderMax: $r['sliderMax']),
                new F('rental_income', 'Revenus locatifs bruts (retenus à 70 %)', F::TYPE_NUMBER, 0, 0, 50000, 50, '€/mois', advanced: true, sliderMax: 6000),
                new F('insurance_rate', 'Assurance emprunteur', F::TYPE_NUMBER, 0.34, 0, 2, 0.02, '%', advanced: true, glossary: 'assurance-emprunteur', sliderMax: 1.2),
                new F('property_type', 'Type d\'acquisition (frais de notaire estimés)', F::TYPE_CHOICE, 'old', advanced: true, options: self::PROPERTY_TYPES, glossary: 'frais-de-notaire'),
                new F('extended', 'Neuf (VEFA) ou ancien avec au moins 10 % de travaux : durée portée à 27 ans', F::TYPE_CHECKBOX, false, advanced: true, glossary: 'hcsf'),
            ],
            Simulator::MortgageAmortization => [
                new F('amount', 'Montant emprunté', F::TYPE_NUMBER, 250000, 1000, 5000000, 1000, '€', sliderMax: 1000000),
                new F('duration', 'Durée', F::TYPE_NUMBER, 20, 5, 30, 1, 'ans', glossary: 'amortissement'),
                new F('rate', 'Taux nominal', F::TYPE_NUMBER, 3.19, $r['min'], $r['max'], 0.05, '%', glossary: 'taux-nominal', defaultRate: RateKey::HousingLoanAverage, sliderMax: $r['sliderMax']),
                new F('insurance_rate', 'Assurance emprunteur', F::TYPE_NUMBER, 0.34, 0, 2, 0.02, '%', glossary: 'assurance-emprunteur', sliderMax: 1.2),
            ],
            Simulator::TaegUsury => [
                new F('amount', 'Montant emprunté', F::TYPE_NUMBER, 250000, 1000, 5000000, 1000, '€', sliderMax: 1000000),
                new F('duration', 'Durée', F::TYPE_NUMBER, 20, 1, 30, 1, 'ans'),
                new F('rate', 'Taux nominal', F::TYPE_NUMBER, 3.19, $r['min'], $r['max'], 0.05, '%', glossary: 'taux-nominal', defaultRate: RateKey::HousingLoanAverage, sliderMax: $r['sliderMax']),
                new F('insurance_rate', 'Assurance emprunteur', F::TYPE_NUMBER, 0.34, 0, 2, 0.02, '%', glossary: 'assurance-emprunteur', sliderMax: 1.2),
                new F('file_fees', 'Frais de dossier', F::TYPE_NUMBER, 1000, 0, 50000, 50, '€', advanced: true, sliderMax: 5000),
                new F('guarantee_fees', 'Frais de garantie (caution, hypothèque)', F::TYPE_NUMBER, 2500, 0, 100000, 50, '€', advanced: true, sliderMax: 15000),
                new F('loan_type', 'Type de taux', F::TYPE_CHOICE, 'fixed', advanced: true, options: ['fixed' => 'Taux fixe', 'variable' => 'Taux variable'], glossary: 'taux-usure'),
            ],
            Simulator::MortgageBuyback => [
                new F('remaining_capital', 'Capital restant dû', F::TYPE_NUMBER, 180000, 1000, 5000000, 1000, '€', glossary: 'capital-restant-du', sliderMax: 1000000),
                new F('current_rate', 'Taux nominal actuel', F::TYPE_NUMBER, 4.2, $r['min'], $r['max'], 0.05, '%', sliderMax: $r['sliderMax']),
                new F('remaining_years', 'Durée restante', F::TYPE_NUMBER, 15, 1, 30, 1, 'ans'),
                new F('new_rate', 'Nouveau taux nominal', F::TYPE_NUMBER, 3.19, $r['min'], $r['max'], 0.05, '%', defaultRate: RateKey::HousingLoanAverage, sliderMax: $r['sliderMax']),
                new F('file_fees', 'Frais de dossier du nouveau prêt', F::TYPE_NUMBER, 1000, 0, 50000, 50, '€', advanced: true, sliderMax: 5000),
                new F('guarantee_fees', 'Frais de nouvelle garantie', F::TYPE_NUMBER, 1500, 0, 100000, 50, '€', advanced: true, sliderMax: 15000),
                new F('ira_waived', 'IRA négociées à zéro (renégociation interne ou clause d\'exonération)', F::TYPE_CHECKBOX, false, advanced: true, glossary: 'ira'),
            ],
            Simulator::NotaryFees => [
                new F('price', 'Prix d\'achat du bien', F::TYPE_NUMBER, 250000, 1000, 10000000, 1000, '€', sliderMax: 1500000),
                new F('property_type', 'Type de bien', F::TYPE_CHOICE, 'old', options: self::PROPERTY_TYPES, glossary: 'frais-de-notaire'),
                new F('contribution', 'Apport personnel', F::TYPE_NUMBER, 25000, 0, 5000000, 1000, '€', glossary: 'apport', sliderMax: 250000),
                new F('loan_amount', 'Montant que vous pouvez emprunter (0 : ignoré)', F::TYPE_NUMBER, 0, 0, 5000000, 1000, '€', advanced: true, sliderMax: 1000000),
            ],
            Simulator::ConsumerCredit => [
                new F('amount', 'Montant emprunté', F::TYPE_NUMBER, 10000, 200, 100000, 100, '€', sliderMax: 75000),
                new F('duration', 'Durée', F::TYPE_NUMBER, 48, 3, 120, 1, 'mois'),
                new F('rate', 'TAEG annoncé', F::TYPE_NUMBER, 5.9, 0, 30, 0.05, '%', glossary: 'taeg', sliderMax: 25),
                new F('insurance_monthly', 'Assurance facultative', F::TYPE_NUMBER, 0, 0, 1000, 1, '€/mois', advanced: true, sliderMax: 100),
            ],
            Simulator::SavingsImpact => [
                new F('insurance_saving', 'Assurances (auto, habitation, emprunteur)', F::TYPE_NUMBER, 30, 0, 5000, 5, '€/mois', sliderMax: 200),
                new F('energy_saving', 'Énergie (électricité, gaz)', F::TYPE_NUMBER, 20, 0, 5000, 5, '€/mois', sliderMax: 200),
                new F('telecom_saving', 'Box internet et forfaits mobiles', F::TYPE_NUMBER, 25, 0, 5000, 5, '€/mois', sliderMax: 200),
                new F('bank_fees_saving', 'Frais bancaires', F::TYPE_NUMBER, 10, 0, 5000, 1, '€/mois', sliderMax: 100),
                new F('other_saving', 'Autres abonnements', F::TYPE_NUMBER, 15, 0, 5000, 5, '€/mois', advanced: true, sliderMax: 200),
                new F('savings_rate', 'Rendement du livret où placer l\'économie', F::TYPE_NUMBER, 1.7, 0, 15, 0.05, '%', advanced: true, glossary: 'taux-brut-net', defaultRate: RateKey::LivretA, sliderMax: 5),
            ],
            Simulator::SavingsLivretsPel => [
                new F('product', 'Produit d\'épargne réglementé', F::TYPE_CHOICE, 'livret_a', options: ['livret_a' => 'Livret A', 'ldds' => 'LDDS', 'lep' => 'LEP', 'pel' => 'PEL', 'cel' => 'CEL']),
                new F('initial', 'Épargne initiale placée', F::TYPE_NUMBER, 8000, 0, 100000, 100, '€', sliderMax: 25000),
                new F('monthly', 'Versement mensuel programmé', F::TYPE_NUMBER, 200, 0, 10000, 5, '€/mois', glossary: 'quinzaine', sliderMax: 2000),
                new F('horizon_months', 'Horizon d\'estimation', F::TYPE_CHOICE, '60', options: ['6' => '6 mois', '12' => '1 an', '36' => '3 ans', '60' => '5 ans', '120' => '10 ans']),
                new F('rfr', 'Revenu fiscal de référence (éligibilité LEP, 0 : non vérifiée)', F::TYPE_NUMBER, 0, 0, 1000000, 100, '€', advanced: true, glossary: 'rfr', slider: false),
                new F('tax_shares', 'Nombre de parts fiscales (LEP)', F::TYPE_NUMBER, 1, 1, 10, 0.5, '', advanced: true, slider: false),
            ],
            Simulator::CompoundInterest => [
                new F('initial', 'Capital de départ', F::TYPE_NUMBER, 10000, 0, 10000000, 500, '€', sliderMax: 200000),
                new F('monthly', 'Versement mensuel', F::TYPE_NUMBER, 200, 0, 100000, 10, '€/mois', sliderMax: 3000),
                new F('years', 'Horizon de placement', F::TYPE_NUMBER, 20, 5, 30, 1, 'ans', glossary: 'interets-composes'),
                new F('profile', 'Profil', F::TYPE_CHOICE, 'balanced', options: ['prudent' => 'Prudent • 2,5 %', 'balanced' => 'Équilibré • 4 %', 'dynamic' => 'Dynamique • 6 %']),
                new F('real_terms', 'Afficher en euros constants (déflatés de l\'inflation)', F::TYPE_CHECKBOX, false, advanced: true, glossary: 'euros-constants'),
            ],
            Simulator::CashVsCredit => [
                new F('price', 'Montant de l\'achat', F::TYPE_NUMBER, 15000, 100, 100000, 100, '€', sliderMax: 50000),
                new F('duration', 'Durée du crédit', F::TYPE_NUMBER, 48, 6, 84, 1, 'mois'),
                new F('credit_rate', 'TAEG du crédit', F::TYPE_NUMBER, 5.5, 0, 30, 0.05, '%', glossary: 'taeg', sliderMax: 25),
                new F('savings_rate', 'Rendement net de votre épargne', F::TYPE_NUMBER, 1.7, 0, 15, 0.05, '%', defaultRate: RateKey::LivretA, sliderMax: 8),
            ],
            Simulator::BridgeLoan => [
                new F('property_value', 'Valeur estimée du bien à vendre', F::TYPE_NUMBER, 300000, 10000, 10000000, 1000, '€', sliderMax: 1500000),
                new F('quota', 'Quotité retenue par la banque', F::TYPE_NUMBER, 70, 60, 80, 5, '%', glossary: 'pret-relais'),
                new F('duration', 'Durée du prêt relais', F::TYPE_NUMBER, 12, 12, 24, 1, 'mois', glossary: 'interets-intercalaires'),
                new F('rate', 'Taux nominal', F::TYPE_NUMBER, 3.19, $r['min'], $r['max'], 0.05, '%', defaultRate: RateKey::HousingLoanAverage, sliderMax: $r['sliderMax']),
                new F('outstanding_loan', 'Capital restant dû sur ce bien', F::TYPE_NUMBER, 0, 0, 5000000, 1000, '€', advanced: true, glossary: 'capital-restant-du', sliderMax: 1000000),
            ],
            Simulator::SavingsGoal => [
                new F('target', 'Montant à atteindre', F::TYPE_NUMBER, 30000, 100, 5000000, 500, '€', glossary: 'apport', sliderMax: 200000),
                new F('years', 'Délai', F::TYPE_NUMBER, 3, 1, 15, 1, 'ans'),
                new F('initial', 'Épargne déjà disponible', F::TYPE_NUMBER, 5000, 0, 5000000, 500, '€', sliderMax: 100000),
                new F('rate', 'Rendement annuel net', F::TYPE_NUMBER, 1.7, 0, 15, 0.05, '%', defaultRate: RateKey::LivretA, sliderMax: 8),
            ],
        };
    }

    /**
     * Valeurs effectives de tous les champs.
     *
     * @param array<string, mixed> $query
     * @param array<string, mixed> $preset
     * @param array<string, float> $rates
     *
     * @return array<string, float|int|string|bool>
     */
    public function values(Simulator $simulator, array $query, array $preset = [], array $rates = []): array
    {
        $values = [];
        foreach ($this->fields($simulator) as $field) {
            $values[$field->name] = $field->resolveValue($query, $preset, $rates);
        }

        return $values;
    }
}
