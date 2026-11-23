<?php

declare(strict_types=1);

namespace App\Logger;

use Fagathe\CorePhp\Enum\LoggerLevelEnum;

/**
 * Journal métier de l'application (fichiers JSON de logs/, lus par l'admin).
 *
 * Clés de contenu autorisées par core-php : data, exception, message, response, request, sql.
 * Clés de contexte : action, url, method…  Les clés sensibles (key, token…) sont masquées.
 */
interface BusinessLoggerInterface
{
    /**
     * @param string               $channel Fichier de log relatif à logs/, sans date ni extension (ex. "rates/sync")
     * @param array<string, mixed> $content
     * @param array<string, mixed> $context
     */
    public function log(string $channel, LoggerLevelEnum $level, array $content, array $context = []): void;
}
