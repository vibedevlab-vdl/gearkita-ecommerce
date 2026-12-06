# GearKita — Rental · Shop · Service

Aplikasi e-commerce satu toko untuk **rental kamera, livestreaming, camping, penjualan perlengkapan, dan jasa servis**. Dibangun dengan **PHP native**, **MySQL/MariaDB**, HTML, CSS, dan JavaScript browser tanpa framework atau proses build.

## Screenshots

### Beranda
![GearKita Home](./docs/screenshots/01-home.png)

### Katalog Rental
![GearKita Rental](./docs/screenshots/02-rental.png)

### Belanja Produk
![GearKita Shop](./docs/screenshots/03-shop.png)

---

## Fitur Utama

- **Rental, Shop & Service** dalam satu platform terpadu.
- **Katalog & Pencarian** dengan kategori kamera, livestreaming, camping, jasa servis, dan belanja produk.
- **Manajemen Pesanan & Verifikasi Identitas** pelanggan dengan enkripsi dokumen lokal (AES-256-GCM).
- **Panel Admin Lengkap** (CRUD produk, kategori, pesanan, pembayaran, promo, ulasan, tiket bantuan, dan pengaturan tampilan dinamis).
- **Tanpa Build Step** — langsung jalan di Apache + PHP + MySQL (XAMPP).

---

## Cara Install di Localhost (XAMPP & phpMyAdmin)

### Persyaratan
- **XAMPP** (PHP 8.1+ & MySQL / MariaDB) — mendukung **macOS** dan **Windows**
- Browser modern

### Langkah 1 — Clone ke `htdocs` XAMPP
- **macOS:**
  ```bash
  cd /Applications/XAMPP/xamppfiles/htdocs
  git clone https://github.com/vibedevlab-vdl/gearkita-ecommerce.git e-commerce
  ```
- **Windows:**
  ```bash
  cd C:\xampp\htdocs
  git clone https://github.com/vibedevlab-vdl/gearkita-ecommerce.git e-commerce
  ```

### Langkah 2 — Jalankan Apache & MySQL
1. Buka **XAMPP Control Panel / Manager**.
2. Klik **Start** pada **Apache** dan **MySQL**.

### Langkah 3 — Import Database di phpMyAdmin
1. Buka **http://localhost/phpmyadmin/** di browser.
2. Klik tab **Import**.
3. Pilih file **`database/gearkita_db.sql`** *(otomatis membuat database `gearkita` beserta seluruh tabel dan data contoh)*.
4. Klik **Import / Go**.

**Alternatif via Terminal (macOS):**
```bash
/Applications/XAMPP/xamppfiles/bin/mysql -u root < /Applications/XAMPP/xamppfiles/htdocs/e-commerce/database/gearkita_db.sql
```

### Langkah 4 — Konfigurasi Koneksi Database
Aplikasi membaca koneksi MySQL dari environment variable atau file konfigurasi `/Applications/XAMPP/xamppfiles/etc/gearkita/database.php`. Untuk menjalankan cepat di localhost XAMPP standar (`user: root`, `password: ""`):

```php
<?php
return [
    'host'     => '127.0.0.1',
    'port'     => 3306,
    'database' => 'gearkita',
    'user'     => 'root',
    'password' => '',
    'socket'   => '/Applications/XAMPP/xamppfiles/var/mysql/mysql.sock',
];
```

### Langkah 5 — Akses Aplikasi
Buka **http://localhost/e-commerce/** di browser.

### Akun Demo Lokal
| Peran | Email | Kata Sandi |
| :--- | :--- | :--- |
| Admin | `admin@gearkita.local` | `GearKita!2026` |
| Pelanggan Terverifikasi | `pelanggan@gearkita.local` | `GearKita!2026` |

---

## Struktur Proyek

- `index.php` — Entrypoint dan router halaman PHP.
- `app/` — Template tampilan pelanggan, admin, dan helper.
- `api/` — Backend REST API PHP native & seeder.
- `assets/` — Stylesheet CSS dan JavaScript browser.
- `database/` — Dump database `gearkita_db.sql` dan skema `schema.sql`.
- `public/media/` — Aset media lokal.
