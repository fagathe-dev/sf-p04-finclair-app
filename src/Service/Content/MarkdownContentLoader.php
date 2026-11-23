<?php

declare(strict_types=1);

namespace App\Service\Content;

use App\DTO\ContentDocument;
use App\Enum\ArticleLevel;
use App\Enum\Pillar;
use App\Enum\Simulator;
use League\CommonMark\Environment\Environment;
use League\CommonMark\Extension\CommonMark\CommonMarkCoreExtension;
use League\CommonMark\Extension\FrontMatter\FrontMatterExtension;
use League\CommonMark\Extension\FrontMatter\Output\RenderedContentWithFrontMatter;
use League\CommonMark\Extension\Table\TableExtension;
use League\CommonMark\MarkdownConverter;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\Finder\Finder;
use Symfony\Component\Routing\Generator\UrlGeneratorInterface;
use Symfony\Contracts\Cache\CacheInterface;
use Symfony\Contracts\Cache\ItemInterface;

/**
 * Lecture des contenus éditoriaux versionnés (content/) : Frontmatter YAML + Markdown.
 *
 *   content/articles/<pilier>/index.md    hub du pilier
 *   content/articles/<pilier>/<slug>.md   article pédagogique
 *   content/glossaire/<slug>.md           fiche du glossaire
 *
 * Conventions Markdown :
 *   [TAEG](glossaire:taeg)      terme du glossaire → bouton .fc-glossary-trigger (fenêtre <dialog>)
 *   {{ rate.livret_a }}         taux officiel du jour, interpolé au rendu (filtre Twig with_rates)
 *   tableaux GFM                classes du design system
 *
 * Le rendu Markdown est mis en cache par fichier (clé : chemin + date de modification) ;
 * l'interpolation des taux a lieu après le cache, à chaque affichage.
 */
final class MarkdownContentLoader
{
    private const HUB_FILE = 'index';

    private ?MarkdownConverter $converter = null;

    public function __construct(
        #[Autowire(param: 'app.content.articles_dir')]
        private readonly string $articlesDir,
        #[Autowire(param: 'app.content.glossary_dir')]
        private readonly string $glossaryDir,
        private readonly CacheInterface $cache,
        private readonly UrlGeneratorInterface $urlGenerator,
    ) {
    }

    public function getHub(Pillar $pillar): ?ContentDocument
    {
        return $this->load($this->articlesDir.'/'.$pillar->value.'/'.self::HUB_FILE.'.md', $pillar);
    }

    public function getArticle(Pillar $pillar, string $slug): ?ContentDocument
    {
        if (self::HUB_FILE === $slug || !preg_match('/^[a-z0-9-]+$/', $slug)) {
            return null;
        }

        return $this->load($this->articlesDir.'/'.$pillar->value.'/'.$slug.'.md', $pillar);
    }

    /**
     * Article à partir de son chemin "<pilier>/<slug>" (maillage, related_articles).
     */
    public function getArticleByPath(string $path): ?ContentDocument
    {
        [$pillar, $slug] = array_pad(explode('/', trim($path, '/'), 2), 2, '');
        $pillar = Pillar::tryFrom($pillar);

        return null !== $pillar ? $this->getArticle($pillar, $slug) : null;
    }

    /**
     * @return list<ContentDocument> articles du pilier, triés par "order" puis par titre
     */
    public function getArticles(Pillar $pillar): array
    {
        $articles = [];
        foreach ($this->files($this->articlesDir.'/'.$pillar->value) as $slug) {
            if (self::HUB_FILE !== $slug && null !== $article = $this->getArticle($pillar, $slug)) {
                $articles[] = $article;
            }
        }

        usort($articles, static fn (ContentDocument $a, ContentDocument $b): int => [$a->order, $a->title] <=> [$b->order, $b->title]);

        return $articles;
    }

    /**
     * @return list<ContentDocument> tous les articles, pilier par pilier
     */
    public function getAllArticles(): array
    {
        $articles = [];
        foreach (Pillar::cases() as $pillar) {
            array_push($articles, ...$this->getArticles($pillar));
        }

        return $articles;
    }

