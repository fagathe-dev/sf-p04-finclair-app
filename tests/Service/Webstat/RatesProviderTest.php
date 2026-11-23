<?php

declare(strict_types=1);

namespace App\Tests\Service\Webstat;

use App\Enum\RateKey;
use App\Enum\RateSource;
use App\Logger\BusinessLoggerInterface;
use App\Service\Insee\InseeClient;
use App\Service\Webstat\Exception\RatesCollectionException;
use App\Service\Webstat\Exception\RatesUnavailableException;
use App\Service\Webstat\RatesCollector;
use App\Service\Webstat\RatesFileWriter;
use App\Service\Webstat\RatesProvider;
use App\Service\Webstat\WebstatClient;
use Fagathe\CorePhp\Enum\LoggerLevelEnum;
use PHPUnit\Framework\TestCase;
use Symfony\Component\Cache\Adapter\ArrayAdapter;
use Symfony\Component\Clock\MockClock;
use Symfony\Component\Filesystem\Filesystem;
use Symfony\Component\HttpClient\MockHttpClient;
use Symfony\Component\Lock\LockFactory;
use Symfony\Component\Lock\Store\InMemoryStore;

/**
 * RF-01.3 — Rafraîchissement à la demande avec fallback, verrou et résilience.
 */
final class RatesProviderTest extends TestCase
{
    use RatesFixtures;

    private const NOW = '2026-11-21T10:00:00+00:00';
    private const MAX_AGE = 93600;

    private string $dir;
    private RatesFileWriter $writer;
    private MockClock $clock;
    private ArrayAdapter $cache;
    /** @var list<array{level: LoggerLevelEnum, content: array<string, mixed>}> */
    private array $logs = [];
    private MockHttpClient $webstatHttp;
    private MockHttpClient $inseeHttp;

    protected function setUp(): void
    {
        $this->dir = sys_get_temp_dir().'/finclair-provider-'.bin2hex(random_bytes(4));
        $this->writer = new RatesFileWriter($this->dir.'/webstat.json');
        $this->clock = new MockClock(self::NOW);
        $this->cache = new ArrayAdapter();
        $this->logs = [];
    }

    protected function tearDown(): void
    {
        (new Filesystem())->remove($this->dir);
    }

    public function testFreshFileIsServedWithoutExternalCall(): void
    {
        $this->writer->write(self::validDocument('2026-11-21T02:00:00+00:00'));
        $provider = $this->provider(self::onlineSources());

        $rates = $provider->getRates();

        self::assertSame('2026-11-21T02:00:00+00:00', $rates['updated_at']);
        self::assertSame(0, $this->webstatHttp->getRequestsCount() + $this->inseeHttp->getRequestsCount());
    }

    public function testMissingFileIsFetchedAndWritten(): void
    {
        $provider = $this->provider(self::onlineSources(webstatValue: 1.7, inflation: 3.0, index: 101.3));

        $rates = $provider->getRates();

        self::assertSame(self::NOW, $rates['updated_at']);
        self::assertCount(\count(RateKey::cases()), $rates['rates']);
        self::assertSame(1.7, $rates['rates']['livret_a']['value']);
        self::assertSame('MIR1.M.FR.B.L23FRLA.D.R.A.2230U6.EUR.O', $rates['rates']['livret_a']['series']);
        self::assertSame(3.0, $rates['rates']['inflation']['value']);
        self::assertSame('2026-09', $rates['rates']['inflation']['period']);
        self::assertSame(101.3, $rates['rates']['consumer_price_index']['value']);
        self::assertSame('index', $rates['rates']['consumer_price_index']['unit']);
        self::assertSame(RateSource::Webstat->label(), $rates['sources']['webstat']['label']);

        // Un seul appel groupé pour toutes les séries Webstat, deux appels INSEE
        self::assertSame(1, $this->webstatHttp->getRequestsCount());
        self::assertSame(2, $this->inseeHttp->getRequestsCount());
        self::assertSame($rates, $this->writer->read());
        self::assertSame(LoggerLevelEnum::Info, $this->logs[0]['level'] ?? null);
    }

    public function testSeriesMissingFromTheBatchAreFetchedOneByOne(): void
    {
        $missing = [(string) RateKey::Pel->webstatSeriesKey(), (string) RateKey::LegalInterestRate->webstatSeriesKey()];
        $provider = $this->provider(static fn (string $method, string $url) => match (true) {
            str_contains($url, 'DS_IPC_PRINC') => self::inseeObservations(['2026-09' => 1.0]),
            str_contains(urldecode($url), 'series_key in (') => self::webstatBatch(1.7, $missing),
            default => self::webstatRecord(2.0, '2026-06'),
        });

        $rates = $provider->refresh();

        self::assertSame(1.7, $rates['rates']['livret_a']['value']);
        self::assertSame(2.0, $rates['rates']['pel']['value']);
        self::assertSame('2026-06', $rates['rates']['legal_interest_rate']['period']);
        self::assertSame(1 + \count($missing), $this->webstatHttp->getRequestsCount());
    }

    public function testStaleFileIsRefreshed(): void
    {
        $this->writer->write(self::validDocument('2026-11-19T02:00:00+00:00', 1.0));
        $provider = $this->provider(self::onlineSources(webstatValue: 2.0));

        $rates = $provider->getRates();

        self::assertSame(self::NOW, $rates['updated_at']);
        self::assertSame(2.0, $rates['rates']['livret_a']['value']);
        self::assertFileExists($this->dir.'/webstat.backup.json');
    }

