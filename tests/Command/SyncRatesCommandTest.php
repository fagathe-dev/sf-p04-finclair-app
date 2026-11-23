<?php

declare(strict_types=1);

namespace App\Tests\Command;

use App\Service\Webstat\RatesFileWriter;
use App\Tests\Service\Webstat\RatesFixtures;
use Psr\Cache\CacheItemPoolInterface;
use Symfony\Bundle\FrameworkBundle\Console\Application;
use Symfony\Bundle\FrameworkBundle\Test\KernelTestCase;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Tester\CommandTester;
use Symfony\Component\Filesystem\Filesystem;

/**
 * app:sync-rates avec le réseau coupé (environnement de test) : la commande échoue
 * proprement et ne touche pas au fichier existant.
 */
final class SyncRatesCommandTest extends KernelTestCase
{
    use RatesFixtures;

    public function testFailureKeepsTheExistingFile(): void
    {
        $kernel = self::bootKernel();
        $writer = static::getContainer()->get(RatesFileWriter::class);
        static::getContainer()->get(CacheItemPoolInterface::class)->clear();

        $writer->write(self::validDocument('2026-11-20T02:00:00+00:00'));
        $before = (string) file_get_contents($writer->getFilePath());

        $tester = new CommandTester((new Application($kernel))->find('app:sync-rates'));
        $status = $tester->execute([]);

        self::assertSame(Command::FAILURE, $status);
        self::assertStringContainsString('fichier existant conservé', $tester->getDisplay());
        self::assertSame($before, file_get_contents($writer->getFilePath()));

        (new Filesystem())->remove($writer->getFilePath());
    }
}