    /**
     * @return list<ContentDocument> termes triés alphabétiquement
     */
    public function getGlossaryTerms(): array
    {
        $terms = [];
        foreach ($this->files($this->glossaryDir) as $slug) {
            if (null !== $term = $this->getGlossaryTerm($slug)) {
                $terms[] = $term;
            }
        }

        $collator = class_exists(\Collator::class) ? new \Collator('fr_FR') : null;
        usort($terms, static fn (ContentDocument $a, ContentDocument $b): int => null !== $collator ? (int) $collator->compare($a->title, $b->title) : strcasecmp($a->title, $b->title));

        return $terms;
    }

    public function getGlossaryTerm(string $slug): ?ContentDocument
    {
        if (!preg_match('/^[a-z0-9-]+$/', $slug)) {
            return null;
        }

        return $this->load($this->glossaryDir.'/'.$slug.'.md');
    }

    /**
     * @return list<string> slugs des fichiers .md d'un dossier
     */
    private function files(string $dir): array
    {
        if (!is_dir($dir)) {
            return [];
        }

        $slugs = [];
        foreach ((new Finder())->files()->in($dir)->depth(0)->name('*.md') as $file) {
            $slugs[] = $file->getFilenameWithoutExtension();
        }
        sort($slugs);

        return $slugs;
    }

    private function load(string $file, ?Pillar $pillar = null): ?ContentDocument
    {
        if (!is_file($file)) {
            return null;
        }

        $key = 'content.v2.'.hash('xxh128', $file.'|'.filemtime($file));

        return $this->cache->get($key, function (ItemInterface $item) use ($file, $pillar): ContentDocument {
            $item->expiresAfter(86400 * 30);

            return $this->parse($file, $pillar);
        });
    }

    private function parse(string $file, ?Pillar $pillar): ContentDocument
    {
        $result = $this->converter()->convert((string) file_get_contents($file));
        $meta = $result instanceof RenderedContentWithFrontMatter && \is_array($result->getFrontMatter()) ? $result->getFrontMatter() : [];
        $slug = pathinfo($file, \PATHINFO_FILENAME);

        $title = $meta['title'] ?? null;
        if (!\is_string($title) || '' === $title) {
            throw new \UnexpectedValueException(\sprintf('Frontmatter "title" manquant dans %s.', $file));
        }

        $widget = \is_array($meta['demo_widget'] ?? null) ? $meta['demo_widget'] : [];
        $misconception = $meta['misconception'] ?? null;
        $updated = $meta['updated'] ?? null;

        return new ContentDocument(
            slug: \is_string($meta['slug'] ?? null) ? $meta['slug'] : $slug,
            title: $title,
            metaDescription: (string) ($meta['meta_description'] ?? $meta['definition'] ?? ''),
            html: $this->postProcess($result->getContent()),
            pillar: $pillar,
            level: ArticleLevel::tryFrom((string) ($meta['level'] ?? '')),
            readingTime: (int) ($meta['reading_time'] ?? 0),
            takeaways: self::strings($meta['takeaways'] ?? []),
            misconception: \is_array($misconception) && \is_string($misconception['myth'] ?? null) && \is_string($misconception['reality'] ?? null)
                ? ['myth' => $misconception['myth'], 'reality' => $misconception['reality']]
                : null,
            simulator: Simulator::tryFrom((string) ($widget['key'] ?? '')),
            simulatorDefaults: \is_array($widget['defaults'] ?? null) ? $widget['defaults'] : [],
            checklist: self::strings($meta['checklist'] ?? []),
            relatedArticles: self::strings($meta['related_articles'] ?? []),
            faq: array_values(array_filter(
                (array) ($meta['faq'] ?? []),
                static fn ($item): bool => \is_array($item) && \is_string($item['question'] ?? null) && \is_string($item['answer'] ?? null),
            )),
            quiz: self::parseQuiz($meta['quiz'] ?? null, $title),
            order: (int) ($meta['order'] ?? 0),
            featured: true === ($meta['featured'] ?? false),
            updatedAt: match (true) {
                \is_int($updated) => (new \DateTimeImmutable())->setTimestamp($updated),
                \is_string($updated) => new \DateTimeImmutable($updated),
                default => (new \DateTimeImmutable())->setTimestamp((int) filemtime($file)),
            },
            meta: $meta,
        );
    }

