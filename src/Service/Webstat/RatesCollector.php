<?php

declare(strict_types=1);

namespace App\Service\Webstat;

use App\DTO\RateObservation;
use App\Enum\RateKey;
use App\Enum\RateSource;
use App\Service\Insee\InseeClient;
use App\Service\Webstat\Exception\RatesCollectionException;
use App\Service\Webstat\Exception\RatesSourceException;
use Psr\Clock\ClockInterface;

/**
 * Interroge Webstat et l'INSEE pour chaque taux du catalogue (RateKey)
 * et construit le document normalisé enregistré par RatesFileWriter.
 *
 * Format du document (version 1) :
 * {
 *   "version": 1,
 *   "updated_at": "2026-11-21T02:00:00+00:00",
 *   "sources": { "webstat": { "label": "...", "url": "..." }, "insee": { ... } },
 *   "rates": { "livret_a": { "value": 1.5, "unit": "percent", "period": "2026-10",
 *                            "source": "webstat", "series": "MIR1...", "label": "..." }, ... }
 * }
 */
final readonly class RatesCollector
{
    public const FORMAT_VERSION = 1;

    /** Fenêtre de l'appel groupé Webstat : couvre les séries mensuelles, trimestrielles et semestrielles */
    private const BATCH_WINDOW = '-7 months';

    public function __construct(
        private WebstatClient $webstatClient,
        private InseeClient $inseeClient,
        private ClockInterface $clock,
    ) {
    }

    /**
     * @return array<string, mixed>
     *
     * @throws RatesCollectionException si au moins une série manque (aucun document partiel)
     */
    public function collect(): array
    {
        $rates = [];
        $failures = [];
        /** @var array<string, true> $failedSources */
        $failedSources = [];

        // Un seul appel Webstat pour toutes les séries ; repli série par série pour les absentes
        $prefetched = [];
        try {
            $prefetched = $this->webstatClient->fetchLatestMany(
                array_values(array_filter(array_map(static fn (RateKey $key): ?string => $key->webstatSeriesKey(), RateKey::cases()))),
                $this->clock->now()->modify(self::BATCH_WINDOW)->modify('first day of this month')->setTime(0, 0),
            );
        } catch (RatesSourceException $e) {
            $failedSources[$e->source->value] = true;
            $failures[] = $e;
        }

        foreach (RateKey::cases() as $key) {
            // Une série manquante invalide tout le document : après le premier échec d'une
            // source (clé invalide, panne réseau…), ses séries suivantes ne sont pas interrogées,
            // ce qui évite d'enchaîner timeouts et retries sur chacune d'elles.
            if (isset($failedSources[$key->source()->value])) {
                continue;
            }

            try {
                $rates[$key->value] = $this->normalize($key, $prefetched[(string) $key->webstatSeriesKey()] ?? $this->fetch($key));
            } catch (RatesSourceException $e) {
                $failedSources[$e->source->value] = true;
                $failures[] = $e;
            }
        }

        if ([] !== $failures) {
            throw new RatesCollectionException($failures);
        }

        return [
            'version' => self::FORMAT_VERSION,
            'updated_at' => $this->clock->now()->format(\DateTimeInterface::ATOM),
            'sources' => array_combine(
                array_map(static fn (RateSource $source): string => $source->value, RateSource::cases()),
                array_map(static fn (RateSource $source): array => ['label' => $source->label(), 'url' => $source->url()], RateSource::cases()),
            ),
            'rates' => $rates,
        ];
    }

    private function fetch(RateKey $key): RateObservation
    {
        return match ($key) {
            RateKey::Inflation => $this->inseeClient->fetchLatest(InseeClient::INDICATOR_YEAR_ON_YEAR),
            RateKey::ConsumerPriceIndex => $this->inseeClient->fetchLatest(InseeClient::INDICATOR_INDEX),
            default => $this->webstatClient->fetchLatest((string) $key->webstatSeriesKey()),
        };
    }

    /**
     * @return array{value: float, unit: string, period: string, source: string, series: string, label: string}
     */
    private function normalize(RateKey $key, RateObservation $observation): array
    {
        return [
            'value' => $observation->value,
            'unit' => $key->unit(),
            'period' => $observation->period,
            'source' => $key->source()->value,
            'series' => $observation->series,
            'label' => $key->label(),
        ];
    }
}
