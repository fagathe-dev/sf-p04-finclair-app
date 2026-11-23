<?php

declare(strict_types=1);

namespace App\Controller;

use App\Enum\Simulator;
use App\Service\Content\MarkdownContentLoader;
use App\Simulator\SimulatorViewFactory;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

/**
 * Boîte à outils /outils/ : démonstrateurs en version complète.
 */
#[Route('/outils')]
final class ToolController extends AbstractController
{
    #[Route('/', name: 'tool_index', methods: ['GET'])]
    public function index(): Response
    {
        return $this->render('tool/index.html.twig', [
            'featured' => Simulator::FEATURED,
            'others' => array_values(array_filter(Simulator::cases(), static fn (Simulator $s): bool => !\in_array($s, Simulator::FEATURED, true))),
            'breadcrumb' => [['label' => 'Boîte à outils', 'url' => null]],
        ]);
    }

    #[Route('/{slug}/', name: 'tool_show', requirements: ['slug' => '[a-z0-9-]+'], methods: ['GET'])]
    public function show(string $slug, Request $request, SimulatorViewFactory $viewFactory, MarkdownContentLoader $contentLoader): Response
    {
        $simulator = Simulator::fromToolSlug($slug) ?? throw $this->createNotFoundException();

        return $this->render('tool/show.html.twig', [
            'simulator' => $simulator,
            'view' => $viewFactory->create($simulator, 'full', $request->query->all()),
            'article' => $contentLoader->getArticleByPath($simulator->articlePath()),
            'breadcrumb' => [
                ['label' => 'Boîte à outils', 'url' => $this->generateUrl('tool_index')],
                ['label' => $simulator->shortTitle(), 'url' => null],
            ],
        ]);
    }
}