    /**
     * @return array{
     *     title: string,
     *     passing_score: int,
     *     questions: list<array{
     *         type: 'single'|'multiple',
     *         question: string,
     *         options: list<string>,
     *         correct: list<int>,
     *         explanation: string
     *     }>
     * }|null
     */
    private static function parseQuiz(mixed $raw, string $defaultTitle): ?array
    {
        if (!\is_array($raw)) {
            return null;
        }

        $questions = [];
        foreach ((array) ($raw['questions'] ?? []) as $item) {
            if (!\is_array($item) || !\is_string($item['question'] ?? null) || '' === trim($item['question'])) {
                continue;
            }

            $options = self::strings($item['options'] ?? []);
            if (\count($options) < 2) {
                continue;
            }

            $maxIndex = \count($options) - 1;
            $correct = [];
            foreach ((array) ($item['correct'] ?? []) as $idx) {
                if (\is_int($idx) || (\is_string($idx) && ctype_digit($idx))) {
                    $index = (int) $idx;
                    if ($index >= 0 && $index <= $maxIndex && !\in_array($index, $correct, true)) {
                        $correct[] = $index;
                    }
                }
            }
            sort($correct);

            if ([] === $correct) {
                continue;
            }

            $rawType = $item['type'] ?? null;
            $type = 'multiple' === $rawType || \count($correct) > 1 ? 'multiple' : 'single';

            $questions[] = [
                'type' => $type,
                'question' => trim($item['question']),
                'options' => $options,
                'correct' => $correct,
                'explanation' => \is_string($item['explanation'] ?? null) ? trim($item['explanation']) : '',
            ];
        }

        if ([] === $questions) {
            return null;
        }

        $quizTitle = \is_string($raw['title'] ?? null) && '' !== trim($raw['title'])
            ? trim($raw['title'])
            : 'Validez vos acquis : '.$defaultTitle;

        $passingScore = is_numeric($raw['passing_score'] ?? null)
            ? max(1, min(100, (int) $raw['passing_score']))
            : 75;

        return [
            'title' => $quizTitle,
            'passing_score' => $passingScore,
            'questions' => $questions,
        ];
    }

    /**
     * @return list<string>
     */
    private static function strings(mixed $values): array
    {
        return array_values(array_filter((array) $values, 'is_string'));
    }

    private function postProcess(string $html): string
    {
        // Termes du glossaire : bouton ouvrant la fenêtre <dialog> (GlossaryModal.ts) ;
        // data-glossary-url sert de repli vers la fiche complète
        $html = (string) preg_replace_callback(
            '#<a href="glossaire:([a-z0-9-]+)">(.*?)</a>#',
            fn (array $m): string => \sprintf(
                '<button type="button" class="fc-glossary-trigger" data-glossary="%s" data-glossary-url="%s">%s</button>',
                $m[1],
                htmlspecialchars($this->urlGenerator->generate('glossary_term', ['slug' => $m[1]], UrlGeneratorInterface::ABSOLUTE_URL), \ENT_QUOTES),
                $m[2],
            ),
            $html,
        );

        // Tableaux au format du design system
        return str_replace(['<table>', '</table>'], ['<div class="table-responsive"><table class="table table-hover align-middle">', '</table></div>'], $html);
    }

    private function converter(): MarkdownConverter
    {
        if (null === $this->converter) {
            $environment = new Environment([
                'html_input' => 'allow',
                'allow_unsafe_links' => false,
            ]);
            $environment->addExtension(new CommonMarkCoreExtension());
            $environment->addExtension(new TableExtension());
            $environment->addExtension(new FrontMatterExtension());

            $this->converter = new MarkdownConverter($environment);
        }

        return $this->converter;
    }
}
