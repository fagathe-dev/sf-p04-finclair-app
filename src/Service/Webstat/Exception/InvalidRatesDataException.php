<?php

declare(strict_types=1);

namespace App\Service\Webstat\Exception;

/**
 * Données normalisées incomplètes ou invalides (RG-01.2) : le fichier existant n'est pas remplacé.
 */
final class InvalidRatesDataException extends \RuntimeException
{
    /**
     * @param list<string> $errors
     */
    public function __construct(public readonly array $errors)
    {
        parent::__construct('Données de taux invalides : '.implode(' ; ', $errors));
    }
}
