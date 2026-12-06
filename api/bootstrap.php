<?php
declare(strict_types=1);
/* GearKita native PHP library. Requiring this file never dispatches an API action.
 * Database: MySQL / MariaDB (`gearkita` in phpMyAdmin) with relational tables + isolated test fallback.
 */
date_default_timezone_set('Asia/Makassar');
require_once __DIR__ . '/security.php';
require_once __DIR__ . '/master.php';
require_once __DIR__ . '/appearance.php';

final class GearKitaError extends RuntimeException {
    public function __construct(string $message, public int $status = 422, public string $errorCode = 'VALIDATION_ERROR') { parent::__construct($message); }
}
function gk_fail(string $message, int $status = 422, string $code = 'VALIDATION_ERROR'): never { throw new GearKitaError($message, $status, $code); }
function gk_id(string $prefix): string { return $prefix . '-' . bin2hex(random_bytes(8)); }
function gk_now(): string { return date(DATE_ATOM); }
function gk_json(mixed $data): string { return json_encode($data, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); }

function gk_data_dir(): string {
    static $dir;
    if ($dir !== null) return $dir;
    $dir = getenv('GEARKITA_DATA_DIR') ?: '/Applications/XAMPP/xamppfiles/temp/gearkita';
    if (!is_dir($dir) && !mkdir($dir, 0700, true) && !is_dir($dir)) throw new RuntimeException('Private storage cannot be initialized');
    if (!is_writable($dir)) throw new RuntimeException('Private storage is not writable');
    $real = realpath($dir);
    $root = realpath(dirname(__DIR__));
    if ($real === false || $real === $root || str_starts_with($real, $root . DIRECTORY_SEPARATOR)) throw new RuntimeException('Private storage must be outside the website');
    if ((fileperms($real) & 0077) !== 0) throw new RuntimeException('Private storage requires mode 0700');
    $dir = $real;
    return $dir;
}

function gk_is_mysql(?PDO $db = null): bool {
    $pdo = $db ?? gk_db();
    return $pdo->getAttribute(PDO::ATTR_DRIVER_NAME) === 'mysql';
}

