<?php

declare(strict_types=1);

namespace App\Tests\Controller;

use App\Enum\Pillar;
use App\Enum\Simulator;
use App\Service\Content\MarkdownContentLoader;
use App\Service\Webstat\RatesFileWriter;
use App\Tests\Service\Webstat\RatesFixtures;
use PHPUnit\Framework\Attributes\DataProvider;
use Psr\Cache\CacheItemPoolInterface;
use Symfony\Bundle\FrameworkBundle\KernelBrowser;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;

/**
 * Toutes les pages publiques répondent, avec les éléments réglementaires attendus.
 */
final class PagesTest extends WebTestCase
{
    use RatesFixtures;

    private KernelBrowser $client;

    protected function setUp(): void
    {
        $this->client = static::createClient();
        $container = static::getContainer();
        $container->get(CacheItemPoolInterface::class)->clear();
        $container->get(RatesFileWriter::class)->write(self::validDocument((new \DateTimeImmutable('-1 hour'))->format(\DateTimeInterface::ATOM), 1.7));
    }

    /**
     * @return iterable<string, array{string}>
     */
    public static function staticPages(): iterable
    {
        yield 'accueil' => ['/'];
        yield 'boîte à outils' => ['/outils/'];
        yield 'observatoire' => ['/observatoire-taux/'];
        yield 'glossaire' => ['/glossaire/'];
        yield 'méthodologie' => ['/methodologie-sources/'];
        yield 'mentions légales' => ['/mentions-legales/'];
        yield 'confidentialité' => ['/politique-confidentialite/'];
        yield 'contact' => ['/contact/'];
    }

    #[DataProvider('staticPages')]
    public function testStaticPagesRender(string $url): void
    {
        $crawler = $this->client->request('GET', $url);

        self::assertResponseIsSuccessful();
        self::assertSelectorExists('link[rel="canonical"]');
        // Sélecteur de thème dans le menu de la barre de navigation
        self::assertSelectorExists('#main-nav [data-theme-switcher] [data-value="auto"]');
        self::assertSame(0, $crawler->filter('.site-footer .legal-credit-notice')->count());
        self::assertGreaterThan(0, $crawler->filter('h1')->count());
    }

    public function testCreditNoticeOnlyOnCreditToolsAndRatesPage(): void
    {
        $notice = 'Un crédit vous engage et doit être remboursé';

        foreach (['/outils/capacite-emprunt-immobilier/', '/projets-credit/taeg-taux-usure/', '/observatoire-taux/'] as $url) {
            $this->client->request('GET', $url);
            self::assertSelectorTextContains('.legal-credit-notice', $notice, $url);
        }

        foreach (['/', '/outils/epargne-livrets-pel/', '/epargne-fiscalite/epargne-de-precaution/'] as $url) {
            $this->client->request('GET', $url);
            self::assertSelectorNotExists('.legal-credit-notice', $url);
        }
    }

    public function testNavbarLinksToTheFourPillars(): void
    {
        $crawler = $this->client->request('GET', '/');

        foreach (Pillar::cases() as $pillar) {
            $link = $crawler->filter('#main-nav a[href$="/'.$pillar->value.'/"]');
            self::assertSame(1, $link->count(), $pillar->value);
            $this->client->request('GET', (string) $link->attr('href'));
            self::assertResponseIsSuccessful($pillar->value);
        }
    }

    public function testEveryPillarHubAndArticleRenders(): void
    {
        $loader = static::getContainer()->get(MarkdownContentLoader::class);
        $articles = 0;

        foreach (Pillar::cases() as $pillar) {
            $this->client->request('GET', '/'.$pillar->value.'/');
            self::assertResponseIsSuccessful($pillar->value);
            self::assertSelectorExists('.protection-notice');

            foreach ($loader->getArticles($pillar) as $article) {
                $crawler = $this->client->request('GET', '/'.$pillar->value.'/'.$article->slug.'/');
                self::assertResponseIsSuccessful(\sprintf('Article %s', $article->path()));
                // Fil d'Ariane vers le hub, niveau, essentiel et encart de protection du pilier
                self::assertSame(1, $crawler->filter('.fc-breadcrumb a[href$="/'.$pillar->value.'/"]')->count());
                self::assertSelectorExists('.level-badge');
                self::assertSelectorExists('.takeaways li');
                self::assertSelectorExists('.protection-notice');
                self::assertSelectorExists(\sprintf('[data-quiz-trigger="%s"]', $article->path()), $article->path());
                self::assertSelectorExists(\sprintf('dialog.fc-quiz-dialog#quiz-modal-%s[data-quiz-modal]', $article->slug), $article->path());
                // Aucun marqueur de taux non interpolé
                self::assertStringNotContainsString('{{ rate', (string) $this->client->getResponse()->getContent(), $article->path());
                ++$articles;
            }
        }

        self::assertSame(31, $articles);
    }

    public function testEpargneFiscaliteHubLinksSavingsStagesAndTaxSection(): void
    {
        $crawler = $this->client->request('GET', '/epargne-fiscalite/');

        self::assertResponseIsSuccessful();
        // Maillage direct des 3 étages d'épargne dans l'introduction du hub
        self::assertGreaterThan(0, $crawler->filter('.guide-pillar .prose a[href$="/epargne-fiscalite/epargne-de-precaution/"]')->count());
        self::assertGreaterThan(0, $crawler->filter('.guide-pillar .prose a[href$="/epargne-fiscalite/epargne-de-projet/"]')->count());
        self::assertGreaterThan(0, $crawler->filter('.guide-pillar .prose a[href$="/epargne-fiscalite/epargne-de-long-terme/"]')->count());

        // Partie distincte dédiée à la fiscalité avec ses 3 cours
        self::assertSelectorExists('section[aria-labelledby="hub-fiscalite"]');
        self::assertSame(3, $crawler->filter('section[aria-labelledby="hub-fiscalite"] .guide-card')->count());
    }

