<?php

declare(strict_types=1);

namespace App\Service\Webstat;

use App\Enum\RateKey;
use App\Service\Webstat\Exception\InvalidRatesDataException;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\Filesystem\Filesystem;

/**
 * Lecture et écriture atomique du fichier de données des taux (WEBSTAT_API_STATIC_DATA).
 *
 * RG-01 — Écriture atomique et résilience :
 *  1. écriture dans <nom>.tmp.json ;
 *  2. validation de la présence et du type numérique de chaque clé attendue ;
 *  3. sauvegarde du fichier courant sous <nom>.backup.json ;
 *  4. renommage atomique du fichier temporaire vers le fichier final.
 * En cas d'échec, le fichier existant reste intact.
 */
final readonly class RatesFileWriter
{
    private Filesystem $filesystem;

    private string $filePath;

    /**
     * @param string $filePath  chemin absolu, ou relatif à la racine du projet (jamais au dossier courant :
     *                          sous un serveur web, celui-ci est public/ et le fichier y serait exposé)
     */
    public function __construct(
        #[Autowire(param: 'app.rates.file')]
        string $filePath,
        #[Autowire(param: 'kernel.project_dir')]
        string $projectDir = '',
    ) {
        $this->filesystem = new Filesystem();
        $this->filePath = $this->filesystem->isAbsolutePath($filePath) || '' === $projectDir
            ? $filePath
            : rtrim($projectDir, '/\\').'/'.ltrim($filePath, '/');
    }

    public function getFilePath(): string
    {
        return $this->filePath;
    }

    public function getTemporaryFilePath(): string
    {
        return $this->siblingPath('tmp');
    }

    public function getBackupFilePath(): string
    {
        return $this->siblingPath('backup');
    }

    /**
     * Document courant, ou null s'il est absent, illisible ou invalide.
     *
     * @return array<string, mixed>|null
     */
    public function read(): ?array
    {
        if (!is_file($this->filePath)) {
            return null;
        }

        try {
            $data = json_decode((string) file_get_contents($this->filePath), true, 512, \JSON_THROW_ON_ERROR);
        } catch (\JsonException) {
            return null;
        }

        return \is_array($data) && [] === $this->validate($data) ? $data : null;
    }

    /**
     * @param array<string, mixed> $data
     *
     * @throws InvalidRatesDataException si le document est incomplet (le fichier courant est conservé)
     */
    public function write(array $data): void
    {
        $tmpPath = $this->getTemporaryFilePath();
        $this->filesystem->mkdir(\dirname($this->filePath));

        // 1. Fichier temporaire
        $this->filesystem->dumpFile($tmpPath, json_encode($data, \JSON_PRETTY_PRINT | \JSON_UNESCAPED_UNICODE | \JSON_UNESCAPED_SLASHES | \JSON_PRESERVE_ZERO_FRACTION | \JSON_THROW_ON_ERROR)."\n");

        // 2. Validation du contenu réellement écrit
        $written = json_decode((string) file_get_contents($tmpPath), true);
        $errors = \is_array($written) ? $this->validate($written) : ['le fichier temporaire n\'est pas un objet JSON'];
        if ([] !== $errors) {
            $this->filesystem->remove($tmpPath);

            throw new InvalidRatesDataException($errors);
        }

        // 3. Sauvegarde de la version courante
        if (is_file($this->filePath)) {
            $this->filesystem->copy($this->filePath, $this->getBackupFilePath(), true);
        }

        // 4. Renommage atomique (même dossier, donc même système de fichiers)
        $this->filesystem->rename($tmpPath, $this->filePath, true);
    }

    /**
     * @param array<mixed> $data
     *
     * @return list<string> erreurs (vide si le document est valide)
     */
    public function validate(array $data): array
    {
        $errors = [];

        $updatedAt = $data['updated_at'] ?? null;
        if (!\is_string($updatedAt) || false === \DateTimeImmutable::createFromFormat(\DateTimeInterface::ATOM, $updatedAt)) {
            $errors[] = 'updated_at absent ou invalide (format ATOM attendu)';
        }

        $rates = $data['rates'] ?? null;
        if (!\is_array($rates)) {
            return [...$errors, 'rates absent'];
        }

        foreach (RateKey::cases() as $key) {
            $value = $rates[$key->value]['value'] ?? null;

            if ((!\is_int($value) && !\is_float($value)) || !is_finite((float) $value)) {
                $errors[] = \sprintf('%s : valeur numérique absente', $key->value);
            }
        }

        return $errors;
    }

    private function siblingPath(string $suffix): string
    {
        $info = pathinfo($this->filePath);

        return \sprintf('%s/%s.%s.%s', $info['dirname'] ?? '.', $info['filename'], $suffix, $info['extension'] ?? 'json');
    }
}
