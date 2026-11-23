<?php

declare(strict_types=1);

namespace App\Enum;

/**
 * Motifs du formulaire de contact (RF-05.1). La valeur sert aussi de groupe de validation
 * et de paramètre ?subject= (ex. /contact/?subject=bug&ref=...).
 */
enum ContactSubjectEnum: string
{
    case Question = 'question';
    case Bug = 'bug';
    case Partnership = 'partenariat';
    case Legal = 'legal';

    public function label(): string
    {
        return match ($this) {
            self::Question => 'Question pédagogique',
            self::Bug => 'Signaler une erreur (contenu, calcul ou bug)',
            self::Partnership => 'Demande de partenariat',
            self::Legal => 'Demande légale / RGPD / Presse',
        };
    }

    /**
     * Préfixe normalisé de l'objet de l'e-mail (RG-14).
     */
    public function emailPrefix(): string
    {
        return match ($this) {
            self::Partnership => '[PARTENARIAT]',
            self::Bug => '[BUG]',
            self::Question => '[QUESTION]',
            self::Legal => '[LÉGAL]',
        };
    }

    /**
     * Champs spécifiques affichés pour ce motif (en plus de nom, e-mail, message, consentement).
     *
     * @return list<string>
     */
    public function specificFields(): array
    {
        return match ($this) {
            self::Partnership => ['company', 'website', 'partnershipType'],
            self::Bug => ['pageUrl'],
            self::Question => [],
            self::Legal => ['organization'],
        };
    }
}
