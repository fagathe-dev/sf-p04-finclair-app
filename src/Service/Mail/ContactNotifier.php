<?php

declare(strict_types=1);

namespace App\Service\Mail;

use App\DTO\ContactRequestDTO;
use App\Mail\ContactNotificationHandler;
use Fagathe\CorePhp\Mailer\Exception\MailerExceptionInterface;

/**
 * Envoi synchrone de la notification de contact via core-php (pas de Messenger).
 */
final readonly class ContactNotifier
{
    public function __construct(
        private ContactNotificationHandler $handler,
    ) {
    }

    /**
     * Ne conserve que les champs du motif choisi (les autres ont pu être saisis puis masqués).
     *
     * @throws MailerExceptionInterface|\Throwable échec de l'envoi (déjà journalisé par core-php)
     */
    public function notify(ContactRequestDTO $request): void
    {
        $clean = clone $request;
        $kept = $request->subject?->specificFields() ?? [];
        foreach (['company', 'website', 'partnershipType', 'pageUrl', 'organization'] as $field) {
            if (!\in_array($field, $kept, true)) {
                $clean->{$field} = null;
            }
        }

        $this->handler->send($clean);
    }
}
