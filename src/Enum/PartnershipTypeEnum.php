<?php

declare(strict_types=1);

namespace App\Enum;

enum PartnershipTypeEnum: string
{
    case Affiliation = 'affiliation';
    case SponsoredArticle = 'article-sponsorise';
    case DataApi = 'data-api';
    case Other = 'autre';

    public function label(): string
    {
        return match ($this) {
            self::Affiliation => 'Affiliation banque / assurance',
            self::SponsoredArticle => 'Article sponsorisé identifié',
            self::DataApi => 'Partenariat data / API',
            self::Other => 'Autre',
        };
    }
}
