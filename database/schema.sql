-- MariaDB dump 10.19  Distrib 10.4.28-MariaDB, for osx10.10 (x86_64)
--
-- Host: localhost    Database: ecommerce
-- ------------------------------------------------------
-- Server version	10.4.28-MariaDB

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `audit_logs`
--

DROP TABLE IF EXISTS `audit_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `audit_logs` (
  `id` varchar(120) NOT NULL,
  `actor` varchar(190) NOT NULL DEFAULT '',
  `actor_id` varchar(120) NOT NULL DEFAULT '',
  `action` varchar(120) NOT NULL,
  `entity` varchar(120) NOT NULL DEFAULT '',
  `note` text DEFAULT NULL,
  `created_at` varchar(64) NOT NULL DEFAULT '',
  `data` longtext NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `audit_logs`
--

LOCK TABLES `audit_logs` WRITE;
/*!40000 ALTER TABLE `audit_logs` DISABLE KEYS */;
INSERT INTO `audit_logs` VALUES ('audit-01dbef42f0e08355','Admin GearKita','demo-admin','product.save','sony-a7-iv','Produk diperbarui','2026-11-04T02:42:07+08:00','{\"id\":\"audit-01dbef42f0e08355\",\"actor\":\"Admin GearKita\",\"actorId\":\"demo-admin\",\"action\":\"product.save\",\"entity\":\"sony-a7-iv\",\"createdAt\":\"2026-11-04T02:42:07+08:00\",\"note\":\"Produk diperbarui\"}'),('audit-1b2871c22df5e690','Keamanan akun','demo-admin','auth.login','demo-admin','','2026-11-04T02:42:00+08:00','{\"id\":\"audit-1b2871c22df5e690\",\"actor\":\"Keamanan akun\",\"actorId\":\"demo-admin\",\"action\":\"auth.login\",\"entity\":\"demo-admin\",\"note\":\"\",\"createdAt\":\"2026-11-04T02:42:00+08:00\"}'),('audit-329112e4f5cc163f','Admin GearKita','demo-admin','product.save','sony-a7-iv','Produk diperbarui','2026-11-04T02:39:38+08:00','{\"id\":\"audit-329112e4f5cc163f\",\"actor\":\"Admin GearKita\",\"actorId\":\"demo-admin\",\"action\":\"product.save\",\"entity\":\"sony-a7-iv\",\"createdAt\":\"2026-11-04T02:39:38+08:00\",\"note\":\"Produk diperbarui\"}'),('audit-5ddb40e3c5728225','Keamanan akun','demo-admin','auth.login','demo-admin','','2026-11-04T02:38:26+08:00','{\"id\":\"audit-5ddb40e3c5728225\",\"actor\":\"Keamanan akun\",\"actorId\":\"demo-admin\",\"action\":\"auth.login\",\"entity\":\"demo-admin\",\"note\":\"\",\"createdAt\":\"2026-11-04T02:38:26+08:00\"}'),('audit-66077e515d144c4f','Keamanan akun','demo-admin','auth.login','demo-admin','','2026-11-04T02:39:31+08:00','{\"id\":\"audit-66077e515d144c4f\",\"actor\":\"Keamanan akun\",\"actorId\":\"demo-admin\",\"action\":\"auth.login\",\"entity\":\"demo-admin\",\"note\":\"\",\"createdAt\":\"2026-11-04T02:39:31+08:00\"}'),('audit-686fcce026cd44ea','Admin GearKita','demo-admin','product.save','sony-a7-iv','Produk diperbarui','2026-11-04T02:41:00+08:00','{\"id\":\"audit-686fcce026cd44ea\",\"actor\":\"Admin GearKita\",\"actorId\":\"demo-admin\",\"action\":\"product.save\",\"entity\":\"sony-a7-iv\",\"createdAt\":\"2026-11-04T02:41:00+08:00\",\"note\":\"Produk diperbarui\"}'),('audit-764d40d9ce2df5d9','Keamanan akun','demo-admin','auth.login','demo-admin','','2026-11-04T02:36:53+08:00','{\"id\":\"audit-764d40d9ce2df5d9\",\"actor\":\"Keamanan akun\",\"actorId\":\"demo-admin\",\"action\":\"auth.login\",\"entity\":\"demo-admin\",\"note\":\"\",\"createdAt\":\"2026-11-04T02:36:53+08:00\"}'),('audit-8ea64fbe624a82cd','Admin GearKita','demo-admin','products.archive','sony-a7-iv','CRUD admin','2026-11-04T02:39:43+08:00','{\"id\":\"audit-8ea64fbe624a82cd\",\"actor\":\"Admin GearKita\",\"actorId\":\"demo-admin\",\"action\":\"products.archive\",\"entity\":\"sony-a7-iv\",\"createdAt\":\"2026-11-04T02:39:43+08:00\",\"note\":\"CRUD admin\"}'),('audit-8fff06b49e7e5bf8','Admin GearKita','demo-admin','products.delete','sony-a7-iv','CRUD admin','2026-11-04T02:42:12+08:00','{\"id\":\"audit-8fff06b49e7e5bf8\",\"actor\":\"Admin GearKita\",\"actorId\":\"demo-admin\",\"action\":\"products.delete\",\"entity\":\"sony-a7-iv\",\"createdAt\":\"2026-11-04T02:42:12+08:00\",\"note\":\"CRUD admin\"}'),('audit-93cf8817f32b7587','Keamanan akun','demo-admin','auth.login','demo-admin','','2026-11-04T02:40:53+08:00','{\"id\":\"audit-93cf8817f32b7587\",\"actor\":\"Keamanan akun\",\"actorId\":\"demo-admin\",\"action\":\"auth.login\",\"entity\":\"demo-admin\",\"note\":\"\",\"createdAt\":\"2026-11-04T02:40:53+08:00\"}'),('audit-95056e8491f51051','Admin GearKita','demo-admin','products.archive','sony-a7-iv','CRUD admin','2026-11-04T02:41:05+08:00','{\"id\":\"audit-95056e8491f51051\",\"actor\":\"Admin GearKita\",\"actorId\":\"demo-admin\",\"action\":\"products.archive\",\"entity\":\"sony-a7-iv\",\"createdAt\":\"2026-11-04T02:41:05+08:00\",\"note\":\"CRUD admin\"}'),('audit-a3adf380ae579d43','Admin GearKita','demo-admin','unit.save','unit-8498bd00fc5be9c7','available','2026-11-04T02:39:38+08:00','{\"id\":\"audit-a3adf380ae579d43\",\"actor\":\"Admin GearKita\",\"actorId\":\"demo-admin\",\"action\":\"unit.save\",\"entity\":\"unit-8498bd00fc5be9c7\",\"createdAt\":\"2026-11-04T02:39:38+08:00\",\"note\":\"available\"}'),('audit-b69d1d9308605b42','Keamanan akun','demo-admin','auth.login','demo-admin','','2026-11-04T02:35:38+08:00','{\"id\":\"audit-b69d1d9308605b42\",\"actor\":\"Keamanan akun\",\"actorId\":\"demo-admin\",\"action\":\"auth.login\",\"entity\":\"demo-admin\",\"note\":\"\",\"createdAt\":\"2026-11-04T02:35:38+08:00\"}'),('audit-b9c6d6600fa04e4f','Admin GearKita','demo-admin','unit.save','unit-3088bcce44b289d4','available','2026-11-04T02:42:07+08:00','{\"id\":\"audit-b9c6d6600fa04e4f\",\"actor\":\"Admin GearKita\",\"actorId\":\"demo-admin\",\"action\":\"unit.save\",\"entity\":\"unit-3088bcce44b289d4\",\"createdAt\":\"2026-11-04T02:42:07+08:00\",\"note\":\"available\"}'),('audit-cd69633d6a43ee24','Keamanan akun','demo-admin','auth.login','demo-admin','','2026-11-04T02:38:54+08:00','{\"id\":\"audit-cd69633d6a43ee24\",\"actor\":\"Keamanan akun\",\"actorId\":\"demo-admin\",\"action\":\"auth.login\",\"entity\":\"demo-admin\",\"note\":\"\",\"createdAt\":\"2026-11-04T02:38:54+08:00\"}'),('audit-dc8c57e6f0c8fbd2','Admin GearKita','demo-admin','unit.save','unit-e398736f47812e0f','available','2026-11-04T02:41:00+08:00','{\"id\":\"audit-dc8c57e6f0c8fbd2\",\"actor\":\"Admin GearKita\",\"actorId\":\"demo-admin\",\"action\":\"unit.save\",\"entity\":\"unit-e398736f47812e0f\",\"createdAt\":\"2026-11-04T02:41:00+08:00\",\"note\":\"available\"}'),('audit-fb2e4cf81a43df79','Admin GearKita','demo-admin','units.delete','unit-3088bcce44b289d4','CRUD admin','2026-11-04T02:42:12+08:00','{\"id\":\"audit-fb2e4cf81a43df79\",\"actor\":\"Admin GearKita\",\"actorId\":\"demo-admin\",\"action\":\"units.delete\",\"entity\":\"unit-3088bcce44b289d4\",\"createdAt\":\"2026-11-04T02:42:12+08:00\",\"note\":\"CRUD admin\"}');
/*!40000 ALTER TABLE `audit_logs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `categories`
--

