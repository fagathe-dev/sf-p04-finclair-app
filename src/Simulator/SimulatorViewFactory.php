<?php

declare(strict_types=1);

namespace App\Simulator;

use App\Enum\Simulator;
use App\Service\Webstat\Exception\RatesUnavailableException;
use App\Service\Webstat\RatesProvider;
use Symfony\Component\Routing\Generator\UrlGeneratorInterface;

/**
 * Prépare un simulateur pour le rendu Twig : valeurs initiales (query string de partage,
 * préréglage du guide, taux officiels du jour) et liens Compact ↔ Plein Écran.
 */
final class SimulatorViewFactory
{
    /** @var array<string, float>|null */
    private ?array $rates = null;

    public function __construct(
        private readonly SimulatorCatalog $catalog,
        private readonly RatesProvider $ratesProvider,
        private readonly UrlGeneratorInterface $urlGenerator,
    ) {
    }

    /**
     * @param 'compact'|'full'     $mode
     * @param array<string, mixed> $query  paramètres de la requête (scénario partagé)
     * @param array<string, mixed> $preset valeurs par défaut du Frontmatter (demo_widget.defaults)
     */
    public function create(Simulator $simulator, string $mode, array $query = [], array $preset = []): SimulatorView
    {
        $values = $this->catalog->values($simulator, $query, $preset, $this->rates());
        $fields = array_map(
            static fn (SimulatorField $field): array => ['field' => $field, 'value' => $values[$field->name]],
            $this->catalog->fields($simulator),
        );

        // Le mode Compact transmet les valeurs saisies à l'outil complet (query string)
        $fullPageUrl = $this->urlGenerator->generate('tool_show', ['slug' => $simulator->toolSlug(), ...array_map(
            static fn (float|int|string|bool $value): string|int|float => \is_bool($value) ? (int) $value : $value,
            $values,
        )]);

        [$pillar, $article] = explode('/', $simulator->articlePath(), 2);

        return new SimulatorView(
            simulator: $simulator,
            mode: $mode,
            fields: $fields,
            domId: 'simulator-'.$simulator->value.'-'.$mode,
            ratesUrl: $this->urlGenerator->generate('api_rates'),
            fullPageUrl: $fullPageUrl,
            articleUrl: $this->urlGenerator->generate('article_show', ['pillar' => $pillar, 'slug' => $article]),
        );
    }

    /**
     * @return array<string, float> clé de taux => valeur (vide si les taux sont indisponibles)
     */
    private function rates(): array
    {
        if (null === $this->rates) {
            try {
                $rates = $this->ratesProvider->getRates()['rates'] ?? [];
            } catch (RatesUnavailableException) {
                $rates = [];
            }

            $this->rates = [];
            foreach ($rates as $key => $rate) {
                if (\is_array($rate) && is_numeric($rate['value'] ?? null)) {
                    $this->rates[(string) $key] = (float) $rate['value'];
                }
            }
        }

        return $this->rates;
    }
}
