<?php

declare(strict_types=1);

namespace App\Controller;

use App\DTO\ContactRequestDTO;
use App\Enum\ContactSubjectEnum;
use App\Form\ContactType;
use App\Service\Mail\ContactNotifier;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\DependencyInjection\Attribute\Target;
use Symfony\Component\Form\FormInterface;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\RateLimiter\RateLimiterFactoryInterface;
use Symfony\Component\Routing\Attribute\Route;

/**
 * GET/POST /contact/ (RF-05) : CSRF + honeypot + RateLimiter (RG-13), e-mail à l'administrateur (RG-14).
 */
final class ContactController extends AbstractController
{
    #[Route('/contact/', name: 'contact', methods: ['GET', 'POST'])]
    public function index(
        Request $request,
        ContactNotifier $notifier,
        #[Target('contact_form')] RateLimiterFactoryInterface $contactFormLimiter,
    ): Response {
        $contact = new ContactRequestDTO();

        // Pré-remplissage depuis les bandeaux d'information : ?subject=bug&ref=<url>
        if ($request->isMethod('GET')) {
            $contact->subject = ContactSubjectEnum::tryFrom($request->query->getString('subject'));
            $ref = $request->query->getString('ref');
            if ('' !== $ref && \strlen($ref) <= 255) {
                $contact->pageUrl = str_starts_with($ref, '/') ? $request->getSchemeAndHttpHost().$ref : $ref;
            }
        }

        $form = $this->createForm(ContactType::class, $contact);
        $form->handleRequest($request);

        if ($form->isSubmitted()) {
            // Honeypot rempli : rejet silencieux, le robot croit avoir réussi
            if ('' !== trim((string) $form->get(ContactType::HONEYPOT_FIELD)->getData())) {
                return $this->redirectToSuccess();
            }

            if ($form->isValid()) {
                $limit = $contactFormLimiter->create($request->getClientIp() ?? 'unknown')->consume();

                if (!$limit->isAccepted()) {
                    $this->addFlash('warning', 'Vous avez déjà envoyé plusieurs messages récemment. Merci de réessayer dans une heure.');

                    return $this->renderForm($form, Response::HTTP_TOO_MANY_REQUESTS);
                }

                try {
                    $notifier->notify($contact);
                } catch (\Throwable) {
                    // Détail journalisé par core-php (logs/mail/)
                    $this->addFlash('danger', 'Votre message n\'a pas pu être envoyé. Merci de réessayer plus tard.');

                    return $this->renderForm($form, Response::HTTP_SERVICE_UNAVAILABLE);
                }

                return $this->redirectToSuccess();
            }
        }

        return $this->renderForm($form, $form->isSubmitted() ? Response::HTTP_UNPROCESSABLE_ENTITY : Response::HTTP_OK);
    }

    /**
     * @param FormInterface<ContactRequestDTO> $form
     */
    private function renderForm(FormInterface $form, int $status): Response
    {
        // Champs spécifiques par motif, pour l'affichage conditionnel côté client (ContactFormUI.ts)
        $subjectFields = [];
        foreach (ContactSubjectEnum::cases() as $subject) {
            $subjectFields[$subject->value] = $subject->specificFields();
        }

        return $this->render('contact/index.html.twig', [
            'form' => $form,
            'subject_fields' => $subjectFields,
            'breadcrumb' => $this->breadcrumb(),
        ], new Response(status: $status));
    }

    private function redirectToSuccess(): Response
    {
        $this->addFlash('success', 'Merci, votre message a bien été envoyé. Nous vous répondrons par e-mail.');

        return $this->redirectToRoute('contact', ['sent' => 1]);
    }

    /**
     * @return list<array{label: string, url: string|null}>
     */
    private function breadcrumb(): array
    {
        return [['label' => 'Contact', 'url' => null]];
    }
}
