<?php

declare(strict_types=1);

namespace App\Simulator;

use App\Enum\RateKey;

/**
 * Paramètre d'un simulateur, rendu par Twig (formulaire accessible, sans JS)
 * et lu par le front via son attribut name.
 *
 * Rendu : TYPE_NUMBER → champ numérique + curseur synchronisé (sauf $slider = false),
 * TYPE_CHOICE → pilules segmentées (aria-pressed), TYPE_CHECKBOX → interrupteur.
 */
final readonly class SimulatorField
{
    public const TYPE_NUMBER = 'number';
    public const TYPE_CHOICE = 'choice';
    public const TYPE_CHECKBOX = 'checkbox';

    /**
     * @param self::TYPE_*          $type
     * @param array<int|string, string> $options valeur => libellé (TYPE_CHOICE) ; PHP convertit les clés numériques ('36') en entiers
     * @param bool                  $advanced    masqué en mode Compact (spec §3.2)
     * @param RateKey|null          $defaultRate taux officiel servant de valeur par défaut
     * @param float|null            $sliderMax   borne haute du curseur si elle diffère de $max (saisie libre au-delà)
     */
    public function __construct(
        public string $name,
        public string $label,
        public string $type,
        public float|int|string|bool $default,
        public ?float $min = null,
        public ?float $max = null,
        public ?float $step = null,
        public string $unit = '',
        public bool $advanced = false,
        public array $options = [],
        public ?string $glossary = null,
        public ?RateKey $defaultRate = null,
        public ?string $help = null,
        public bool $slider = true,
        public ?float $sliderMax = null,
    ) {
    }

    public function hasSlider(): bool
    {
        return self::TYPE_NUMBER === $this->type && $this->slider && null !== $this->min && null !== $this->max;
    }

    public function sliderUpperBound(): ?float
    {
        return $this->sliderMax ?? $this->max;
    }

    /**
     * Valeur effective : query string (si valide) > préréglage > taux officiel > défaut.
     *
     * @param array<string, mixed> $query
     * @param array<string, mixed> $preset
     * @param array<string, float> $rates  clé de taux => valeur
     */
    public function resolveValue(array $query, array $preset = [], array $rates = []): float|int|string|bool
    {
        foreach ([$query[$this->name] ?? null, $preset[$this->name] ?? null] as $candidate) {
            if (null !== $candidate && null !== $value = $this->sanitize($candidate)) {
                return $value;
            }
        }

        if (null !== $this->defaultRate && isset($rates[$this->defaultRate->value])) {
            return $this->sanitize($rates[$this->defaultRate->value]) ?? $this->default;
        }

        return $this->default;
    }

    private function sanitize(mixed $value): float|int|string|bool|null
    {
        return match ($this->type) {
            self::TYPE_CHECKBOX => \in_array($value, [true, 1, '1', 'true', 'on'], true),
            self::TYPE_CHOICE => \is_string($value) && \array_key_exists($value, $this->options) ? $value : null,
            default => is_numeric($value) ? $this->clamp((float) $value) : null,
        };
    }

    private function clamp(float $value): float|int
    {
        $value = max($this->min ?? $value, min($this->max ?? $value, $value));

        return floor($value) === $value && abs($value) < \PHP_INT_MAX ? (int) $value : round($value, 4);
    }
}
