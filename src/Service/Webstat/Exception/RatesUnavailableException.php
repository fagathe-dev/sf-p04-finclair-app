<?php

declare(strict_types=1);

namespace App\Service\Webstat\Exception;

/**
 * Aucune donnée de taux disponible : pas de fichier statique et sources externes en échec.
 */
final class RatesUnavailableException extends \RuntimeException
{
}
