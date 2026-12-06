# CRUD Admin GearKita

Buka `http://localhost/e-commerce/index.php?page=admin`. Runtime tetap PHP native dan MySQL/MariaDB XAMPP. Perubahan disimpan melalui API PHP; tombol tidak hanya mengubah tampilan sementara.

## Menu yang dapat dikelola

| Menu | Tambah | Baca / ubah | Hapus |
|---|---|---|---|
| Kategori & subkategori | Tambah subkategori pada salah satu lima pilar | Nama, deskripsi, publikasi; ID tetap | Subkategori kosong dihapus; yang berisi produk diarsipkan. Lima pilar utama dilindungi. |
| Katalog rental | Produk baru dan tarif/deposit | Detail produk, kategori, gambar lokal, kelengkapan, publikasi | Produk tanpa keterkaitan dihapus; yang mempunyai riwayat/unit diarsipkan. |
| Unit fisik | Nomor aset, produk, kondisi | Nomor aset, kondisi, status tersedia/perawatan/nonaktif | Reservasi aktif ditolak. Unit historis dinonaktifkan; unit baru dapat dihapus. Jumlah unit produk dihitung ulang. |
| Paket rental | Paket beserta ID/jumlah komponen | Komponen, tarif, deposit, deskripsi, publikasi | Paket baru dihapus, paket historis diarsipkan. Komponen paket aktif tidak dapat dihapus. |
| Produk penjualan | Produk baru dengan stok awal | Detail, harga, gambar, kategori, publikasi | Mengikuti aturan produk. Perubahan stok setelah pembuatan melalui menu Inventaris penjualan dan alasan penyesuaian. |
| Tiket servis → Katalog layanan servis | Layanan dan biaya awal | Nama/deskripsi, kategori, biaya awal, publikasi | Layanan yang terikat pekerjaan aktif ditolak; layanan historis diarsipkan. |
| Promo & konten | Judul, kode, nominal/persen, periode | Semua data promo | Promo tanpa transaksi dihapus; jika mempunyai referensi transaksi diarsipkan. |
| Database pelanggan | Akun pelanggan baru | Profil, kontak, status akun, kata sandi baru opsional | Akun tanpa riwayat dihapus. Akun dengan transaksi/dokumen/aktivitas diarsipkan dan akses dicabut. |
| Tim & akses | Akun staf baru dengan peran | Nama, email, telepon, peran, status, kata sandi baru opsional | Akun sendiri dan administrator terakhir dilindungi; riwayat petugas dipertahankan melalui arsip. |

Klik **Hapus**, baca penjelasan, centang konfirmasi, lalu klik **Hapus / arsipkan data**. Server menentukan penghapusan atau pengarsipan berdasarkan keterkaitan data. Penolakan dan alasan tampil pada dialog. Data arsip masih dapat dilihat admin; dapat diaktifkan kembali melalui Edit selama validasinya terpenuhi.

Pesanan, pembayaran, keputusan verifikasi, pergerakan stok, dan audit aktivitas tetap mengikuti alur bisnisnya: ubah status, batalkan, refund, atau tutup kasus. Data tersebut tidak memiliki penghapusan bebas yang dapat merusak jejak transaksi.

## Perubahan pada toko pelanggan

- Nama/deskripsi lima kategori mengambil data tersimpan; lima kelompok utama tetap dipertahankan.
- Subkategori aktif tersedia di filter katalog. Memilih pilar utama menyertakan produk dari subkategorinya.
- Kategori atau produk nonaktif disembunyikan dan tidak dapat dipesan lewat API langsung.
- Halaman paket hanya menampilkan produk yang benar-benar ditandai paket.
- Halaman layanan menampilkan katalog servis yang dibuat admin. Pengajuan servis menyimpan ID layanan agar riwayat dan perlindungan penghapusan konsisten. Biaya final tetap melalui persetujuan estimasi.

## Kontrol akses dan data

Semua mutasi memakai POST, CSRF, pemeriksaan asal permintaan, pembatasan permintaan, transaksi database, dan audit. Server membatasi staf rental/penjualan/teknisi sesuai modul; hanya admin dapat mengelola kategori dan akun. Endpoint hapus memakai daftar entitas yang diizinkan, bukan nama tabel bebas.

Akun pelanggan baru tetap **belum terverifikasi**. Mengubah identitas atau kontak pelanggan yang sudah disetujui meminta pemeriksaan ulang. Perubahan password/peran/status/kontak mencabut sesi lama sesuai kontrol autentikasi. Password baru minimal 12 karakter dan maksimal 72 byte. Mengganti password sendiri dilakukan melalui halaman keamanan akun.

Pemilihan gambar memakai file gambar lokal yang benar-benar tersedia. Mengedit produk mempertahankan gambar lama, termasuk aset tambahan yang tidak berada pada daftar pilihan awal. Unggah foto produk baru melalui admin belum ditambahkan pada perubahan ini.

## Bukti pengujian

Tanggal: 2 November 2026. **57 skenario lulus, 0 gagal**:

- 7 pengujian backend PHP.
- 40 pengujian API/keamanan/CRUD/MySQL, termasuk persaingan stok/unit, perlindungan riwayat, hak akses, dan pemblokiran penghapusan entitas transaksi.
- 8 pengujian CRUD browser memakai database MySQL sementara: kategori, produk jual, rental/unit, paket, layanan, promo, pelanggan/tim, serta dialog mobile.
- 2 pengujian browser regresi: XSS/CSV dan semua 22 bagian admin pada XAMPP.

```sh
sh scripts/check-php.sh
node --test tests/api.test.mjs tests/security.test.mjs tests/admin-crud.test.mjs tests/mysql-security.test.mjs
node --test tests/admin-crud-browser.test.mjs tests/browser-security.test.mjs
```

Database browser CRUD memakai nama acak `gearkita_crud_*` dan dihapus setelah tes; data operasional tidak dipakai untuk percobaan perubahan/hapus. Artefak lokal berada di `.runtime/crud-final-php.log`, `.runtime/crud-final-api.log`, `.runtime/crud-final-browser.log`, dan screenshot `.runtime/crud-mobile-*.png`.

Salah satu bug lama yang dibuktikan melalui browser: kontrol form bernama `id` menutupi properti `form.id`, sehingga handler submit dilewati dan browser berpindah halaman. Handler sekarang membaca atribut ID dan formulir kategori berhasil menyimpan setelah muat ulang.

