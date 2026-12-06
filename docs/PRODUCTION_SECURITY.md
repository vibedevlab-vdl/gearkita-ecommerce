# Persiapan produksi GearKita

Status saat audit 2 November 2026: **lokal saja, belum layak dibuka ke internet**. Jangan menghapus `Require local` hanya agar situs dapat diakses dari luar. Penjagaan aplikasi juga membatasi mode non-produksi ke loopback. Tidak ada deployment publik pada pekerjaan ini.

## Urutan pekerjaan sebelum publikasi

1. Siapkan staging terpisah dan backup teruji dari database GearKita beserta folder privat. Pertahankan kunci identitas secara terpisah dan terenkripsi. Upgrade PHP, Apache/OpenSSL, dan MariaDB ke patch pada cabang yang masih didukung; jalankan kembali seluruh suite. Jangan menimpa runtime XAMPP bersama sebelum kompatibilitas proyek lain dibuktikan.
2. Buat database produksi baru atau migrasikan salinan yang sudah disanitasi. Gunakan akun migrasi terpisah saat DDL; akun runtime hanya CRUD. Konfigurasi native PHP tidak membutuhkan npm/build atau framework. `GEARKITA_DB_INITIALIZE=1` hanya untuk CLI migrasi/fixture, bukan request Apache. `records` adalah sumber data aplikasi dan tabel relasional adalah cermin; jangan mengubah tabel cermin secara manual di phpMyAdmin.
3. Set `GEARKITA_APP_ENV=production` dan `GEARKITA_DEMO_MODE=0` di konfigurasi server. Sediakan `GEARKITA_DB_CONFIG` menunjuk file PHP privat di luar DocumentRoot, berisi `database`, `socket`, `user`, `password`. Akun root atau sandi kosong ditolak pada mode produksi. Untuk koneksi database remote, perlu konfigurasi TLS dan pengujian tersendiri; kode saat ini memakai Unix socket lokal.
4. Buat staf/admin nyata melalui provisioning yang terkendali. Nonaktifkan akun `demo-*`, lakukan peninjauan hak akses dan data contoh. Tambahkan MFA staf/admin beserta recovery dan reautentikasi untuk perubahan peran, rekening, refund, dan dokumen sensitif. MFA belum diimplementasikan pada versi ini.
5. Pasang domain HTTPS dengan sertifikat sah. Pastikan Apache menetapkan `HTTPS=on` hanya dari terminasi TLS tepercaya; aplikasi tidak mempercayai `X-Forwarded-Proto` dari klien. Verifikasi cookie `Secure; HttpOnly; SameSite=Lax`, HSTS, CSP, ukuran request, timeout, dan error page. Gunakan origin tersendiri tanpa aplikasi lain yang dapat menulis JavaScript. Atur `ServerTokens Prod` pada server produksi; banner Apache lokal masih menampilkan versi.
6. Terapkan firewall, akun database tanpa akses global, monitoring/anomali login, penyimpanan log di luar database aplikasi, dan backup serta uji pemulihan berkala. Atur retensi/penghapusan dokumen dengan persetujuan pemilik data; nilai retensi di UI belum menjalankan job otomatis. Data pribadi sensitif tidak boleh masuk log/debug/dump publik.
7. Jalankan penetration test independen sesuai ASVS L2 dan pengujian beban; periksa semua peran, proses refund, verifikasi, inventaris, dan pemulihan. Setelah bukti dan tindakan tersisa tuntas, ubah pembatas akses Apache melalui perubahan deployment yang dapat direview.

## Pemeriksaan yang dapat dijalankan

```sh
sh scripts/check-php.sh
node --test tests/api.test.mjs tests/security.test.mjs tests/mysql-security.test.mjs
node --test tests/browser-security.test.mjs
/Applications/XAMPP/xamppfiles/bin/php -n scripts/security-readiness.php
```

`security-readiness.php` hanya membaca konfigurasi/database dan mengeluarkan status tanpa kredensial. Exit 1 berarti masih ada penghalang atau bukti deployment yang belum dinilai. Script ini sengaja tidak menerbitkan persetujuan produksi otomatis. Suite browser untuk XAMPP lokal menggunakan akun demo; sesuaikan dengan akun QA pada staging privat setelah demo dimatikan.

Provisioning lokal yang telah dilakukan ada pada `scripts/provision-database.php`; script menolak menimpa konfigurasi atau akun yang sudah ada. File privat macOS menggunakan mode 0600 plus ACL baca hanya bagi user `daemon`, direktori mode 0700 plus ACL traversal untuk `daemon`. Pada Linux, gunakan ownership/group service yang tepat tanpa izin baca umum. Jangan mengubah folder privat menjadi 0777.

Mode tes SQLite dipilih hanya ketika `GEARKITA_DATA_DIR` diset tanpa `GEARKITA_FORCE_MYSQL=1`. Untuk mengatur folder privat produksi sambil memakai MySQL, set `GEARKITA_DB_DRIVER=mysql` secara eksplisit. Database yang tidak tersedia harus menghasilkan 503, bukan database kosong baru.

## Batas kontrol saat ini

Kunci AES-GCM dan file disimpan terpisah dari web, tetapi server yang sepenuhnya dikuasai tetap dapat membaca kunci. Simpan cadangan kunci dengan akses berbeda, pertimbangkan KMS untuk deployment bisnis, dan uji pemulihan. Login tidak mengklaim verifikasi kepemilikan email/telepon. Pembayaran/refund adalah rekonsiliasi manual dan tidak memindahkan dana bank.

Penguncian transaksi MySQL mengutamakan kebenaran stok/unit untuk satu toko. Ini bukan bukti throughput enterprise; lakukan uji beban sebelum mengubah desain menjadi penguncian per unit/produk.
