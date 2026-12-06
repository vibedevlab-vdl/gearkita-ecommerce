<?php
declare(strict_types=1);
require_once __DIR__.'/appearance.php';
function e(mixed $value): string { return htmlspecialchars((string) ($value ?? ''), ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }
function money(mixed $value): string { return 'Rp' . number_format((float) $value, 0, ',', '.'); }
function url(string $page = 'home', array $params = []): string { return 'index.php?' . http_build_query(array_merge(['page' => $page], $params)); }
function media(mixed $name): string { return gk_media_url((string)$name); }
function icon(string $name, int $size = 20): string {
 $paths = [
 'search'=>'<circle cx="11" cy="11" r="7"/><path d="m16 16 4 4"/>',
 'cart'=>'<path d="M3 3h2l2.4 12h11L21 7H6"/><circle cx="9" cy="20" r="1"/><circle cx="18" cy="20" r="1"/>',
 'user'=>'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
 'heart'=>'<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/>',
 'arrow'=>'<path d="M4 12h16m-6-6 6 6-6 6"/>',
 'chevron'=>'<path d="m9 5 7 7-7 7"/>',
 'camera'=>'<path d="M14.5 4h-5L7 7H3a1 1 0 0 0-1 1v11h20V8a1 1 0 0 0-1-1h-4Z"/><circle cx="12" cy="13" r="4"/>',
 'video'=>'<rect x="2" y="5" width="14" height="14" rx="3"/><path d="m16 10 6-4v12l-6-4"/>',
 'tent'=>'<path d="m3 21 9-18 9 18H3Zm5 0 4-8 4 8M9 3l3 6 3-6"/>',
 'tool'=>'<path d="M14 6a6 6 0 0 0-8 8l-4 4a3 3 0 0 0 4 4l4-4a6 6 0 0 0 8-8l-4 4-4-4 4-4Z"/>',
 'bag'=>'<rect x="4" y="7" width="16" height="15" rx="2"/><path d="M8 8V6a4 4 0 0 1 8 0v2"/>',
 'shield'=>'<path d="m12 2 8 4v6c0 5-8 10-8 10S4 17 4 12V6l8-4Z"/><path d="m8 12 3 3 5-6"/>',
 'calendar'=>'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 2v6m10-6v6M3 11h18m-13 5h2m4 0h2"/>',
 'headphones'=>'<path d="M3 14v-3a9 9 0 0 1 18 0v3M3 13h4v8H3Zm14 0h4v8h-4Z"/>',
 'pin'=>'<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
 'bell'=>'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
 'home'=>'<path d="m3 10 9-8 9 8v11h-7v-7h-4v7H3Z"/>',
 'grid'=>'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
 'box'=>'<path d="m12 2 10 5v10l-10 5-10-5V7l10-5Zm0 10 10-5M2 7l10 5v10M7 4.5l10 5V15"/>',
 'check'=>'<path d="m4 12 5 5L20 6"/>',
 'clock'=>'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 'menu'=>'<path d="M3 5h18M3 12h18M3 19h18"/>',
 'logout'=>'<path d="M9 4H3v16h6m7-13 5 5-5 5M8 12h13"/>',
 'star'=>'<path d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z"/>',
 'info'=>'<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v1"/>',
 'close'=>'<path d="m5 5 14 14M19 5 5 19"/>',
 'plus'=>'<path d="M12 4v16M4 12h16"/>',
 'upload'=>'<path d="M12 16V3m-5 5 5-5 5 5M3 15v6h18v-6"/>',
 'share'=>'<path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/>',
 'copy'=>'<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
 ];
 return '<svg width="'. $size .'" height="'. $size .'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'. ($paths[$name] ?? $paths['box']) .'</svg>';
}
function product_card(array $product, array $favorites = []): void {
 $sale = $product['kind'] === 'sale'; $service = $product['kind'] === 'service';
 ?>
 <article class="product-card" data-product-card="<?=e($product['id'])?>" style="<?=e(product_card_style($product['id']))?>"><div class="product-image"><a href="<?= e(url($service ? 'service' : 'product', ['id'=>$product['id']])) ?>" aria-label="<?= e($product['name']) ?>"><img src="<?= e(media($product['image'])) ?>" alt="<?= e($product['name']) ?>" loading="lazy"></a><span class="product-label <?= $sale ? 'sale-label' : '' ?>"><?= $sale ? 'BELI' : ($service ? 'SERVIS' : 'SEWA') ?></span><button type="button" class="product-card-share" data-share-product="<?= e($product['id']) ?>" data-share-title="<?= e($product['name']) ?>" data-share-url="<?= e(url($service ? 'service' : 'product', ['id'=>$product['id']])) ?>" aria-label="Bagikan <?= e($product['name']) ?>"><?= icon('share',15) ?></button><button type="button" class="favorite-button <?= in_array($product['id'],$favorites,true) ? 'is-saved' : '' ?>" data-favorite="<?= e($product['id']) ?>" aria-label="Simpan <?= e($product['name']) ?>" aria-pressed="<?= in_array($product['id'],$favorites,true) ? 'true' : 'false' ?>"><?= icon('heart',18) ?></button></div><div class="product-body"><span class="product-brand"><?= e($product['brand'] ?? ucfirst($product['category'])) ?></span><a class="product-name" href="<?= e(url($service ? 'service' : 'product',['id'=>$product['id']])) ?>"><?= e($product['name']) ?></a><p class="product-description"><?= e($product['description'] ?? '') ?></p><div class="product-price"><?= money($product['price']) ?><span><?= $sale ? '/ produk' : ($service ? '/ pemeriksaan' : '/ hari') ?></span></div><div class="product-bottom"><span><?= icon($sale?'box':($service?'tool':'calendar'),14) ?><?= $sale ? 'Stok: '.(int)$product['stock'] : ($service ? 'Jadwalkan servis' : 'Pilih tanggal sewa') ?></span><a href="<?= e(url($service?'service':'product',['id'=>$product['id']])) ?>" aria-label="Lihat <?= e($product['name']) ?>"><?= icon('arrow',18) ?></a></div></div></article>
 <?php
}

function gk_seo_meta(array $data, string $page, string $id): array {
    $settings = $data['settings'] ?? [];
    $appearance = $data['appearance'] ?? [];
    $products = $data['products'] ?? [];
    $siteName = $settings['shopName'] ?? 'Nosandjayo';
    $tagline = $settings['tagline'] ?? 'Rental Kamera, Camping, Livestreaming & Outdoor Palu';
    $defaultDesc = $appearance['description'] ?? 'Rental kamera, perlengkapan livestreaming, glamping dan camping Palu. Belanja perlengkapan dan ajukan servis dalam satu tempat.';

    $scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https://' : 'http://';
    $host = $_SERVER['HTTP_HOST'] ?? 'localhost';
    $baseUrl = $scheme . $host . '/e-commerce/';
    $reqUri = $_SERVER['REQUEST_URI'] ?? '/e-commerce/index.php';
    $cleanUri = preg_replace('/([?&])appearancePreview=[a-f0-9]+(&|$)/', '$1', (string)$reqUri);
    $cleanUri = rtrim((string)$cleanUri, '?&');
    $canonicalUrl = $scheme . $host . $cleanUri;

    $title = $siteName . ' — ' . $tagline;
    $desc = $defaultDesc;
    $type = 'website';
    $image = !empty($appearance['headerImage']) ? media($appearance['headerImage']) : (!empty($appearance['logo']) ? media($appearance['logo']) : 'public/media/hero-camera.jpg');
    $imageUrl = str_starts_with($image, 'http') ? $image : $baseUrl . ltrim($image, '/');

    $product = null;
    if ($page === 'product' && $id !== '') {
        foreach ($products as $p) {
            if ($p['id'] === $id) { $product = $p; break; }
        }
    }

    if ($product) {
        $type = 'product';
        $kindLabel = $product['kind'] === 'sale' ? 'Beli' : 'Rental';
        $title = $product['name'] . ' — ' . $kindLabel . ' di Palu | ' . $siteName;
        $desc = !empty($product['description']) ? mb_substr(strip_tags((string)$product['description']), 0, 160) : $defaultDesc;
        $prodImg = media($product['image']);
        $imageUrl = str_starts_with($prodImg, 'http') ? $prodImg : $baseUrl . ltrim($prodImg, '/');
    } elseif ($page === 'rental') {
        $cat = is_string($_GET['category'] ?? null) ? $_GET['category'] : '';
        $catTitle = $cat ? ' ' . ucfirst($cat) : '';
        $title = 'Katalog Rental' . $catTitle . ' Palu — Kamera, Camping & Live | ' . $siteName;
        $desc = 'Daftar alat rental kamera, lensa, tenda camping glamping, mic wireless, dan switcher livestreaming terbaik di Kota Palu.';
    } elseif ($page === 'sale') {
        $title = 'Belanja Perlengkapan & Aksesoris Kamera Palu | ' . $siteName;
        $desc = 'Toko penjualan perlengkapan kamera, filter lensa, charger, baterai, dan merchandise resmi Nosandjayo Palu.';
    } elseif ($page === 'service') {
        $title = 'Jasa Servis Kamera, Lensa & Drone di Palu | ' . $siteName;
        $desc = 'Layanan reparasi, perbaikan, kalibrasi gimbal drone dan sensor cleaning kamera terpercaya di Kota Palu.';
    } elseif ($page === 'categories') {
        $title = 'Semua Kategori Perlengkapan & Layanan | ' . $siteName;
        $desc = 'Jelajahi seluruh kategori rental kamera, camping, livestreaming, jasa servis dan penjualan produk Nosandjayo Palu.';
    } elseif ($page === 'help') {
        $title = 'Pusat Bantuan & Lokasi Toko | ' . $siteName . ' Palu';
        $desc = 'Hubungi tim Nosandjayo Palu. Informasi alamat toko, jam buka, nomor WhatsApp, konsultasi gear dan panduan rental.';
    } elseif ($page === 'policies') {
        $title = 'Syarat Ketentuan & Kebijakan Rental | ' . $siteName;
        $desc = 'Ketentuan sewa rental, deposit titipan, verifikasi identitas, dan kebijakan privasi pelanggan di Nosandjayo.';
    } elseif ($page === 'admin') {
        $title = 'Workspace Pengelolaan Administrator | ' . $siteName;
        $desc = 'Panel internal pengelolaan toko, inventaris, transaksi, dan verifikasi.';
    }

    $schemas = [];

    $schemas[] = [
        '@context' => 'https://schema.org',
        '@type' => 'WebSite',
        'name' => $siteName,
        'alternateName' => ['Nosandjayo Palu', 'Nosandjayo Camera & Outdoor'],
        'url' => $baseUrl . 'index.php',
        'potentialAction' => [
            '@type' => 'SearchAction',
            'target' => [
                '@type' => 'EntryPoint',
                'urlTemplate' => $baseUrl . 'index.php?page=search&q={search_term_string}'
            ],
            'query-input' => 'required name=search_term_string'
        ]
    ];

    $schemas[] = [
        '@context' => 'https://schema.org',
        '@type' => 'CameraStore',
        'name' => $siteName,
        'description' => $defaultDesc,
        'url' => $baseUrl . 'index.php',
        'logo' => $baseUrl . media($appearance['logo'] ?: 'public/media/nosandjayo-logo.png'),
        'image' => $imageUrl,
        'telephone' => $settings['phone'] ?? '0852-9871-0997',
        'email' => $settings['email'] ?? 'contact@gearkita.local',
        'address' => [
            '@type' => 'PostalAddress',
            'streetAddress' => $settings['address'] ?? 'Jl. Suprapto No. 26, Besusu Tengah, Kec. Palu Timur',
            'addressLocality' => 'Kota Palu',
            'addressRegion' => 'Sulawesi Tengah',
            'postalCode' => '94118',
            'addressCountry' => 'ID'
        ],
        'geo' => [
            '@type' => 'GeoCoordinates',
            'latitude' => -0.8917,
            'longitude' => 119.8707
        ],
        'openingHoursSpecification' => [
            [
                '@type' => 'OpeningHoursSpecification',
                'dayOfWeek' => ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
                'opens' => '09:00',
                'closes' => '21:00'
            ]
        ],
        'priceRange' => 'Rp50.000 - Rp2.000.000',
        'sameAs' => array_values(array_filter([
            $appearance['website'] ?? 'https://nosandjayo.com/',
            $appearance['instagram'] ?? 'https://www.instagram.com/nosandjayo/',
            $appearance['shopee'] ?? 'https://shopee.co.id/',
            $appearance['tokopedia'] ?? 'https://www.tokopedia.com/'
        ]))
    ];

    if ($product) {
        $isAvailable = $product['kind'] === 'sale'
            ? ((int)($product['stock'] ?? 0) > 0)
            : ($product['kind'] === 'service' ? true : ((int)($product['unitCount'] ?? 0) > 0));
        $isUsed = $product['kind'] !== 'sale' || preg_match('/bekas|second/i', (string)($product['condition'] ?? '')) === 1;
        $schemas[] = [
            '@context' => 'https://schema.org',
            '@type' => 'Product',
            'name' => $product['name'],
            'image' => [$imageUrl],
            'description' => $desc,
            'sku' => $product['id'],
            'brand' => [
                '@type' => 'Brand',
                'name' => $product['brand'] ?? $siteName
            ],
            'offers' => [
                '@type' => 'Offer',
                'url' => $canonicalUrl,
                'priceCurrency' => 'IDR',
                'price' => (float)$product['price'],
                'priceValidUntil' => date('Y-12-31'),
                'itemCondition' => $isUsed ? 'https://schema.org/UsedCondition' : 'https://schema.org/NewCondition',
                'availability' => $isAvailable ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
                'seller' => [
                    '@type' => 'Organization',
                    'name' => $siteName
                ]
            ]
        ];

        $schemas[] = [
            '@context' => 'https://schema.org',
            '@type' => 'BreadcrumbList',
            'itemListElement' => [
                [
                    '@type' => 'ListItem',
                    'position' => 1,
                    'name' => 'Beranda',
                    'item' => $baseUrl . 'index.php?page=home'
                ],
                [
                    '@type' => 'ListItem',
                    'position' => 2,
                    'name' => $product['kind'] === 'sale' ? 'Belanja' : 'Rental',
                    'item' => $baseUrl . 'index.php?page=' . ($product['kind'] === 'sale' ? 'sale' : 'rental')
                ],
                [
                    '@type' => 'ListItem',
                    'position' => 3,
                    'name' => $product['name'],
                    'item' => $canonicalUrl
                ]
            ]
        ];
    }

    return [
        'title' => $title,
        'description' => $desc,
        'canonical' => $canonicalUrl,
        'type' => $type,
        'image' => $imageUrl,
        'schemas' => $schemas
    ];
}

