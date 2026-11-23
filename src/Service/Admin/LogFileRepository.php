<?php

declare(strict_types=1);

namespace App\Service\Admin;

use Fagathe\CorePhp\Logger\JsonLogService;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\Finder\Finder;

/**
 * Accès en lecture seule aux journaux JSON de core-php (dossier logs/) pour l'admin.
 */
final readonly class LogFileRepository
{
    private const FILE_PATTERN = '#^[a-z0-9_-]+(/[a-z0-9_-]+)*\.json$#';

    public function __construct(
        #[Autowire(param: 'core_php.logger.logs_dir')]
        private string $logsDir,
    ) {
    }

    /**
     * @return list<array{path: string, channel: string, size: int, modified_at: \DateTimeImmutable}> du plus récent au plus ancien
     */
    public function list(): array
    {
        if (!is_dir($this->logsDir)) {
            return [];
        }

        $files = [];
        foreach ((new Finder())->files()->in($this->logsDir)->name('*.json')->sortByModifiedTime()->reverseSorting() as $file) {
            $path = str_replace('\\', '/', $file->getRelativePathname());
            $files[] = [
                'path' => $path,
                'channel' => '' !== $file->getRelativePath() ? str_replace('\\', '/', $file->getRelativePath()) : 'général',
                'size' => (int) $file->getSize(),
                'modified_at' => (new \DateTimeImmutable())->setTimestamp((int) $file->getMTime()),
            ];
        }

        return $files;
    }

    /**
     * Entrées d'un fichier, de la plus récente à la plus ancienne.
     *
     * @return list<array<string, mixed>>|null null si le chemin est invalide ou hors du dossier des logs
     */
    public function read(string $path): ?array
    {
        $file = $this->resolve($path);
        if (null === $file) {
            return null;
        }

        $logs = array_values(array_filter((new JsonLogService($file))->readLogs(), 'is_array'));
        usort($logs, static fn (array $a, array $b): int => strcmp((string) ($b['timestamp'] ?? ''), (string) ($a['timestamp'] ?? '')));

        return $logs;
    }

    private function resolve(string $path): ?string
    {
        if (!preg_match(self::FILE_PATTERN, $path)) {
            return null;
        }

        $root = realpath($this->logsDir);
        $file = realpath($this->logsDir.'/'.$path);

        return false !== $root && false !== $file && str_starts_with($file, $root.\DIRECTORY_SEPARATOR) && is_file($file) ? $file : null;
    }
}