DROP TABLE IF EXISTS `categories`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `categories` (
  `id` varchar(64) NOT NULL,
  `name` varchar(150) NOT NULL,
  `description` text DEFAULT NULL,
  `active` tinyint(1) NOT NULL DEFAULT 1,
  `data` longtext NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `categories`
--

LOCK TABLES `categories` WRITE;
/*!40000 ALTER TABLE `categories` DISABLE KEYS */;
INSERT INTO `categories` VALUES ('camping','Rental Camping & Glamping','Sewa tenda, glamping, power station & alat masak',1,'{\"id\":\"camping\",\"name\":\"Rental Camping & Glamping\",\"description\":\"Sewa tenda, glamping, power station & alat masak\",\"active\":true}'),('kamera','Rental Kamera','Sewa kamera, lensa, gimbal, action cam & drone',1,'{\"id\":\"kamera\",\"name\":\"Rental Kamera\",\"description\":\"Sewa kamera, lensa, gimbal, action cam & drone\",\"active\":true}'),('livestreaming','Rental Livestreaming','Sewa switcher, wireless video, audio & lighting',1,'{\"id\":\"livestreaming\",\"name\":\"Rental Livestreaming\",\"description\":\"Sewa switcher, wireless video, audio & lighting\",\"active\":true}'),('produk','Penjualan Produk','Kamera, aksesoris marketplace & merchandise resmi',1,'{\"id\":\"produk\",\"name\":\"Penjualan Produk\",\"description\":\"Kamera, aksesoris marketplace & merchandise resmi\",\"active\":true}'),('service','Jasa Service','Perbaikan, perawatan & kalibrasi alat',1,'{\"id\":\"service\",\"name\":\"Jasa Service\",\"description\":\"Perbaikan, perawatan & kalibrasi alat\",\"active\":true}');
/*!40000 ALTER TABLE `categories` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `idempotency`
--

DROP TABLE IF EXISTS `idempotency`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `idempotency` (
  `user_id` varchar(120) NOT NULL,
  `key` varchar(190) NOT NULL,
  `payload_hash` varchar(128) NOT NULL,
  `order_id` varchar(120) NOT NULL,
  PRIMARY KEY (`user_id`,`key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `idempotency`
--

LOCK TABLES `idempotency` WRITE;
/*!40000 ALTER TABLE `idempotency` DISABLE KEYS */;
/*!40000 ALTER TABLE `idempotency` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `notifications`
--

DROP TABLE IF EXISTS `notifications`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `notifications` (
  `id` varchar(120) NOT NULL,
  `user_id` varchar(120) NOT NULL,
  `title` varchar(220) NOT NULL,
  `message` text DEFAULT NULL,
  `is_read` tinyint(1) NOT NULL DEFAULT 0,
  `order_id` varchar(120) NOT NULL DEFAULT '',
  `created_at` varchar(64) NOT NULL DEFAULT '',
  `data` longtext NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_notifications_user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `notifications`
--

LOCK TABLES `notifications` WRITE;
/*!40000 ALTER TABLE `notifications` DISABLE KEYS */;
/*!40000 ALTER TABLE `notifications` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `orders`
--

DROP TABLE IF EXISTS `orders`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `orders` (
  `id` varchar(120) NOT NULL,
  `user_id` varchar(120) NOT NULL,
  `customer_name` varchar(190) NOT NULL DEFAULT '',
  `type` varchar(32) NOT NULL,
  `status` varchar(40) NOT NULL,
  `payment_status` varchar(40) NOT NULL DEFAULT 'unpaid',
  `subtotal` bigint(20) NOT NULL DEFAULT 0,
  `deposit` bigint(20) NOT NULL DEFAULT 0,
  `total` bigint(20) NOT NULL DEFAULT 0,
  `delivery` varchar(32) NOT NULL DEFAULT 'pickup',
  `start_date` varchar(20) NOT NULL DEFAULT '',
  `end_date` varchar(20) NOT NULL DEFAULT '',
  `created_at` varchar(64) NOT NULL DEFAULT '',
  `data` longtext NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_orders_user` (`user_id`),
  KEY `idx_orders_type_status` (`type`,`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `orders`
--

LOCK TABLES `orders` WRITE;
/*!40000 ALTER TABLE `orders` DISABLE KEYS */;
/*!40000 ALTER TABLE `orders` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `payments`
--

DROP TABLE IF EXISTS `payments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `payments` (
  `id` varchar(120) NOT NULL,
  `order_id` varchar(120) NOT NULL,
  `user_id` varchar(120) NOT NULL,
  `customer_name` varchar(190) NOT NULL DEFAULT '',
  `amount` bigint(20) NOT NULL DEFAULT 0,
  `reference` varchar(220) NOT NULL DEFAULT '',
  `status` varchar(40) NOT NULL DEFAULT 'pending',
  `created_at` varchar(64) NOT NULL DEFAULT '',
  `data` longtext NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_payments_order` (`order_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `payments`
--

LOCK TABLES `payments` WRITE;
/*!40000 ALTER TABLE `payments` DISABLE KEYS */;
/*!40000 ALTER TABLE `payments` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `products`
--

DROP TABLE IF EXISTS `products`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `products` (
  `id` varchar(120) NOT NULL,
  `name` varchar(220) NOT NULL,
  `kind` varchar(32) NOT NULL,
  `category` varchar(64) NOT NULL,
  `subcategory` varchar(64) NOT NULL DEFAULT '',
  `brand` varchar(120) NOT NULL DEFAULT '',
  `price` bigint(20) NOT NULL DEFAULT 0,
  `deposit` bigint(20) NOT NULL DEFAULT 0,
  `stock` int(11) NOT NULL DEFAULT 0,
  `unit_count` int(11) NOT NULL DEFAULT 0,
  `is_package` tinyint(1) NOT NULL DEFAULT 0,
  `image` varchar(190) NOT NULL DEFAULT '',
  `active` tinyint(1) NOT NULL DEFAULT 1,
  `sort_order` int(11) NOT NULL DEFAULT 0,
  `data` longtext NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_products_category_kind` (`category`,`kind`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `products`
--

LOCK TABLES `products` WRITE;
/*!40000 ALTER TABLE `products` DISABLE KEYS */;
/*!40000 ALTER TABLE `products` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `promos`
--

DROP TABLE IF EXISTS `promos`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `promos` (
  `id` varchar(120) NOT NULL,
  `code` varchar(64) NOT NULL,
  `title` varchar(220) NOT NULL,
  `kind` varchar(32) NOT NULL DEFAULT 'percent',
  `discount` bigint(20) NOT NULL DEFAULT 0,
  `starts_at` varchar(20) NOT NULL DEFAULT '',
  `ends_at` varchar(20) NOT NULL DEFAULT '',
  `active` tinyint(1) NOT NULL DEFAULT 1,
  `data` longtext NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `promos`
--

LOCK TABLES `promos` WRITE;
/*!40000 ALTER TABLE `promos` DISABLE KEYS */;
/*!40000 ALTER TABLE `promos` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `records`
--

DROP TABLE IF EXISTS `records`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `records` (
  `seq` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `collection` varchar(64) NOT NULL,
  `id` varchar(120) NOT NULL,
  `data` longtext NOT NULL,
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`collection`,`id`),
  UNIQUE KEY `idx_records_seq` (`seq`)
) ENGINE=InnoDB AUTO_INCREMENT=82 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `records`
--

LOCK TABLES `records` WRITE;
/*!40000 ALTER TABLE `records` DISABLE KEYS */;
INSERT INTO `records` VALUES (2,'appearance','main','{\"id\":\"main\",\"revision\":0,\"logo\":\"nosandjayo-logo.png\",\"favicon\":\"nosandjayo-logo.png\",\"headerImage\":\"hero-camera.jpg\",\"description\":\"Rental kamera, perlengkapan livestreaming, glamping dan camping Palu. Belanja perlengkapan dan ajukan servis dalam satu tempat.\",\"utilityText\":\"Perlengkapan hebat. Cerita lebih dekat. — Nosandjayo Palu\",\"footerText\":\"Rental kamera, perlengkapan livestreaming, camping, merchandise original dan servis dari Nosandjayo Palu.\",\"aboutText\":\"Nosandjayo adalah penyedia rental kamera profesional, perlengkapan livestreaming, sound, lighting, dan perlengkapan camping/glamping di Kota Palu, Sulawesi Tengah. Kami juga melayani penjualan aksesoris resmi (Shopee & Tokopedia), merchandise original, serta layanan servis kamera terpercaya.\",\"instagram\":\"https://www.instagram.com/nosandjayo/\",\"website\":\"https://nosandjayo.com/\",\"shopee\":\"https://shopee.co.id/\",\"tokopedia\":\"https://www.tokopedia.com/\",\"colors\":{\"primary\":\"#1e88e5\",\"primaryDark\":\"#1565c0\",\"onPrimary\":\"#ffffff\",\"text\":\"#1e293b\",\"muted\":\"#546e7a\",\"page\":\"#ffffff\",\"surface\":\"#ffffff\",\"surfaceAlt\":\"#f4f7fb\",\"border\":\"#dbe3ee\",\"success\":\"#43a047\",\"danger\":\"#c62828\",\"warning\":\"#f57c00\",\"info\":\"#1976d2\",\"accent\":\"#3f51b5\",\"header\":\"#1e88e5\",\"footer\":\"#102033\",\"onFooter\":\"#ffffff\",\"sidebar\":\"#12243a\",\"onSidebar\":\"#d4e1f0\",\"productCard\":\"#ffffff\",\"productImage\":\"#f3f6fb\"},\"sections\":[{\"id\":\"hero\",\"enabled\":true,\"title\":\"\",\"eyebrow\":\"\",\"limit\":12},{\"id\":\"categories\",\"enabled\":true,\"title\":\"Apa rencanamu hari ini?\",\"eyebrow\":\"MULAI DARI SINI\",\"limit\":12},{\"id\":\"benefits\",\"enabled\":true,\"title\":\"\",\"eyebrow\":\"\",\"limit\":12},{\"id\":\"rental\",\"enabled\":true,\"title\":\"Pilihan rental buat kamu\",\"eyebrow\":\"GEAR UNTUK CERITA BERIKUTNYA\",\"limit\":12},{\"id\":\"adventure\",\"enabled\":true,\"title\":\"\",\"eyebrow\":\"\",\"limit\":12},{\"id\":\"sale\",\"enabled\":true,\"title\":\"Lengkapi gear andalan\",\"eyebrow\":\"JADI MILIKMU, TEMANI KARYAMU\",\"limit\":12},{\"id\":\"service\",\"enabled\":true,\"title\":\"\",\"eyebrow\":\"\",\"limit\":12}],\"cards\":[{\"id\":\"hero\",\"title\":\"Ide besar.\\\\nGear yang tepat.\",\"subtitle\":\"Dari momen pertama hingga karya berikutnya. Sewa, beli, dan rawat gear favoritmu di satu tempat.\",\"image\":\"hero-camera.jpg\",\"background\":\"#102338\",\"text\":\"#ffffff\",\"overlay\":\"#0b1829\",\"opacity\":45,\"href\":\"index.php?page=rental\",\"label\":\"Temukan gear kamu\",\"eyebrow\":\"YOUR NEXT STORY STARTS HERE\",\"enabled\":true},{\"id\":\"camping\",\"title\":\"Waktunya keluar sejenak.\",\"subtitle\":\"Perlengkapan untuk petualangan berikutnya.\",\"image\":\"nj-alltrek-villa.jpg\",\"background\":\"#1d352e\",\"text\":\"#ffffff\",\"overlay\":\"#0b1829\",\"opacity\":45,\"href\":\"index.php?page=rental&category=camping\",\"label\":\"Jelajahi gear camping\",\"eyebrow\":\"OUTSIDE IS CALLING\",\"enabled\":true},{\"id\":\"stream\",\"title\":\"Siaran lancar. Cerita tersampaikan.\",\"subtitle\":\"Produksi siaran dengan perlengkapan pilihan.\",\"image\":\"hero-stream.jpg\",\"background\":\"#142842\",\"text\":\"#ffffff\",\"overlay\":\"#0b1829\",\"opacity\":45,\"href\":\"index.php?page=rental&category=livestreaming\",\"label\":\"Gear livestreaming\",\"eyebrow\":\"GO LIVE. GO BIG.\",\"enabled\":true},{\"id\":\"category-kamera\",\"title\":\"Kamera & Lensa\",\"subtitle\":\"Abadikan setiap sudut cerita.\",\"image\":\"nj-canon-rp.jpg\",\"background\":\"#162a40\",\"text\":\"#ffffff\",\"overlay\":\"#0b1829\",\"opacity\":45,\"href\":\"index.php?page=rental&category=kamera\",\"label\":\"Jelajahi\",\"eyebrow\":\"\",\"enabled\":true},{\"id\":\"category-livestreaming\",\"title\":\"Livestreaming\",\"subtitle\":\"Siaran lancar, hasil profesional.\",\"image\":\"hero-stream.jpg\",\"background\":\"#12304a\",\"text\":\"#ffffff\",\"overlay\":\"#0b1829\",\"opacity\":45,\"href\":\"index.php?page=rental&category=livestreaming\",\"label\":\"Jelajahi\",\"eyebrow\":\"\",\"enabled\":true},{\"id\":\"category-camping\",\"title\":\"Camping & Outdoor\",\"subtitle\":\"Bawa ceritamu lebih jauh.\",\"image\":\"nj-alltrek-villa.jpg\",\"background\":\"#1b3830\",\"text\":\"#ffffff\",\"overlay\":\"#0b1829\",\"opacity\":45,\"href\":\"index.php?page=rental&category=camping\",\"label\":\"Jelajahi\",\"eyebrow\":\"\",\"enabled\":true},{\"id\":\"category-service\",\"title\":\"Jasa Service\",\"subtitle\":\"Rawat gear kesayanganmu.\",\"image\":\"hero-service.jpg\",\"background\":\"#1e3148\",\"text\":\"#ffffff\",\"overlay\":\"#0b1829\",\"opacity\":45,\"href\":\"index.php?page=service\",\"label\":\"Jelajahi\",\"eyebrow\":\"\",\"enabled\":true},{\"id\":\"category-produk\",\"title\":\"Belanja Gear\",\"subtitle\":\"Lengkapi perlengkapanmu.\",\"image\":\"nj-tshirt-culture.jpg\",\"background\":\"#192c46\",\"text\":\"#ffffff\",\"overlay\":\"#0b1829\",\"opacity\":45,\"href\":\"index.php?page=sale\",\"label\":\"Jelajahi\",\"eyebrow\":\"\",\"enabled\":true},{\"id\":\"benefit-gear\",\"title\":\"Gear terawat, siap berkarya\",\"subtitle\":\"Informasi kondisi dan kelengkapan jelas.\",\"image\":\"\",\"background\":\"#f4f7fb\",\"text\":\"#1e293b\",\"overlay\":\"#0b1829\",\"opacity\":0,\"href\":\"index.php?page=policies\",\"label\":\"Jelajahi\",\"eyebrow\":\"\",\"enabled\":true},{\"id\":\"benefit-rental\",\"title\":\"Sewa sesuai rencanamu\",\"subtitle\":\"Cek ketersediaan pada tanggal pilihan.\",\"image\":\"\",\"background\":\"#f4f7fb\",\"text\":\"#1e293b\",\"overlay\":\"#0b1829\",\"opacity\":0,\"href\":\"index.php?page=rental\",\"label\":\"Jelajahi\",\"eyebrow\":\"\",\"enabled\":true},{\"id\":\"benefit-support\",\"title\":\"Satu tim, siap membantu\",\"subtitle\":\"Dari memilih gear sampai pengembalian.\",\"image\":\"\",\"background\":\"#f4f7fb\",\"text\":\"#1e293b\",\"overlay\":\"#0b1829\",\"opacity\":0,\"href\":\"index.php?page=help\",\"label\":\"Jelajahi\",\"eyebrow\":\"\",\"enabled\":true},{\"id\":\"adventure\",\"title\":\"Rencana kecil.\\\\nPetualangan yang berkesan.\",\"subtitle\":\"Temukan tenda dan perlengkapan untuk akhir pekan berikutnya.\",\"image\":\"nj-alltrek-villa.jpg\",\"background\":\"#16302b\",\"text\":\"#ffffff\",\"overlay\":\"#0b1829\",\"opacity\":45,\"href\":\"index.php?page=rental&category=camping\",\"label\":\"Siapkan petualangan\",\"eyebrow\":\"LEBIH DEKAT DENGAN ALAM\",\"enabled\":true},{\"id\":\"service\",\"title\":\"Gear bermasalah? Kita bantu periksa.\",\"subtitle\":\"Ajukan servis, pantau diagnosis, dan setujui estimasi sebelum pengerjaan.\",\"image\":\"\",\"background\":\"#132a42\",\"text\":\"#ffffff\",\"overlay\":\"#0b1829\",\"opacity\":45,\"href\":\"index.php?page=service\",\"label\":\"Kenali layanan servis\",\"eyebrow\":\"SEDIKIT PERAWATAN, LEBIH BANYAK CERITA\",\"enabled\":true}],\"productCards\":[]}','2026-11-03 18:34:43'),(72,'audit','audit-01dbef42f0e08355','{\"id\":\"audit-01dbef42f0e08355\",\"actor\":\"Admin GearKita\",\"actorId\":\"demo-admin\",\"action\":\"product.save\",\"entity\":\"sony-a7-iv\",\"createdAt\":\"2026-11-04T02:42:07+08:00\",\"note\":\"Produk diperbarui\"}','2026-11-03 18:42:07'),(69,'audit','audit-1b2871c22df5e690','{\"id\":\"audit-1b2871c22df5e690\",\"actor\":\"Keamanan akun\",\"actorId\":\"demo-admin\",\"action\":\"auth.login\",\"entity\":\"demo-admin\",\"note\":\"\",\"createdAt\":\"2026-11-04T02:42:00+08:00\"}','2026-11-03 18:42:00'),(42,'audit','audit-329112e4f5cc163f','{\"id\":\"audit-329112e4f5cc163f\",\"actor\":\"Admin GearKita\",\"actorId\":\"demo-admin\",\"action\":\"product.save\",\"entity\":\"sony-a7-iv\",\"createdAt\":\"2026-11-04T02:39:38+08:00\",\"note\":\"Produk diperbarui\"}','2026-11-03 18:39:38'),(27,'audit','audit-5ddb40e3c5728225','{\"id\":\"audit-5ddb40e3c5728225\",\"actor\":\"Keamanan akun\",\"actorId\":\"demo-admin\",\"action\":\"auth.login\",\"entity\":\"demo-admin\",\"note\":\"\",\"createdAt\":\"2026-11-04T02:38:26+08:00\"}','2026-11-03 18:38:26'),(39,'audit','audit-66077e515d144c4f','{\"id\":\"audit-66077e515d144c4f\",\"actor\":\"Keamanan akun\",\"actorId\":\"demo-admin\",\"action\":\"auth.login\",\"entity\":\"demo-admin\",\"note\":\"\",\"createdAt\":\"2026-11-04T02:39:31+08:00\"}','2026-11-03 18:39:31'),(57,'audit','audit-686fcce026cd44ea','{\"id\":\"audit-686fcce026cd44ea\",\"actor\":\"Admin GearKita\",\"actorId\":\"demo-admin\",\"action\":\"product.save\",\"entity\":\"sony-a7-iv\",\"createdAt\":\"2026-11-04T02:41:00+08:00\",\"note\":\"Produk diperbarui\"}','2026-11-03 18:41:00'),(19,'audit','audit-764d40d9ce2df5d9','{\"id\":\"audit-764d40d9ce2df5d9\",\"actor\":\"Keamanan akun\",\"actorId\":\"demo-admin\",\"action\":\"auth.login\",\"entity\":\"demo-admin\",\"note\":\"\",\"createdAt\":\"2026-11-04T02:36:53+08:00\"}','2026-11-03 18:36:53'),(49,'audit','audit-8ea64fbe624a82cd','{\"id\":\"audit-8ea64fbe624a82cd\",\"actor\":\"Admin GearKita\",\"actorId\":\"demo-admin\",\"action\":\"products.archive\",\"entity\":\"sony-a7-iv\",\"createdAt\":\"2026-11-04T02:39:43+08:00\",\"note\":\"CRUD admin\"}','2026-11-03 18:39:43'),(81,'audit','audit-8fff06b49e7e5bf8','{\"id\":\"audit-8fff06b49e7e5bf8\",\"actor\":\"Admin GearKita\",\"actorId\":\"demo-admin\",\"action\":\"products.delete\",\"entity\":\"sony-a7-iv\",\"createdAt\":\"2026-11-04T02:42:12+08:00\",\"note\":\"CRUD admin\"}','2026-11-03 18:42:12'),(54,'audit','audit-93cf8817f32b7587','{\"id\":\"audit-93cf8817f32b7587\",\"actor\":\"Keamanan akun\",\"actorId\":\"demo-admin\",\"action\":\"auth.login\",\"entity\":\"demo-admin\",\"note\":\"\",\"createdAt\":\"2026-11-04T02:40:53+08:00\"}','2026-11-03 18:40:53'),(64,'audit','audit-95056e8491f51051','{\"id\":\"audit-95056e8491f51051\",\"actor\":\"Admin GearKita\",\"actorId\":\"demo-admin\",\"action\":\"products.archive\",\"entity\":\"sony-a7-iv\",\"createdAt\":\"2026-11-04T02:41:05+08:00\",\"note\":\"CRUD admin\"}','2026-11-03 18:41:05'),(46,'audit','audit-a3adf380ae579d43','{\"id\":\"audit-a3adf380ae579d43\",\"actor\":\"Admin GearKita\",\"actorId\":\"demo-admin\",\"action\":\"unit.save\",\"entity\":\"unit-8498bd00fc5be9c7\",\"createdAt\":\"2026-11-04T02:39:38+08:00\",\"note\":\"available\"}','2026-11-03 18:39:38'),(14,'audit','audit-b69d1d9308605b42','{\"id\":\"audit-b69d1d9308605b42\",\"actor\":\"Keamanan akun\",\"actorId\":\"demo-admin\",\"action\":\"auth.login\",\"entity\":\"demo-admin\",\"note\":\"\",\"createdAt\":\"2026-11-04T02:35:38+08:00\"}','2026-11-03 18:35:38'),(76,'audit','audit-b9c6d6600fa04e4f','{\"id\":\"audit-b9c6d6600fa04e4f\",\"actor\":\"Admin GearKita\",\"actorId\":\"demo-admin\",\"action\":\"unit.save\",\"entity\":\"unit-3088bcce44b289d4\",\"createdAt\":\"2026-11-04T02:42:07+08:00\",\"note\":\"available\"}','2026-11-03 18:42:07'),(34,'audit','audit-cd69633d6a43ee24','{\"id\":\"audit-cd69633d6a43ee24\",\"actor\":\"Keamanan akun\",\"actorId\":\"demo-admin\",\"action\":\"auth.login\",\"entity\":\"demo-admin\",\"note\":\"\",\"createdAt\":\"2026-11-04T02:38:54+08:00\"}','2026-11-03 18:38:54'),(61,'audit','audit-dc8c57e6f0c8fbd2','{\"id\":\"audit-dc8c57e6f0c8fbd2\",\"actor\":\"Admin GearKita\",\"actorId\":\"demo-admin\",\"action\":\"unit.save\",\"entity\":\"unit-e398736f47812e0f\",\"createdAt\":\"2026-11-04T02:41:00+08:00\",\"note\":\"available\"}','2026-11-03 18:41:00'),(79,'audit','audit-fb2e4cf81a43df79','{\"id\":\"audit-fb2e4cf81a43df79\",\"actor\":\"Admin GearKita\",\"actorId\":\"demo-admin\",\"action\":\"units.delete\",\"entity\":\"unit-3088bcce44b289d4\",\"createdAt\":\"2026-11-04T02:42:12+08:00\",\"note\":\"CRUD admin\"}','2026-11-03 18:42:12'),(5,'categories','camping','{\"id\":\"camping\",\"name\":\"Rental Camping & Glamping\",\"description\":\"Sewa tenda, glamping, power station & alat masak\",\"active\":true}','2026-11-03 18:34:43'),(3,'categories','kamera','{\"id\":\"kamera\",\"name\":\"Rental Kamera\",\"description\":\"Sewa kamera, lensa, gimbal, action cam & drone\",\"active\":true}','2026-11-03 18:34:43'),(4,'categories','livestreaming','{\"id\":\"livestreaming\",\"name\":\"Rental Livestreaming\",\"description\":\"Sewa switcher, wireless video, audio & lighting\",\"active\":true}','2026-11-03 18:34:43'),(7,'categories','produk','{\"id\":\"produk\",\"name\":\"Penjualan Produk\",\"description\":\"Kamera, aksesoris marketplace & merchandise resmi\",\"active\":true}','2026-11-03 18:34:43'),(6,'categories','service','{\"id\":\"service\",\"name\":\"Jasa Service\",\"description\":\"Perbaikan, perawatan & kalibrasi alat\",\"active\":true}','2026-11-03 18:34:43'),(20,'securityRates','42758523945e297254e26001ae5786acaafbcb6929252049c7e4c4c50f0bac33','{\"id\":\"42758523945e297254e26001ae5786acaafbcb6929252049c7e4c4c50f0bac33\",\"scope\":\"writes\",\"attempts\":15,\"since\":1793731020}','2026-11-03 18:42:12'),(11,'securityRates','85931b8d948cccec05c61765b953a39a07aa538510717b7633afa6e2a9f01ea7','{\"id\":\"85931b8d948cccec05c61765b953a39a07aa538510717b7633afa6e2a9f01ea7\",\"scope\":\"login-ip\",\"attempts\":7,\"since\":1793730937}','2026-11-03 18:42:00'),(10,'securityRates','d9ad6de0562312c73d7b20d37ec4fa9d4427bdc8e822613d36c0390fcceb0aad','{\"id\":\"d9ad6de0562312c73d7b20d37ec4fa9d4427bdc8e822613d36c0390fcceb0aad\",\"scope\":\"writes\",\"attempts\":7,\"since\":1793730937}','2026-11-03 18:42:00'),(1,'settings','main','{\"id\":\"main\",\"shopName\":\"Nosandjayo\",\"tagline\":\"Rental Kamera, Camping, Livestreaming & Outdoor Palu\",\"address\":\"Jl. Suprapto No. 26, Besusu Tengah, Kec. Palu Timur, Kota Palu, Sulawesi Tengah\",\"phone\":\"0852-9871-0997\",\"email\":\"contact@gearkita.local\",\"hours\":\"Senin–Minggu, 09.00–21.00 WITA\",\"pickupHours\":\"09.00–20.00 WITA\",\"rentalBufferDays\":1,\"demoMode\":true,\"bankName\":\"QRIS Nosandjayo / Transfer Bank Mandiri & BCA (Konfirmasi Manual)\",\"bankAccount\":\"151-00-88992026-1\",\"bankHolder\":\"Nosandjayo Official Store\",\"privacyRetentionDays\":90}','2026-11-03 18:34:43'),(8,'users','demo-admin','{\"id\":\"demo-admin\",\"name\":\"Admin GearKita\",\"email\":\"admin@gearkita.local\",\"phone\":\"085298710997\",\"role\":\"admin\",\"passwordHash\":\"$2y$10$2H9HBLSzYzpIN6mWtskoN.J/PdboHMH2rNhrCp.sUkZ6yPIsiv2FO\",\"verificationStatus\":\"verified\",\"address\":\"Jl. Suprapto No. 26, Besusu Tengah, Palu Timur, Kota Palu, Sulawesi Tengah\",\"active\":true,\"favorites\":[],\"createdAt\":\"2026-11-04T02:34:43+08:00\",\"demoIdentity\":true}','2026-11-03 18:34:43'),(9,'users','demo-customer','{\"id\":\"demo-customer\",\"name\":\"Budi Pratama\",\"email\":\"pelanggan@gearkita.local\",\"phone\":\"081234567890\",\"role\":\"customer\",\"passwordHash\":\"$2y$10$Q6Ab7x3PUb92bkZFzfzDPOHDl///8DkztBIhanRP/BqIaWD4nB90a\",\"verificationStatus\":\"verified\",\"nikMasked\":\"************0001\",\"birthDate\":\"2000-08-12\",\"address\":\"Jl. Mawar No. 10, Desa Beraban, Kec. Balinggi, Kab. Parigi Moutong, Sulawesi Tengah\",\"socialHandle\":\"IG: @budi.pratama · FB: Budi Pratama · Google: budi.pratama@email.com\",\"instagram\":\"@budi.pratama\",\"facebook\":\"Budi Pratama\",\"googleEmail\":\"pelanggan@gearkita.local\",\"active\":true,\"favorites\":[\"sony-a7-iv\",\"canon-rp\",\"dji-pocket-4p\",\"alltrek-tenda-otomatis-peak-villa\"],\"createdAt\":\"2026-11-04T02:34:43+08:00\",\"demoIdentity\":true}','2026-11-03 18:34:43');
/*!40000 ALTER TABLE `records` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rental_units`
--

DROP TABLE IF EXISTS `rental_units`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `rental_units` (
  `id` varchar(120) NOT NULL,
  `product_id` varchar(120) NOT NULL,
  `serial_number` varchar(150) NOT NULL,
  `status` varchar(40) NOT NULL DEFAULT 'available',
  `condition_note` varchar(255) NOT NULL DEFAULT '',
  `data` longtext NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `idx_units_serial` (`serial_number`),
  KEY `idx_units_product_status` (`product_id`,`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rental_units`
--

LOCK TABLES `rental_units` WRITE;
/*!40000 ALTER TABLE `rental_units` DISABLE KEYS */;
/*!40000 ALTER TABLE `rental_units` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `reservations`
--

DROP TABLE IF EXISTS `reservations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `reservations` (
  `id` varchar(120) NOT NULL,
  `order_id` varchar(120) NOT NULL,
  `unit_id` varchar(120) NOT NULL,
  `start_date` date NOT NULL,
  `end_date` date NOT NULL,
  `start_time` varchar(10) NOT NULL DEFAULT '00:00',
  `end_time` varchar(10) NOT NULL DEFAULT '23:59',
  PRIMARY KEY (`id`),
  KEY `reservation_unit_dates` (`unit_id`,`start_date`,`end_date`),
  KEY `idx_reservation_order` (`order_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `reservations`
--

LOCK TABLES `reservations` WRITE;
/*!40000 ALTER TABLE `reservations` DISABLE KEYS */;
/*!40000 ALTER TABLE `reservations` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `reviews`
--

DROP TABLE IF EXISTS `reviews`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `reviews` (
  `id` varchar(120) NOT NULL,
  `product_id` varchar(120) NOT NULL,
  `order_id` varchar(120) NOT NULL,
  `user_id` varchar(120) NOT NULL,
  `user_name` varchar(190) NOT NULL DEFAULT '',
  `rating` int(11) NOT NULL DEFAULT 5,
  `comment` text DEFAULT NULL,
  `created_at` varchar(64) NOT NULL DEFAULT '',
  `data` longtext NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_reviews_product` (`product_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `reviews`
--

LOCK TABLES `reviews` WRITE;
/*!40000 ALTER TABLE `reviews` DISABLE KEYS */;
/*!40000 ALTER TABLE `reviews` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `settings`
--

DROP TABLE IF EXISTS `settings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `settings` (
  `id` varchar(64) NOT NULL,
  `shop_name` varchar(190) NOT NULL DEFAULT 'GearKita',
  `tagline` varchar(255) NOT NULL DEFAULT '',
  `address` text DEFAULT NULL,
  `phone` varchar(64) NOT NULL DEFAULT '',
  `email` varchar(190) NOT NULL DEFAULT '',
  `hours` varchar(190) NOT NULL DEFAULT '',
  `pickup_hours` varchar(190) NOT NULL DEFAULT '',
  `rental_buffer_days` int(11) NOT NULL DEFAULT 1,
  `bank_name` varchar(190) NOT NULL DEFAULT '',
  `bank_account` varchar(120) NOT NULL DEFAULT '',
  `bank_holder` varchar(190) NOT NULL DEFAULT '',
  `privacy_retention_days` int(11) NOT NULL DEFAULT 90,
  `data` longtext NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `settings`
--

LOCK TABLES `settings` WRITE;
/*!40000 ALTER TABLE `settings` DISABLE KEYS */;
INSERT INTO `settings` VALUES ('main','Nosandjayo','Rental Kamera, Camping, Livestreaming & Outdoor Palu','Jl. Suprapto No. 26, Besusu Tengah, Kec. Palu Timur, Kota Palu, Sulawesi Tengah','0852-9871-0997','contact@gearkita.local','Senin–Minggu, 09.00–21.00 WITA','09.00–20.00 WITA',1,'QRIS Nosandjayo / Transfer Bank Mandiri & BCA (Konfirmasi Manual)','151-00-88992026-1','Nosandjayo Official Store',90,'{\"id\":\"main\",\"shopName\":\"Nosandjayo\",\"tagline\":\"Rental Kamera, Camping, Livestreaming & Outdoor Palu\",\"address\":\"Jl. Suprapto No. 26, Besusu Tengah, Kec. Palu Timur, Kota Palu, Sulawesi Tengah\",\"phone\":\"0852-9871-0997\",\"email\":\"contact@gearkita.local\",\"hours\":\"Senin–Minggu, 09.00–21.00 WITA\",\"pickupHours\":\"09.00–20.00 WITA\",\"rentalBufferDays\":1,\"demoMode\":true,\"bankName\":\"QRIS Nosandjayo / Transfer Bank Mandiri & BCA (Konfirmasi Manual)\",\"bankAccount\":\"151-00-88992026-1\",\"bankHolder\":\"Nosandjayo Official Store\",\"privacyRetentionDays\":90}');
/*!40000 ALTER TABLE `settings` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `stock_movements`
--

DROP TABLE IF EXISTS `stock_movements`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `stock_movements` (
  `id` varchar(120) NOT NULL,
  `product_id` varchar(120) NOT NULL,
  `product_name` varchar(220) NOT NULL DEFAULT '',
  `delta` int(11) NOT NULL DEFAULT 0,
  `stock_after` int(11) NOT NULL DEFAULT 0,
  `reason` varchar(255) NOT NULL DEFAULT '',
  `actor` varchar(190) NOT NULL DEFAULT '',
  `created_at` varchar(64) NOT NULL DEFAULT '',
  `data` longtext NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `stock_movements`
--

LOCK TABLES `stock_movements` WRITE;
/*!40000 ALTER TABLE `stock_movements` DISABLE KEYS */;
/*!40000 ALTER TABLE `stock_movements` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `support_tickets`
--

DROP TABLE IF EXISTS `support_tickets`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `support_tickets` (
  `id` varchar(120) NOT NULL,
  `user_id` varchar(120) NOT NULL DEFAULT '',
  `customer_name` varchar(190) NOT NULL DEFAULT '',
  `subject` varchar(255) NOT NULL,
  `order_id` varchar(120) NOT NULL DEFAULT '',
  `status` varchar(40) NOT NULL DEFAULT 'open',
  `created_at` varchar(64) NOT NULL DEFAULT '',
  `data` longtext NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `support_tickets`
--

LOCK TABLES `support_tickets` WRITE;
/*!40000 ALTER TABLE `support_tickets` DISABLE KEYS */;
/*!40000 ALTER TABLE `support_tickets` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `uploads`
--

DROP TABLE IF EXISTS `uploads`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `uploads` (
  `id` varchar(120) NOT NULL,
  `user_id` varchar(120) NOT NULL,
  `kind` varchar(40) NOT NULL,
  `order_id` varchar(120) NOT NULL DEFAULT '',
  `mime` varchar(80) NOT NULL DEFAULT '',
  `extension` varchar(16) NOT NULL DEFAULT '',
  `created_at` varchar(64) NOT NULL DEFAULT '',
  `data` longtext NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `uploads`
--

LOCK TABLES `uploads` WRITE;
/*!40000 ALTER TABLE `uploads` DISABLE KEYS */;
/*!40000 ALTER TABLE `uploads` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `users` (
  `id` varchar(120) NOT NULL,
  `name` varchar(190) NOT NULL,
  `email` varchar(190) NOT NULL,
  `phone` varchar(64) NOT NULL DEFAULT '',
  `role` varchar(40) NOT NULL DEFAULT 'customer',
  `verification_status` varchar(40) NOT NULL DEFAULT 'unverified',
  `nik_masked` varchar(32) NOT NULL DEFAULT '',
  `birth_date` varchar(20) NOT NULL DEFAULT '',
  `address` text DEFAULT NULL,
  `social_handle` varchar(255) NOT NULL DEFAULT '',
  `instagram` varchar(190) NOT NULL DEFAULT '',
  `facebook` varchar(190) NOT NULL DEFAULT '',
  `google_email` varchar(190) NOT NULL DEFAULT '',
  `active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` varchar(64) NOT NULL DEFAULT '',
  `data` longtext NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `idx_users_email` (`email`),
  KEY `idx_users_role` (`role`),
  KEY `idx_users_verification` (`verification_status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES ('demo-admin','Admin GearKita','admin@gearkita.local','085298710997','admin','verified','','','Jl. Suprapto No. 26, Besusu Tengah, Palu Timur, Kota Palu, Sulawesi Tengah','','','','admin@gearkita.local',1,'2026-11-04T02:34:43+08:00','{\"id\":\"demo-admin\",\"name\":\"Admin GearKita\",\"email\":\"admin@gearkita.local\",\"phone\":\"085298710997\",\"role\":\"admin\",\"passwordHash\":\"$2y$10$2H9HBLSzYzpIN6mWtskoN.J/PdboHMH2rNhrCp.sUkZ6yPIsiv2FO\",\"verificationStatus\":\"verified\",\"address\":\"Jl. Suprapto No. 26, Besusu Tengah, Palu Timur, Kota Palu, Sulawesi Tengah\",\"active\":true,\"favorites\":[],\"createdAt\":\"2026-11-04T02:34:43+08:00\",\"demoIdentity\":true}'),('demo-customer','Budi Pratama','pelanggan@gearkita.local','081234567890','customer','verified','************0001','2000-08-12','Jl. Mawar No. 10, Desa Beraban, Kec. Balinggi, Kab. Parigi Moutong, Sulawesi Tengah','IG: @budi.pratama · FB: Budi Pratama · Google: budi.pratama@email.com','@budi.pratama','Budi Pratama','pelanggan@gearkita.local',1,'2026-11-04T02:34:43+08:00','{\"id\":\"demo-customer\",\"name\":\"Budi Pratama\",\"email\":\"pelanggan@gearkita.local\",\"phone\":\"081234567890\",\"role\":\"customer\",\"passwordHash\":\"$2y$10$Q6Ab7x3PUb92bkZFzfzDPOHDl///8DkztBIhanRP/BqIaWD4nB90a\",\"verificationStatus\":\"verified\",\"nikMasked\":\"************0001\",\"birthDate\":\"2000-08-12\",\"address\":\"Jl. Mawar No. 10, Desa Beraban, Kec. Balinggi, Kab. Parigi Moutong, Sulawesi Tengah\",\"socialHandle\":\"IG: @budi.pratama · FB: Budi Pratama · Google: budi.pratama@email.com\",\"instagram\":\"@budi.pratama\",\"facebook\":\"Budi Pratama\",\"googleEmail\":\"pelanggan@gearkita.local\",\"active\":true,\"favorites\":[\"sony-a7-iv\",\"canon-rp\",\"dji-pocket-4p\",\"alltrek-tenda-otomatis-peak-villa\"],\"createdAt\":\"2026-11-04T02:34:43+08:00\",\"demoIdentity\":true}');
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `verifications`
--

DROP TABLE IF EXISTS `verifications`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `verifications` (
  `id` varchar(120) NOT NULL,
  `user_id` varchar(120) NOT NULL,
  `name` varchar(190) NOT NULL,
  `email` varchar(190) NOT NULL DEFAULT '',
  `phone` varchar(64) NOT NULL DEFAULT '',
  `nik_masked` varchar(32) NOT NULL DEFAULT '',
  `birth_date` varchar(20) NOT NULL DEFAULT '',
  `address` text DEFAULT NULL,
  `social_handle` varchar(255) NOT NULL DEFAULT '',
  `instagram` varchar(190) NOT NULL DEFAULT '',
  `facebook` varchar(190) NOT NULL DEFAULT '',
  `google_email` varchar(190) NOT NULL DEFAULT '',
  `status` varchar(40) NOT NULL DEFAULT 'pending',
  `note` text DEFAULT NULL,
  `submitted_at` varchar(64) NOT NULL DEFAULT '',
  `reviewed_at` varchar(64) NOT NULL DEFAULT '',
  `data` longtext NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_verifications_user` (`user_id`),
  KEY `idx_verifications_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `verifications`
--

LOCK TABLES `verifications` WRITE;
/*!40000 ALTER TABLE `verifications` DISABLE KEYS */;
/*!40000 ALTER TABLE `verifications` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-11-04  2:42:26
