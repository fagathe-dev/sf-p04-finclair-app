<?php

declare(strict_types=1);

namespace App\Enum;

/**
 * Fournisseurs Open Data des taux (affichés dans le bandeau RF-04.1).
 */
enum RateSource: string
{
    case Webstat = 'webstat';
    case Insee = 'insee';

    public function label(): string
    {
        return match ($this) {
            self::Webstat => 'Banque de France — Webstat',
            self::Insee => 'INSEE — Melodi',
        };
    }

    public function url(): string
    {
        return match ($this) {
            self::Webstat => 'https://webstat.banque-france.fr',
            self::Insee => 'https://www.insee.fr',
        };
    }
}
