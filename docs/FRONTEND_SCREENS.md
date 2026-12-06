# GearKita Frontend Screen Mapping (Native PHP + Vanilla JS)

Dokumen ini memetakan seluruh **71 layar blueprint** (`docs/SCREEN_INVENTORY.json` & `docs/reference/GearKita_Master_Blueprint_UIUX.md`) ke rute PHP native (`index.php`), template server (`app/pages/customer.php`, `app/pages/admin.php`), dan modul interaktif browser (`assets/js/app.js`, `assets/js/admin.js`).

---

## 1. Pelanggan & Publik (`P01` – `P37`)

Seluruh layar pelanggan dirender melalui `index.php` -> `app/pages/customer.php` dan dihidupkan oleh `assets/js/app.js`.

| Kode | Nama Layar | Rute URL (`index.php`) | Implementasi & Handler |
|---|---|---|---|
| **P01** | Beranda (Home) | `?page=home` (default `/e-commerce/`) | Hero editorial, 5 pilar kategori utama, strip keunggulan, pilihan rental, pilihan produk jual, dan banner layanan servis (`app/pages/customer.php`). |
| **P02** | Semua Kategori (5 Pilar) | `?page=categories` | Grid lengkap 5 pilar (`kamera`, `livestreaming`, `camping`, `service`, `produk`) dengan deskripsi dan navigasi langsung (`app/pages/customer.php`). |
| **P03** | Katalog Rental Kamera | `?page=rental&category=kamera` | Katalog filterable untuk kamera, lensa, gimbal, dan aksesori (`app/pages/customer.php`). |
| **P04** | Katalog Rental Livestreaming | `?page=rental&category=livestreaming` | Katalog filterable switcher, capture card, audio wireless, dan perangkat siaran (`app/pages/customer.php`). |
| **P05** | Katalog Rental Camping | `?page=rental&category=camping` | Katalog filterable tenda, sleeping bag, lampu, dan perlengkapan outdoor (`app/pages/customer.php`). |
| **P06** | Katalog Penjualan Produk | `?page=sale` / `?page=sale&category=produk` | Katalog produk jual baru/resmi dengan informasi stok jual terpisah dari unit sewa (`app/pages/customer.php`). |
| **P07** | Halaman Jasa Service | `?page=service` | Landing layanan servis 3 langkah (Ceritakan kendala, Pemeriksaan teknisi, Persetujuan estimasi) dan kategori perangkat (`app/pages/customer.php`). |
| **P08** | Pencarian & Filter Global | `?page=search&q=...` | Pencarian lintas nama, merek, dan deskripsi dengan filter kategori, jenis layanan (`rental`/`sale`/`service`), dan urutan harga (`app/pages/customer.php`). |
| **P09** | Daftar Paket / Bundling | `?page=packages` | Katalog paket produksi dan paket camping dengan rincian isi paket (`contents`) (`app/pages/customer.php`). |
| **P10** | Promo & Voucher Toko | `?page=promotions` | Daftar promo aktif dari database (`#promotions-list`, `assets/js/app.js`) beserta syarat penggunaan dan masa berlaku. |
| **P11** | Detail Item Rental | `?page=product&id=sony-a7-iv` | Galeri foto & thumbnail switcher, spesifikasi, kelengkapan, kondisi unit, ulasan pelanggan nyata (`data-product-reviews`), pemilihan paket durasi sewa (6 Jam, 12 Jam, 18 Jam, 24 Jam, 2 Hari, 3 Hari, Seterusnya) dengan tampilan harga dinamis, kalkulator jam ambil & kembali otomatis, info jeda siap sewa 1 jam (`.rental-buffer-info`), cek ketersediaan (`#check-availability` -> `availability`), dan tombol keranjang rental (`app/pages/customer.php`, `assets/js/app.js`). |
| **P12** | Detail Paket Rental | `?page=product&id=creator-kit` (atau paket multi-komponen) | Menampilkan rincian komponen paket, deposit, dan pengecekan ketersediaan komponen paket secara menyeluruh (`app/pages/customer.php`, `assets/js/app.js`). |
| **P13** | Detail Produk Jual | `?page=product&id=sandisk-128` | Informasi stok penjualan, spesifikasi, garansi/kelengkapan, dan tombol tambah ke keranjang belanja (`app/pages/customer.php`, `assets/js/app.js`). |
| **P14** | Form Pengajuan Service | `?page=service-form` | Form jenis perangkat, merek, model, keluhan (min. 10 karakter), kelengkapan, usulan tanggal penyerahan, dan persetujuan pemeriksaan awal (`#service-form` -> `service.create`). |
| **P15** | Jadwal & Penyerahan Service | `?page=service-schedule` | Pemilihan usulan tanggal penyerahan servis dan catatan bahwa jadwal final dikonfirmasi oleh tim (`app/pages/customer.php`). |
| **P16** | Keranjang Rental | `?page=cart&type=rental` | Daftar item rental di keranjang dengan pengubah tanggal ambil/kembali, jumlah unit, pemeriksaan ulang ketersediaan (`availability`), dan rincian sewa vs deposit (`#cart-items`, `#cart-summary`, `assets/js/app.js`). |
| **P17** | Keranjang Belanja Produk | `?page=cart&type=sale` | Daftar produk jual di keranjang terpisah dari rental, pengubah kuantitas sesuai batas stok, dan ringkasan subtotal (`#cart-items`, `assets/js/app.js`). |
| **P18** | Checkout Rental | `?page=checkout&type=rental` | Validasi status verifikasi akun, pilihan ambil di toko / pengiriman (dikonfirmasi tim), alamat, catatan, persetujuan syarat, idempotency key, dan pembuatan pesanan (`#checkout-form` -> `checkout.create`). |
| **P19** | Checkout Pembelian Produk | `?page=checkout&type=sale` | Checkout khusus pembelian produk dengan validasi stok server dan pemisahan penuh dari transaksi rental (`#checkout-form` -> `checkout.create`). |
| **P20** | Pembayaran & Instruksi | `?page=payment&id=GK-...` | Instruksi pembayaran manual (QRIS toko / transfer bank), pemilihan metode pembayaran, nomor referensi, unggah bukti bayar (`upload` + `order.pay`), dan status menunggu konfirmasi keuangan (`#order-detail`, `assets/js/app.js`). |
| **P21** | Status Pembayaran & Konfirmasi | `?page=payment-status&id=GK-...` | Tampilan status pembayaran (`unpaid`, `pending_review`, `paid`, `refunded`) serta rincian bukti pembayaran dan waktu konfirmasi (`#order-detail`, `assets/js/app.js`). |
| **P22** | Pesanan Saya (Semua Kategori) | `?page=orders` | Daftar seluruh transaksi pelanggan dengan tab filter (`Semua`, `Rental`, `Pembelian`, `Service`, `Selesai`) (`#orders-list`, `#order-tabs`, `assets/js/app.js`). |
| **P23** | Detail Booking Rental | `?page=order&id=GK-...` | Ringkasan pesanan rental, status lifecycle, jadwal ambil/kembali, rincian biaya sewa + deposit, item & kode unit yang dialokasikan, serta timeline riwayat status (`#order-detail`, `assets/js/app.js`). |
| **P24** | Serah Terima & Kondisi Awal Rental | `?page=handover&id=GK-...` | Panel serah terima & pemeriksaan unit (`inspection`), kondisi awal/akhir, dan rincian pengembalian atau pemotongan deposit (`#order-detail`, `assets/js/app.js`). |
| **P25** | Pengajuan Perpanjangan Sewa | `?page=extension&id=GK-...` | Form pengajuan tanggal kembali baru (`#extension-form` -> `order.extension.request`) dengan validasi ketersediaan dan biaya tambahan (`#order-detail`, `assets/js/app.js`). |
| **P26** | Pengembalian & Penyelesaian Deposit | `?page=return&id=GK-...` | Status pengembalian unit, hasil pemeriksaan akhir, alasan potongan (jika ada), dan jumlah deposit yang dikembalikan (`refundAmount`) (`#order-detail`, `assets/js/app.js`). |
| **P27** | Detail Pesanan Pembelian & Pengiriman | `?page=tracking&id=GK-...` | Detail pesanan produk jual, metode pengambilan/pengiriman, catatan konfirmasi kurir/toko, dan riwayat status (`#order-detail`, `assets/js/app.js`). |
| **P28** | Detail & Tracking Service | `?page=service-tracking&id=GK-...` | Pelacakan tiket servis (`requested` -> `received` -> `diagnosing` -> `quoted` -> `approved` -> `repairing` -> `ready` -> `completed`), perangkat, keluhan, dan teknisi (`#order-detail`, `assets/js/app.js`). |
| **P29** | Persetujuan Estimasi Biaya Service | `?page=estimate&id=GK-...` | Rincian diagnosis teknisi, estimasi biaya, rincian pengerjaan, dan tombol **Setujui Estimasi** / **Tolak Estimasi** (`service.estimate.respond`) (`#order-detail`, `assets/js/app.js`). |
| **P30** | Riwayat Transaksi & Invoice | `?page=history` | Daftar transaksi selesai/dibatalkan dan tampilan cetak ringkasan transaksi (`window.print()`) (`app/pages/customer.php`, `assets/js/app.js`). |
| **P31** | Favorit / Tersimpan | `?page=favorites` | Daftar perlengkapan yang disimpan pelanggan (`favorite.toggle`, tersinkronisasi di akun atau `localStorage` untuk tamu) (`app/pages/customer.php`, `assets/js/app.js`). |
| **P32** | Notifikasi | `?page=notifications` | Daftar notifikasi perubahan pesanan dan verifikasi identitas beserta tombol tandai dibaca (`notification.read`) (`app/pages/customer.php`, `assets/js/app.js`). |
| **P33** | Akun Saya & Buku Alamat | `?page=account` | Pengelolaan nama, nomor telepon, alamat pengiriman/identitas (`profile.update`), dan ringkasan status verifikasi (`app/pages/customer.php`, `assets/js/app.js`). |
| **P34** | Keamanan Akun & Privasi Data | `?page=security` | Form ubah kata sandi (`auth.password`) dan pengelolaan privasi/permintaan penghapusan data (`app/pages/customer.php`, `assets/js/app.js`). |
| **P35** | Pusat Bantuan & Hubungi CS | `?page=help` | FAQ operasional dan form pengiriman pesan/tiket bantuan (`support.create`) (`app/pages/customer.php`, `assets/js/app.js`). |
| **P36** | Syarat Sewa, Deposit, Denda & Kebijakan | `?page=policies` | Aturan lengkap perhitungan hari kalender inklusif, masa jeda pemeriksaan (buffer), deposit, pembatalan, servis, dan privasi (`app/pages/customer.php`). |
| **P37** | Halaman Kosong / Error / Maintenance | `?page=maintenance` (serta empty state katalog/produk) | Tampilan halaman tidak ditemukan / pemeliharaan dengan navigasi kembali ke beranda (`app/pages/customer.php`). |

