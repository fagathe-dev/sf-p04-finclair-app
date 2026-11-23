<?php

declare(strict_types=1);

namespace App\DependencyInjection;

use Symfony\Component\DependencyInjection\EnvVarProcessorInterface;

/**
 * Processeur %env(trailing_slash:…)% : garantit une barre oblique finale.
 *
 * Indispensable pour les base_uri des clients HTTP : selon la RFC 3986, la base
 * "https://h/api/explore/v2.1" suivie du chemin relatif "catalog/…" donne
 * "https://h/api/explore/catalog/…" (le dernier segment est remplacé).
 * Avec "…/v2.1/", l'URL obtenue est correcte, que la variable d'environnement
 * se termine ou non par "/".
 */
final class TrailingSlashEnvVarProcessor implements EnvVarProcessorInterface
{
    public function getEnv(string $prefix, string $name, \Closure $getEnv): string
    {
        $value = (string) $getEnv($name);

        return '' === $value ? '' : rtrim($value, '/').'/';
    }

    public static function getProvidedTypes(): array
    {
        return ['trailing_slash' => 'string'];
    }
}
