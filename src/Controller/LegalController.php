<?php

declare(strict_types=1);

namespace App\Controller;

use App\Enum\RateKey;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

/**
 * Pages légales réglementaires (RF-04.3).
 */
final class LegalController extends AbstractController
{
    /**
     * @param array<string, string> $publisher identité de l'éditeur (config/packages/app.yaml)
     */
    public function __construct(
        #[Autowire(param: 'app.legal.publisher')]
        private readonly array $publisher,
        #[Autowire(param: 'app.legal.contact_retention_months')]
        private readonly int $contactRetentionMonths,
    ) {
    }

    #[Route('/mentions-legales/', name: 'legal_notice', methods: ['GET'])]
    public function notice(): Response
    {
        return $this->render('legal/notice.html.twig', [
            'publisher' => $this->publisher,
            'breadcrumb' => [['label' => 'Mentions légales', 'url' => null]],
        ]);
    }

    #[Route('/politique-confidentialite/', name: 'legal_privacy', methods: ['GET'])]
    public function privacy(#[Autowire(param: 'core_php.logger.retention_delay')] int $logsRetentionDays): Response
    {
        return $this->render('legal/privacy.html.twig', [
            'publisher' => $this->publisher,
            'contact_retention_months' => $this->contactRetentionMonths,
            'logs_retention_days' => $logsRetentionDays,
            'breadcrumb' => [['label' => 'Politique de confidentialité', 'url' => null]],
        ]);
    }

    #[Route('/methodologie-sources/', name: 'legal_methodology', methods: ['GET'])]
    public function methodology(): Response
    {
        return $this->render('legal/methodology.html.twig', [
            'rate_keys' => RateKey::cases(),
            'breadcrumb' => [['label' => 'Méthodologie et sources', 'url' => null]],
        ]);
    }
}
