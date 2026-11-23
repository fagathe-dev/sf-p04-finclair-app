<?php

declare(strict_types=1);

namespace App\Tests\Controller;

use Psr\Cache\CacheItemPoolInterface;
use Symfony\Bundle\FrameworkBundle\KernelBrowser;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;
use Symfony\Component\DomCrawler\Crawler;
use Symfony\Component\DomCrawler\Field\ChoiceFormField;
use Symfony\Component\Mime\Email;

/**
 * RF-05 / RG-12 à RG-14 : formulaire adaptatif, anti-spam et notification e-mail.
 */
final class ContactControllerTest extends WebTestCase
{
    private KernelBrowser $client;

    protected function setUp(): void
    {
        $this->client = static::createClient();
        // Remet à zéro le limiteur (3 envois / heure / IP)
        static::getContainer()->get('cache.rate_limiter')->clear();
        static::getContainer()->get(CacheItemPoolInterface::class)->clear();
    }

    public function testBugReportIsPrefilledFromTheInfoBanner(): void
    {
        $crawler = $this->client->request('GET', '/contact/?subject=bug&ref=/simulateurs/taeg-taux-usure/');

        self::assertResponseIsSuccessful();
        self::assertSame('bug', $crawler->filter('select[name="contact[subject]"] option[selected]')->attr('value'));
        self::assertStringEndsWith('/simulateurs/taeg-taux-usure/', (string) $crawler->filter('input[name="contact[pageUrl]"]')->attr('value'));
        self::assertNotEmpty($crawler->filter('form[data-contact-fields]')->attr('data-contact-fields'));
    }

    public function testValidPartnershipRequestSendsANotification(): void
    {
        $this->submit([
            'subject' => 'partenariat',
            'fullName' => 'Camille Martin',
            'email' => 'camille@example.com',
            'company' => 'Exemple Finance',
            'website' => 'https://www.example.com',
            'partnershipType' => 'data-api',
            'message' => 'Bonjour, nous aimerions discuter d\'un partenariat autour de vos données.',
            'consent' => '1',
        ]);

        self::assertResponseRedirects('/contact/?sent=1');
        self::assertEmailCount(1);
        $email = self::getMailerMessage();
        self::assertInstanceOf(Email::class, $email);
        self::assertEmailHeaderSame($email, 'Subject', '[PARTENARIAT] Demande de partenariat — Camille Martin');
        self::assertSame('camille@example.com', $email->getReplyTo()[0]->getAddress());
        self::assertEmailHtmlBodyContains($email, 'Exemple Finance');
        self::assertEmailTextBodyContains($email, 'nous aimerions discuter');
    }

    public function testPartnershipRequiresAnHttpsWebsite(): void
    {
        $crawler = $this->submit([
            'subject' => 'partenariat',
            'fullName' => 'Camille Martin',
            'email' => 'camille@example.com',
            'company' => 'Exemple Finance',
            'website' => 'http://www.example.com',
            'partnershipType' => 'autre',
            'message' => 'Un message suffisamment long pour être valide.',
            'consent' => '1',
        ]);

        self::assertResponseStatusCodeSame(422);
        self::assertStringContainsString('https://', $crawler->filter('form')->text());
        self::assertEmailCount(0);
    }

    public function testMessageLengthAndConsentAreRequired(): void
    {
        $crawler = $this->submit([
            'subject' => 'question',
            'fullName' => 'Camille Martin',
            'email' => 'camille@example.com',
            'message' => 'Trop court',
        ]);

        self::assertResponseStatusCodeSame(422);
        self::assertStringContainsString('au moins 20 caractères', $crawler->filter('form')->text());
        self::assertStringContainsString('accepter le traitement', $crawler->filter('form')->text());
    }

    public function testSpecificFieldsOfAnotherSubjectAreNotRequiredNorSent(): void
    {
        $this->submit([
            'subject' => 'question',
            'fullName' => 'Camille Martin',
            'email' => 'camille@example.com',
            'company' => 'Saisie puis masquée',
            'message' => 'Une suggestion de guide sur le crédit renouvelable.',
            'consent' => '1',
        ]);

        self::assertResponseRedirects('/contact/?sent=1');
        $email = self::getMailerMessage();
        self::assertInstanceOf(Email::class, $email);
        self::assertStringNotContainsString('Saisie puis masquée', (string) $email->getHtmlBody());
    }

    public function testHoneypotIsSilentlyRejected(): void
    {
        $this->submit([
            'subject' => 'question',
            'fullName' => 'Robot',
            'email' => 'robot@example.com',
            'message' => 'Message automatique publicitaire de plus de vingt caractères.',
            'consent' => '1',
            'fax_number' => '0102030405',
        ]);

        self::assertResponseRedirects('/contact/?sent=1');
        self::assertEmailCount(0);
    }

    public function testSubmissionsAreLimitedToThreePerHour(): void
    {
        $data = [
            'subject' => 'question',
            'fullName' => 'Camille Martin',
            'email' => 'camille@example.com',
            'message' => 'Une suggestion de guide sur le crédit renouvelable.',
            'consent' => '1',
        ];

        for ($i = 0; $i < 3; ++$i) {
            $this->submit($data);
            self::assertResponseRedirects('/contact/?sent=1');
        }

        $this->submit($data);
        self::assertResponseStatusCodeSame(429);
    }

    /**
     * @param array<string, string> $fields
     */
    private function submit(array $fields): Crawler
    {
        $crawler = $this->client->request('GET', '/contact/');
        $form = $crawler->filter('form[data-contact-form]')->form();
        $values = [];
        foreach ($fields as $name => $value) {
            $values['contact['.$name.']'] = $value;
        }
        if (!isset($fields['consent'])) {
            $consent = $form['contact[consent]'];
            self::assertInstanceOf(ChoiceFormField::class, $consent);
            $consent->untick();
        }

        return $this->client->submit($form, $values);
    }
}
