<?php

declare(strict_types=1);

namespace App\Controller;

use App\DTO\ContentDocument;
use App\Enum\ArticleLevel;
use App\Enum\Pillar;
use App\Enum\RateKey;
use App\Enum\Simulator;
use App\Service\Content\MarkdownContentLoader;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

final class HomeController extends AbstractController
{
    /** Repères de taux affichés sur l'accueil */
    private const RATE_LANDMARKS = [
        RateKey::LivretA,
        RateKey::Lep,
        RateKey::Pel,
        RateKey::HousingLoanAverage,
        RateKey::UsuryMortgage20YearsAndMore,
        RateKey::Inflation,
    ];

    /** Notions clés du glossaire mises en avant */
    private const KEY_TERMS = ['taux-brut-net', 'pfu', 'tmi', 'quinzaine', 'taeg', 'taux-usure', 'taux-endettement', 'interets-composes', 'euros-constants'];

    /** Nombre maximum d'articles par parcours de niveau */
    private const PATH_LENGTH = 4;

    #[Route('/', name: 'home', methods: ['GET'])]
    public function index(MarkdownContentLoader $contentLoader): Response
    {
        $articles = $contentLoader->getAllArticles();

        $levels = [];
        foreach (ArticleLevel::cases() as $level) {
            $levels[] = [
                'level' => $level,
                'articles' => \array_slice(array_values(array_filter($articles, static fn (ContentDocument $a): bool => $a->level === $level)), 0, self::PATH_LENGTH),
            ];
        }

        $pillars = [];
        foreach (Pillar::cases() as $pillar) {
            $pillars[] = [
                'pillar' => $pillar,
                'hub' => $contentLoader->getHub($pillar),
                'count' => \count($contentLoader->getArticles($pillar)),
            ];
        }

        return $this->render('home/index.html.twig', [
            'pillars' => $pillars,
            'levels' => $levels,
            'featured' => array_values(array_filter($articles, static fn (ContentDocument $a): bool => $a->featured)),
            'tools' => Simulator::FEATURED,
            'rate_landmarks' => self::RATE_LANDMARKS,
            'key_terms' => array_values(array_filter(array_map(
                static fn (string $slug) => $contentLoader->getGlossaryTerm($slug),
                self::KEY_TERMS,
            ))),
        ]);
    }
}
