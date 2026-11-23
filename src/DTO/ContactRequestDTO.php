<?php

declare(strict_types=1);

namespace App\DTO;

use App\Enum\ContactSubjectEnum;
use App\Enum\PartnershipTypeEnum;
use Symfony\Component\Validator\Constraints as Assert;

/**
 * Demande de contact (RF-05, RG-12).
 *
 * Classe mutable : c'est la donnée du formulaire Symfony. Les contraintes propres à un
 * motif sont dans le groupe de validation du même nom (ContactSubjectEnum::value),
 * activé par ContactType selon le motif choisi.
 */
final class ContactRequestDTO
{
    public const MESSAGE_MIN_LENGTH = 20;
    public const MESSAGE_MAX_LENGTH = 3000;

    #[Assert\NotNull(message: 'Choisissez le motif de votre demande.')]
    public ?ContactSubjectEnum $subject = null;

    #[Assert\NotBlank(message: 'Indiquez vos nom et prénom.')]
    #[Assert\Length(max: 120)]
    public ?string $fullName = null;

    #[Assert\NotBlank(message: 'Indiquez votre adresse e-mail.')]
    #[Assert\Email(message: 'Cette adresse e-mail n\'est pas valide.', mode: Assert\Email::VALIDATION_MODE_STRICT)]
    #[Assert\Length(max: 180)]
    public ?string $email = null;

    #[Assert\NotBlank(message: 'Indiquez votre société ou marque.', groups: ['partenariat'])]
    #[Assert\Length(max: 120, groups: ['partenariat'])]
    public ?string $company = null;

    #[Assert\NotBlank(message: 'Indiquez l\'URL de votre site.', groups: ['partenariat'])]
    #[Assert\Url(message: 'L\'URL doit commencer par https://.', protocols: ['https'], requireTld: true, groups: ['partenariat'])]
    #[Assert\Length(max: 255, groups: ['partenariat'])]
    public ?string $website = null;

    #[Assert\NotNull(message: 'Choisissez le type de partenariat.', groups: ['partenariat'])]
    public ?PartnershipTypeEnum $partnershipType = null;

    #[Assert\NotBlank(message: 'Indiquez l\'URL du simulateur ou du guide concerné.', groups: ['bug'])]
    #[Assert\Url(message: 'Cette URL n\'est pas valide.', requireTld: false, groups: ['bug'])]
    #[Assert\Length(max: 255, groups: ['bug'])]
    public ?string $pageUrl = null;

    #[Assert\Length(max: 120, groups: ['legal'])]
    public ?string $organization = null;

    #[Assert\NotBlank(message: 'Écrivez votre message.')]
    #[Assert\Length(
        min: self::MESSAGE_MIN_LENGTH,
        max: self::MESSAGE_MAX_LENGTH,
        minMessage: 'Votre message doit contenir au moins {{ limit }} caractères.',
        maxMessage: 'Votre message ne doit pas dépasser {{ limit }} caractères.',
    )]
    public ?string $message = null;

    #[Assert\IsTrue(message: 'Vous devez accepter le traitement de vos données pour envoyer votre demande.')]
    public bool $consent = false;
}
