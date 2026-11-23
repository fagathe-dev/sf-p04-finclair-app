<?php

declare(strict_types=1);

namespace App\Tests\Controller;

use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;
use Symfony\Component\Filesystem\Filesystem;
use Symfony\Component\Security\Core\User\UserInterface;

/**
 * Administration : accès réservé à l'admin statique, aperçu des e-mails, lecture des logs.
 */
final class AdminControllerTest extends WebTestCase
{
    public function testAdminRequiresAuthentication(): void
    {
        $client = static::createClient();
        $client->request('GET', '/admin');

        self::assertResponseRedirects('/admin/connexion');

        $client->request('GET', '/admin/connexion');
        self::assertResponseIsSuccessful();
        self::assertSelectorExists('input[name="_csrf_token"]');
    }

    public function testDashboardEmailsAndLogsForTheAdmin(): void
    {
        $client = static::createClient();
        $logsDir = static::getContainer()->getParameter('core_php.logger.logs_dir');
        (new Filesystem())->dumpFile($logsDir.'rates/provider-21-11-2026.json', json_encode([
            ['id' => '1', 'level' => 'error', 'timestamp' => '2026-11-21T02:00:00+00:00', 'content' => ['message' => 'Synchronisation des taux incomplète'], 'context' => ['action' => 'rates.refresh.cron']],
        ]));

        $client->loginUser($this->admin());

        $client->request('GET', '/admin');
        self::assertResponseIsSuccessful();

        $client->request('GET', '/admin/emails');
        self::assertResponseIsSuccessful();
        self::assertSelectorExists('a[href$="/admin/emails/contact-bug"]');

        $crawler = $client->request('GET', '/admin/emails/contact-bug');
        self::assertResponseIsSuccessful();
        self::assertStringContainsString('[BUG]', $crawler->filter('.email-meta')->text());
        self::assertStringContainsString('Camille Martin', (string) $crawler->filter('iframe.email-preview-frame')->attr('srcdoc'));

        $client->request('GET', '/admin/logs');
        self::assertSelectorTextContains('table', 'rates/provider-21-11-2026.json');

        $client->request('GET', '/admin/logs/fichier?path=rates/provider-21-11-2026.json');
        self::assertResponseIsSuccessful();
        self::assertSelectorTextContains('.log-entries', 'Synchronisation des taux incomplète');
    }

    public function testLogReaderRejectsPathTraversal(): void
    {
        $client = static::createClient();
        $client->loginUser($this->admin());

        $client->request('GET', '/admin/logs/fichier?path=../.env');
        self::assertResponseStatusCodeSame(404);
    }

    /**
     * L'administrateur statique tel que chargé par le provider memory (mot de passe compris :
     * InMemoryUser compare aussi le mot de passe au rafraîchissement de la session).
     */
    private function admin(): UserInterface
    {
        return static::getContainer()->get('security.user.provider.concrete.admin_in_memory')->loadUserByIdentifier('admin');
    }
}
