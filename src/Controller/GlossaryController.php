<?php

declare(strict_types=1);

namespace App\Controller;

use App\DTO\ContentDocument;
use App\Service\Content\MarkdownContentLoader;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\String\Slugger\AsciiSlugger;

/**
 * Glossaire : index alphabétique et fiches définitions courtes (RF-03.1).
 */
#[Route('/glossaire')]
final class GlossaryController extends AbstractController
{
    public function __construct(
        private readonly MarkdownContentLoader $contentLoader,
    ) {
    }

    #[Route('/', name: 'glossary_index', methods: ['GET'])]
    public function index(): Response
    {
        $letters = [];
        $slugger = new AsciiSlugger();
        foreach ($this->contentLoader->getGlossaryTerms() as $term) {
            $letter = strtoupper(substr($slugger->slug($term->title)->toString(), 0, 1));
            $letters[$letter][] = $term;
        }

        return $this->render('glossary/index.html.twig', [
            'letters' => $letters,
            'breadcrumb' => [['label' => 'Glossaire', 'url' => null]],
        ]);
    }

    #[Route('/{slug}/', name: 'glossary_term', requirements: ['slug' => '[a-z0-9-]+'], methods: ['GET'])]
    public function show(string $slug): Response
    {
        $term = $this->contentLoader->getGlossaryTerm($slug) ?? throw $this->createNotFoundException();

        $related = array_values(array_filter(array_map(
            fn (string $path): ?ContentDocument => $this->contentLoader->getArticleByPath($path),
            $term->relatedArticles,
        )));

        return $this->render('glossary/show.html.twig', [
            'term' => $term,
            'related' => $related,
            'breadcrumb' => [
                ['label' => 'Glossaire', 'url' => $this->generateUrl('glossary_index')],
                ['label' => $term->title, 'url' => null],
            ],
        ]);
    }
}
