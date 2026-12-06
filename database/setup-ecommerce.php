<?php
declare(strict_types=1);

/**
 * Script Setup Database MySQL "ecommerce" untuk GearKita Nosandjayo
 * Membuat database, menginisialisasi skema 18 tabel, dan melakukan clean seed (0 produk).
 */

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit("CLI only\n");
}

$socket = '/Applications/XAMPP/xamppfiles/var/mysql/mysql.sock';
$adminUser = 'root';
$adminPass = '';

echo "=== MEMULAI INISIALISASI DATABASE ECOMMERCE ===\n";

try {
    $rootPdo = new PDO("mysql:unix_socket=$socket;charset=utf8mb4", $adminUser, $adminPass, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION
    ]);
    $rootPdo->exec("CREATE DATABASE IF NOT EXISTS `ecommerce` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
    $rootPdo->exec("GRANT SELECT, INSERT, UPDATE, DELETE ON `ecommerce`.* TO 'gearkita_app'@'localhost'");
    $rootPdo->exec("FLUSH PRIVILEGES");
    echo "✓ Database `ecommerce` berhasil dibuat dan hak akses CRUD minimal diberikan ke `gearkita_app`\n";
} catch (Throwable $e) {
    echo "Gagal koneksi root MySQL: " . $e->getMessage() . "\n";
    exit(1);
}

// Konfigurasi koneksi ke ecommerce
putenv('GEARKITA_DB_NAME=ecommerce');
putenv('GEARKITA_DB_INITIALIZE=1');
putenv('GEARKITA_CLEAN_SEED=1');
putenv('GEARKITA_DEMO_MODE=1');
putenv('GEARKITA_FORCE_MYSQL=1');

require_once dirname(__DIR__) . '/api/bootstrap.php';
require_once dirname(__DIR__) . '/api/seed.php';

$db = gk_db();
echo "✓ Berhasil terhubung ke database `ecommerce` sebagai `gearkita_app`\n";

// Buat skema 18 tabel
echo "Membuat skema 18 tabel terstruktur...\n";
gk_mysql_schema($db);
echo "✓ Seluruh 18 tabel berhasil dibuat.\n";

// Bersihkan data lama jika ada tabel yang sudah terisi
$tablesToEmpty = ['products', 'rental_units', 'orders', 'reservations', 'reviews', 'stock_movements', 'support_tickets', 'payments', 'verifications', 'notifications'];
foreach ($tablesToEmpty as $table) {
    $db->exec("DELETE FROM `$table`");
}
$db->exec("DELETE FROM `records` WHERE collection IN ('products', 'units', 'orders', 'reservations', 'reviews', 'stockMovements', 'support', 'payments', 'verifications', 'promos', 'notifications')");

// Jalankan seed bersih
echo "Memasukkan data dasar (settings toko, tema/appearance, kategori, dan akun admin)...\n";
gk_seed($db);
echo "✓ Data dasar berhasil disiapkan.\n";

// Periksa jumlah item
$productCount = (int)$db->query("SELECT COUNT(*) FROM `products`")->fetchColumn();
$unitCount = (int)$db->query("SELECT COUNT(*) FROM `rental_units`")->fetchColumn();
$orderCount = (int)$db->query("SELECT COUNT(*) FROM `orders`")->fetchColumn();
$catCount = (int)$db->query("SELECT COUNT(*) FROM `categories`")->fetchColumn();
$userCount = (int)$db->query("SELECT COUNT(*) FROM `users`")->fetchColumn();

echo "---------------------------------------------------------\n";
echo "STATUS DATABASE `ecommerce`:\n";
echo "- Total Produk      : $productCount (KOSONG SESUAI PERMINTAAN)\n";
echo "- Total Unit Sewa   : $unitCount (KOSONG)\n";
echo "- Total Transaksi   : $orderCount (KOSONG)\n";
echo "- Kategori Layanan  : $catCount (Kamera, Livestreaming, Camping, Jasa Service, Belanja Produk)\n";
echo "- Akun Pengguna     : $userCount (Admin & Akun Uji Coba)\n";
echo "---------------------------------------------------------\n";

echo "Selesai dengan sukses!\n";
