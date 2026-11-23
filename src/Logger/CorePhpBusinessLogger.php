<?php

declare(strict_types=1);

namespace App\Logger;

use Fagathe\CorePhp\Enum\LoggerLevelEnum;
use Fagathe\CorePhp\Logger\Logger;
use Symfony\Component\DependencyInjection\Attribute\AsAlias;
use Symfony\Component\DependencyInjection\Attribute\Autowire;

/**
 * Journal métier basé sur le Logger JSON de core-php.
 *
 * L'IP n'est pas journalisée : le LoggerTrait de core-php la résout par des appels
 * HTTP externes, inutiles (et lents) dans le cron et sans intérêt pour ces logs techniques.
 */
#[AsAlias(BusinessLoggerInterface::class)]
final readonly class CorePhpBusinessLogger implements BusinessLoggerInterface
{
    public function __construct(
        #[Autowire(param: 'core_php.logger.logs_dir')]
        private string $logsDir,
    ) {
    }

    public function log(string $channel, LoggerLevelEnum $level, array $content, array $context = []): void
    {
        try {
            (new Logger($channel, logIP: false, logsDir: $this->logsDir))->log($level, $content, $context);
        } catch (\Throwable) {
            // Un échec d'écriture du journal ne doit jamais interrompre le traitement métier
        }
    }
}
