<?php

declare(strict_types=1);

namespace App\Mail;

use App\DTO\ContactRequestDTO;
use Fagathe\CorePhp\Mailer\AbstractMailerHandler;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\Mime\Address;

/**
 * E-mail HTML / texte envoyé à l'administrateur pour chaque demande de contact (RG-14) :
 * objet préfixé selon le motif, Reply-To sur l'adresse de l'expéditeur.
 * La version texte est générée par Symfony à partir du HTML.
 *
 * @extends AbstractMailerHandler<ContactRequestDTO>
 */
final class ContactNotificationHandler extends AbstractMailerHandler
{
    public function __construct(
        #[Autowire(param: 'app.contact.recipient')]
        private readonly string $recipient,
    ) {
    }

    protected function getTemplate(): string
    {
        return 'emails/contact_notification.html.twig';
    }

    protected function getSubject(object $dto): string
    {
        return \sprintf('%s %s — %s', $dto->subject?->emailPrefix() ?? '[CONTACT]', $dto->subject?->label() ?? 'Contact', $dto->fullName);
    }

    protected function getRecipients(object $dto): array
    {
        return [new Address($this->recipient)];
    }

    protected function getReplyTo(object $dto): Address
    {
        return new Address((string) $dto->email, (string) $dto->fullName);
    }

    protected function getContext(object $dto): array
    {
        return ['dto' => $dto, 'submitted_at' => new \DateTimeImmutable()];
    }
}
