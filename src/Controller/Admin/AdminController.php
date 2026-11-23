<?php

declare(strict_types=1);

namespace App\Controller\Admin;

use App\Service\Admin\EmailPreviewCatalog;
use App\Service\Admin\LogFileRepository;
use App\Service\Webstat\Exception\RatesUnavailableException;
use App\Service\Webstat\RatesProvider;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\IsGranted;

/**
 * Administration : prévisualisation des e-mails et lecture des journaux (logs/).
 */
#[Route('/admin', name: 'admin_')]
#[IsGranted('ROLE_ADMIN')]
final class AdminController extends AbstractController
{
    #[Route('', name: 'dashboard', methods: ['GET'])]
    public function dashboard(LogFileRepository $logs, EmailPreviewCatalog $emails, RatesProvider $ratesProvider): Response
    {
        try {
            $rates = $ratesProvider->getRates();
        } catch (RatesUnavailableException) {
            $rates = null;
        }

        return $this->render('admin/dashboard.html.twig', [
            'log_files' => \array_slice($logs->list(), 0, 8),
            'email_count' => \count($emails->all()),
            'rates_updated_at' => isset($rates['updated_at']) ? new \DateTimeImmutable((string) $rates['updated_at']) : null,
            'rates_fresh' => null !== $rates && $ratesProvider->isFresh($rates),
        ]);
    }

    #[Route('/emails', name: 'emails', methods: ['GET'])]
    public function emails(EmailPreviewCatalog $emails): Response
    {
        return $this->render('admin/emails/index.html.twig', ['previews' => $emails->all()]);
    }

    #[Route('/emails/{id}', name: 'email_show', requirements: ['id' => '[a-z0-9-]+'], methods: ['GET'])]
    public function emailShow(string $id, EmailPreviewCatalog $emails): Response
    {
        $email = $emails->render($id) ?? throw $this->createNotFoundException();

        return $this->render('admin/emails/show.html.twig', ['id' => $id, 'label' => $emails->all()[$id], 'email' => $email]);
    }

    #[Route('/logs', name: 'logs', methods: ['GET'])]
    public function logs(LogFileRepository $logs): Response
    {
        return $this->render('admin/logs/index.html.twig', ['files' => $logs->list()]);
    }

    #[Route('/logs/fichier', name: 'log_show', methods: ['GET'])]
    public function logShow(Request $request, LogFileRepository $logs): Response
    {
        $path = $request->query->getString('path');
        $entries = $logs->read($path) ?? throw $this->createNotFoundException();

        $level = $request->query->getString('level');
        if ('' !== $level) {
            $entries = array_values(array_filter($entries, static fn (array $entry): bool => ($entry['level'] ?? null) === $level));
        }

        return $this->render('admin/logs/show.html.twig', ['path' => $path, 'entries' => $entries, 'level' => $level]);
    }
}
