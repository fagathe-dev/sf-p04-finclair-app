<?php

declare(strict_types=1);

namespace App\Tests\Service\Webstat;

use App\Enum\RateKey;
use App\Service\Webstat\Exception\InvalidRatesDataException;
use App\Service\Webstat\RatesFileWriter;
use PHPUnit\Framework\TestCase;
use Symfony\Component\Filesystem\Filesystem;

/**
 * RG-01 — Écriture atomique et résilience.
 */
final class RatesFileWriterTest extends TestCase
{
    use RatesFixtures;

    private string $dir;
    private RatesFileWriter $writer;

    protected function setUp(): void
    {
        $this->dir = sys_get_temp_dir().'/finclair-rates-'.bin2hex(random_bytes(4));
        $this->writer = new RatesFileWriter($this->dir.'/webstat.json');
    }

    protected function tearDown(): void
    {
        (new Filesystem())->remove($this->dir);
    }

    public function testWriteCreatesTheFileWithoutLeavingTheTemporaryFile(): void
    {
        $this->writer->write(self::validDocument());

        self::assertFileExists($this->dir.'/webstat.json');
        self::assertFileDoesNotExist($this->dir.'/webstat.tmp.json');
        self::assertFileDoesNotExist($this->dir.'/webstat.backup.json');
        self::assertSame(self::validDocument(), $this->writer->read());
    }

    public function testWriteBacksUpThePreviousVersion(): void
    {
        $this->writer->write(self::validDocument('2026-11-20T02:00:00+00:00', 1.0));
        $this->writer->write(self::validDocument('2026-11-21T02:00:00+00:00', 2.0));

        $backup = json_decode((string) file_get_contents($this->dir.'/webstat.backup.json'), true);

        self::assertSame('2026-11-20T02:00:00+00:00', $backup['updated_at']);
        self::assertSame(2.0, $this->writer->read()['rates']['livret_a']['value'] ?? null);
    }

    public function testIncompleteDataIsRejectedAndTheCurrentFileIsKept(): void
    {
        $this->writer->write(self::validDocument());
        $before = (string) file_get_contents($this->dir.'/webstat.json');

        $invalid = self::validDocument();
        unset($invalid['rates'][RateKey::Lep->value]);
        $invalid['rates'][RateKey::LivretA->value]['value'] = 'n/a';

        try {
            $this->writer->write($invalid);
            self::fail('Une InvalidRatesDataException était attendue.');
        } catch (InvalidRatesDataException $e) {
            self::assertContains('lep : valeur numérique absente', $e->errors);
            self::assertContains('livret_a : valeur numérique absente', $e->errors);
        }

        self::assertSame($before, file_get_contents($this->dir.'/webstat.json'));
        self::assertFileDoesNotExist($this->dir.'/webstat.tmp.json');
        self::assertFileDoesNotExist($this->dir.'/webstat.backup.json');
    }

    public function testInvalidUpdatedAtIsRejected(): void
    {
        $invalid = self::validDocument();
        $invalid['updated_at'] = 'hier';

        self::assertContains('updated_at absent ou invalide (format ATOM attendu)', $this->writer->validate($invalid));
    }

    public function testReadIgnoresMissingCorruptedOrIncompleteFiles(): void
    {
        self::assertNull($this->writer->read());

        mkdir($this->dir);
        file_put_contents($this->dir.'/webstat.json', '{corrompu');
        self::assertNull($this->writer->read());

        file_put_contents($this->dir.'/webstat.json', json_encode(['updated_at' => '2026-11-21T02:00:00+00:00', 'rates' => []]));
        self::assertNull($this->writer->read());
    }

    public function testRelativePathIsResolvedFromTheProjectRootNotTheWorkingDirectory(): void
    {
        // Sous un serveur web, le dossier courant est public/ : un chemin relatif y exposerait le fichier
        $writer = new RatesFileWriter('config/data/webstat.json', '/var/www/app');
        self::assertSame('/var/www/app/config/data/webstat.json', $writer->getFilePath());

        $absolute = new RatesFileWriter($this->dir.'/webstat.json', '/var/www/app');
        self::assertSame($this->dir.'/webstat.json', $absolute->getFilePath());
    }

    public function testIntegerValuesAreAccepted(): void
    {
        $document = self::validDocument();
        $document['rates'][RateKey::Inflation->value]['value'] = 3;

        self::assertSame([], $this->writer->validate($document));
    }
}
