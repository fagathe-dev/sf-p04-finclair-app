<?php

use Fagathe\CorePhp\Utils\IPChecker;
use Symfony\Component\Dotenv\Dotenv;

require dirname(__DIR__).'/vendor/autoload.php';

(new Dotenv())->bootEnv(dirname(__DIR__).'/.env');

if ($_SERVER['APP_DEBUG']) {
    umask(0000);
}

// core-php (LoggerTrait, utilisé par AbstractMailerHandler) résout l'IP publique par des
// appels HTTP externes au premier log, sauf si son cookie de cache est présent :
// on le fournit pour que les tests restent hors réseau.
$_COOKIE['__ffr.v_'.IPChecker::IP_COOKIE_NAME] = IPChecker::ENCODING_PREFIX.base64_encode('127.0.0.1');
