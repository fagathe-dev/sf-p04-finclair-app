<?php

declare(strict_types=1);

namespace App\Twig;

use App\Enum\RateKey;
use App\Service\Webstat\Exception\RatesUnavailableException;
use App\Service\Webstat\RatesProvider;
use Twig\Attribute\AsTwigFilter;
use Twig\Attribute\AsTwigFunction;

/**
 * Expose aux templates la date de mise à jour et les sources des taux (bandeau RF-04.1).
 *
 *   {{ rates_updated_at()|date('d/m/Y') }}
 *   {% for source in rates_sources() %}<a href="{{ source.url }}">{{ source.label }}</a>{% endfor %}
 *   {{ rate('livret_a') }} %
 *
 * Fonctions paresseuses (chargées au premier appel) ; si aucune donnée n'est disponible,
 * elles renvoient null / [] au lieu d'interrompre le rendu de la page.
 */
final class RatesExtension
{
    /** Prélèvement forfaitaire unique (PEL, CEL, livrets bancaires) */
    private const PFU_RATE = 0.3;

    /** @var array<string, mixed>|false|null null : non chargé, false : indisponible */
    private array|false|null $rates = null;

    public function __construct(
        private readonly RatesProvider $ratesProvider,
    ) {
    }

    #[AsTwigFunction('rates_updated_at')]
    public function updatedAt(): ?\DateTimeImmutable
    {
        $updatedAt = $this->load()['updated_at'] ?? null;

        return \is_string($updatedAt) ? new \DateTimeImmutable($updatedAt) : null;
    }

    /**
     * @return array<string, array{label: string, url: string}>
     */
    #[AsTwigFunction('rates_sources')]
    public function sources(): array
    {
        return $this->load()['sources'] ?? [];
    }

    /**
     * État de la synchronisation pour le badge de la barre de navigation.
     *
     * @return 'fresh'|'stale'|'unavailable'
     */
    #[AsTwigFunction('rates_status')]
    public function status(): string
    {
        $rates = $this->load();

        return match (true) {
            [] === $rates => 'unavailable',
            $this->ratesProvider->isFresh($rates) => 'fresh',
            default => 'stale',
        };
    }

    #[AsTwigFunction('rate')]
    public function rate(string|RateKey $key): ?float
    {
        $key = $key instanceof RateKey ? $key->value : $key;
        $value = $this->load()['rates'][$key]['value'] ?? null;

        return is_numeric($value) ? (float) $value : null;
    }

    /**
     * Interpole les taux officiels du jour dans un texte éditorial (corps Markdown, points clés…),
     * pour que les exemples ne deviennent jamais obsolètes :
     *
     *   {{ rate.livret_a }}       → « 1,70 % »   (taux brut publié)
     *   {{ rate.pel|net }}        → « 1,40 % »   (taux net après PFU de 30 %)
     *   {{ rates.updated_at }}    → « 22/11/2026 »
     *
     * Usage : {{ document.html|raw|with_rates }}, {{ takeaway|with_rates }} (échappé au préalable).
     * Clé inconnue ou taux indisponible : « taux indisponible ».
     */
    #[AsTwigFilter('with_rates', isSafe: ['html'], preEscape: 'html')]
    public function withRates(string $text): string
    {
        return $this->interpolate($text);
    }

    /**
     * Interpole récursivement les marqueurs de taux dans une structure de données (ex. quiz JSON)
     * sans pré-échappement HTML afin que `json_encode` produise des chaînes propres.
     */
    #[AsTwigFilter('quiz_with_rates')]
    public function quizWithRates(mixed $data): mixed
    {
        if (\is_string($data)) {
            return $this->interpolate($data);
        }

        if (\is_array($data)) {
            $result = [];
            foreach ($data as $key => $value) {
                $result[$key] = $this->quizWithRates($value);
            }

            return $result;
        }

        return $data;
    }

    private function interpolate(string $text): string
    {
        return (string) preg_replace_callback(
            '/\{\{\s*(?:rate\.([a-z0-9_]+)(\s*\|\s*net)?|rates\.updated_at)\s*\}\}/',
            function (array $m): string {
                if (!isset($m[1]) || '' === $m[1]) {
                    return $this->updatedAt()?->setTimezone(new \DateTimeZone('Europe/Paris'))->format('d/m/Y') ?? 'date indisponible';
                }

                $value = $this->rate($m[1]);
                if (null === $value) {
                    return 'taux indisponible';
                }

                if (isset($m[2])) {
                    $value *= 1 - self::PFU_RATE;
                }

                return number_format($value, 2, ',', ' ').' %';
            },
            $text,
        );
    }

    /**
     * @return array<string, mixed>
     */
    private function load(): array
    {
        if (null === $this->rates) {
            try {
                $this->rates = $this->ratesProvider->getRates();
            } catch (RatesUnavailableException) {
                $this->rates = false;
            }
        }

        return $this->rates ?: [];
    }
}
