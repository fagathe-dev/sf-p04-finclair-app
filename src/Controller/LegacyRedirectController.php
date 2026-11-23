<?php

declare(strict_types=1);

namespace App\Controller;

use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\RedirectResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;

/**
 * Redirections permanentes (301) des anciennes URL (3 silos, /simulateurs/) vers la
 * nouvelle arborescence (4 piliers, /outils/) : conservation du référencement et des liens partagés.
 */
final class LegacyRedirectController extends AbstractController
{
    /** Ancien chemin (sans barres obliques) => nouveau chemin */
    public const REDIRECTS = [
        // Hubs
        'credit-immobilier' => '/projets-credit/',
        'credit-consommation' => '/projets-credit/',
        'epargne-placements' => '/epargne-fiscalite/',
        'simulateurs' => '/outils/',
        // Guides → articles
        'credit-immobilier/capacite-emprunt' => '/projets-credit/capacite-emprunt/',
        'credit-immobilier/mensualite-amortissement' => '/projets-credit/mensualite-amortissement/',
        'credit-immobilier/taeg-taux-usure' => '/projets-credit/taeg-taux-usure/',
        'credit-immobilier/renegociation-rachat' => '/projets-credit/renegociation-rachat/',
        'credit-immobilier/pret-relais' => '/projets-credit/pret-relais/',
        'credit-immobilier/frais-notaire-apport' => '/projets-credit/frais-notaire-apport/',
        'credit-immobilier/assurance-emprunteur' => '/projets-credit/assurance-emprunteur/',
        'credit-consommation/pret-personnel-auto-travaux' => '/projets-credit/pret-personnel-auto-travaux/',
        'credit-consommation/rachat-regroupement-credits' => '/budget-economies/rachat-regroupement-credits/',
        'credit-consommation/credit-renouvelable-pieges' => '/budget-economies/credit-renouvelable-pieges/',
        'credit-consommation/payer-cash-ou-credit' => '/projets-credit/payer-cash-ou-credit/',
        'epargne-placements/livret-a-ldds' => '/epargne-fiscalite/livret-a-ldds/',
        'epargne-placements/lep-eligibilite-rendement' => '/epargne-fiscalite/lep-eligibilite-rendement/',
        'epargne-placements/pel-cel' => '/epargne-fiscalite/pel-cel/',
        'epargne-placements/ou-placer-sa-tresorerie' => '/epargne-fiscalite/ou-placer-sa-tresorerie/',
        'epargne-placements/interets-composes-pea-assurance-vie' => '/investir-long-terme/interets-composes/',
        'epargne-placements/objectif-apport-epargne' => '/projets-credit/objectif-apport-epargne/',
        // Simulateurs → outils
        'simulateurs/capacite-emprunt-immobilier' => '/outils/capacite-emprunt-immobilier/',
        'simulateurs/mensualite-credit-immobilier' => '/outils/mensualite-amortissement/',
        'simulateurs/taeg-taux-usure' => '/outils/taeg-taux-usure/',
        'simulateurs/rachat-credit-immobilier' => '/outils/rachat-credit-immobilier/',
        'simulateurs/frais-de-notaire' => '/outils/frais-de-notaire/',
        'simulateurs/credit-consommation' => '/outils/credit-consommation/',
        'simulateurs/livret-a-ldds' => '/outils/epargne-livrets-pel/',
        'simulateurs/interets-composes' => '/outils/interets-composes-inflation/',
        'simulateurs/cash-ou-credit' => '/outils/cash-ou-credit/',
    ];

    #[Route(
        '/{legacy}/',
        name: 'legacy_redirect',
        requirements: ['legacy' => '(credit-immobilier|credit-consommation|epargne-placements|simulateurs)(/[a-z0-9-]+)?'],
        methods: ['GET'],
        priority: 10,
    )]
    public function redirectLegacy(string $legacy, Request $request): RedirectResponse
    {
        $target = self::REDIRECTS[$legacy] ?? throw $this->createNotFoundException();
        $query = $request->getQueryString();

        // Les paramètres d'un scénario partagé sont conservés
        return $this->redirect($target.(null !== $query ? '?'.$query : ''), RedirectResponse::HTTP_MOVED_PERMANENTLY);
    }
}
