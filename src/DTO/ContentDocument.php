<?php

declare(strict_types=1);

namespace App\DTO;

use App\Enum\ArticleLevel;
use App\Enum\Pillar;
use App\Enum\Simulator;

/**
 * Document éditorial (article, hub de pilier ou fiche du glossaire) : métadonnées du
 * Frontmatter YAML + HTML rendu depuis le Markdown.
 */
final readonly class ContentDocument
{
    /**
     * @param list<string>                                   $takeaways        « L'essentiel en 30 secondes »
     * @param array{myth: string, reality: string}|null      $misconception    « Idée reçue vs réalité chiffrée »
     * @param array<string, mixed>                           $simulatorDefaults valeurs initiales du démonstrateur
     * @param list<string>                                   $checklist        actions concrètes
     * @param list<string>                                   $relatedArticles  chemins "<pilier>/<slug>"
     * @param list<array{question: string, answer: string}> $faq
     * @param array{
     *     title: string,
     *     passing_score: int,
     *     questions: list<array{
     *         type: 'single'|'multiple',
     *         question: string,
     *         options: list<string>,
     *         correct: list<int>,
     *         explanation: string
     *     }>
     * }|null $quiz
     * @param array<string, mixed>                           $meta             Frontmatter brut
     */
    public function __construct(
        public string $slug,
        public string $title,
        public string $metaDescription,
        public string $html,
        public ?Pillar $pillar = null,
        public ?ArticleLevel $level = null,
        public int $readingTime = 0,
        public array $takeaways = [],
        public ?array $misconception = null,
        public ?Simulator $simulator = null,
        public array $simulatorDefaults = [],
        public array $checklist = [],
        public array $relatedArticles = [],
        public array $faq = [],
        public ?array $quiz = null,
        public int $order = 0,
        public bool $featured = false,
        public ?\DateTimeImmutable $updatedAt = null,
        public array $meta = [],
    ) {
    }

    /**
     * Chemin "<pilier>/<slug>" d'un article.
     */
    public function path(): string
    {
        return null !== $this->pillar ? $this->pillar->value.'/'.$this->slug : $this->slug;
    }

    public function metaString(string $key, string $default = ''): string
    {
        $value = $this->meta[$key] ?? null;

        return \is_scalar($value) ? (string) $value : $default;
    }
}
