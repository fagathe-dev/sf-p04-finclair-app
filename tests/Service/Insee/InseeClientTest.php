<?php

declare(strict_types=1);

namespace App\Tests\Service\Insee;

use App\Service\Insee\InseeClient;
use App\Service\Webstat\Exception\RatesSourceException;
use App\Tests\Service\Webstat\RatesFixtures;
use PHPUnit\Framework\TestCase;
use Symfony\Component\HttpClient\MockHttpClient;

final class InseeClientTest extends TestCase
{
    use RatesFixtures;

    public function testFetchLatestKeepsTheMostRecentPeriod(): void
    {
        $response = self::inseeObservations(['2026-07' => 2.1, '2026-09' => 3.0, '2026-08' => 2.4]);
        $client = new InseeClient(new MockHttpClient($response, 'https://insee.test/melodi/'));

        $observation = $client->fetchLatest(InseeClient::INDICATOR_YEAR_ON_YEAR);

        self::assertSame(3.0, $observation->value);
        self::assertSame('2026-09', $observation->period);
        self::assertSame('DS_IPC_PRINC/YOY', $observation->series);

        $url = $response->getRequestUrl();
        self::assertStringContainsString('data/DS_IPC_PRINC', $url);
        self::assertStringContainsString('IND_TYPE=YOY', $url);
        self::assertStringContainsString('COICOP_2018=00', $url);
        self::assertStringContainsString('GEO=FRANCE-F', $url);
    }

    public function testEmptyDatasetIsRejected(): void
    {
        $client = new InseeClient(new MockHttpClient(self::inseeObservations([]), 'https://insee.test/melodi/'));

        $this->expectException(RatesSourceException::class);

        $client->fetchLatest(InseeClient::INDICATOR_INDEX);
    }

    public function testNetworkErrorIsWrapped(): void
    {
        $client = new InseeClient(new MockHttpClient(self::networkError(), 'https://insee.test/melodi/'));

        $this->expectException(RatesSourceException::class);
        $this->expectExceptionMessage('injoignable');

        $client->fetchLatest(InseeClient::INDICATOR_INDEX);
    }
}
