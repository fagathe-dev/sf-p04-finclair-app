<?php

declare(strict_types=1);

namespace App\Service\Insee;

use App\DTO\RateObservation;
use App\Enum\RateSource;
use App\Service\Webstat\Exception\RatesSourceException;
use Symfony\Component\DependencyInjection\Attribute\Target;
use Symfony\Contracts\HttpClient\Exception\ExceptionInterface;
use Symfony\Contracts\HttpClient\HttpClientInterface;

/**
 * Indice des prix à la consommation via l'API Melodi de l'INSEE (accès public, sans clé).
 *
 * Jeu DS_IPC_PRINC, France entière, ensemble des ménages, ensemble des produits
 * (COICOP 2018 "00"), données brutes mensuelles.
 */
final readonly class InseeClient
{
    private const DATASET_PATH = 'data/DS_IPC_PRINC';

    /** Glissement annuel de l'IPC, en % */
    public const INDICATOR_YEAR_ON_YEAR = 'YOY';
    /** Indice, base 100 en 2025 */
    public const INDICATOR_INDEX = 'IX';

    private const BASE_QUERY = [
        'GEO' => 'FRANCE-F',
        'COICOP_2018' => '00',
        'IDX_TYPE' => 'CPI',
        'TPH_CPI' => '_T',
        'SEASONAL_ADJUST' => 'N',
        'FREQ' => 'M',
        'maxResult' => 1000,
    ];

    public function __construct(
        #[Target('insee.client')]
        private HttpClientInterface $inseeClient,
    ) {
    }

    /**
     * @param self::INDICATOR_* $indicator
     *
     * @throws RatesSourceException
     */
    public function fetchLatest(string $indicator): RateObservation
    {
        $series = 'DS_IPC_PRINC/'.$indicator;

        try {
            $payload = $this->inseeClient->request('GET', self::DATASET_PATH, [
                'query' => self::BASE_QUERY + ['IND_TYPE' => $indicator],
            ])->toArray();
        } catch (ExceptionInterface $e) {
            throw new RatesSourceException(RateSource::Insee, 'INSEE Melodi injoignable : '.$e->getMessage(), $series, $e);
        }

        // Les observations ne sont pas triées : on retient la période la plus récente
        $latest = null;
        foreach ($payload['observations'] ?? [] as $observation) {
            $period = $observation['dimensions']['TIME_PERIOD'] ?? null;
            $value = $observation['measures']['OBS_VALUE_INDICE_DE_PRIX']['value'] ?? null;

            if (!\is_string($period) || !is_numeric($value)) {
                continue;
            }

            if (null === $latest || strcmp($period, $latest->period) > 0) {
                $latest = new RateObservation((float) $value, $period, $series);
            }
        }

        return $latest ?? throw new RatesSourceException(RateSource::Insee, 'Aucune observation numérique publiée pour cet indicateur.', $series);
    }
}
