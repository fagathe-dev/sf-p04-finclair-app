<?php

declare(strict_types=1);

namespace App\DTO;

/**
 * Dernière valeur publiée d'une série (Webstat ou INSEE).
 */
final readonly class RateObservation
{
    /**
     * @param string $period Période de l'observation telle que publiée (ex. "2026-10", "2026-S2")
     * @param string $series Identifiant de la série à la source (clé SDMX, requête Melodi…)
     */
    public function __construct(
        public float $value,
        public string $period,
        public string $series,
    ) {
    }
}
