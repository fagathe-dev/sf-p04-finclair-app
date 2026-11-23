<?php

declare(strict_types=1);

namespace App\Service\Webstat;

use App\Logger\BusinessLoggerInterface;
use App\Service\Webstat\Exception\InvalidRatesDataException;
use App\Service\Webstat\Exception\RatesCollectionException;
use App\Service\Webstat\Exception\RatesUnavailableException;
use Fagathe\CorePhp\Enum\LoggerLevelEnum;
use Psr\Cache\CacheItemPoolInterface;
use Psr\Clock\ClockInterface;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\Lock\LockFactory;

/**
 * Point d'accès unique aux taux officiels (RF-01.2, RF-01.3).
 *
 * getRates() :
 *  1. fichier statique présent et à jour → renvoyé tel quel, sans appel externe ;
 *  2. fichier absent ou périmé → appel Webstat / INSEE, écriture atomique (RG-01), renvoi ;
 *  3. sources indisponibles → dernier fichier connu renvoyé, erreur journalisée.
 *
 * Le rafraîchissement est protégé par un verrou : sous requêtes simultanées,
 * un seul processus appelle les API, les autres relisent le fichier qu'il a écrit.
 * Après un échec, les rafraîchissements à la demande sont suspendus pendant
 * app.rates.retry_delay secondes (pas d'appels externes à chaque page vue).
 */
final readonly class RatesProvider
{
    private const LOG_CHANNEL = 'rates/provider';
    private const LOCK_NAME = 'app.rates.refresh';
    private const LOCK_TTL = 120.0;
    private const FAILURE_CACHE_KEY = 'app.rates.last_refresh_failure';

    public function __construct(
        private RatesCollector $collector,
        private RatesFileWriter $writer,
        private LockFactory $lockFactory,
        private ClockInterface $clock,
        private BusinessLoggerInterface $logger,
        private CacheItemPoolInterface $cache,
        #[Autowire(param: 'app.rates.max_age')]
        private int $maxAge,
        #[Autowire(param: 'app.rates.retry_delay')]
        private int $retryDelay,
    ) {
    }

    /**
     * @return array<string, mixed>
     *
     * @throws RatesUnavailableException aucun fichier et sources en échec
     */
    public function getRates(): array
    {
        $current = $this->writer->read();
        if (null !== $current && ($this->isFresh($current) || $this->isRetrySuspended())) {
            return $current;
        }

        $lock = $this->lockFactory->createLock(self::LOCK_NAME, self::LOCK_TTL);
        $lock->acquire(true);

        try {
            // Un autre processus a pu rafraîchir le fichier (ou échouer) pendant l'attente du verrou
            $current = $this->writer->read();
            if (null !== $current && $this->isFresh($current)) {
                return $current;
            }

            if (!$this->isRetrySuspended()) {
                try {
                    return $this->collectAndWrite('on_demand');
                } catch (RatesCollectionException|InvalidRatesDataException) {
                    // Déjà journalisé : on sert le dernier fichier connu (RF-01.3, cas 3)
                }
            }

            return $current ?? throw new RatesUnavailableException('Aucune donnée de taux disponible : fichier absent et sources Open Data indisponibles.');
        } finally {
            $lock->release();
        }
    }

    /**
     * Rafraîchissement forcé (cron nocturne).
     *
     * @return array<string, mixed>
     *
     * @throws RatesCollectionException|InvalidRatesDataException le fichier existant est conservé
     */
    public function refresh(): array
    {
        $lock = $this->lockFactory->createLock(self::LOCK_NAME, self::LOCK_TTL);
        $lock->acquire(true);

        try {
            return $this->collectAndWrite('cron');
        } finally {
            $lock->release();
        }
    }

    /**
     * @param array<string, mixed> $data
     */
    public function isFresh(array $data): bool
    {
        $updatedAt = \DateTimeImmutable::createFromFormat(\DateTimeInterface::ATOM, (string) ($data['updated_at'] ?? ''));

        return false !== $updatedAt && $this->clock->now()->getTimestamp() - $updatedAt->getTimestamp() < $this->maxAge;
    }

    /**
     * @return array<string, mixed>
     */
    private function collectAndWrite(string $trigger): array
    {
        $context = ['action' => 'rates.refresh.'.$trigger];

        try {
            $data = $this->collector->collect();
            $this->writer->write($data);
        } catch (RatesCollectionException|InvalidRatesDataException $e) {
            $this->suspendRetries();
            $this->logFailure($e, $context);

            throw $e;
        }

        $this->cache->deleteItem(self::FAILURE_CACHE_KEY);
        $this->logger->log(self::LOG_CHANNEL, LoggerLevelEnum::Info, [
            'message' => 'Taux synchronisés.',
            'data' => ['updated_at' => $data['updated_at'], 'rates' => \count($data['rates'])],
        ], $context);

        return $data;
    }

    private function isRetrySuspended(): bool
    {
        return $this->cache->getItem(self::FAILURE_CACHE_KEY)->isHit();
    }

    private function suspendRetries(): void
    {
        $item = $this->cache->getItem(self::FAILURE_CACHE_KEY);
        $item->set($this->clock->now()->format(\DateTimeInterface::ATOM));
        $item->expiresAfter($this->retryDelay);
        $this->cache->save($item);
    }

    /**
     * @param array<string, string> $context
     */
    private function logFailure(RatesCollectionException|InvalidRatesDataException $e, array $context): void
    {
        if ($e instanceof RatesCollectionException) {
            $this->logger->log(self::LOG_CHANNEL, $e->hasAuthenticationFailure() ? LoggerLevelEnum::Critical : LoggerLevelEnum::Error, [
                'message' => $e->hasAuthenticationFailure()
                    ? 'Synchronisation des taux impossible : erreur d\'authentification Webstat probable (clé d\'API absente ou invalide). Fichier existant conservé.'
                    : 'Synchronisation des taux incomplète : fichier existant conservé.',
                'data' => ['failures' => array_map(static fn ($failure): array => [
                    'source' => $failure->source->value,
                    'series' => $failure->series,
                    'error' => $failure->getMessage(),
                ], $e->failures)],
            ], $context);

            return;
        }

        $this->logger->log(self::LOG_CHANNEL, LoggerLevelEnum::Error, [
            'message' => 'Données de taux invalides : fichier existant conservé.',
            'data' => ['errors' => $e->errors],
        ], $context);
    }
}
