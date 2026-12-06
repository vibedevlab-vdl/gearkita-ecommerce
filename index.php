<?php
declare(strict_types=1);
header('Content-Type: text/html; charset=utf-8');
require_once __DIR__ . '/api/bootstrap.php';
require_once __DIR__ . '/app/common.php';
gk_security_headers();
try {
    gk_environment_guard();
    $data = gearkita_bootstrap();
} catch (Throwable $error) {
    http_response_code($error instanceof GearKitaError ? $error->status : 503);
    error_log('GearKita page unavailable: ' . get_class($error));
    echo '<!doctype html><html lang="id"><meta charset="utf-8"><title>GearKita</title><h1>Layanan belum tersedia</h1><p>Silakan coba kembali nanti atau hubungi pengelola GearKita.</p></html>';
    exit;
}
$user = $data['user'] ?? null;
$products = $data['products'] ?? [];
if(isset($_GET['appearancePreview'])&&is_string($_GET['appearancePreview'])&&($user['role']??'')==='admin') { $draft=$_SESSION['appearancePreview']??null;if($draft&&$draft['expires']>time()&&hash_equals($draft['token'],$_GET['appearancePreview'])){$data['appearance']=$draft['appearance'];$data['settings']=$draft['settings'];} }
$settings = $data['settings'] ?? [];
$appearance = $data['appearance'];
$page = is_string($_GET['page'] ?? null) ? $_GET['page'] : 'home';
if (($user['role'] ?? '') === 'admin' && $page === 'home' && isset($_GET['appearancePreview'])) {
    gk_security_headers(true);
}
$id = is_string($_GET['id'] ?? null) ? $_GET['id'] : '';
$siteName = $settings['shopName'] ?? 'GearKita';
$seo = gk_seo_meta($data, $page, $id);
$cssVer = (int) @filemtime(__DIR__ . '/assets/css/style.css');
$adminCssVer = (int) @filemtime(__DIR__ . '/assets/css/admin.css');
$jsVer = (int) @filemtime(__DIR__ . '/assets/js/app.js');
$adminJsVer = (int) @filemtime(__DIR__ . '/assets/js/admin.js');
?><!doctype html>
<html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="<?=e($appearance['colors']['primary'])?>"><title><?=e($seo['title'])?></title><meta name="description" content="<?=e($seo['description'])?>"><link rel="canonical" href="<?=e($seo['canonical'])?>"><meta property="og:type" content="<?=e($seo['type'])?>"><meta property="og:title" content="<?=e($seo['title'])?>"><meta property="og:description" content="<?=e($seo['description'])?>"><meta property="og:url" content="<?=e($seo['canonical'])?>"><meta property="og:site_name" content="<?=e($siteName)?>"><meta property="og:image" content="<?=e($seo['image'])?>"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="<?=e($seo['title'])?>"><meta name="twitter:description" content="<?=e($seo['description'])?>"><meta name="twitter:image" content="<?=e($seo['image'])?>"><?php foreach($seo['schemas'] as $schema): ?><script type="application/ld+json"><?=json_encode($schema, JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES|JSON_HEX_TAG|JSON_HEX_AMP|JSON_HEX_APOS|JSON_HEX_QUOT)?></script><?php endforeach; ?><link rel="icon" href="<?=e($appearance['favicon']?media($appearance['favicon']):($appearance['logo']?media($appearance['logo']):'data:image/svg+xml,'.rawurlencode('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="'.$appearance['colors']['primary'].'"/><text x="16" y="46" fill="'.$appearance['colors']['onPrimary'].'" font-size="42" font-family="Arial">'.e(mb_substr($siteName,0,1)).'</text></svg>')))?>"><link rel="stylesheet" href="public/fonts/fonts.css"><link rel="stylesheet" href="assets/css/style.css?v=<?= $cssVer ?>"><?php if ($page==='admin'): ?><link rel="stylesheet" href="assets/css/admin.css?v=<?= $adminCssVer ?>"><?php endif ?><link rel="stylesheet" href="assets/css/appearance.css?v=<?=filemtime(__DIR__.'/assets/css/appearance.css')?>"><style id="appearance-tokens"><?=appearance_css($appearance)?></style></head><body class="<?= $page==='admin'?'admin-page':'storefront' ?>"><a class="skip-link" href="#main">Lewati ke konten</a>
<?php if ($page==='admin' && is_file(__DIR__.'/app/pages/admin.php')) { require __DIR__.'/app/pages/admin.php'; } else { require __DIR__.'/app/pages/customer.php'; } ?>
<div id="toast-container" role="status" aria-live="polite"></div><script nonce="<?= e(gk_nonce()) ?>">window.GK=<?= json_encode($data, JSON_HEX_TAG|JSON_HEX_AMP|JSON_HEX_APOS|JSON_HEX_QUOT|JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES) ?>;</script><script src="assets/js/app.js?v=<?= $jsVer ?>" defer></script><?php if($page==='admin'): ?><script src="assets/js/appearance.js?v=<?=filemtime(__DIR__.'/assets/js/appearance.js')?>" defer></script><script src="assets/js/admin.js?v=<?= $adminJsVer ?>" defer></script><?php endif ?></body></html>
