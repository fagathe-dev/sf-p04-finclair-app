<?php

declare(strict_types=1);

namespace App\Controller;

use App\DTO\ContentDocument;
use App\Enum\Pillar;
use App\Service\Content\MarkdownContentLoader;
use App\Simulator\SimulatorViewFactory;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Routing\Requirement\EnumRequirement;

/**
 * Les 4 piliers d'apprentissage : hub /<pilier>/ et articles /<pilier>/<slug>/.
 */
final class ArticleController extends AbstractController
{
    /** Nombre d'articles du même pilier suggérés en bas de page */
    private const SIBLING_SUGGESTIONS = 2;

    public function __construct(
        private readonly MarkdownContentLoader $contentLoader,
    ) {
    }

    #[Route('/{pillar}/', name: 'pillar_hub', requirements: ['pillar' => new EnumRequirement(Pillar::class)], methods: ['GET'], priority: -10)]
    public function hub(Pillar $pillar): Response
    {
        $hub = $this->contentLoader->getHub($pillar) ?? throw $this->createNotFoundException();

        return $this->render('article/hub.html.twig', [
            'pillar' => $pillar,
            'document' => $hub,
            'articles' => $this->contentLoader->getArticles($pillar),
            'breadcrumb' => [['label' => $pillar->label(), 'url' => null]],
        ]);
    }

    #[Route('/{pillar}/{slug}/', name: 'article_show', requirements: ['pillar' => new EnumRequirement(Pillar::class), 'slug' => '[a-z0-9-]+'], methods: ['GET'], priority: -10)]
    public function show(Pillar $pillar, string $slug, Request $request, SimulatorViewFactory $simulatorViewFactory): Response
    {
        $article = $this->contentLoader->getArticle($pillar, $slug) ?? throw $this->createNotFoundException();

        return $this->render('article/show.html.twig', [
            'pillar' => $pillar,
            'document' => $article,
            'simulator' => null !== $article->simulator
                ? $simulatorViewFactory->create($article->simulator, 'compact', $request->query->all(), $article->simulatorDefaults)
                : null,
            'related' => $this->related($article),
            'breadcrumb' => [
                ['label' => $pillar->label(), 'url' => $this->generateUrl('pillar_hub', ['pillar' => $pillar->value])],
                ['label' => $article->title, 'url' => null],
            ],
        ]);
    }

    /**
     * Articles liés déclarés dans le Frontmatter, complétés par des articles du même pilier.
     *
     * @return list<ContentDocument>
     */
    private function related(ContentDocument $article): array
    {
        $related = [];
        foreach ($article->relatedArticles as $path) {
            if (null !== ($document = $this->contentLoader->getArticleByPath($path)) && $document->path() !== $article->path()) {
                $related[$document->path()] = $document;
            }
        }

        if (null !== $article->pillar) {
            $samePillar = \count(array_filter($related, static fn (ContentDocument $d): bool => $d->pillar === $article->pillar));
            foreach ($this->contentLoader->getArticles($article->pillar) as $sibling) {
                if ($samePillar >= self::SIBLING_SUGGESTIONS) {
                    break;
                }
                if ($sibling->path() !== $article->path() && !isset($related[$sibling->path()])) {
                    $related[$sibling->path()] = $sibling;
                    ++$samePillar;
                }
            }
        }

        return array_values($related);
    }
}
