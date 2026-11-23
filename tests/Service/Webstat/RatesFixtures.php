<?php

declare(strict_types=1);

namespace App\Tests\Service\Webstat;

use App\Enum\RateKey;
use Symfony\Component\HttpClient\Response\JsonMockResponse;
use Symfony\Component\HttpClient\Response\MockResponse;

/**
 * Réponses Webstat / INSEE et documents de taux pour les tests.
 */
trait RatesFixtures
{
    private static function webstatRecord(float|string $value, string $period = '2026-10'): JsonMockResponse
    {
        return new JsonMockResponse(['total_count' => 1, 'results' => [
            ['series_key' => 'X', 'time_period' => $period, 'obs_value' => $value],
        ]]);
    }

    private static function webstatNotFound(): JsonMockResponse
    {
        return new JsonMockResponse(
            ['error_code' => 'NotFoundResource', 'message' => 'The requested dataset observations does not exist.'],
            ['http_code' => 404],
        );
    }

    /**
     * @param array<string, float> $valuesByPeriod période => valeur, volontairement non triées
     */
    private static function inseeObservations(array $valuesByPeriod): JsonMockResponse
    {
        $observations = [];
        foreach ($valuesByPeriod as $period => $value) {
            $observations[] = [
                'dimensions' => ['TIME_PERIOD' => (string) $period],
                'measures' => ['OBS_VALUE_INDICE_DE_PRIX' => ['value' => $value]],
            ];
        }

        return new JsonMockResponse(['observations' => $observations]);
    }

    private static function networkError(): MockResponse
    {
        return new MockResponse(info: ['error' => 'Connexion refusée']);
    }

    /**
     * Routeur pour MockHttpClient : toutes les séries répondent avec succès.
     *
     * @return \Closure(string, string, array<string, mixed>): MockResponse
     */
    private static function onlineSources(float $webstatValue = 1.5, float $inflation = 1.2, float $index = 101.3): \Closure
    {
        return static fn (string $method, string $url): MockResponse => match (true) {
            str_contains($url, 'DS_IPC_PRINC') => self::inseeObservations(['2026-08' => str_contains($url, 'IND_TYPE=YOY') ? $inflation - 0.5 : $index - 1, '2026-09' => str_contains($url, 'IND_TYPE=YOY') ? $inflation : $index]),
            str_contains(urldecode($url), 'series_key in (') => self::webstatBatch($webstatValue),
            default => self::webstatRecord($webstatValue),
        };
    }

    /**
     * Réponse à l'appel groupé : deux observations par série Webstat, la plus récente en premier.
     *
     * @param list<string> $missing séries absentes de la réponse (repli série par série)
     */
    private static function webstatBatch(float $value = 1.5, array $missing = []): JsonMockResponse
    {
        $results = [];
        foreach (['2026-10' => $value, '2026-09' => $value - 0.25] as $period => $periodValue) {
            foreach (RateKey::cases() as $key) {
                $series = $key->webstatSeriesKey();
                if (null !== $series && !\in_array($series, $missing, true)) {
                    $results[] = ['series_key' => $series, 'time_period' => $period, 'obs_value' => $periodValue];
                }
            }
        }

        return new JsonMockResponse(['total_count' => \count($results), 'results' => $results]);
    }

    /**
     * @return array<string, mixed>
     */
    private static function validDocument(string $updatedAt = '2026-11-21T02:00:00+00:00', float $value = 1.5): array
    {
        $rates = [];
        foreach (RateKey::cases() as $key) {
            $rates[$key->value] = [
                'value' => $value,
                'unit' => $key->unit(),
                'period' => '2026-10',
                'source' => $key->source()->value,
                'series' => (string) ($key->webstatSeriesKey() ?? 'DS_IPC_PRINC'),
                'label' => $key->label(),
            ];
        }

        return [
            'version' => 1,
            'updated_at' => $updatedAt,
            'sources' => ['webstat' => ['label' => 'Banque de France — Webstat', 'url' => 'https://webstat.banque-france.fr']],
            'rates' => $rates,
        ];
    }
}