function gk_mysql_schema(PDO $db): void {
    $statements = [
        "CREATE TABLE IF NOT EXISTS `records` (
            `seq` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            `collection` VARCHAR(64) NOT NULL,
            `id` VARCHAR(120) NOT NULL,
            `data` LONGTEXT NOT NULL,
            `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (`collection`, `id`),
            UNIQUE KEY `idx_records_seq` (`seq`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
        "CREATE TABLE IF NOT EXISTS `reservations` (
            `id` VARCHAR(120) NOT NULL PRIMARY KEY,
            `order_id` VARCHAR(120) NOT NULL,
            `unit_id` VARCHAR(120) NOT NULL,
            `start_date` DATE NOT NULL,
            `end_date` DATE NOT NULL,
            `start_time` VARCHAR(10) NOT NULL DEFAULT '00:00',
            `end_time` VARCHAR(10) NOT NULL DEFAULT '23:59',
            KEY `reservation_unit_dates` (`unit_id`, `start_date`, `end_date`),
            KEY `idx_reservation_order` (`order_id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
        "CREATE TABLE IF NOT EXISTS `idempotency` (
            `user_id` VARCHAR(120) NOT NULL,
            `key` VARCHAR(190) NOT NULL,
            `payload_hash` VARCHAR(128) NOT NULL,
            `order_id` VARCHAR(120) NOT NULL,
            PRIMARY KEY (`user_id`, `key`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
        "CREATE TABLE IF NOT EXISTS `settings` (
            `id` VARCHAR(64) NOT NULL PRIMARY KEY,
            `shop_name` VARCHAR(190) NOT NULL DEFAULT 'GearKita',
            `tagline` VARCHAR(255) NOT NULL DEFAULT '',
            `address` TEXT NULL,
            `phone` VARCHAR(64) NOT NULL DEFAULT '',
            `email` VARCHAR(190) NOT NULL DEFAULT '',
            `hours` VARCHAR(190) NOT NULL DEFAULT '',
            `pickup_hours` VARCHAR(190) NOT NULL DEFAULT '',
            `rental_buffer_days` INT NOT NULL DEFAULT 1,
            `bank_name` VARCHAR(190) NOT NULL DEFAULT '',
            `bank_account` VARCHAR(120) NOT NULL DEFAULT '',
            `bank_holder` VARCHAR(190) NOT NULL DEFAULT '',
            `privacy_retention_days` INT NOT NULL DEFAULT 90,
            `data` LONGTEXT NOT NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
        "CREATE TABLE IF NOT EXISTS `categories` (
            `id` VARCHAR(64) NOT NULL PRIMARY KEY,
            `name` VARCHAR(150) NOT NULL,
            `description` TEXT NULL,
            `active` TINYINT(1) NOT NULL DEFAULT 1,
            `data` LONGTEXT NOT NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
        "CREATE TABLE IF NOT EXISTS `users` (
            `id` VARCHAR(120) NOT NULL PRIMARY KEY,
            `name` VARCHAR(190) NOT NULL,
            `email` VARCHAR(190) NOT NULL,
            `phone` VARCHAR(64) NOT NULL DEFAULT '',
            `role` VARCHAR(40) NOT NULL DEFAULT 'customer',
            `verification_status` VARCHAR(40) NOT NULL DEFAULT 'unverified',
            `nik_masked` VARCHAR(32) NOT NULL DEFAULT '',
            `birth_date` VARCHAR(20) NOT NULL DEFAULT '',
            `address` TEXT NULL,
            `social_handle` VARCHAR(255) NOT NULL DEFAULT '',
            `instagram` VARCHAR(190) NOT NULL DEFAULT '',
            `facebook` VARCHAR(190) NOT NULL DEFAULT '',
            `google_email` VARCHAR(190) NOT NULL DEFAULT '',
            `active` TINYINT(1) NOT NULL DEFAULT 1,
            `created_at` VARCHAR(64) NOT NULL DEFAULT '',
            `data` LONGTEXT NOT NULL,
            UNIQUE KEY `idx_users_email` (`email`),
            KEY `idx_users_role` (`role`),
            KEY `idx_users_verification` (`verification_status`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
        "CREATE TABLE IF NOT EXISTS `products` (
            `id` VARCHAR(120) NOT NULL PRIMARY KEY,
            `name` VARCHAR(220) NOT NULL,
            `kind` VARCHAR(32) NOT NULL,
            `category` VARCHAR(64) NOT NULL,
            `subcategory` VARCHAR(64) NOT NULL DEFAULT '',
            `brand` VARCHAR(120) NOT NULL DEFAULT '',
            `price` BIGINT NOT NULL DEFAULT 0,
            `deposit` BIGINT NOT NULL DEFAULT 0,
            `stock` INT NOT NULL DEFAULT 0,
            `unit_count` INT NOT NULL DEFAULT 0,
            `is_package` TINYINT(1) NOT NULL DEFAULT 0,
            `image` VARCHAR(190) NOT NULL DEFAULT '',
            `active` TINYINT(1) NOT NULL DEFAULT 1,
            `sort_order` INT NOT NULL DEFAULT 0,
            `data` LONGTEXT NOT NULL,
            KEY `idx_products_category_kind` (`category`, `kind`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
        "CREATE TABLE IF NOT EXISTS `rental_units` (
            `id` VARCHAR(120) NOT NULL PRIMARY KEY,
            `product_id` VARCHAR(120) NOT NULL,
            `serial_number` VARCHAR(150) NOT NULL,
            `status` VARCHAR(40) NOT NULL DEFAULT 'available',
            `condition_note` VARCHAR(255) NOT NULL DEFAULT '',
            `data` LONGTEXT NOT NULL,
            UNIQUE KEY `idx_units_serial` (`serial_number`),
            KEY `idx_units_product_status` (`product_id`, `status`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
        "CREATE TABLE IF NOT EXISTS `orders` (
            `id` VARCHAR(120) NOT NULL PRIMARY KEY,
            `user_id` VARCHAR(120) NOT NULL,
            `customer_name` VARCHAR(190) NOT NULL DEFAULT '',
            `type` VARCHAR(32) NOT NULL,
            `status` VARCHAR(40) NOT NULL,
            `payment_status` VARCHAR(40) NOT NULL DEFAULT 'unpaid',
            `subtotal` BIGINT NOT NULL DEFAULT 0,
            `deposit` BIGINT NOT NULL DEFAULT 0,
            `total` BIGINT NOT NULL DEFAULT 0,
            `delivery` VARCHAR(32) NOT NULL DEFAULT 'pickup',
            `start_date` VARCHAR(20) NOT NULL DEFAULT '',
            `end_date` VARCHAR(20) NOT NULL DEFAULT '',
            `created_at` VARCHAR(64) NOT NULL DEFAULT '',
            `data` LONGTEXT NOT NULL,
            KEY `idx_orders_user` (`user_id`),
            KEY `idx_orders_type_status` (`type`, `status`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
        "CREATE TABLE IF NOT EXISTS `verifications` (
            `id` VARCHAR(120) NOT NULL PRIMARY KEY,
            `user_id` VARCHAR(120) NOT NULL,
            `name` VARCHAR(190) NOT NULL,
            `email` VARCHAR(190) NOT NULL DEFAULT '',
            `phone` VARCHAR(64) NOT NULL DEFAULT '',
            `nik_masked` VARCHAR(32) NOT NULL DEFAULT '',
            `birth_date` VARCHAR(20) NOT NULL DEFAULT '',
            `address` TEXT NULL,
            `social_handle` VARCHAR(255) NOT NULL DEFAULT '',
            `instagram` VARCHAR(190) NOT NULL DEFAULT '',
            `facebook` VARCHAR(190) NOT NULL DEFAULT '',
            `google_email` VARCHAR(190) NOT NULL DEFAULT '',
            `status` VARCHAR(40) NOT NULL DEFAULT 'pending',
            `note` TEXT NULL,
            `submitted_at` VARCHAR(64) NOT NULL DEFAULT '',
            `reviewed_at` VARCHAR(64) NOT NULL DEFAULT '',
            `data` LONGTEXT NOT NULL,
            KEY `idx_verifications_user` (`user_id`),
            KEY `idx_verifications_status` (`status`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
        "CREATE TABLE IF NOT EXISTS `payments` (
            `id` VARCHAR(120) NOT NULL PRIMARY KEY,
            `order_id` VARCHAR(120) NOT NULL,
            `user_id` VARCHAR(120) NOT NULL,
            `customer_name` VARCHAR(190) NOT NULL DEFAULT '',
            `amount` BIGINT NOT NULL DEFAULT 0,
            `reference` VARCHAR(220) NOT NULL DEFAULT '',
            `status` VARCHAR(40) NOT NULL DEFAULT 'pending',
            `created_at` VARCHAR(64) NOT NULL DEFAULT '',
            `data` LONGTEXT NOT NULL,
            KEY `idx_payments_order` (`order_id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
        "CREATE TABLE IF NOT EXISTS `promos` (
            `id` VARCHAR(120) NOT NULL PRIMARY KEY,
            `code` VARCHAR(64) NOT NULL,
            `title` VARCHAR(220) NOT NULL,
            `kind` VARCHAR(32) NOT NULL DEFAULT 'percent',
            `discount` BIGINT NOT NULL DEFAULT 0,
            `starts_at` VARCHAR(20) NOT NULL DEFAULT '',
            `ends_at` VARCHAR(20) NOT NULL DEFAULT '',
            `active` TINYINT(1) NOT NULL DEFAULT 1,
            `data` LONGTEXT NOT NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
        "CREATE TABLE IF NOT EXISTS `support_tickets` (
            `id` VARCHAR(120) NOT NULL PRIMARY KEY,
            `user_id` VARCHAR(120) NOT NULL DEFAULT '',
            `customer_name` VARCHAR(190) NOT NULL DEFAULT '',
            `subject` VARCHAR(255) NOT NULL,
            `order_id` VARCHAR(120) NOT NULL DEFAULT '',
            `status` VARCHAR(40) NOT NULL DEFAULT 'open',
            `created_at` VARCHAR(64) NOT NULL DEFAULT '',
            `data` LONGTEXT NOT NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
        "CREATE TABLE IF NOT EXISTS `reviews` (
            `id` VARCHAR(120) NOT NULL PRIMARY KEY,
            `product_id` VARCHAR(120) NOT NULL,
            `order_id` VARCHAR(120) NOT NULL,
            `user_id` VARCHAR(120) NOT NULL,
            `user_name` VARCHAR(190) NOT NULL DEFAULT '',
            `rating` INT NOT NULL DEFAULT 5,
            `comment` TEXT NULL,
            `created_at` VARCHAR(64) NOT NULL DEFAULT '',
            `data` LONGTEXT NOT NULL,
            KEY `idx_reviews_product` (`product_id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
        "CREATE TABLE IF NOT EXISTS `stock_movements` (
            `id` VARCHAR(120) NOT NULL PRIMARY KEY,
            `product_id` VARCHAR(120) NOT NULL,
            `product_name` VARCHAR(220) NOT NULL DEFAULT '',
            `delta` INT NOT NULL DEFAULT 0,
            `stock_after` INT NOT NULL DEFAULT 0,
            `reason` VARCHAR(255) NOT NULL DEFAULT '',
            `actor` VARCHAR(190) NOT NULL DEFAULT '',
            `created_at` VARCHAR(64) NOT NULL DEFAULT '',
            `data` LONGTEXT NOT NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
        "CREATE TABLE IF NOT EXISTS `audit_logs` (
            `id` VARCHAR(120) NOT NULL PRIMARY KEY,
            `actor` VARCHAR(190) NOT NULL DEFAULT '',
            `actor_id` VARCHAR(120) NOT NULL DEFAULT '',
            `action` VARCHAR(120) NOT NULL,
            `entity` VARCHAR(120) NOT NULL DEFAULT '',
            `note` TEXT NULL,
            `created_at` VARCHAR(64) NOT NULL DEFAULT '',
            `data` LONGTEXT NOT NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
        "CREATE TABLE IF NOT EXISTS `uploads` (
            `id` VARCHAR(120) NOT NULL PRIMARY KEY,
            `user_id` VARCHAR(120) NOT NULL,
            `kind` VARCHAR(40) NOT NULL,
            `order_id` VARCHAR(120) NOT NULL DEFAULT '',
            `mime` VARCHAR(80) NOT NULL DEFAULT '',
            `extension` VARCHAR(16) NOT NULL DEFAULT '',
            `created_at` VARCHAR(64) NOT NULL DEFAULT '',
            `data` LONGTEXT NOT NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
        "CREATE TABLE IF NOT EXISTS `notifications` (
            `id` VARCHAR(120) NOT NULL PRIMARY KEY,
            `user_id` VARCHAR(120) NOT NULL,
            `title` VARCHAR(220) NOT NULL,
            `message` TEXT NULL,
            `is_read` TINYINT(1) NOT NULL DEFAULT 0,
            `order_id` VARCHAR(120) NOT NULL DEFAULT '',
            `created_at` VARCHAR(64) NOT NULL DEFAULT '',
            `data` LONGTEXT NOT NULL,
            KEY `idx_notifications_user` (`user_id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
    ];
    foreach ($statements as $sql) {
        $db->exec($sql);
    }
}

function gk_db(): PDO {
    static $db;
    if ($db instanceof PDO) return $db;
    $isolated = getenv('GEARKITA_DATA_DIR') && getenv('GEARKITA_FORCE_MYSQL') !== '1';
    $driver = getenv('GEARKITA_DB_DRIVER') ?: ($isolated ? 'sqlite' : 'mysql');
    $options=[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC,PDO::ATTR_EMULATE_PREPARES=>false];
    if ($driver === 'mysql') {
        $configPath=getenv('GEARKITA_DB_CONFIG') ?: '/Applications/XAMPP/xamppfiles/etc/gearkita/database.php';
        $config=is_file($configPath)?require $configPath:[];
        if(!is_array($config))throw new RuntimeException('Invalid database configuration');
        $name=getenv('GEARKITA_DB_NAME')?:($config['database']??'ecommerce');
        if(!preg_match('/^[a-zA-Z0-9_]{1,64}$/',$name))throw new RuntimeException('Invalid database name');
        $user=getenv('GEARKITA_DB_USER')?:($config['user']??'');
        if($user==='')gk_fail('Konfigurasi database belum tersedia.',503,'UNSAFE_CONFIGURATION');
        $password=getenv('GEARKITA_DB_PASS');if($password===false)$password=$config['password']??'';
        $socket=getenv('GEARKITA_DB_SOCKET')?:($config['socket']??'/Applications/XAMPP/xamppfiles/var/mysql/mysql.sock');
        $initialize=getenv('GEARKITA_DB_INITIALIZE')==='1';
        if(gk_production()&&($user==='root'||$password===''||$initialize))gk_fail('Konfigurasi database produksi belum aman.',503,'UNSAFE_CONFIGURATION');
        try {
            $pdo=new PDO('mysql:unix_socket='.$socket.';dbname='.$name.';charset=utf8mb4',$user,$password,$options);
            $pdo->exec("SET time_zone = '+08:00'");
            if($initialize){
                if(PHP_SAPI!=='cli'&&PHP_SAPI!=='cli-server')throw new RuntimeException('Run migrations from CLI');
                gk_mysql_schema($pdo);require_once __DIR__.'/seed.php';gk_seed($pdo);
            }
            if(!$pdo->query("SELECT 1 FROM records WHERE collection='settings' AND id='main'")->fetchColumn())throw new RuntimeException('Database requires initialization');
            return $db=$pdo;
        } catch(Throwable $error) {
            error_log('GearKita database unavailable: '.get_class($error));
            gk_fail('Database tidak tersedia. Hubungi pengelola.',503,'DATABASE_UNAVAILABLE');
        }
    }
    if($driver!=='sqlite'||!$isolated||gk_production())gk_fail('Konfigurasi database tidak valid.',503,'UNSAFE_CONFIGURATION');
    // Explicit isolated tests only. A failed MySQL connection never switches databases.
    $db=new PDO('sqlite:'.gk_data_dir().'/gearkita.sqlite',null,null,$options);
    $db->exec('PRAGMA busy_timeout=10000; PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL;');
    $db->exec('CREATE TABLE IF NOT EXISTS records (collection TEXT NOT NULL,id TEXT NOT NULL,data TEXT NOT NULL,PRIMARY KEY(collection,id)); CREATE TABLE IF NOT EXISTS reservations (id TEXT PRIMARY KEY,order_id TEXT NOT NULL,unit_id TEXT NOT NULL,start_date TEXT NOT NULL,end_date TEXT NOT NULL,start_time TEXT DEFAULT "00:00",end_time TEXT DEFAULT "23:59"); CREATE INDEX IF NOT EXISTS reservation_unit_dates ON reservations(unit_id,start_date,end_date); CREATE TABLE IF NOT EXISTS idempotency (user_id TEXT NOT NULL,`key` TEXT NOT NULL,payload_hash TEXT NOT NULL,order_id TEXT NOT NULL,PRIMARY KEY(user_id,`key`));');
    chmod(gk_data_dir().'/gearkita.sqlite',0600);
    require_once __DIR__.'/seed.php';gk_seed($db);return $db;
}

function gk_sync_mysql_table(PDO $db, string $collection, array $r): void {
    if (!gk_is_mysql($db)) return;
    $json = gk_json($r);
    switch ($collection) {
        case 'settings':
            $st = $db->prepare('INSERT INTO `settings` (`id`,`shop_name`,`tagline`,`address`,`phone`,`email`,`hours`,`pickup_hours`,`rental_buffer_days`,`bank_name`,`bank_account`,`bank_holder`,`privacy_retention_days`,`data`) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE `shop_name`=VALUES(`shop_name`),`tagline`=VALUES(`tagline`),`address`=VALUES(`address`),`phone`=VALUES(`phone`),`email`=VALUES(`email`),`hours`=VALUES(`hours`),`pickup_hours`=VALUES(`pickup_hours`),`rental_buffer_days`=VALUES(`rental_buffer_days`),`bank_name`=VALUES(`bank_name`),`bank_account`=VALUES(`bank_account`),`bank_holder`=VALUES(`bank_holder`),`privacy_retention_days`=VALUES(`privacy_retention_days`),`data`=VALUES(`data`)');
            $st->execute([$r['id'] ?? 'main', $r['shopName'] ?? 'GearKita', $r['tagline'] ?? '', $r['address'] ?? '', $r['phone'] ?? '', $r['email'] ?? '', $r['hours'] ?? '', $r['pickupHours'] ?? '', (int)($r['rentalBufferDays'] ?? 1), $r['bankName'] ?? '', $r['bankAccount'] ?? '', $r['bankHolder'] ?? '', (int)($r['privacyRetentionDays'] ?? 90), $json]);
            break;
        case 'categories':
            $st = $db->prepare('INSERT INTO `categories` (`id`,`name`,`description`,`active`,`data`) VALUES (?,?,?,?,?) ON DUPLICATE KEY UPDATE `name`=VALUES(`name`),`description`=VALUES(`description`),`active`=VALUES(`active`),`data`=VALUES(`data`)');
            $st->execute([$r['id'], $r['name'] ?? '', $r['description'] ?? '', !empty($r['active']) ? 1 : 0, $json]);
            break;
        case 'users':
            $st = $db->prepare('INSERT INTO `users` (`id`,`name`,`email`,`phone`,`role`,`verification_status`,`nik_masked`,`birth_date`,`address`,`social_handle`,`instagram`,`facebook`,`google_email`,`active`,`created_at`,`data`) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE `name`=VALUES(`name`),`email`=VALUES(`email`),`phone`=VALUES(`phone`),`role`=VALUES(`role`),`verification_status`=VALUES(`verification_status`),`nik_masked`=VALUES(`nik_masked`),`birth_date`=VALUES(`birth_date`),`address`=VALUES(`address`),`social_handle`=VALUES(`social_handle`),`instagram`=VALUES(`instagram`),`facebook`=VALUES(`facebook`),`google_email`=VALUES(`google_email`),`active`=VALUES(`active`),`data`=VALUES(`data`)');
            $st->execute([$r['id'], $r['name'] ?? '', $r['email'] ?? '', $r['phone'] ?? '', $r['role'] ?? 'customer', $r['verificationStatus'] ?? 'unverified', $r['nikMasked'] ?? '', $r['birthDate'] ?? '', $r['address'] ?? '', $r['socialHandle'] ?? '', $r['instagram'] ?? '', $r['facebook'] ?? '', $r['googleEmail'] ?? ($r['email'] ?? ''), ($r['active'] ?? true) ? 1 : 0, $r['createdAt'] ?? gk_now(), $json]);
            break;
        case 'products':
            $st = $db->prepare('INSERT INTO `products` (`id`,`name`,`kind`,`category`,`subcategory`,`brand`,`price`,`deposit`,`stock`,`unit_count`,`is_package`,`image`,`active`,`sort_order`,`data`) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE `name`=VALUES(`name`),`kind`=VALUES(`kind`),`category`=VALUES(`category`),`subcategory`=VALUES(`subcategory`),`brand`=VALUES(`brand`),`price`=VALUES(`price`),`deposit`=VALUES(`deposit`),`stock`=VALUES(`stock`),`unit_count`=VALUES(`unit_count`),`is_package`=VALUES(`is_package`),`image`=VALUES(`image`),`active`=VALUES(`active`),`sort_order`=VALUES(`sort_order`),`data`=VALUES(`data`)');
            $st->execute([$r['id'], $r['name'] ?? '', $r['kind'] ?? 'rental', $r['category'] ?? 'kamera', $r['subcategory'] ?? '', $r['brand'] ?? '', (int)($r['price'] ?? 0), (int)($r['deposit'] ?? 0), (int)($r['stock'] ?? 0), (int)($r['unitCount'] ?? 0), !empty($r['isPackage']) ? 1 : 0, $r['image'] ?? '', ($r['active'] ?? true) ? 1 : 0, (int)($r['sort'] ?? 0), $json]);
            break;
        case 'units':
            $st = $db->prepare('INSERT INTO `rental_units` (`id`,`product_id`,`serial_number`,`status`,`condition_note`,`data`) VALUES (?,?,?,?,?,?) ON DUPLICATE KEY UPDATE `product_id`=VALUES(`product_id`),`serial_number`=VALUES(`serial_number`),`status`=VALUES(`status`),`condition_note`=VALUES(`condition_note`),`data`=VALUES(`data`)');
            $st->execute([$r['id'], $r['productId'] ?? '', $r['serial'] ?? '', $r['status'] ?? 'available', $r['condition'] ?? '', $json]);
            break;
        case 'orders':
            $st = $db->prepare('INSERT INTO `orders` (`id`,`user_id`,`customer_name`,`type`,`status`,`payment_status`,`subtotal`,`deposit`,`total`,`delivery`,`start_date`,`end_date`,`created_at`,`data`) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE `customer_name`=VALUES(`customer_name`),`status`=VALUES(`status`),`payment_status`=VALUES(`payment_status`),`subtotal`=VALUES(`subtotal`),`deposit`=VALUES(`deposit`),`total`=VALUES(`total`),`delivery`=VALUES(`delivery`),`start_date`=VALUES(`start_date`),`end_date`=VALUES(`end_date`),`data`=VALUES(`data`)');
            $st->execute([$r['id'], $r['userId'] ?? '', $r['customerName'] ?? '', $r['type'] ?? 'rental', $r['status'] ?? 'pending_payment', $r['paymentStatus'] ?? 'unpaid', (int)($r['subtotal'] ?? 0), (int)($r['deposit'] ?? 0), (int)($r['total'] ?? 0), $r['delivery'] ?? 'pickup', $r['startDate'] ?? '', $r['endDate'] ?? '', $r['createdAt'] ?? gk_now(), $json]);
            break;
        case 'verifications':
            $st = $db->prepare('INSERT INTO `verifications` (`id`,`user_id`,`name`,`email`,`phone`,`nik_masked`,`birth_date`,`address`,`social_handle`,`instagram`,`facebook`,`google_email`,`status`,`note`,`submitted_at`,`reviewed_at`,`data`) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE `name`=VALUES(`name`),`email`=VALUES(`email`),`phone`=VALUES(`phone`),`nik_masked`=VALUES(`nik_masked`),`birth_date`=VALUES(`birth_date`),`address`=VALUES(`address`),`social_handle`=VALUES(`social_handle`),`instagram`=VALUES(`instagram`),`facebook`=VALUES(`facebook`),`google_email`=VALUES(`google_email`),`status`=VALUES(`status`),`note`=VALUES(`note`),`reviewed_at`=VALUES(`reviewed_at`),`data`=VALUES(`data`)');
            $st->execute([$r['id'], $r['userId'] ?? '', $r['name'] ?? '', $r['email'] ?? '', $r['phone'] ?? '', $r['nikMasked'] ?? '', $r['birthDate'] ?? '', $r['address'] ?? '', $r['socialHandle'] ?? '', $r['instagram'] ?? '', $r['facebook'] ?? '', $r['googleEmail'] ?? '', $r['status'] ?? 'pending', $r['note'] ?? '', $r['submittedAt'] ?? gk_now(), $r['reviewedAt'] ?? '', $json]);
            break;
        case 'payments':
            $st = $db->prepare('INSERT INTO `payments` (`id`,`order_id`,`user_id`,`customer_name`,`amount`,`reference`,`status`,`created_at`,`data`) VALUES (?,?,?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE `amount`=VALUES(`amount`),`reference`=VALUES(`reference`),`status`=VALUES(`status`),`data`=VALUES(`data`)');
            $st->execute([$r['id'], $r['orderId'] ?? '', $r['userId'] ?? '', $r['customerName'] ?? '', (int)($r['amount'] ?? 0), $r['reference'] ?? '', $r['status'] ?? 'pending', $r['createdAt'] ?? gk_now(), $json]);
            break;
        case 'promos':
            $st = $db->prepare('INSERT INTO `promos` (`id`,`code`,`title`,`kind`,`discount`,`starts_at`,`ends_at`,`active`,`data`) VALUES (?,?,?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE `code`=VALUES(`code`),`title`=VALUES(`title`),`kind`=VALUES(`kind`),`discount`=VALUES(`discount`),`starts_at`=VALUES(`starts_at`),`ends_at`=VALUES(`ends_at`),`active`=VALUES(`active`),`data`=VALUES(`data`)');
            $st->execute([$r['id'], $r['code'] ?? '', $r['title'] ?? '', $r['kind'] ?? 'percent', (int)($r['discount'] ?? 0), $r['startsAt'] ?? '', $r['endsAt'] ?? '', ($r['active'] ?? true) ? 1 : 0, $json]);
            break;
        case 'support':
            $st = $db->prepare('INSERT INTO `support_tickets` (`id`,`user_id`,`customer_name`,`subject`,`order_id`,`status`,`created_at`,`data`) VALUES (?,?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE `subject`=VALUES(`subject`),`status`=VALUES(`status`),`data`=VALUES(`data`)');
            $st->execute([$r['id'], $r['userId'] ?? '', $r['customerName'] ?? '', $r['subject'] ?? '', $r['orderId'] ?? '', $r['status'] ?? 'open', $r['createdAt'] ?? gk_now(), $json]);
            break;
        case 'reviews':
            $st = $db->prepare('INSERT INTO `reviews` (`id`,`product_id`,`order_id`,`user_id`,`user_name`,`rating`,`comment`,`created_at`,`data`) VALUES (?,?,?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE `rating`=VALUES(`rating`),`comment`=VALUES(`comment`),`data`=VALUES(`data`)');
            $st->execute([$r['id'], $r['productId'] ?? '', $r['orderId'] ?? '', $r['userId'] ?? '', $r['userName'] ?? $r['name'] ?? '', (int)($r['rating'] ?? 5), $r['comment'] ?? '', $r['createdAt'] ?? gk_now(), $json]);
            break;
        case 'stockMovements':
            $st = $db->prepare('INSERT INTO `stock_movements` (`id`,`product_id`,`product_name`,`delta`,`stock_after`,`reason`,`actor`,`created_at`,`data`) VALUES (?,?,?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE `data`=VALUES(`data`)');
            $st->execute([$r['id'], $r['productId'] ?? '', $r['productName'] ?? '', (int)($r['delta'] ?? $r['quantity'] ?? 0), (int)($r['stockAfter'] ?? $r['after'] ?? 0), $r['reason'] ?? '', $r['actor'] ?? '', $r['createdAt'] ?? gk_now(), $json]);
            break;
        case 'audit':
            $st = $db->prepare('INSERT INTO `audit_logs` (`id`,`actor`,`actor_id`,`action`,`entity`,`note`,`created_at`,`data`) VALUES (?,?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE `data`=VALUES(`data`)');
            $st->execute([$r['id'], $r['actor'] ?? '', $r['actorId'] ?? '', $r['action'] ?? '', $r['entity'] ?? '', $r['note'] ?? '', $r['createdAt'] ?? gk_now(), $json]);
            break;
        case 'uploads':
            $st = $db->prepare('INSERT INTO `uploads` (`id`,`user_id`,`kind`,`order_id`,`mime`,`extension`,`created_at`,`data`) VALUES (?,?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE `data`=VALUES(`data`)');
            $st->execute([$r['id'], $r['userId'] ?? '', $r['kind'] ?? '', $r['orderId'] ?? '', $r['mime'] ?? '', $r['extension'] ?? '', $r['createdAt'] ?? gk_now(), $json]);
            break;
        case 'notifications':
            $st = $db->prepare('INSERT INTO `notifications` (`id`,`user_id`,`title`,`message`,`is_read`,`order_id`,`created_at`,`data`) VALUES (?,?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE `is_read`=VALUES(`is_read`),`data`=VALUES(`data`)');
            $st->execute([$r['id'], $r['userId'] ?? '', $r['title'] ?? '', $r['message'] ?? '', !empty($r['read']) ? 1 : 0, $r['orderId'] ?? '', $r['createdAt'] ?? gk_now(), $json]);
            break;
    }
}

function gk_get(string $collection, string $id): ?array {
    $st = gk_db()->prepare('SELECT data FROM records WHERE collection=? AND id=?');
    $st->execute([$collection, $id]);
    $row = $st->fetchColumn();
    return $row === false ? null : json_decode((string)$row, true, 512, JSON_THROW_ON_ERROR);
}

function gk_all(string $collection): array {
    $db = gk_db();
    $orderCol = gk_is_mysql($db) ? 'seq' : 'rowid';
    $st = $db->prepare("SELECT data FROM records WHERE collection=? ORDER BY {$orderCol} DESC");
    $st->execute([$collection]);
    return array_map(fn($r) => json_decode((string)$r['data'], true, 512, JSON_THROW_ON_ERROR), $st->fetchAll());
}

function gk_put(string $collection, array $record): array {
    $db = gk_db();
    $json = gk_json($record);
    if (gk_is_mysql($db)) {
        $st = $db->prepare('INSERT INTO records(collection,id,data) VALUES(?,?,?) ON DUPLICATE KEY UPDATE data=VALUES(data)');
        $st->execute([$collection, $record['id'], $json]);
        gk_sync_mysql_table($db, $collection, $record);
    } else {
        $st = $db->prepare('INSERT INTO records(collection,id,data) VALUES(?,?,?) ON CONFLICT(collection,id) DO UPDATE SET data=excluded.data');
        $st->execute([$collection, $record['id'], $json]);
    }
    return $record;
}

function gk_remove(string $collection, string $id): void {
    $db = gk_db();
    $st = $db->prepare('DELETE FROM records WHERE collection=? AND id=?');
    $st->execute([$collection, $id]);
    if (gk_is_mysql($db)) {
        $tableMap = ['settings'=>'settings','categories'=>'categories','users'=>'users','products'=>'products','units'=>'rental_units','orders'=>'orders','verifications'=>'verifications','payments'=>'payments','promos'=>'promos','support'=>'support_tickets','reviews'=>'reviews','stockMovements'=>'stock_movements','audit'=>'audit_logs','uploads'=>'uploads','notifications'=>'notifications'];
        if (isset($tableMap[$collection])) {
            $del = $db->prepare("DELETE FROM `{$tableMap[$collection]}` WHERE `id`=?");
            $del->execute([$id]);
        }
    }
}

function gk_tx(callable $fn): mixed {
    static $depth = 0;
    if ($depth > 0) return $fn();
    $db = gk_db();
    $mysql = gk_is_mysql($db);
    $lock = null;
    if ($mysql) {
        // Serialize read-check-write operations across Apache workers, including package units.
        // Lock names are scoped to the database; unrelated projects remain independent.
        $lock = 'gearkita:' . hash('sha256', (string)$db->query('SELECT DATABASE()')->fetchColumn());
        $lock = substr($lock,0,64);
        $st = $db->prepare('SELECT GET_LOCK(?, 10)');$st->execute([$lock]);
        if ((int)$st->fetchColumn() !== 1) gk_fail('Transaksi sedang sibuk. Silakan coba kembali.',503,'DATABASE_BUSY');
    }
    $started=false;
    try {
        if ($mysql) $db->beginTransaction(); else $db->exec('BEGIN IMMEDIATE');
        $started=true;$depth++;
        $out=$fn();
        if ($mysql) $db->commit(); else $db->exec('COMMIT');
        return $out;
    } catch (Throwable $e) {
        if ($started) {
            if ($mysql && $db->inTransaction()) $db->rollBack();
            elseif (!$mysql) $db->exec('ROLLBACK');
        }
        throw $e;
    } finally {
        if ($started) $depth--;
        if ($lock !== null) {$st=$db->prepare('SELECT RELEASE_LOCK(?)');$st->execute([$lock]);}
    }
}

function gk_settings(): array { $s=gk_get('settings','main')??[];unset($s['id']);$s['demoMode']=gk_demo();return $s; }
function gk_demo(): bool { $v=getenv('GEARKITA_DEMO_MODE'); return $v === false ? !gk_production() : $v === '1'; }
function gk_session(): void {
    if(session_status()!==PHP_SESSION_ACTIVE){
        ini_set('session.use_strict_mode','1');ini_set('session.use_only_cookies','1');
        ini_set('session.use_trans_sid','0');
        ini_set('session.gc_maxlifetime','28800');
        $sessions = gk_data_dir() . '/sessions';
        if (!is_dir($sessions) && !mkdir($sessions,0700,true) && !is_dir($sessions)) throw new RuntimeException('Session storage unavailable');
        session_save_path($sessions);
        session_name('GEARKITASESSID');
        $script=$_SERVER['SCRIPT_NAME']??'/index.php';
        $cookiePath=str_contains($script,'/api/')?substr($script,0,strpos($script,'/api/')+1):rtrim(dirname($script),'/').'/';
        if($cookiePath==='./')$cookiePath='/';
        session_set_cookie_params(['httponly'=>true,'secure'=>!empty($_SERVER['HTTPS'])&&$_SERVER['HTTPS']!=='off','samesite'=>'Lax','path'=>$cookiePath]);
        session_start();
    }
    if (isset($_SESSION['userId'])) {
        $now=time();
        if ($now-($_SESSION['lastActivity']??0)>1800 || $now-($_SESSION['authenticatedAt']??0)>28800) gk_session_clear();
        else $_SESSION['lastActivity']=$now;
    }
    if(empty($_SESSION['csrf'])) $_SESSION['csrf']=bin2hex(random_bytes(32));
}
function gk_public_user(array $u): array {return array_intersect_key($u,array_flip(['id','name','email','phone','role','verificationStatus','address','birthDate','nikMasked','socialHandle','instagram','facebook','googleEmail','verificationNote','active','demoIdentity','createdAt']));}
function gk_user(bool $required=true): ?array {
    gk_session();
    $u=isset($_SESSION['userId'])?gk_get('users',$_SESSION['userId']):null;
    if ($u && (!($u['active']??true) || !hash_equals(gk_auth_stamp($u),$_SESSION['authStamp']??'') || (!gk_demo() && str_starts_with($u['id'],'demo-')))) {
        $u=null;gk_session_clear();
    }
    if(!$u && $required)gk_fail('Silakan masuk terlebih dahulu.',401,'AUTH_REQUIRED');
    return $u;
}
function gk_role(array $roles): array { $u=gk_user();if(!in_array($u['role'],$roles,true))gk_fail('Anda tidak memiliki akses untuk tindakan ini.',403,'FORBIDDEN');return $u; }
function gk_verified(): array { $u=gk_user();if($u['verificationStatus']!=='verified')gk_fail('Verifikasi identitas diperlukan sebelum transaksi.',403,'VERIFICATION_REQUIRED');return $u; }
function gk_text(array $p,string $key,int $min=0,int $max=2000): string { $v=$p[$key]??'';if(!is_string($v))gk_fail("Format $key tidak valid.");$v=trim($v);$len=mb_strlen($v);if($len<$min||$len>$max)gk_fail("$key harus berisi $min sampai $max karakter.");return $v; }
function gk_integer(mixed $v,int $min=0,int $max=1000000000): int {if(filter_var($v,FILTER_VALIDATE_INT)===false||(int)$v<$min||(int)$v>$max)gk_fail("Angka harus bulat antara $min dan $max.");return (int)$v;}
function gk_date(string $value,bool $future=true): DateTimeImmutable { $d=DateTimeImmutable::createFromFormat('!Y-m-d',$value);if(!$d||$d->format('Y-m-d')!==$value)gk_fail('Gunakan tanggal kalender yang valid (YYYY-MM-DD).');if($future&&$value<date('Y-m-d'))gk_fail('Tanggal tidak boleh sudah berlalu.');return $d; }
function gk_dates(string $start,string $end,bool $future=true): int {$a=gk_date($start,$future);$b=gk_date($end,$future);if($b<$a)gk_fail('Tanggal selesai harus setelah atau sama dengan tanggal mulai.');$days=(int)$a->diff($b)->days+1;if($days>365)gk_fail('Durasi sewa maksimal 365 hari.');return $days;}
function gk_product(string $id): array {$p=gk_get('products',$id);if(!$p||!$p['active']||!gk_category_visible($p['category']))gk_fail('Produk tidak tersedia.',404,'NOT_FOUND');return $p;}
function gk_products(): array { $products=array_values(array_filter(gk_all('products'),fn($p)=>$p['active']&&gk_category_visible($p['category'])));usort($products,fn($a,$b)=>($a['sort']??0)<=>($b['sort']??0));return $products; }
function gk_notify(string $uid,string $title,string $message,?string $orderId=null): void {gk_put('notifications',['id'=>gk_id('n'),'userId'=>$uid,'title'=>$title,'message'=>$message,'read'=>false,'createdAt'=>gk_now(),'orderId'=>$orderId]);}
function gk_audit(string $action,string $entity,string $note=''): void {$u=gk_user();gk_put('audit',['id'=>gk_id('audit'),'actor'=>$u['name'],'actorId'=>$u['id'],'action'=>$action,'entity'=>$entity,'createdAt'=>gk_now(),'note'=>$note]);}
function gk_notifications(string $uid): array {return array_values(array_filter(gk_all('notifications'),fn($n)=>$n['userId']===$uid));}
function gearkita_bootstrap(): array {gk_session();gk_db();$u=gk_user(false);return ['user'=>$u?gk_public_user($u):null,'csrf'=>$_SESSION['csrf'],'products'=>gk_products(),'appearance'=>gk_appearance(),'settings'=>gk_settings(),'categories'=>array_values(array_filter(gk_all('categories'),fn($c)=>in_array($c['id'],gk_pillars(),true)&&($c['active']??true))),'subcategories'=>array_values(array_filter(gk_all('categories'),fn($c)=>!in_array($c['id'],gk_pillars(),true)&&gk_category_visible($c['id']))),'favorites'=>$u?($u['favorites']??[]):[],'notifications'=>$u?gk_notifications($u['id']):[]];}
function gk_rental_packages(array|int|float $productOrPrice, bool $onlyEnabled = false): array {
    if (is_array($productOrPrice)) {
        $p = (int)($productOrPrice['price'] ?? 0);
        $rates = $productOrPrice['rentalRates'] ?? [];
    } else {
        $p = (int)$productOrPrice;
        $rates = [];
    }
    $definitions = [
        '6h' => ['id' => '6h', 'name' => '6 Jam', 'durationHours' => 6, 'isDays' => false, 'days' => 0, 'defaultPrice' => (int) round($p * 0.50), 'label' => '6 Jam', 'badge' => 'Sewa Singkat'],
        '12h' => ['id' => '12h', 'name' => '12 Jam', 'durationHours' => 12, 'isDays' => false, 'days' => 0, 'defaultPrice' => (int) round($p * 0.70), 'label' => '12 Jam', 'badge' => 'Setengah Hari'],
        '18h' => ['id' => '18h', 'name' => '18 Jam', 'durationHours' => 18, 'isDays' => false, 'days' => 0, 'defaultPrice' => (int) round($p * 0.85), 'label' => '18 Jam', 'badge' => 'Fleksibel'],
        '24h' => ['id' => '24h', 'name' => '24 Jam (1 Hari)', 'durationHours' => 24, 'isDays' => true, 'days' => 1, 'defaultPrice' => $p, 'label' => '24 Jam (1 Hari)', 'badge' => 'Populer'],
        '2d' => ['id' => '2d', 'name' => '2 Hari', 'durationHours' => 48, 'isDays' => true, 'days' => 2, 'defaultPrice' => $p * 2, 'label' => '2 Hari (48 Jam)', 'badge' => 'Hemat'],
        'custom' => ['id' => 'custom', 'name' => 'Seterusnya (>2 Hari)', 'durationHours' => 72, 'isDays' => true, 'days' => 3, 'defaultPrice' => $p, 'label' => 'Seterusnya (>2 Hari)', 'badge' => 'Pilih Hari'],
    ];
    $hasConfig = !empty($rates) && is_array($rates);
    $result = [];
    foreach ($definitions as $k => $def) {
        $enabled = true;
        $price = $def['defaultPrice'];
        if ($hasConfig && isset($rates[$k]) && is_array($rates[$k])) {
            $enabled = !empty($rates[$k]['enabled']);
            if (isset($rates[$k]['price']) && (int)$rates[$k]['price'] > 0) {
                $price = (int)$rates[$k]['price'];
            }
        }
        $row = $def;
        $row['price'] = $price;
        $row['enabled'] = $enabled;
        unset($row['defaultPrice']);
        if (!$onlyEnabled || $enabled) {
            $result[$k] = $row;
        }
    }
    if ($onlyEnabled && empty($result)) {
        $row = $definitions['24h'];
        $row['price'] = $p;
        $row['enabled'] = true;
        unset($row['defaultPrice']);
        $result['24h'] = $row;
    }
    return $result;
}

function gk_rental_price(array|int|float $productOrPrice, string $package = '', int $days = 1, int $durationHours = 0): int {
    $pkgs = gk_rental_packages($productOrPrice, false);
    $basePrice = is_array($productOrPrice) ? (int)($productOrPrice['price'] ?? 0) : (int)$productOrPrice;
    $dailyRate = $pkgs['24h']['price'] ?? $basePrice;

    if ($package === '6h' || $durationHours === 6) return (int)($pkgs['6h']['price'] ?? round($dailyRate * 0.50));
    if ($package === '12h' || $durationHours === 12) return (int)($pkgs['12h']['price'] ?? round($dailyRate * 0.70));
    if ($package === '18h' || $durationHours === 18) return (int)($pkgs['18h']['price'] ?? round($dailyRate * 0.85));
    if ($package === '24h' || $durationHours === 24 || ($package === '' && $days === 1)) return (int)($pkgs['24h']['price'] ?? $dailyRate);
    if ($package === '2d' || $durationHours === 48 || ($package === '' && $days === 2)) return (int)($pkgs['2d']['price'] ?? ($dailyRate * 2));
    if ($package === 'custom' || $days > 2) {
        $perDay = (isset($pkgs['custom']['price']) && $pkgs['custom']['price'] > 0) ? (int)$pkgs['custom']['price'] : $dailyRate;
        if ($perDay <= 0) $perDay = $dailyRate;
        return (int)($perDay * max(1, $days));
    }
    if ($days > 0) return (int)($dailyRate * $days);
    return $dailyRate;
}

function gk_units_available(string $productId, string $start, string $end, string $excludeOrder = '', string $startTime = '', string $endTime = '', int $durationHours = 0): array {
    $buffer = (int)gk_settings()['rentalBufferDays'];
    if ($startTime !== '') {
        $cleanStartTime = preg_match('/^\d{2}:\d{2}$/', $startTime) ? $startTime : '09:00';
        $reqStartObj = new DateTimeImmutable("$start $cleanStartTime:00");
        if ($endTime !== '' && preg_match('/^\d{2}:\d{2}$/', $endTime)) {
            $reqEndObj = new DateTimeImmutable("$end $endTime:00");
        } elseif ($durationHours > 0) {
            $reqEndObj = $reqStartObj->modify("+$durationHours hours");
        } else {
            $reqEndObj = new DateTimeImmutable("$end 21:00:00");
        }
        $reqStartStr = $reqStartObj->format('Y-m-d H:i:s');
        $reqEndStr = $reqEndObj->format('Y-m-d H:i:s');
        $minDate = $reqStartObj->modify("-2 days")->format('Y-m-d');
        $maxDate = $reqEndObj->modify("+2 days")->format('Y-m-d');
        $st = gk_db()->prepare('SELECT unit_id, start_date, end_date, start_time, end_time FROM reservations WHERE start_date<=? AND end_date>=? AND order_id<>?');
        $st->execute([$maxDate, $minDate, $excludeOrder]);
        $rows = $st->fetchAll();
        $blocked = [];
        foreach ($rows as $r) {
            $rStart = $r['start_date'];
            $rEnd = $r['end_date'];
            $rStartTime = !empty($r['start_time']) && $r['start_time'] !== '00:00' ? $r['start_time'] : '00:00';
            $rEndTime = !empty($r['end_time']) && $r['end_time'] !== '23:59' ? $r['end_time'] : '23:59';
            $rStartDateTime = "$rStart $rStartTime:00";
            $rEndDateTime = "$rEnd $rEndTime:00";
            if ($rStartTime !== '00:00' || $rEndTime !== '23:59') {
                $rBlockedEndDateTime = (new DateTimeImmutable($rEndDateTime))->modify("+1 hour")->format('Y-m-d H:i:s');
            } else {
                $rBlockedEndDateTime = (new DateTimeImmutable("$rEnd 23:59:59"))->modify("+$buffer days")->format('Y-m-d H:i:s');
            }
            if ($reqStartStr < $rBlockedEndDateTime && $reqEndStr > $rStartDateTime) {
                $blocked[$r['unit_id']] = true;
            }
        }
        return array_values(array_filter(gk_all('units'), fn($u) => $u['productId'] === $productId && $u['status'] === 'available' && !isset($blocked[$u['id']])));
    }
    $blockedEnd = gk_date($end, false)->modify("+$buffer days")->format('Y-m-d');
    $st = gk_db()->prepare('SELECT DISTINCT unit_id FROM reservations WHERE start_date<=? AND end_date>=? AND order_id<>?');
    $st->execute([$blockedEnd, $start, $excludeOrder]);
    $blocked = $st->fetchAll(PDO::FETCH_COLUMN);
    return array_values(array_filter(gk_all('units'), fn($u) => $u['productId'] === $productId && $u['status'] === 'available' && !in_array($u['id'], $blocked, true)));
}

function gk_components(array $p): array { return !empty($p['isPackage']) ? ($p['components'] ?? []) : [['productId' => $p['id'], 'quantity' => 1]]; }

function gk_available_count(array $p, string $start, string $end, string $excludeOrder = '', string $startTime = '', string $endTime = '', int $durationHours = 0): int {
    $count = PHP_INT_MAX;
    foreach (gk_components($p) as $c) {
        $count = min($count, intdiv(count(gk_units_available($c['productId'], $start, $end, $excludeOrder, $startTime, $endTime, $durationHours)), (int)$c['quantity']));
    }
    return $count === PHP_INT_MAX ? 0 : $count;
}

function gk_availability(array $q): array {
    $p = gk_product(gk_text($q, 'productId', 1, 100));
    if ($p['kind'] !== 'rental') gk_fail('Kalender hanya untuk produk sewa.');
    $start = gk_text($q, 'startDate', 10, 10);
    gk_date($start, true);
    $package = isset($q['package']) && $q['package'] !== '' ? gk_text($q, 'package', 1, 20) : '';
    $startTime = isset($q['startTime']) && $q['startTime'] !== '' ? gk_text($q, 'startTime', 4, 8) : '';
    if ($startTime !== '' && !preg_match('/^(?:[01]\d|2[0-3]):[0-5]\d$/', $startTime)) {
        gk_fail('Format jam pengambilan tidak valid (HH:MM).');
    }
    $durationHours = isset($q['durationHours']) ? (int)$q['durationHours'] : 0;

    $allPkgs = gk_rental_packages($p, false);
    if ($package !== '') {
        if (!isset($allPkgs[$package])) gk_fail('Paket durasi sewa tidak dikenal.', 422, 'INVALID_PACKAGE');
        if (empty($allPkgs[$package]['enabled'])) {
            gk_fail('Pilihan durasi sewa ini tidak tersedia untuk produk ini.', 400, 'PACKAGE_NOT_AVAILABLE');
        }
        if ($package === 'custom') {
            $customDays = $durationHours >= 72 ? max(3, min(365, (int)ceil($durationHours / 24))) : 3;
            $durationHours = $customDays * 24;
        } else {
            $durationHours = (int)$allPkgs[$package]['durationHours'];
        }
    } elseif ($startTime !== '' && $durationHours > 0) {
        $durationHours = gk_integer($durationHours, 1, 365 * 24);
    }

    $cleanStartTime = $startTime !== '' ? $startTime : '09:00';
    if ($startTime !== '' && $durationHours > 0) {
        $startObj = new DateTimeImmutable("$start $cleanStartTime:00");
        $endObj = $startObj->modify("+$durationHours hours");
        $end = $endObj->format('Y-m-d');
        $endTime = $endObj->format('H:i');
        $days = max(1, (int)ceil($durationHours / 24));
        if ($package === '') {
            $inferred = match(true) {
                $durationHours === 6 => '6h',
                $durationHours === 12 => '12h',
                $durationHours === 18 => '18h',
                $durationHours === 24 => '24h',
                $durationHours === 48 => '2d',
                $days >= 3 => 'custom',
                default => '',
            };
            if ($inferred !== '' && empty($allPkgs[$inferred]['enabled'])) {
                gk_fail('Pilihan durasi sewa ini tidak tersedia untuk produk ini.', 400, 'PACKAGE_NOT_AVAILABLE');
            }
        }
    } else {
        $end = isset($q['endDate']) && $q['endDate'] !== '' ? gk_text($q, 'endDate', 10, 10) : $start;
        $endTime = isset($q['endTime']) && $q['endTime'] !== '' ? gk_text($q, 'endTime', 4, 8) : '';
        if ($endTime !== '' && !preg_match('/^(?:[01]\d|2[0-3]):[0-5]\d$/', $endTime)) {
            gk_fail('Format jam pengembalian tidak valid (HH:MM).');
        }
        $days = gk_dates($start, $end);
        if ($package === '') {
            $inferred = $days === 1 ? '24h' : ($days === 2 ? '2d' : 'custom');
            if (empty($allPkgs[$inferred]['enabled'])) {
                gk_fail('Pilihan durasi sewa ini tidak tersedia untuk produk ini.', 400, 'PACKAGE_NOT_AVAILABLE');
            }
        }
    }
    
    $quantity = gk_integer($q['quantity'] ?? 1, 1, 100);
    $count = gk_available_count($p, $start, $end, '', $startTime, $endTime, $durationHours);
    $unitPrice = gk_rental_price($p, $package, $days, $durationHours);
    $subtotal = $unitPrice * $quantity;
    $deposit = $p['deposit'] * $quantity;
    
    $pkgName = $allPkgs[$package]['name'] ?? ($durationHours ? "{$durationHours} Jam" : "{$days} Hari");
    
    $msg = $count >= $quantity
        ? ($startTime !== '' ? "Tersedia untuk paket $pkgName (Ambil: $cleanStartTime WITA – Kembali: $endTime WITA)." : 'Tersedia untuk tanggal ini.')
        : ($startTime !== '' ? "Unit penuh pada rentang jam tersebut. Coba pilih jam lain (unit otomatis siap disewa 1 jam setelah pelanggan lain selesai)." : 'Unit tidak cukup pada tanggal ini.');
        
    return [
        'available' => $count >= $quantity,
        'availableUnits' => $count,
        'days' => $days,
        'durationHours' => $durationHours,
        'package' => $package ?: '24h',
        'packageName' => $pkgName,
        'startDate' => $start,
        'endDate' => $end,
        'startTime' => $startTime ?: '09:00',
        'endTime' => $endTime ?: '15:00',
        'unitPrice' => $unitPrice,
        'subtotal' => $subtotal,
        'deposit' => $deposit,
        'total' => $subtotal + $deposit,
        'message' => $msg,
        'packages' => gk_rental_packages($p, true),
    ];
}
function gk_order(string $id,bool $staff=false): array {$u=gk_user();$o=gk_get('orders',$id);if(!$o)gk_fail('Pesanan tidak ditemukan.',404,'NOT_FOUND');if($o['userId']!==$u['id']){if(!$staff||!in_array($u['role'],['admin','finance',match($o['type']){'rental'=>'rental','sale'=>'sales','service'=>'technician'}],true))gk_fail('Pesanan ini bukan milik akun Anda.',403,'FORBIDDEN');}return $o;}
function gk_order_event(array $o,string $status,string $note=''): array {$o['status']=$status;$o['updatedAt']=gk_now();$o['events'][]=['status'=>$status,'note'=>$note,'at'=>gk_now()];gk_put('orders',$o);gk_notify($o['userId'],'Pesanan diperbarui',"Pesanan {$o['id']}: $status.",$o['id']);return $o;}
function gk_paid_amount(array $o): int {
    if(isset($o['paidAmount']))return (int)$o['paidAmount'];
    if(!in_array($o['paymentStatus'],['paid','refunded'],true))return 0;
    $unpaid=($o['extension']['status']??'')==='approved'&&($o['extension']['paymentStatus']??'')!=='paid'?($o['extension']['additionalAmount']??0):0;
    return max(0,(int)$o['total']-(int)$unpaid);
}
function gk_release(array $o): void { $st=gk_db()->prepare('DELETE FROM reservations WHERE order_id=?');$st->execute([$o['id']]);if($o['type']==='sale'&&!($o['stockReleased']??false)){foreach($o['items'] as $item){$p=gk_get('products',$item['productId']);$p['stock']+=$item['quantity'];gk_put('products',$p);}$o['stockReleased']=true;gk_put('orders',$o);} }
function gk_payload_hash(array $p): string { $sort=function(&$v) use (&$sort){if(is_array($v)){if(!array_is_list($v))ksort($v);foreach($v as &$x)$sort($x);}};$sort($p);return hash('sha256',gk_json($p)); }
function gk_idempotent(array $p,array $u,callable $fn): array {$key=gk_text($p,'idempotencyKey',1,150);$hash=gk_payload_hash($p);return gk_tx(function()use($p,$u,$key,$hash,$fn){$st=gk_db()->prepare('SELECT * FROM idempotency WHERE user_id=? AND `key`=?');$st->execute([$u['id'],$key]);$old=$st->fetch();if($old){if(!hash_equals($old['payload_hash'],$hash))gk_fail('Kunci transaksi sudah digunakan untuk data berbeda.',409,'IDEMPOTENCY_CONFLICT');return gk_get('orders',$old['order_id']);}$o=$fn();$st=gk_db()->prepare('INSERT INTO idempotency VALUES(?,?,?,?)');$st->execute([$u['id'],$key,$hash,$o['id']]);return $o;});}
function gk_identity_key(): string {
    $path=gk_data_dir().'/identity.key';
    $handle=fopen($path,'c+b');if(!$handle)throw new RuntimeException('Identity key unavailable');
    try {
        if(!flock($handle,LOCK_EX))throw new RuntimeException('Identity key lock failed');
        chmod($path,0600);$key=stream_get_contents($handle);
        if($key===''){$key=random_bytes(32);if(fwrite($handle,$key)!==32)throw new RuntimeException('Identity key write failed');fflush($handle);}
        if(strlen($key)!==32)throw new RuntimeException('Invalid identity key');
        return $key;
    } finally {flock($handle,LOCK_UN);fclose($handle);}
}
function gk_encrypt(string $value,string $context=''): string {
    $iv=random_bytes(12);$tag='';
    $encrypted=openssl_encrypt($value,'aes-256-gcm',gk_identity_key(),OPENSSL_RAW_DATA,$iv,$tag,$context);
    if($encrypted===false)throw new RuntimeException('Encryption failed');
    return base64_encode($iv.$tag.$encrypted);
}
function gk_decrypt(string $value,string $context=''): string {
    $data=base64_decode($value,true);
    if($data===false||strlen($data)<28)throw new RuntimeException('Invalid encrypted document');
    $plain=openssl_decrypt(substr($data,28),'aes-256-gcm',gk_identity_key(),OPENSSL_RAW_DATA,substr($data,0,12),substr($data,12,16),$context);
    if($plain===false)throw new RuntimeException('Document integrity check failed');
    return $plain;
}
