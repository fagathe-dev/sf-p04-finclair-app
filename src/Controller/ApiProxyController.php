<?php

declare(strict_types=1);

namespace App\Controller;

use App\Service\Content\MarkdownContentLoader;
use App\Service\Webstat\Exception\RatesUnavailableException;
use App\Service\Webstat\RatesProvider;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

/**
 * Endpoints AJAX internes : seul point d'accès du front aux données (spec §4.4).
 * Le navigateur n'appelle jamais d'API externe et ne lit aucun fichier JSON public.
 */
#[Route('/api', name: 'api_', format: 'json')]
final class ApiProxyController extends AbstractController
{
    private const CACHE_MAX_AGE = 600;

    public function __construct(
        private readonly RatesProvider $ratesProvider,
    ) {
    }

    #[Route('/rates', name: 'rates', methods: ['GET'])]
    public function rates(): JsonResponse
    {
        try {
            $rates = $this->ratesProvider->getRates();
        } catch (RatesUnavailableException) {
            return $this->json(
                ['error' => 'rates_unavailable', 'message' => 'Les taux officiels sont momentanément indisponibles.'],
                Response::HTTP_SERVICE_UNAVAILABLE,
                ['Retry-After' => '900', 'Cache-Control' => 'no-store'],
            );
        }

        $response = $this->json($rates);
        $response->setPublic();
        $response->setMaxAge(self::CACHE_MAX_AGE);
        $response->setLastModified(new \DateTimeImmutable((string) $rates['updated_at']));

        return $response;
    }

    /**
     * Définition courte d'un terme pour la fenêtre <dialog> du glossaire contextuel (RF-03.1).
     */
    #[Route('/glossaire/{slug}', name: 'glossary_term', requirements: ['slug' => '[a-z0-9-]+'], methods: ['GET'])]
    public function glossaryTerm(string $slug, MarkdownContentLoader $contentLoader): JsonResponse
    {
        $term = $contentLoader->getGlossaryTerm($slug);
        if (null === $term) {
            return $this->json(['error' => 'term_not_found'], Response::HTTP_NOT_FOUND);
        }

        $response = $this->json([
            'slug' => $term->slug,
            'term' => $term->title,
            'definition' => $term->metaString('definition', $term->metaDescription),
            'example' => $term->metaString('example'),
            'url' => $this->generateUrl('glossary_term', ['slug' => $term->slug]),
        ]);
        $response->setPublic();
        $response->setMaxAge(3600);

        return $response;
    }
}
