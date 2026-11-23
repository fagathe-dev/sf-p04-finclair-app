<?php

declare(strict_types=1);

namespace App\Enum;

/**
 * Niveau de lecture d'un article (Frontmatter "level").
 */
enum ArticleLevel: string
{
    case Beginner = 'debutant';
    case Intermediate = 'intermediaire';

    public function label(): string
    {
        return match ($this) {
            self::Beginner => 'Débutant — Les bases',
            self::Intermediate => 'Intermédiaire',
        };
    }

    public function icon(): string
    {
        return match ($this) {
            self::Beginner => 'ri-seedling-line',
            self::Intermediate => 'ri-plant-line',
        };
    }
}
