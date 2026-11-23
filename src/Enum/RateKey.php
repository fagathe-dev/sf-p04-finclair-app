<?php

declare(strict_types=1);

namespace App\Enum;

/**
 * Catalogue des taux officiels synchronisés (RF-01.1).
 *
 * La valeur de chaque cas est la clé du taux dans le fichier de données
 * (WEBSTAT_API_STATIC_DATA) et dans la réponse de GET /api/rates : elle est
 * consommée par le front, ne pas la renommer sans migrer les simulateurs.
 *
 * Séries Webstat : clés SDMX vérifiées dans le catalogue public
 * (https://webstat.banque-france.fr/api/explore/v2.1/catalog/datasets).
 * Les seuils de l'usure sont trimestriels (jeu MIR1, fréquence Q) : les séries mensuelles
 * n'ont été publiées que pendant la période transitoire de 2023.
 */
enum RateKey: string
{
    // Livrets et épargne réglementée (RG-10)
    case LivretA = 'livret_a';
    case Ldds = 'ldds';
    case Lep = 'lep';
    case Pel = 'pel';
    case Cel = 'cel';

    // Crédit immobilier
    case HousingLoanAverage = 'housing_loan_average';
    case UsuryMortgageUnder10Years = 'usury_mortgage_under_10y';
    case UsuryMortgage10To20Years = 'usury_mortgage_10_20y';
    case UsuryMortgage20YearsAndMore = 'usury_mortgage_20y_plus';
    case UsuryMortgageVariable = 'usury_mortgage_variable';
    case UsuryBridgeLoan = 'usury_bridge_loan';

    // Crédit à la consommation (RG-08 : 3 tranches)
    case UsuryConsumerUpTo3000 = 'usury_consumer_up_to_3000';
    case UsuryConsumer3000To6000 = 'usury_consumer_3000_6000';
    case UsuryConsumerOver6000 = 'usury_consumer_over_6000';

    // Divers
    case LegalInterestRate = 'legal_interest_rate';

    // INSEE (RG-11 : euros constants)
    case Inflation = 'inflation';
    case ConsumerPriceIndex = 'consumer_price_index';

    public function source(): RateSource
    {
        return match ($this) {
            self::Inflation, self::ConsumerPriceIndex => RateSource::Insee,
            default => RateSource::Webstat,
        };
    }

    /**
     * Clé de série Webstat (filtre series_key du jeu "observations"), null pour l'INSEE.
     */
    public function webstatSeriesKey(): ?string
    {
        return match ($this) {
            self::LivretA => 'MIR1.M.FR.B.L23FRLA.D.R.A.2230U6.EUR.O',
            self::Ldds => 'MIR1.M.FR.B.L23FRLD.D.R.A.2254U6.EUR.O',
            self::Lep => 'MIR1.M.FR.B.L23FRLP.H.R.A.2250U6.EUR.O',
            self::Pel => 'MIR1.M.FR.A.L22FRPL.H.R.A.2250U6.EUR.N',
            self::Cel => 'MIR1.M.FR.B.L23FRCL.D.R.A.2230U6.EUR.O',
            self::HousingLoanAverage => 'MIR1.M.FR.B.A22HR.A.R.A.2254U6.EUR.N',
            self::UsuryMortgageUnder10Years => 'MIR1.Q.FR.R.A22FRF.W1.U.A.2254FR.EUR.N',
            self::UsuryMortgage10To20Years => 'MIR1.Q.FR.R.A22FRF.W2.U.A.2254FR.EUR.N',
            self::UsuryMortgage20YearsAndMore => 'MIR1.Q.FR.R.A22FRF.W3.U.A.2254FR.EUR.N',
            self::UsuryMortgageVariable => 'MIR1.Q.FR.R.A22FRV.A.U.A.2254FR.EUR.N',
            self::UsuryBridgeLoan => 'MIR1.Q.FR.R.A22FRR.A.U.A.2254FR.EUR.N',
            self::UsuryConsumerUpTo3000 => 'MIR1.Q.FR.R.A21.A.U.S.2254FR.EUR.N',
            self::UsuryConsumer3000To6000 => 'MIR1.Q.FR.R.A21.A.U.Q.2254FR.EUR.N',
            self::UsuryConsumerOver6000 => 'MIR1.Q.FR.R.A21.A.U.R.2254FR.EUR.N',
            self::LegalInterestRate => 'FM.H.FR.EUR.FR2.LIR.IFRLEGAL_PART.YLD',
            self::Inflation, self::ConsumerPriceIndex => null,
        };
    }

    public function label(): string
    {
        return match ($this) {
            self::LivretA => 'Taux du Livret A',
            self::Ldds => 'Taux du LDDS',
            self::Lep => 'Taux du LEP',
            self::Pel => 'Taux des nouveaux PEL (contrats nouveaux)',
            self::Cel => 'Taux du CEL',
            self::HousingLoanAverage => 'Taux moyen des crédits nouveaux à l\'habitat (hors renégociations)',
            self::UsuryMortgageUnder10Years => 'Seuil de l\'usure — prêts immobiliers à taux fixe, moins de 10 ans',
            self::UsuryMortgage10To20Years => 'Seuil de l\'usure — prêts immobiliers à taux fixe, 10 à 20 ans',
            self::UsuryMortgage20YearsAndMore => 'Seuil de l\'usure — prêts immobiliers à taux fixe, 20 ans et plus',
            self::UsuryMortgageVariable => 'Seuil de l\'usure — prêts immobiliers à taux variable',
            self::UsuryBridgeLoan => 'Seuil de l\'usure — prêts relais',
            self::UsuryConsumerUpTo3000 => 'Seuil de l\'usure — crédits à la consommation jusqu\'à 3 000 €',
            self::UsuryConsumer3000To6000 => 'Seuil de l\'usure — crédits à la consommation de 3 000 à 6 000 €',
            self::UsuryConsumerOver6000 => 'Seuil de l\'usure — crédits à la consommation supérieurs à 6 000 €',
            self::LegalInterestRate => 'Taux de l\'intérêt légal (particuliers)',
            self::Inflation => 'Inflation sur un an (glissement annuel de l\'IPC)',
            self::ConsumerPriceIndex => 'Indice des prix à la consommation (base 2025)',
        };
    }

    /**
     * Rubrique de l'observatoire des taux.
     */
    public function group(): string
    {
        return match ($this) {
            self::LivretA, self::Ldds, self::Lep, self::Pel, self::Cel => 'Épargne réglementée',
            self::HousingLoanAverage, self::LegalInterestRate => 'Crédit et taux de référence',
            self::UsuryMortgageUnder10Years, self::UsuryMortgage10To20Years, self::UsuryMortgage20YearsAndMore,
            self::UsuryMortgageVariable, self::UsuryBridgeLoan => 'Seuils de l\'usure — crédit immobilier',
            self::UsuryConsumerUpTo3000, self::UsuryConsumer3000To6000, self::UsuryConsumerOver6000 => 'Seuils de l\'usure — crédit à la consommation',
            self::Inflation, self::ConsumerPriceIndex => 'Prix à la consommation (INSEE)',
        };
    }

    public function unit(): string
    {
        return self::ConsumerPriceIndex === $this ? 'index' : 'percent';
    }

    /**
     * @return list<self>
     */
    public static function forSource(RateSource $source): array
    {
        return array_values(array_filter(self::cases(), static fn (self $key): bool => $key->source() === $source));
    }
}