    public function testEverySimulatorPointsToAnExistingArticle(): void
    {
        $loader = static::getContainer()->get(MarkdownContentLoader::class);

        foreach (Simulator::cases() as $simulator) {
            self::assertNotNull($loader->getArticleByPath($simulator->articlePath()), $simulator->value);
        }
    }

    public function testArticleShowsMisconceptionRatesAndInlineDemo(): void
    {
        $crawler = $this->client->request('GET', '/epargne-fiscalite/livret-a-ou-pel-taux-brut-net/');

        self::assertSelectorTextContains('.misconception-myth', 'Le PEL à 2 %');
        self::assertSelectorTextContains('.takeaways', '1,70');
        self::assertSelectorExists('[data-simulator="savings-livrets-pel"][data-mode="compact"]');
        self::assertSelectorExists('a[data-simulator-open][href*="/outils/epargne-livrets-pel/"]');
        self::assertSelectorExists('.checklist li');
        self::assertSelectorExists('[data-quiz-trigger="epargne-fiscalite/livret-a-ou-pel-taux-brut-net"]');
        self::assertSelectorExists('dialog.fc-quiz-dialog#quiz-modal-livret-a-ou-pel-taux-brut-net[data-quiz-modal]');
        self::assertGreaterThan(0, $crawler->filter('.prose button.fc-glossary-trigger[data-glossary="pfu"]')->count());
        self::assertSelectorExists('script[type="application/ld+json"]');
    }

    public function testEveryToolPageRenders(): void
    {
        foreach (Simulator::ordered() as $simulator) {
            $this->client->request('GET', '/outils/'.$simulator->toolSlug().'/');

            self::assertResponseIsSuccessful($simulator->value);
            self::assertSelectorExists(\sprintf('[data-simulator="%s"][data-mode="full"]', $simulator->value));
            self::assertSelectorExists('[data-simulator-share]');
            self::assertSelectorTextContains('.opendata-banner', 'Simulation indicative non contractuelle');
        }
    }

    public function testSharedScenarioPrefillsTheTool(): void
    {
        $crawler = $this->client->request('GET', '/outils/capacite-emprunt-immobilier/?income=5200&rate=99');

        self::assertSame('5200', $crawler->filter('input[name="income"][type="number"]')->attr('value'));
        // Valeur hors bornes ramenée au maximum autorisé
        self::assertSame('15', $crawler->filter('input[name="rate"][type="number"]')->attr('value'));
    }

    /**
     * @return iterable<string, array{string, string}>
     */
    public static function legacyUrls(): iterable
    {
        yield 'ancien silo' => ['/credit-immobilier/', '/projets-credit/'];
        yield 'ancien guide' => ['/epargne-placements/pel-cel/', '/epargne-fiscalite/pel-cel/'];
        yield 'guide fusionné' => ['/epargne-placements/interets-composes-pea-assurance-vie/', '/investir-long-terme/interets-composes/'];
        yield 'ancien simulateur' => ['/simulateurs/livret-a-ldds/?initial=500', '/outils/epargne-livrets-pel/?initial=500'];
        yield 'ancien hub' => ['/simulateurs/', '/outils/'];
    }

    #[DataProvider('legacyUrls')]
    public function testLegacyUrlsArePermanentlyRedirected(string $from, string $to): void
    {
        $this->client->request('GET', $from);

        self::assertResponseStatusCodeSame(301);
        self::assertStringEndsWith($to, (string) $this->client->getResponse()->headers->get('Location'));
    }

    public function testEveryGlossaryTermRendersAndIsExposedToTheDialog(): void
    {
        $terms = static::getContainer()->get(MarkdownContentLoader::class)->getGlossaryTerms();
        self::assertCount(23, $terms);

        foreach ($terms as $term) {
            $this->client->request('GET', '/glossaire/'.$term->slug.'/');
            self::assertResponseIsSuccessful($term->slug);
        }

        $this->client->request('GET', '/api/glossaire/taeg');
        self::assertResponseIsSuccessful();
        $data = json_decode((string) $this->client->getResponse()->getContent(), true);
        self::assertSame('TAEG', $data['term']);
        self::assertNotEmpty($data['example']);
    }

    public function testObservatoryListsOfficialRates(): void
    {
        $this->client->request('GET', '/observatoire-taux/');

        self::assertSelectorTextContains('.observatory-groups', 'Taux du Livret A');
        self::assertSelectorTextContains('.observatory-groups', '1,70');
    }

    public function testUnknownPagesReturn404(): void
    {
        foreach (['/projets-credit/inexistant/', '/outils/inexistant/', '/glossaire/inexistant/', '/api/glossaire/inexistant'] as $url) {
            $this->client->request('GET', $url);
            self::assertResponseStatusCodeSame(404, $url);
        }
    }

    public function testSitemapListsArticlesAndTools(): void
    {
        $this->client->request('GET', '/sitemap.xml');

        self::assertResponseIsSuccessful();
        self::assertResponseHeaderSame('Content-Type', 'application/xml; charset=UTF-8');
        $content = (string) $this->client->getResponse()->getContent();
        self::assertStringContainsString('/projets-credit/capacite-emprunt/', $content);
        self::assertStringContainsString('/outils/epargne-livrets-pel/', $content);
        self::assertStringContainsString('/glossaire/taeg/', $content);
    }
}