---

## 2. Autentikasi & Verifikasi Identitas (`A01` – `A12`)

Seluruh alur autentikasi dan KYC internal dirender melalui `app/pages/customer.php` dan ditangani oleh `assets/js/app.js`.

| Kode | Nama Layar | Rute URL (`index.php`) | Implementasi & Handler |
|---|---|---|---|
| **A01** | Masuk (Login) | `?page=login` | Form login email & kata sandi (`auth.login`), toggle lihat sandi, catatan jujur bahwa Google OAuth belum tersedia, dan tombol akses demo lokal jika `demoMode` aktif. |
| **A02** | Daftar Akun (Register) | `?page=register` | Form pendaftaran akun baru (`auth.register`, sandi min. 10 karakter) dengan tautan syarat layanan dan kebijakan privasi yang dapat diakses publik. |
| **A03** | Verifikasi Kontak (OTP / Link) | `?page=contact-verification` | Pemberitahuan transparan bahwa OTP email/SMS otomatis belum terhubung dan kontak ditinjau bersama pengajuan identitas. |
| **A04** | Pemberitahuan Privasi & Persetujuan Data | `?page=privacy` | Kebijakan privasi lengkap mengenai penggunaan KTP & foto diri, enkripsi penyimpanan, masa retensi (`privacyRetentionDays`), dan hak koreksi/penghapusan. |
| **A05** | Step 1 — Informasi Data Diri | `?page=identity` | Langkah 1 form KYC: Nama sesuai KTP, NIK 16 digit, tanggal lahir, dan alamat lengkap (`#step-profile`). |
| **A06** | Step 2 — Unggah Foto KTP | `?page=documents` | Langkah 2 form KYC: Input unggah foto KTP (`JPEG`/`PNG`/`WebP`, maks 5 MB) melalui endpoint terproteksi `upload` (`#step-documents`). |
| **A07** | Step 2B — Unggah Foto Diri (Selfie) | `?page=selfie` | Input unggah foto diri (`capture="user"`) dengan keterangan eksplisit bahwa ini pemeriksaan manual internal, bukan liveness biometrik otomatis. |
| **A08** | Step 3 — Informasi Akun Media Sosial | `?page=social` | Input opsional nama akun/URL profil sosial sebagai catatan tambahan tanpa klaim OAuth atau validasi kepemilikan otomatis (`#step-social`). |
| **A09** | Step 4 — Tinjau & Kirim Verifikasi | `?page=identity-review` | Kotak persetujuan pemrosesan data identitas dan pengiriman form (`#identity-form` -> `identity.submit`), termasuk opsi dokumen contoh saat `demoMode` aktif. |
| **A10** | Status Verifikasi: Menunggu Review | `?page=verification` | Kartu status verifikasi akun (`unverified`, `pending`, `verified`, `revision`, `rejected`) beserta estimasi peninjauan tim internal. |
| **A11** | Status Verifikasi: Perlu Perbaikan | `?page=revision` | Menampilkan catatan spesifik dari peninjau (`verificationNote`) dan tombol **Perbaiki dan ajukan kembali** menuju `?page=identity`. |
| **A12** | Status Verifikasi: Disetujui | `?page=verification` (saat `verified`) | Badge `VERIFIED` dan akses penuh ke checkout rental, pembelian produk, serta pengajuan servis. |

