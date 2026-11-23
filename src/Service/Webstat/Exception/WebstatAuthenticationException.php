<?php

declare(strict_types=1);

namespace App\Service\Webstat\Exception;

use App\Enum\RateSource;

/**
 * Erreur d'authentification probable sur Webstat (spec §4.4).
 *
 * L'API ne répond ni 401 ni 403 : sans clé valide, elle masque le jeu "observations"
 * et renvoie {"error_code": "NotFoundResource"}. Causes fréquentes : préfixe "Apikey "
 * absent, WEBSTAT_API_KEY non chargée ou avec des espaces, clé révoquée ou expirée.
 */
final class WebstatAuthenticationException extends RatesSourceException
{
    public function __construct(string $message, ?string $series = null, ?\Throwable $previous = null)
    {
        parent::__construct(RateSource::Webstat, $message, $series, $previous);
    }
}
