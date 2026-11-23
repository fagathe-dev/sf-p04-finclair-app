<?php

declare(strict_types=1);

namespace App\Command;

use App\Service\Webstat\Exception\InvalidRatesDataException;
use App\Service\Webstat\Exception\RatesCollectionException;
use App\Service\Webstat\RatesProvider;
use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Style\SymfonyStyle;

/**
 * RF-01.1 — Synchronisation nocturne des taux officiels (cron à 02h00) :
 *   0 2 * * * cd /chemin/app && php bin/console app:sync-rates --no-interaction
 */
#[AsCommand(
    name: 'app:sync-rates',
    description: 'Synchronise les taux officiels (Banque de France — Webstat, INSEE — Melodi)',
    help: <<<'HELP'
Interroge Webstat et l'INSEE pour chaque taux du catalogue (App\Enum\RateKey) puis réécrit
de façon atomique le fichier WEBSTAT_API_STATIC_DATA. En cas d'échec d'une seule série,
le fichier existant est conservé et l'erreur est journalisée (logs/rates/).

  php bin/console app:sync-rates
HELP,
)]
final readonly class SyncRatesCommand
{
    public function __construct(
        private RatesProvider $ratesProvider,
    ) {
    }

    public function __invoke(SymfonyStyle $io): int
    {
        $io->title('Synchronisation des taux officiels');

        try {
            $data = $this->ratesProvider->refresh();
        } catch (RatesCollectionException $e) {
            if ($e->hasAuthenticationFailure()) {
                $io->error('Erreur d\'authentification Webstat probable : vérifiez WEBSTAT_API_KEY (en-tête "Authorization: Apikey …").');
            }

            $io->error(['Synchronisation interrompue, fichier existant conservé.', ...array_map(
                static fn ($failure): string => \sprintf('[%s] %s : %s', $failure->source->value, $failure->series ?? '-', $failure->getMessage()),
                $e->failures,
            )]);

            return Command::FAILURE;
        } catch (InvalidRatesDataException $e) {
            $io->error(['Données invalides, fichier existant conservé.', ...$e->errors]);

            return Command::FAILURE;
        }

        $io->table(['Taux', 'Valeur', 'Période', 'Source'], array_map(
            static fn (string $key, array $rate): array => [$key, $rate['value'], $rate['period'], $rate['source']],
            array_keys($data['rates']),
            $data['rates'],
        ));
        $io->success(\sprintf('%d taux synchronisés (%s).', \count($data['rates']), $data['updated_at']));

        return Command::SUCCESS;
    }
}
