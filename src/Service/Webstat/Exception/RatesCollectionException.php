<?php

declare(strict_types=1);

namespace App\Service\Webstat\Exception;

/**
 * Au moins une série n'a pas pu être collectée : aucune écriture partielle n'est faite.
 */
final class RatesCollectionException extends \RuntimeException
{
    /**
     * @param list<RatesSourceException> $failures
     */
    public function __construct(public readonly array $failures)
    {
        parent::__construct(\sprintf('%d série(s) non collectée(s) : %s', \count($failures), implode(' ; ', array_map(
            static fn (RatesSourceException $e): string => \sprintf('[%s%s] %s', $e->source->value, null !== $e->series ? ' '.$e->series : '', $e->getMessage()),
            $failures,
        ))));
    }

    public function hasAuthenticationFailure(): bool
    {
        foreach ($this->failures as $failure) {
            if ($failure instanceof WebstatAuthenticationException) {
                return true;
            }
        }

        return false;
    }
}
