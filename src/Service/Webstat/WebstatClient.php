<?php

declare(strict_types=1);

namespace App\Service\Webstat;

use App\DTO\RateObservation;
use App\Enum\RateSource;
use App\Service\Webstat\Exception\RatesSourceException;
use App\Service\Webstat\Exception\WebstatAuthenticationException;
use Symfony\Component\DependencyInjection\Attribute\Target;
use Symfony\Contracts\HttpClient\Exception\ExceptionInterface;
use Symfony\Contracts\HttpClient\HttpClientInterface;

/**
 * Lecture des dernières observations publiées sur Webstat (API Opendatasoft v2.1).
 *
 * Le client scopé webstat.client porte l'URI de base, les retries et l'en-tête
 * "Authorization: Apikey …" (config/packages/framework.yaml) : la clé n'apparaît jamais dans l'URL.
 */
final readonly class WebstatClient
{
    private const RECORDS_PATH = 'catalog/datasets/observations/records';

    /** Nombre maximal d'observations renvoyées par l'API Opendatasoft en une page */
    private const BATCH_LIMIT = 100;

    public function __construct(
        #[Target('webstat.client')]
        private HttpClientInterface $webstatClient,
    ) {
    }

    /**
     * Dernière observation de plusieurs séries en un seul appel (where series_key in (...)),
     * limité aux observations publiées depuis $since. Les séries sans observation récente
     * sont absentes du résultat : à l'appelant de les interroger une par une (fetchLatest).
     *
     * @param list<string> $seriesKeys
     *
     * @return array<string, RateObservation> clé de série => observation la plus récente
     *
     * @throws WebstatAuthenticationException clé d'API absente ou invalide
     * @throws RatesSourceException           erreur réseau / HTTP
     */
    public function fetchLatestMany(array $seriesKeys, \DateTimeImmutable $since): array
    {
        if ([] === $seriesKeys) {
            return [];
        }

        $payload = $this->query([
            'select' => 'series_key,time_period,obs_value',
            'where' => \sprintf(
                "series_key in (%s) and time_period_start >= date'%s'",
                implode(', ', array_map(static fn (string $key): string => '"'.$key.'"', $seriesKeys)),
                $since->format('Y-m-d'),
            ),
            'order_by' => 'time_period_start DESC',
            'limit' => self::BATCH_LIMIT,
        ], implode(',', $seriesKeys));

        $observations = [];
        foreach ((array) ($payload['results'] ?? []) as $record) {
            $series = \is_array($record) ? ($record['series_key'] ?? null) : null;
            // Tri décroissant : la première observation rencontrée est la plus récente
            if (!\is_string($series) || isset($observations[$series]) || !\in_array($series, $seriesKeys, true)) {
                continue;
            }
            if (null !== ($observation = self::observation($record, $series))) {
                $observations[$series] = $observation;
            }
        }

        return $observations;
    }

    /**
     * @throws WebstatAuthenticationException clé d'API absente ou invalide (réponse NotFoundResource)
     * @throws RatesSourceException           erreur réseau / HTTP, ou série sans observation exploitable
     */
    public function fetchLatest(string $seriesKey): RateObservation
    {
        $payload = $this->query([
            'select' => 'series_key,time_period,obs_value',
            'where' => \sprintf('series_key="%s"', $seriesKey),
            'order_by' => 'time_period_start DESC',
            'limit' => 1,
        ], $seriesKey);

        $record = $payload['results'][0] ?? null;

        return (\is_array($record) ? self::observation($record, $seriesKey) : null)
            ?? throw new RatesSourceException(RateSource::Webstat, 'Aucune observation numérique publiée pour cette série.', $seriesKey);
    }

    /**
     * @param array<string, int|string> $query
     *
     * @return array<mixed>
     */
    private function query(array $query, string $series): array
    {
        try {
            $response = $this->webstatClient->request('GET', self::RECORDS_PATH, ['query' => $query]);
            $status = $response->getStatusCode();
            $payload = $response->toArray(false);
        } catch (ExceptionInterface $e) {
            throw new RatesSourceException(RateSource::Webstat, 'Webstat injoignable : '.$e->getMessage(), $series, $e);
        }

        if ('NotFoundResource' === ($payload['error_code'] ?? null)) {
            throw new WebstatAuthenticationException('Jeu "observations" introuvable : clé d\'API Webstat probablement absente ou invalide (en-tête Authorization: Apikey …).', $series);
        }

        if ($status >= 400) {
            $message = \is_string($payload['message'] ?? null) ? $payload['message'] : 'réponse HTTP '.$status;

            throw new RatesSourceException(RateSource::Webstat, 'Erreur Webstat : '.$message, $series);
        }

        return $payload;
    }

    /**
     * @param array<mixed> $record
     */
    private static function observation(array $record, string $series): ?RateObservation
    {
        $value = $record['obs_value'] ?? null;
        $period = $record['time_period'] ?? null;

        return is_numeric($value) && \is_string($period) && '' !== $period
            ? new RateObservation((float) $value, $period, $series)
            : null;
    }
}
