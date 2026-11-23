<?php

declare(strict_types=1);

namespace App\Service\Webstat\Exception;

use App\Enum\RateSource;

/**
 * Une source Open Data n'a pas fourni de valeur exploitable (réseau, HTTP, format).
 */
class RatesSourceException extends \RuntimeException
{
    public function __construct(
        public readonly RateSource $source,
        string $message,
        public readonly ?string $series = null,
        ?\Throwable $previous = null,
    ) {
        parent::__construct($message, 0, $previous);
    }
}
