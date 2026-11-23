<?php

declare(strict_types=1);

namespace App\Controller;

use App\Enum\RateKey;
use App\Service\Webstat\Exception\RatesUnavailableException;
use App\Service\Webstat\RatesProvider;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

/**
 * Observatoire des taux : tableau de bord généré depuis le fichier des taux.
 */
final class ObservatoryController extends AbstractController
{
    #[Route('/observatoire-taux/', name: 'observatory', methods: ['GET'])]
    public function index(RatesProvider $ratesProvider): Response
    {
        try {
            $data = $ratesProvider->getRates();
        } catch (RatesUnavailableException) {
            $data = null;
        }

        $groups = [];
        foreach (RateKey::cases() as $key) {
            $groups[$key->group()][] = ['key' => $key, 'rate' => $data['rates'][$key->value] ?? null];
        }

        return $this->render('observatory/index.html.twig', [
            'groups' => $groups,
            'available' => null !== $data,
            'breadcrumb' => [['label' => 'Observatoire des taux', 'url' => null]],
        ]);
    }
}
