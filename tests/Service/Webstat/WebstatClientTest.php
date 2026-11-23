<?php

declare(strict_types=1);

namespace App\Tests\Service\Webstat;

use App\Service\Webstat\Exception\RatesSourceException;
use App\Service\Webstat\Exception\WebstatAuthenticationException;
use App\Service\Webstat\WebstatClient;
use PHPUnit\Framework\TestCase;
use Symfony\Component\HttpClient\MockHttpClient;

final class WebstatClientTest extends TestCase
{
    use RatesFixtures;

    private const SERIES = 'MIR1.M.FR.B.L23FRLA.D.R.A.2230U6.EUR.O';

    public function testFetchLatestReturnsTheLastObservation(): void
    {
        $response = self::webstatRecord('1.70', '2026-10');
        $client = new WebstatClient(new MockHttpClient($response, 'https://webstat.test/api/explore/v2.1/'));

        $observation = $client->fetchLatest(self::SERIES);

        self::assertSame(1.7, $observation->value);
        self::assertSame('2026-10', $observation->period);
        self::assertSame(self::SERIES, $observation->series);

        // Une seule observation, la plus récente, de la série demandée
        $url = urldecode($response->getRequestUrl());
        self::assertStringContainsString('catalog/datasets/observations/records', $url);
        self::assertStringContainsString('series_key="'.self::SERIES.'"', $url);
        self::assertStringContainsString('order_by=time_period_start DESC', $url);
        self::assertStringContainsString('limit=1', $url);
        self::assertStringNotContainsString('apikey', strtolower($url));
    }

    public function testFetchLatestManyQueriesAllSeriesInOneCall(): void
    {
        $other = 'MIR1.M.FR.B.L23FRLD.D.R.A.2230U6.EUR.O';
        $response = new \Symfony\Component\HttpClient\Response\JsonMockResponse(['total_count' => 4, 'results' => [
            ['series_key' => self::SERIES, 'time_period' => '2026-10', 'obs_value' => 1.7],
            ['series_key' => $other, 'time_period' => '2026-10', 'obs_value' => 'NaN'],
            ['series_key' => self::SERIES, 'time_period' => '2026-09', 'obs_value' => 1.5],
            ['series_key' => 'INCONNUE', 'time_period' => '2026-10', 'obs_value' => 9],
        ]]);
        $client = new WebstatClient(new MockHttpClient($response, 'https://webstat.test/api/explore/v2.1/'));

        $observations = $client->fetchLatestMany([self::SERIES, $other], new \DateTimeImmutable('2026-04-01'));

        // Observation la plus récente seulement ; valeur non numérique et série non demandée ignorées
        self::assertSame([self::SERIES], array_keys($observations));
        self::assertSame(1.7, $observations[self::SERIES]->value);
        self::assertSame('2026-10', $observations[self::SERIES]->period);

        $url = urldecode($response->getRequestUrl());
        self::assertStringContainsString('series_key in ("'.self::SERIES.'", "'.$other.'")', $url);
        self::assertStringContainsString("time_period_start >= date'2026-04-01'", $url);
        self::assertStringContainsString('limit=100', $url);
    }

    public function testFetchLatestManyReportsAuthenticationErrors(): void
    {
        $client = new WebstatClient(new MockHttpClient(self::webstatNotFound(), 'https://webstat.test/'));

        $this->expectException(WebstatAuthenticationException::class);

        $client->fetchLatestMany([self::SERIES], new \DateTimeImmutable('2026-04-01'));
    }

    public function testNotFoundResourceIsReportedAsAnAuthenticationError(): void
    {
        $client = new WebstatClient(new MockHttpClient(self::webstatNotFound(), 'https://webstat.test/'));

        $this->expectException(WebstatAuthenticationException::class);

        $client->fetchLatest(self::SERIES);
    }

    public function testSeriesWithoutObservationIsRejected(): void
    {
        $client = new WebstatClient(new MockHttpClient(new \Symfony\Component\HttpClient\Response\JsonMockResponse(['total_count' => 0, 'results' => []]), 'https://webstat.test/'));

        $this->expectException(RatesSourceException::class);
        $this->expectExceptionMessage('Aucune observation numérique');

        $client->fetchLatest(self::SERIES);
    }

    public function testNonNumericValueIsRejected(): void
    {
        $client = new WebstatClient(new MockHttpClient(self::webstatRecord('NaN'), 'https://webstat.test/'));

        $this->expectException(RatesSourceException::class);

        $client->fetchLatest(self::SERIES);
    }

    public function testNetworkErrorIsWrapped(): void
    {
        $client = new WebstatClient(new MockHttpClient(self::networkError(), 'https://webstat.test/'));

        try {
            $client->fetchLatest(self::SERIES);
            self::fail('Une RatesSourceException était attendue.');
        } catch (RatesSourceException $e) {
            self::assertNotInstanceOf(WebstatAuthenticationException::class, $e);
            self::assertSame(self::SERIES, $e->series);
            self::assertStringContainsString('injoignable', $e->getMessage());
        }
    }
}
