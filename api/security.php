<?php
declare(strict_types=1);

// Shared by HTML and JSON entrypoints. No external dependencies.
ini_set('display_errors', '0');
ini_set('display_startup_errors', '0');
ini_set('log_errors', '1');

function gk_production(): bool { return getenv('GEARKITA_APP_ENV') === 'production'; }
function gk_https(): bool { return !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off'; }
function gk_nonce(): string { static $nonce; return $nonce ??= base64_encode(random_bytes(24)); }
function gk_runtime_patched(): bool {
    // Security release floor audited 2026-11-02. Review alongside every runtime upgrade.
    $minimum=['8.2'=>'8.2.35','8.3'=>'8.3.36','8.4'=>'8.4.27','8.5'=>'8.5.12'];
    $branch=PHP_MAJOR_VERSION.'.'.PHP_MINOR_VERSION;
    return isset($minimum[$branch])&&version_compare(PHP_VERSION,$minimum[$branch],'>=');
}

function gk_security_headers(bool $allowSameOriginFrame = false): void {
    header_remove('X-Powered-By');
    header('X-Content-Type-Options: nosniff');
    header('X-Frame-Options: ' . ($allowSameOriginFrame ? 'SAMEORIGIN' : 'DENY'));
    header('Referrer-Policy: no-referrer');
    header('Cache-Control: no-store, private');
    header('Cross-Origin-Resource-Policy: same-origin');
    header('Cross-Origin-Opener-Policy: same-origin');
    header('Permissions-Policy: camera=(self), microphone=(), geolocation=(), payment=(), usb=()');
    $ancestors = $allowSameOriginFrame ? "'self'" : "'none'";
    header("Content-Security-Policy: default-src 'none'; script-src 'self' 'nonce-" . gk_nonce() . "'; script-src-attr 'none'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; media-src 'self' blob:; frame-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors $ancestors");
    if (gk_https()) header('Strict-Transport-Security: max-age=31536000');
}

function gk_environment_guard(): void {
    if (PHP_SAPI === 'cli') return;
    if (!gk_production()) {
        // XAMPP development and its known demo credentials must stay on this machine.
        if (!in_array($_SERVER['REMOTE_ADDR'] ?? '', ['127.0.0.1', '::1'], true))
            gk_fail('Lingkungan lokal hanya dapat diakses dari komputer ini.', 403, 'LOCAL_ONLY');
        return;
    }
    if (!gk_https() || gk_demo()) gk_fail('Konfigurasi produksi belum aman.', 503, 'UNSAFE_CONFIGURATION');
    if (!gk_runtime_patched()) gk_fail('Runtime produksi memerlukan pembaruan keamanan.',503,'UNSAFE_RUNTIME');
    // Do not trust X-Forwarded-* from arbitrary clients; configure HTTPS at the trusted web server.
    if (getenv('GEARKITA_DB_DRIVER') === 'sqlite') gk_fail('Produksi memerlukan database operasional.', 503, 'UNSAFE_CONFIGURATION');
}

function gk_write_origin_guard(): void {
    if (($_SERVER['HTTP_SEC_FETCH_SITE'] ?? '') === 'cross-site') gk_fail('Asal permintaan ditolak.', 403, 'ORIGIN_DENIED');
    if (!isset($_SERVER['HTTP_ORIGIN'])) return; // CLI/non-browser clients still require CSRF.
    $expected = (gk_https() ? 'https://' : 'http://') . ($_SERVER['HTTP_HOST'] ?? '');
    if (!hash_equals($expected, $_SERVER['HTTP_ORIGIN'])) gk_fail('Asal permintaan ditolak.', 403, 'ORIGIN_DENIED');
}

function gk_password_input(array $p, string $key, bool $new = false): string {
    $v = $p[$key] ?? null;
    // Bcrypt truncates beyond 72 bytes. Reject instead of creating password aliases.
    if (!is_string($v) || str_contains($v, "\0") || strlen($v) > 72 || mb_strlen($v) < ($new ? 12 : 1))
        gk_fail($new ? 'Kata sandi minimal 12 karakter dan maksimal 72 byte.' : 'Format kata sandi tidak valid.');
    return $v; // Whitespace is part of a password.
}

function gk_auth_stamp(array $u): string {
    return hash('sha256', $u['passwordHash'] . '|' . $u['role'] . '|' . ($u['authVersion'] ?? 0));
}
function gk_session_clear(): void {
    $_SESSION = [];
    session_regenerate_id(true);
    $_SESSION['csrf'] = bin2hex(random_bytes(32));
}
function gk_session_login(array $u): void {
    gk_session_clear();
    $_SESSION['userId'] = $u['id'];
    $_SESSION['authStamp'] = gk_auth_stamp($u);
    $_SESSION['authenticatedAt'] = $_SESSION['lastActivity'] = time();
}

function gk_rate_limit(string $scope, string $subject, int $limit, int $window = 900): void {
    // Fixed windows bound storage to one row per subject. Never store credentials or raw IPs.
    $id = hash('sha256', $scope . '|' . $subject);
    $allowed = gk_tx(function() use ($id, $scope, $limit, $window) {
        $r = gk_get('securityRates', $id);
        if (!$r || time() - $r['since'] >= $window) $r = ['id'=>$id, 'scope'=>$scope, 'attempts'=>0, 'since'=>time()];
        if ($r['attempts'] >= $limit) return false;
        $r['attempts']++;
        gk_put('securityRates', $r);
        return true;
    });
    if (!$allowed) { header('Retry-After: ' . $window); gk_fail('Terlalu banyak percobaan. Silakan coba kembali nanti.', 429, 'RATE_LIMIT'); }
}

function gk_security_event(string $action, string $entity = '', string $actorId = ''): void {
    gk_tx(fn()=>gk_put('audit', ['id'=>gk_id('audit'), 'actor'=>'Keamanan akun', 'actorId'=>$actorId,
        'action'=>$action, 'entity'=>$entity, 'note'=>'', 'createdAt'=>gk_now()]));
}

function gk_phone_unique(string $phone, string $except = ''): void {
    $normalized = preg_replace('/[^0-9]/', '', $phone);
    foreach (gk_all('users') as $u) {
        if ($u['id'] !== $except && $normalized === preg_replace('/[^0-9]/', '', $u['phone'] ?? ''))
            gk_fail('Nomor telepon sudah digunakan.', 409, 'PHONE_EXISTS');
    }
}
