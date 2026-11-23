<?php

declare(strict_types=1);

namespace App\Controller;

use App\Enum\Pillar;
use App\Enum\Simulator;
use App\Service\Content\MarkdownContentLoader;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Routing\Generator\UrlGeneratorInterface;

/**
 * Plan du site XML pour les moteurs de recherche (référencé dans public/robots.txt).
 */
final class SitemapController extends AbstractController
{
    #[Route('/sitemap.xml', name: 'sitemap', format: 'xml', methods: ['GET'])]
    public function index(MarkdownContentLoader $contentLoader): Response
    {
        $url = fn (string $route, array $params = []): string => $this->generateUrl($route, $params, UrlGeneratorInterface::ABSOLUTE_URL);

        $urls = [
            ['loc' => $url('home'), 'priority' => '1.0'],
            ['loc' => $url('tool_index'), 'priority' => '0.8'],
            ['loc' => $url('observatory'), 'priority' => '0.7'],
            ['loc' => $url('glossary_index'), 'priority' => '0.6'],
            ['loc' => $url('legal_methodology'), 'priority' => '0.4'],
            ['loc' => $url('contact'), 'priority' => '0.3'],
            ['loc' => $url('legal_notice'), 'priority' => '0.2'],
            ['loc' => $url('legal_privacy'), 'priority' => '0.2'],
        ];

        foreach (Pillar::cases() as $pillar) {
            $urls[] = ['loc' => $url('pillar_hub', ['pillar' => $pillar->value]), 'priority' => '0.9', 'lastmod' => $contentLoader->getHub($pillar)?->updatedAt];
            foreach ($contentLoader->getArticles($pillar) as $article) {
                $urls[] = ['loc' => $url('article_show', ['pillar' => $pillar->value, 'slug' => $article->slug]), 'priority' => '0.8', 'lastmod' => $article->updatedAt];
            }
        }

        foreach (Simulator::ordered() as $simulator) {
            $urls[] = ['loc' => $url('tool_show', ['slug' => $simulator->toolSlug()]), 'priority' => '0.7'];
        }

        foreach ($contentLoader->getGlossaryTerms() as $term) {
            $urls[] = ['loc' => $url('glossary_term', ['slug' => $term->slug]), 'priority' => '0.5', 'lastmod' => $term->updatedAt];
        }

        $response = $this->render('sitemap.xml.twig', ['urls' => $urls]);
        $response->headers->set('Content-Type', 'application/xml; charset=UTF-8');

        return $response;
    }
}
