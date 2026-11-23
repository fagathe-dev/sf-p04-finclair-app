<?php

declare(strict_types=1);

namespace App\Service\Admin;

use App\DTO\ContactRequestDTO;
use App\Enum\ContactSubjectEnum;
use App\Enum\PartnershipTypeEnum;
use App\Mail\ContactNotificationHandler;
use Symfony\Bridge\Twig\Mime\BodyRenderer;
use Twig\Environment;

/**
 * Templates d'e-mails prévisualisables dans l'admin, rendus avec des données d'exemple
 * (aucun envoi : AbstractMailerHandler::createEmail()).
 */
final readonly class EmailPreviewCatalog
{
    public function __construct(
        private ContactNotificationHandler $contactNotification,
        private Environment $twig,
    ) {
    }

    /**
     * @return array<string, string> identifiant => libellé
     */
    public function all(): array
    {
        $previews = [];
        foreach (ContactSubjectEnum::cases() as $subject) {
            $previews['contact-'.$subject->value] = 'Notification de contact — '.$subject->label();
        }

        return $previews;
    }

    /**
     * @return array{subject: string, from: string, to: string, reply_to: string, html: string, text: string, template: string}|null
     */
    public function render(string $id): ?array
    {
        if (!str_starts_with($id, 'contact-') || null === $subject = ContactSubjectEnum::tryFrom(substr($id, 8))) {
            return null;
        }

        $email = $this->contactNotification->createEmail($this->sampleContact($subject));
        (new BodyRenderer($this->twig))->render($email);

        return [
            'subject' => (string) $email->getSubject(),
            'from' => implode(', ', array_map(static fn ($a): string => $a->toString(), $email->getFrom())),
            'to' => implode(', ', array_map(static fn ($a): string => $a->toString(), $email->getTo())),
            'reply_to' => implode(', ', array_map(static fn ($a): string => $a->toString(), $email->getReplyTo())),
            'html' => (string) $email->getHtmlBody(),
            'text' => (string) $email->getTextBody(),
            'template' => (string) $email->getHtmlTemplate(),
        ];
    }

    private function sampleContact(ContactSubjectEnum $subject): ContactRequestDTO
    {
        $dto = new ContactRequestDTO();
        $dto->subject = $subject;
        $dto->fullName = 'Camille Martin';
        $dto->email = 'camille.martin@example.com';
        $dto->consent = true;
        $dto->message = "Bonjour,\n\nCeci est un message d'exemple pour prévisualiser la mise en page de l'e-mail de notification.\n\nCordialement,\nCamille";

        match ($subject) {
            ContactSubjectEnum::Partnership => [$dto->company, $dto->website, $dto->partnershipType] = ['Exemple Finance', 'https://www.example.com', PartnershipTypeEnum::DataApi],
            ContactSubjectEnum::Bug => $dto->pageUrl = 'https://www.example.com/simulateurs/taeg-taux-usure/',
            ContactSubjectEnum::Legal => $dto->organization = 'Rédaction Exemple',
            ContactSubjectEnum::Question => null,
        };

        return $dto;
    }
}