    public function testUnavailableSourcesServeTheLastKnownFileAndLogTheError(): void
    {
        $stale = self::validDocument('2026-11-19T02:00:00+00:00', 1.0);
        $this->writer->write($stale);
        $before = (string) file_get_contents($this->dir.'/webstat.json');
        $provider = $this->provider(static fn () => self::networkError());

        self::assertSame($stale, $provider->getRates());
        self::assertSame($before, file_get_contents($this->dir.'/webstat.json'));
        self::assertSame(LoggerLevelEnum::Error, $this->logs[0]['level'] ?? null);
        self::assertStringContainsString('fichier existant conservé', (string) ($this->logs[0]['content']['message'] ?? ''));
    }

    public function testRetriesAreSuspendedAfterAFailure(): void
    {
        $this->writer->write(self::validDocument('2026-11-19T02:00:00+00:00'));
        $provider = $this->provider(static fn () => self::networkError());

        $provider->getRates();
        $requestsAfterFailure = $this->webstatHttp->getRequestsCount() + $this->inseeHttp->getRequestsCount();
        $provider->getRates();
        $provider->getRates();

        self::assertGreaterThan(0, $requestsAfterFailure);
        self::assertSame($requestsAfterFailure, $this->webstatHttp->getRequestsCount() + $this->inseeHttp->getRequestsCount());
    }

    public function testPartialFailureNeverWritesAnIncompleteFile(): void
    {
        // Seule l'INSEE est indisponible : rien n'est écrit, même si Webstat répond
        $provider = $this->provider(static fn (string $method, string $url) => str_contains($url, 'DS_IPC_PRINC') ? self::networkError() : self::webstatRecord(1.5));

        $this->expectException(RatesUnavailableException::class);

        try {
            $provider->getRates();
        } finally {
            self::assertFileDoesNotExist($this->dir.'/webstat.json');
        }
    }

    public function testAuthenticationFailureStopsWebstatCallsAndIsCritical(): void
    {
        $provider = $this->provider(static fn (string $method, string $url) => str_contains($url, 'DS_IPC_PRINC') ? self::inseeObservations(['2026-09' => 1.0]) : self::webstatNotFound());

        try {
            $provider->refresh();
            self::fail('Une RatesCollectionException était attendue.');
        } catch (RatesCollectionException $e) {
            self::assertTrue($e->hasAuthenticationFailure());
            self::assertCount(1, $e->failures);
        }

        self::assertSame(1, $this->webstatHttp->getRequestsCount());
        self::assertSame(LoggerLevelEnum::Critical, $this->logs[0]['level'] ?? null);
        self::assertStringContainsString('authentification', (string) ($this->logs[0]['content']['message'] ?? ''));
    }

    public function testAFailingSourceIsQueriedOnlyOnce(): void
    {
        $provider = $this->provider(static fn (string $method, string $url) => str_contains($url, 'DS_IPC_PRINC') ? self::inseeObservations(['2026-09' => 1.0]) : self::networkError());

        try {
            $provider->refresh();
            self::fail('Une RatesCollectionException était attendue.');
        } catch (RatesCollectionException $e) {
            self::assertFalse($e->hasAuthenticationFailure());
            self::assertSame(RateSource::Webstat, $e->failures[0]->source);
        }

        // Panne réseau : pas de timeouts en cascade sur les 14 autres séries Webstat
        self::assertSame(1, $this->webstatHttp->getRequestsCount());
        self::assertSame(LoggerLevelEnum::Error, $this->logs[0]['level'] ?? null);
    }

    public function testRefreshIgnoresFreshness(): void
    {
        $this->writer->write(self::validDocument('2026-11-21T09:59:00+00:00', 1.0));
        $provider = $this->provider(self::onlineSources(webstatValue: 2.0));

        self::assertSame(2.0, $provider->refresh()['rates']['livret_a']['value']);
    }

    public function testIsFreshUsesUpdatedAtAndMaxAge(): void
    {
        $provider = $this->provider(self::onlineSources());

        self::assertTrue($provider->isFresh(['updated_at' => '2026-11-20T10:00:01+00:00']));
        self::assertFalse($provider->isFresh(['updated_at' => '2026-11-20T08:00:00+00:00']));
        self::assertFalse($provider->isFresh(['updated_at' => 'invalide']));
    }

    private function provider(\Closure $responses): RatesProvider
    {
        $this->webstatHttp = new MockHttpClient($responses, 'https://webstat.test/api/explore/v2.1/');
        $this->inseeHttp = new MockHttpClient($responses, 'https://insee.test/melodi/');

        $logger = new class(function (LoggerLevelEnum $level, array $content): void {
            $this->logs[] = ['level' => $level, 'content' => $content];
        }) implements BusinessLoggerInterface {
            /** @param \Closure(LoggerLevelEnum, array<string, mixed>): void $record */
            public function __construct(private readonly \Closure $record)
            {
            }

            public function log(string $channel, LoggerLevelEnum $level, array $content, array $context = []): void
            {
                ($this->record)($level, $content);
            }
        };

        return new RatesProvider(
            new RatesCollector(new WebstatClient($this->webstatHttp), new InseeClient($this->inseeHttp), $this->clock),
            $this->writer,
            new LockFactory(new InMemoryStore()),
            $this->clock,
            $logger,
            $this->cache,
            self::MAX_AGE,
            900,
        );
    }
}
