<?php

declare(strict_types=1);

namespace App\Tests\Controller;

use App\Enum\RateKey;
use App\Service\Webstat\RatesFileWriter;
use App\Tests\Service\Webstat\RatesFixtures;
use Psr\Cache\CacheItemPoolInterface;
use Symfony\Bundle\FrameworkBundle\KernelBrowser;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;
use Symfony\Component\Filesystem\Filesystem;

/**
 * GET /api/rates : seul accès du front aux taux (réseau coupé en test).
 */
final class ApiProxyControllerTest extends WebTestCase
{
    use RatesFixtures;

    private KernelBrowser $client;
    private RatesFileWriter $writer;

    protected function setUp(): void
    {
        $this->client = static::createClient();
        $container = static::getContainer();

        $this->writer = $container->get(RatesFileWriter::class);
        (new Filesystem())->remove([$this->writer->getFilePath(), $this->writer->getBackupFilePath()]);
        $container->get(CacheItemPoolInterface::class)->clear();
    }

    public function testFreshRatesAreServedAsCacheableJson(): void
    {
        $updatedAt = (new \DateTimeImmutable('-1 hour'))->format(\DateTimeInterface::ATOM);
        $this->writer->write(self::validDocument($updatedAt, 1.7));

        $this->client->request('GET', '/api/rates');

        self::assertResponseIsSuccessful();
        self::assertResponseHeaderSame('Content-Type', 'application/json');
        self::assertResponseHasHeader('Last-Modified');
        self::assertStringContainsString('max-age=600', (string) $this->client->getResponse()->headers->get('Cache-Control'));
        self::assertStringContainsString('public', (string) $this->client->getResponse()->headers->get('Cache-Control'));

        $data = json_decode((string) $this->client->getResponse()->getContent(), true);
        self::assertSame($updatedAt, $data['updated_at']);
        self::assertSame(1.7, $data['rates'][RateKey::LivretA->value]['value']);
        self::assertArrayHasKey(RateKey::UsuryConsumerOver6000->value, $data['rates']);
    }

    public function testStaleRatesAreStillServedWhenSourcesAreDown(): void
    {
        $this->writer->write(self::validDocument('2026-01-01T02:00:00+00:00', 1.0));

        $this->client->request('GET', '/api/rates');

        self::assertResponseIsSuccessful();
        $data = json_decode((string) $this->client->getResponse()->getContent(), true);
        self::assertSame('2026-01-01T02:00:00+00:00', $data['updated_at']);
    }

    public function testMissingRatesReturnServiceUnavailable(): void
    {
        $this->client->request('GET', '/api/rates');

        self::assertResponseStatusCodeSame(503);
        self::assertResponseHeaderSame('Retry-After', '900');
        $data = json_decode((string) $this->client->getResponse()->getContent(), true);
        self::assertSame('rates_unavailable', $data['error']);
    }

    public function testOnlyGetIsAllowed(): void
    {
        $this->client->request('POST', '/api/rates');

        self::assertResponseStatusCodeSame(405);
    }
}
