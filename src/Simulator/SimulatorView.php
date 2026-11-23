<?php

declare(strict_types=1);

namespace App\Simulator;

use App\Enum\Simulator;

/**
 * Données de rendu d'un simulateur (templates/components/_simulator_embed.html.twig).
 */
final readonly class SimulatorView
{
    /**
     * @param list<array{field: SimulatorField, value: float|int|string|bool}> $fields
     */
    public function __construct(
        public Simulator $simulator,
        public string $mode,
        public array $fields,
        public string $domId,
        public string $ratesUrl,
        public string $fullPageUrl,
        public string $articleUrl,
    ) {
    }

    public function isCompact(): bool
    {
        return 'compact' === $this->mode;
    }
}
