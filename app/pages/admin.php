<?php
$adminScreens = [
'dashboard'=>['AD01','Ringkasan bisnis','Semua yang perlu Anda pantau hari ini.','Utama','grid'],
'categories'=>['AD02','Kategori & subkategori','Atur susunan katalog dan navigasi pelanggan.','Inventaris rental','layers'],
'catalog'=>['AD03','Katalog rental','Kelola alat, tarif harian, dan ketersediaan publik.','Inventaris rental','camera'],
'units'=>['AD04','Unit fisik','Setiap aset memiliki identitas, kondisi, dan riwayat sendiri.','Inventaris rental','box'],
'calendar'=>['AD05','Kalender ketersediaan','Lihat jadwal sewa, waktu inspeksi, dan blok perawatan.','Inventaris rental','calendar'],
'rentals'=>['AD06','Pesanan rental','Dari booking hingga pengembalian yang terdokumentasi.','Inventaris rental','clipboard'],
'packages'=>['AD07','Paket rental','Komponen alat dan ketersediaan dalam satu paket.','Inventaris rental','package'],
'sales'=>['AD08','Produk penjualan','Kelola produk, detail, harga, dan publikasi.','Penjualan','shopping-bag'],
'stock'=>['AD09','Inventaris penjualan','Pantau stok tersedia dan catat setiap penyesuaian.','Penjualan','archive'],
'sale-orders'=>['AD10','Pesanan penjualan','Siapkan pesanan, pengiriman, dan penyelesaian.','Penjualan','truck'],
'services'=>['AD11','Tiket servis','Diagnosis yang jelas. Persetujuan sebelum perbaikan.','Layanan servis','tool'],
'technicians'=>['AD12','Jadwal teknisi','Alokasikan pekerjaan dan pantau beban tim.','Layanan servis','users'],
'verifications'=>['AD13','Verifikasi identitas','Tinjau pengajuan dengan akses dokumen terbatas.','Pelanggan','shield'],
'verification-history'=>['AD14','Riwayat verifikasi','Telusuri keputusan, alasan, dan pengajuan ulang.','Pelanggan','history'],
'customers'=>['AD15','Database pelanggan','Informasi operasional dan aktivitas transaksi.','Pelanggan','users'],
'payments'=>['AD16','Pembayaran & deposit','Rekonsiliasi pembayaran dan dana titipan secara terpisah.','Bisnis','wallet'],
'reports'=>['AD17','Laporan bisnis','Pendapatan dan aktivitas berdasarkan periode pilihan.','Bisnis','chart'],
'promos'=>['AD18','Promo & konten','Kelola kampanye, masa berlaku, dan tujuan promo.','Bisnis','tag'],
'support'=>['AD19','Bantuan pelanggan','Tindak lanjuti pertanyaan, kendala, dan komplain.','Bisnis','message'],
'team'=>['AD20','Tim & akses','Peran yang tepat untuk setiap anggota tim.','Pengelolaan','users'],
'settings'=>['AD21','Pengaturan toko','Identitas usaha, operasional, pembayaran, dan privasi.','Pengelolaan','settings'],
'appearance'=>['AD23','Tema & Beranda','Atur identitas, warna, gambar, dan susunan beranda.','Pengelolaan','layers'],
'audit'=>['AD22','Audit aktivitas','Jejak tindakan penting untuk akuntabilitas operasional.','Pengelolaan','file'],
];
$adminRoleScreens = [
'admin'=>array_keys($adminScreens),
'rental'=>['dashboard','catalog','units','calendar','rentals','packages','customers','support'],
'sales'=>['dashboard','sales','stock','sale-orders','customers','promos','support'],
 'technician'=>['dashboard','services','technicians','support'],
'verifier'=>['dashboard','verifications','verification-history','customers','support'],
'finance'=>['dashboard','payments','reports','customers','support'],
];
$adminRole = $user['role'] ?? '';
$allowedScreens = $adminRoleScreens[$adminRole] ?? [];
$section = (string)($_GET['section'] ?? 'dashboard');
foreach ($adminScreens as $k => $meta) { if (strcasecmp($section, $meta[0]) === 0) { $section = $k; break; } }
if (!isset($adminScreens[$section])) $section = 'dashboard';
$screen = $adminScreens[$section];
$adminLabels = ['admin'=>'Administrator','rental'=>'Operasional rental','sales'=>'Penjualan','technician'=>'Teknisi','verifier'=>'Verifikator','finance'=>'Keuangan'];
function adIcon(string $name): string {
    $paths = ['grid'=>'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>','camera'=>'<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v10h20V9a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="4"/>','calendar'=>'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18m-13 5h2m4 0h2"/>','users'=>'<circle cx="9" cy="8" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3m2-16a3 3 0 0 1 0 6m2 10v-3a6 6 0 0 0-2-4"/>','shield'=>'<path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6z"/><path d="m8 12 3 3 5-6"/>','chart'=>'<path d="M3 3v18h18M7 16v-4m5 4V7m5 9v-6"/>','wallet'=>'<path d="M21 7H3V4h16v3M3 7v13h18V7m-5 5h5v4h-5z"/>','message'=>'<path d="M21 15a3 3 0 0 1-3 3H8l-5 3V6a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3z"/><path d="M7 8h10M7 12h7"/>','tag'=>'<path d="M3 3h8l10 10-8 8L3 11z"/><circle cx="7.5" cy="7.5" r="1"/>','truck'=>'<path d="M2 5h12v12H2zM14 9h4l4 4v4h-8"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>','tool'=>'<path d="m14 6 4 4 3-3a6 6 0 0 1-8 8l-7 7-4-4 7-7a6 6 0 0 1 8-8z"/>','settings'=>'<circle cx="12" cy="12" r="3"/><path d="m9 3 1-1h4l1 3 3 1 3 2-1 3v3l1 3-3 2-3 1-1 2h-4l-1-3-3-1-3-2 1-3v-3L3 8l3-2z"/>','history'=>'<path d="M3 11a9 9 0 1 1 2 7M3 3v8h8M12 7v5l3 2"/>','file'=>'<path d="M14 2H5v20h14V7zM14 2v6h5M8 12h8M8 16h8"/>'];
    $path = $paths[$name] ?? '<path d="m12 3 9 5v9l-9 5-9-5V8zM3 8l9 5 9-5M12 13v9"/>';
    return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'.$path.'</svg>';
}
if (!$allowedScreens): ?>
<section class="ad-gate"><div class="ad-brand-mark">G</div><h1>Akses ruang kerja</h1><p>Masuk menggunakan akun staf untuk mengelola <?=e($siteName)?>.</p><a class="ad-btn ad-btn-primary" href="<?=e(url('login',['next'=>'admin']))?>">Masuk sebagai staf</a><a href="<?=e(url('home'))?>">Kembali ke toko</a></section>
<?php return; endif; ?>
<div class="ad-app" data-admin-section="<?=e($section)?>" data-admin-role="<?=e($adminRole)?>">
<button type="button" class="ad-backdrop" aria-label="Tutup navigasi" hidden></button>
<aside class="ad-sidebar" aria-label="Navigasi admin">
<a class="ad-brand" href="<?=e(url('admin'))?>"><?=site_brand(true)?></a>
<div class="ad-store-label"><span class="ad-store-dot"></span> <?=e($siteName)?> Store <span class="ad-demo-label">LOKAL</span></div>
<nav><?php $lastGroup=''; foreach ($adminScreens as $key=>$item): if (!in_array($key,$allowedScreens,true)) continue; if ($item[3]!==$lastGroup): $lastGroup=$item[3]; ?><p class="ad-nav-label"><?=e($lastGroup)?></p><?php endif; ?><a class="ad-nav-link <?=$section===$key?'is-active':''?>" href="<?=e(url('admin',['section'=>$key]))?>" <?=$section===$key?'aria-current="page"':''?>><?=adIcon($item[4])?><span><?=e($key==='dashboard'?'Dashboard':$item[1])?></span><?php if ($key==='verifications'): ?><span class="ad-nav-count" data-kyc-count hidden></span><?php endif; ?></a><?php endforeach; ?></nav>
<div class="ad-sidebar-foot"><a href="<?=e(url('home'))?>"><?=adIcon('shopping-bag')?> Lihat toko <span>↗</span></a><div class="ad-secure-note"><?=adIcon('shield')?><span>Akses sesuai peran<br><small>Perubahan penting tercatat</small></span></div></div>
</aside>
<div class="ad-workspace">
<header class="ad-topbar"><div class="ad-topbar-left"><button type="button" class="ad-icon-button ad-menu-toggle" aria-label="Buka navigasi">☰</button><span class="ad-topbar-title"><?=e($screen[1])?></span><span class="ad-topbar-divider"></span><span class="ad-today"><?=e(date('d M Y'))?></span></div><div class="ad-topbar-right"><a class="ad-topbar-store" href="<?=e(url('home'))?>">Lihat toko ↗</a><button type="button" class="ad-icon-button" id="ad-refresh" title="Muat ulang data" aria-label="Muat ulang data">↻</button><div class="ad-profile"><span class="ad-avatar"><?=e(strtoupper(substr($user['name']??'A',0,1)))?></span><span><strong><?=e($user['name']??'Admin')?></strong><small><?=e($adminLabels[$adminRole])?></small></span></div></div></header>
<main class="ad-main" id="admin-main">
<div class="ad-breadcrumb">Workspace <span>/</span> <?=e($screen[3])?> <span>/</span> <strong><?=e($screen[1])?></strong></div>
<?php if (!in_array($section,$allowedScreens,true)): ?>
<div class="ad-panel ad-access-denied"><span class="ad-large-icon"><?=adIcon('shield')?></span><h1>Akses terbatas</h1><p>Halaman ini tidak termasuk izin peran Anda. Hubungi administrator jika membutuhkan penyesuaian akses.</p><a class="ad-btn ad-btn-primary" href="<?=e(url('admin'))?>">Kembali ke dashboard</a></div>
<?php else: ?>
<div class="ad-page-heading"><div><div class="ad-eyebrow"><?=e($screen[0])?> · <?=e(mb_strtoupper($siteName))?> OPERATIONS</div><h1><?=e($screen[1])?></h1><p><?=e($screen[2])?></p></div><div class="ad-heading-actions" id="ad-heading-actions"></div></div>
<?php if ($section==='dashboard'): ?>
<div class="ad-welcome"><div><span class="ad-live-pill"><span></span> RINGKASAN OPERASIONAL</span><h2>Siap untuk hari yang produktif?</h2><p>Booking, stok, dan layanan Anda dalam satu tempat.</p></div><div class="ad-welcome-art"><?=adIcon('camera')?><span class="ad-art-ring"></span></div></div>
<?php endif; ?>
<div class="ad-inline-alert" id="ad-error" role="alert" hidden></div>
<?php if (in_array($section,['reports','calendar','dashboard'],true)): ?><div class="ad-period-bar"><label>Periode <input type="date" id="ad-from" value="<?=e(date('Y-m-01'))?>"></label><span>—</span><label><span class="ad-sr">Sampai</span><input type="date" id="ad-until" value="<?=e(date('Y-m-t'))?>"></label><button type="button" class="ad-btn ad-btn-small" id="ad-period-apply">Terapkan</button><span class="ad-muted">Waktu Asia/Makassar</span></div><?php endif; ?>
<?php if (!in_array($section,['dashboard','settings','appearance','reports','calendar','technicians'],true)): ?><div class="ad-toolbar"><label class="ad-search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" width="19" height="19"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg><input id="ad-search" type="search" placeholder="Cari <?=e(strtolower($screen[1]))?>…" aria-label="Cari di halaman"></label><select id="ad-status-filter" aria-label="Filter status"><option value="">Semua status</option></select><span class="ad-result-count" id="ad-result-count"></span></div><?php endif; ?>
<section id="ad-content" aria-live="polite" aria-busy="true"><div class="ad-loading"><span class="ad-spinner"></span><span>Menyiapkan ruang kerja…</span></div></section>
<div class="ad-page-footer"><span><?=e($siteName)?> Workspace</span><span>Data lokal • Hak akses terkontrol</span></div>
<?php endif; ?>
</main>
</div>
</div>
<dialog id="ad-dialog" class="ad-dialog"><div class="ad-dialog-heading"><div><span class="ad-eyebrow"><?=e($siteName)?> WORKSPACE</span><h2 id="ad-dialog-title"></h2></div><button type="button" class="ad-icon-button" data-close-dialog aria-label="Tutup dialog">×</button></div><div id="ad-dialog-content"></div></dialog>
<div id="ad-toast" class="ad-toast" role="status" hidden></div>