---

## 3. Admin & Operasional Toko (`AD01` – `AD22`)

Pemetaan mengikuti `app/pages/admin.php`. Alias kode AD tetap diterima; rute bernama di bawah lebih mudah dibaca. Detail CRUD tersedia pada `docs/ADMIN_CRUD.md`.

| Kode | Nama layar | Rute | Kemampuan |
|---|---|---|---|
| AD01 | Ringkasan bisnis | `?page=admin&section=dashboard` | Ringkasan aktivitas dan pendapatan terkonfirmasi. |
| AD02 | Kategori & subkategori | `?page=admin&section=categories` | CRUD kategori/subkategori; lima pilar utama dilindungi. |
| AD03 | Katalog rental | `?page=admin&section=catalog` | CRUD katalog rental, tarif, deposit, gambar dan publikasi. |
| AD04 | Unit fisik | `?page=admin&section=units` | CRUD aset fisik; reservasi aktif dilindungi. |
| AD05 | Kalender ketersediaan | `?page=admin&section=calendar` | Kalender ketersediaan, reservasi dan buffer inspeksi. |
| AD06 | Pesanan rental | `?page=admin&section=rentals` | Detail dan perubahan status pesanan rental melalui admin.order.update. |
| AD07 | Paket rental | `?page=admin&section=packages` | CRUD paket dan komponen; komponen aktif dilindungi. |
| AD08 | Produk penjualan | `?page=admin&section=sales` | CRUD produk penjualan dan stok awal. |
| AD09 | Inventaris penjualan | `?page=admin&section=stock` | Penyesuaian stok beralasan melalui admin.stock.adjust dan ekspor CSV. |
| AD10 | Pesanan penjualan | `?page=admin&section=sale-orders` | Detail dan status pesanan jual, pelacakan dan penyelesaian. |
| AD11 | Tiket servis | `?page=admin&section=services` | Tiket servis, diagnosis/estimasi dan CRUD katalog layanan. |
| AD12 | Jadwal teknisi | `?page=admin&section=technicians` | Penugasan teknisi dan jadwal melalui admin.service.assign. |
| AD13 | Verifikasi identitas | `?page=admin&section=verifications` | Review identitas; dokumen diakses melalui action=document dengan otorisasi. |
| AD14 | Riwayat verifikasi | `?page=admin&section=verification-history` | Riwayat keputusan KYC dan alasan pemeriksaan. |
| AD15 | Database pelanggan | `?page=admin&section=customers` | CRUD akun pelanggan oleh admin, detail dan riwayat pesanan. |
| AD16 | Pembayaran & deposit | `?page=admin&section=payments` | Konfirmasi bukti terbaru melalui admin.order.update; refund melalui admin.refund. |
| AD17 | Laporan bisnis | `?page=admin&section=reports` | Pendapatan terkonfirmasi tanpa deposit, periode, dan ekspor CSV. |
| AD18 | Promo & konten | `?page=admin&section=promos` | CRUD promo persen/nominal, kode dan periode. |
| AD19 | Bantuan pelanggan | `?page=admin&section=support` | Balasan serta status tiket melalui admin.support.reply. |
| AD20 | Tim & akses | `?page=admin&section=team` | CRUD staf dan hak akses; perlindungan akun sendiri/admin terakhir. |
| AD21 | Pengaturan toko | `?page=admin&section=settings` | Pengaturan usaha, pembayaran manual dan kebijakan melalui admin.settings.save. |
| AD22 | Audit aktivitas | `?page=admin&section=audit` | Audit aktivitas yang tidak dapat dihapus melalui CRUD. |
