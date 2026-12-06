<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/api/bootstrap.php';

$baseUrl = 'http://localhost/e-commerce/';

$pages = [
    ['loc' => $baseUrl . 'index.php?page=home', 'priority' => '1.0', 'changefreq' => 'daily'],
    ['loc' => $baseUrl . 'index.php?page=rental', 'priority' => '0.9', 'changefreq' => 'daily'],
    ['loc' => $baseUrl . 'index.php?page=rental&category=kamera', 'priority' => '0.85', 'changefreq' => 'weekly'],
    ['loc' => $baseUrl . 'index.php?page=rental&category=lensa', 'priority' => '0.85', 'changefreq' => 'weekly'],
    ['loc' => $baseUrl . 'index.php?page=rental&category=audio', 'priority' => '0.85', 'changefreq' => 'weekly'],
    ['loc' => $baseUrl . 'index.php?page=rental&category=lighting', 'priority' => '0.85', 'changefreq' => 'weekly'],
    ['loc' => $baseUrl . 'index.php?page=rental&category=livestreaming', 'priority' => '0.85', 'changefreq' => 'weekly'],
    ['loc' => $baseUrl . 'index.php?page=rental&category=drone', 'priority' => '0.85', 'changefreq' => 'weekly'],
    ['loc' => $baseUrl . 'index.php?page=rental&category=camping', 'priority' => '0.85', 'changefreq' => 'weekly'],
    ['loc' => $baseUrl . 'index.php?page=rental&category=aksesoris', 'priority' => '0.85', 'changefreq' => 'weekly'],
    ['loc' => $baseUrl . 'index.php?page=sale', 'priority' => '0.8', 'changefreq' => 'weekly'],
    ['loc' => $baseUrl . 'index.php?page=service', 'priority' => '0.8', 'changefreq' => 'weekly'],
    ['loc' => $baseUrl . 'index.php?page=categories', 'priority' => '0.7', 'changefreq' => 'weekly'],
    ['loc' => $baseUrl . 'index.php?page=help', 'priority' => '0.6', 'changefreq' => 'monthly'],
    ['loc' => $baseUrl . 'index.php?page=policies', 'priority' => '0.5', 'changefreq' => 'monthly'],
];

try {
    $products = gk_all('products');
} catch (Throwable $e) {
    $products = [];
}

$today = date('Y-m-d');
$xml = '<?xml version="1.0" encoding="UTF-8"?>' . "\n";
$xml .= '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"' . "\n";
$xml .= '        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">' . "\n";

foreach ($pages as $p) {
    $xml .= "  <url>\n";
    $xml .= "    <loc>" . htmlspecialchars($p['loc'], ENT_XML1, 'UTF-8') . "</loc>\n";
    $xml .= "    <lastmod>{$today}</lastmod>\n";
    $xml .= "    <changefreq>{$p['changefreq']}</changefreq>\n";
    $xml .= "    <priority>{$p['priority']}</priority>\n";
    $xml .= "  </url>\n";
}

foreach ($products as $prod) {
    if (empty($prod['active']) && isset($prod['active'])) {
        continue;
    }
    $pageType = ($prod['kind'] ?? 'rental') === 'sale' ? 'sale' : (($prod['kind'] ?? '') === 'service' ? 'service' : 'product');
    $prodUrl = $baseUrl . 'index.php?page=' . $pageType . '&id=' . rawurlencode($prod['id']);
    $imgUrl = $baseUrl . ltrim(gk_media_url((string)($prod['image'] ?? '')), '/');
    $xml .= "  <url>\n";
    $xml .= "    <loc>" . htmlspecialchars($prodUrl, ENT_XML1, 'UTF-8') . "</loc>\n";
    $xml .= "    <lastmod>{$today}</lastmod>\n";
    $xml .= "    <changefreq>weekly</changefreq>\n";
    $xml .= "    <priority>0.85</priority>\n";
    if (!empty($prod['image'])) {
        $xml .= "    <image:image>\n";
        $xml .= "      <image:loc>" . htmlspecialchars($imgUrl, ENT_XML1, 'UTF-8') . "</image:loc>\n";
        $xml .= "      <image:title>" . htmlspecialchars($prod['name'] ?? '', ENT_XML1, 'UTF-8') . "</image:title>\n";
        $xml .= "    </image:image>\n";
    }
    $xml .= "  </url>\n";
}

$xml .= "</urlset>\n";

$target = dirname(__DIR__) . '/sitemap.xml';
file_put_contents($target, $xml);
echo "Generated sitemap.xml with " . (count($pages) + count($products)) . " URLs at {$target}\n";

