<?php

declare(strict_types=1);

namespace App\Tests\Http;

use Symfony\Component\HttpClient\Response\MockResponse;
use Symfony\Contracts\HttpClient\ResponseInterface;

/**
 * Transport HTTP de l'environnement de test : aucune requête ne sort de la machine.
 * Toute requête échoue comme si le réseau était coupé
 * (framework.http_client.mock_response_factory, config/packages/framework.yaml).
 */
final class OfflineResponseFactory
{
    /**
     * @param array<string, mixed> $options
     */
    public function __invoke(string $method, string $url, array $options = []): ResponseInterface
    {
        return new MockResponse(info: ['error' => \sprintf('Réseau désactivé en test (%s %s)', $method, $url)]);
    }
}
