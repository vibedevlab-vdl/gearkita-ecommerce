<?php
declare(strict_types=1);
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }

/**
 * GearKita — MySQL / phpMyAdmin Database Migration & SQL Dump Generator
 * Usage: /Applications/XAMPP/xamppfiles/bin/php database/migrate.php [--fresh]
 */

putenv('GEARKITA_FORCE_MYSQL=1');
require_once dirname(__DIR__) . '/api/bootstrap.php';
require_once dirname(__DIR__) . '/api/seed.php';

$isFresh = in_array('--fresh', $argv ?? [], true);
if ($isFresh && getenv('GEARKITA_ALLOW_RESET') !== 'yes-delete-test-data') {
    fwrite(STDERR,"Reset refused. Back up first; explicitly set GEARKITA_ALLOW_RESET=yes-delete-test-data for a disposable database.\n");
    exit(1);
}
$db = gk_db();
$driver = $db->getAttribute(PDO::ATTR_DRIVER_NAME);

if ($isFresh && $driver === 'mysql') {
    $db->exec("SET FOREIGN_KEY_CHECKS = 0");
    $existing = $db->query("SHOW TABLES")->fetchAll(PDO::FETCH_COLUMN);
    foreach ($existing as $t) {
        $db->exec("DROP TABLE IF EXISTS `{$t}`");
    }
    $db->exec("SET FOREIGN_KEY_CHECKS = 1");
    gk_mysql_schema($db);
    gk_seed($db);
}

$tables = [];
if ($driver === 'mysql') {
    $tables = $db->query('SHOW TABLES')->fetchAll(PDO::FETCH_COLUMN);
}

echo "=========================================================================\n";
echo " GEARKITA — DATABASE MIGRATION & PHPMYADMIN SYNC\n";
echo " Driver  : {$driver}\n";
echo " Database: " . (getenv('GEARKITA_DB_NAME') ?: 'ecommerce') . "\n";
echo " Tables  : " . count($tables) . " (" . implode(', ', $tables) . ")\n";
echo "=========================================================================\n";

