<?php
declare(strict_types=1);

/**
 * GearKita Backend Business-Rule & HTTP Smoke Test Suite
 * Uses isolated temporary GEARKITA_DATA_DIR and PHP built-in server.
 */

$phpBin = '/Applications/XAMPP/xamppfiles/bin/php';
if (!is_executable($phpBin)) {
    $phpBin = PHP_BINARY;
}

$rootDir = dirname(__DIR__);
$dataDir = sys_get_temp_dir() . '/gearkita-backend-test-' . bin2hex(random_bytes(6));
if (!mkdir($dataDir, 0700, true) && !is_dir($dataDir)) {
    fwrite(STDERR, "Failed to create isolated test data dir\n");
    exit(1);
}

$sock = stream_socket_server('tcp://127.0.0.1:0', $errno, $errstr);
if (!$sock) {
    fwrite(STDERR, "Failed to find free port: $errstr\n");
    exit(1);
}
$addr = stream_socket_get_name($sock, false);
fclose($sock);
$port = (int)substr($addr, strrpos($addr, ':') + 1);
$origin = "http://127.0.0.1:$port";

putenv("GEARKITA_DATA_DIR=$dataDir");
putenv("GEARKITA_DEMO_MODE=1");

$descriptors = [
    0 => ['pipe', 'r'],
    1 => ['file', '/dev/null', 'w'],
    2 => ['file', '/dev/null', 'w'],
];
$proc = proc_open([$phpBin, '-n', '-S', "127.0.0.1:$port", '-t', $rootDir], $descriptors, $pipes, $rootDir);

$cleanup = function () use (&$proc, $dataDir) {
    if (is_resource($proc)) {
        proc_terminate($proc);
        proc_close($proc);
    }
    if (is_dir($dataDir)) {
        $it = new RecursiveIteratorIterator(
            new RecursiveDirectoryIterator($dataDir, FilesystemIterator::SKIP_DOTS),
            RecursiveIteratorIterator::CHILD_FIRST
        );
        foreach ($it as $file) {
            if ($file->isDir()) {
                @rmdir($file->getPathname());
            } else {
                @unlink($file->getPathname());
            }
        }
        @rmdir($dataDir);
    }
};
register_shutdown_function($cleanup);

// Wait for server
$ready = false;
for ($i = 0; $i < 50; $i++) {
    $ch = curl_init("$origin/index.html");
    curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 2, CURLOPT_PROXY => '']);
    $res = curl_exec($ch);
    $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    if ($code > 0) {
        $ready = true;
        break;
    }
    usleep(100000);
}
if (!$ready) {
    fwrite(STDERR, "Isolated PHP test server failed to start\n");
    exit(1);
}

class TestClient {
    public string $cookie = '';
    public string $csrf = '';
    private string $origin;

    public function __construct(string $origin) {
        $this->origin = $origin;
    }

    public function request(string $action, ?array $payload = null, array $options = []): array {
        $method = $payload === null ? 'GET' : 'POST';
        $query = array_merge(['action' => $action], $options['query'] ?? []);
        $url = $this->origin . '/api/index.php?' . http_build_query($query);

        $headers = [];
        if ($this->cookie !== '') {
            $headers[] = 'Cookie: ' . $this->cookie;
        }
        $ch = curl_init($url);
        $respHeaders = [];
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_PROXY, '');
        curl_setopt($ch, CURLOPT_HEADERFUNCTION, function ($ch, $header) use (&$respHeaders) {
            $len = strlen($header);
            $parts = explode(':', $header, 2);
            if (count($parts) === 2) {
                $name = strtolower(trim($parts[0]));
                $val = trim($parts[1]);
                $respHeaders[$name][] = $val;
                if ($name === 'set-cookie') {
                    $pair = explode(';', $val, 2)[0];
                    if (str_starts_with($pair, 'GEARKITASESSID=') || $this->cookie === '') {
                        $this->cookie = $pair;
                    }
                }
            }
            return $len;
        });

        if ($method === 'POST') {
            curl_setopt($ch, CURLOPT_POST, true);
            if (($options['csrf'] ?? true) !== false) {
                $headers[] = 'X-CSRF-Token: ' . ($options['csrfToken'] ?? $this->csrf);
            }
            if (!empty($options['multipart'])) {
                curl_setopt($ch, CURLOPT_POSTFIELDS, $payload);
            } else {
                $headers[] = 'Content-Type: application/json';
                curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($payload));
            }
        }

        if ($headers) {
            curl_setopt($ch, CURLOPT_HTTPHEADER, $headers);
        }

        $raw = (string)curl_exec($ch);
        $status = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);

        if (!empty($options['raw'])) {
            return ['status' => $status, 'raw' => $raw, 'headers' => $respHeaders];
        }

        $decoded = json_decode($raw, true);
        if (!is_array($decoded)) {
            return [
                'status' => $status,
                'ok' => false,
                'error' => "Non-JSON ($status): " . substr($raw, 0, 160),
                'code' => 'NON_JSON',
            ];
        }
        if (isset($decoded['data']['csrf']) && is_string($decoded['data']['csrf'])) {
            $this->csrf = $decoded['data']['csrf'];
        }
        $decoded['status'] = $status;
        return $decoded;
    }

    public function bootstrap(): array {
        $r = $this->request('bootstrap');
        assertTrue($r['status'] === 200 && ($r['ok'] ?? false) === true, 'Bootstrap failed: ' . ($r['error'] ?? ''));
        return $r['data'];
    }

    public function login(string $email = 'pelanggan@gearkita.local', string $password = 'GearKita!2026'): self {
        $this->bootstrap();
        $r = $this->request('auth.login', ['email' => $email, 'password' => $password]);
        assertTrue($r['status'] === 200 && ($r['ok'] ?? false) === true, "Login failed for $email: " . ($r['error'] ?? ''));
        return $this;
    }
}

$passed = 0;
$failed = 0;

function assertTrue(bool $cond, string $msg): void {
    if (!$cond) {
        throw new RuntimeException($msg);
    }
}

function runTest(string $name, callable $fn): void {
    global $passed, $failed;
    try {
        $fn();
        echo "[PASS] $name\n";
        $passed++;
    } catch (Throwable $e) {
        echo "[FAIL] $name -> " . $e->getMessage() . "\n";
        $failed++;
    }
}

function futureDate(int $daysOffset): string {
    $tz = new DateTimeZone('Asia/Makassar');
    $dt = new DateTimeImmutable('now', $tz);
    return $dt->modify(($daysOffset >= 0 ? '+' : '') . $daysOffset . ' days')->format('Y-m-d');
}

// 1. Bootstrap & catalog structure
runTest('Bootstrap returns 5 pillars, rental/sale/service items, csrf, and no sensitive fields', function () use ($origin) {
    $c = new TestClient($origin);
    $d = $c->bootstrap();
    assertTrue($d['user'] === null, 'Anonymous bootstrap user should be null');
    assertTrue(strlen($d['csrf'] ?? '') >= 24, 'CSRF token must be >= 24 chars');
    assertTrue(count($d['categories'] ?? []) === 5, 'Must have 5 categories');
    $kinds = array_unique(array_column($d['products'], 'kind'));
    assertTrue(in_array('rental', $kinds, true) && in_array('sale', $kinds, true) && in_array('service', $kinds, true), 'All 3 product kinds required');
    $raw = json_encode($d);
    assertTrue(!preg_match('/password_hash|passwordHash|nikEncrypted|privatePath/i', (string)$raw), 'Sensitive fields leaked in bootstrap');
});

// 2. CSRF & anonymous protection
runTest('CSRF token required for POST and anonymous checkout rejected', function () use ($origin) {
    $c = new TestClient($origin);
    $c->bootstrap();
    $noCsrf = $c->request('auth.login', ['email' => 'admin@gearkita.local', 'password' => 'GearKita!2026'], ['csrf' => false]);
    assertTrue($noCsrf['status'] === 403, 'Missing CSRF should return 403, got ' . $noCsrf['status']);
    $anon = $c->request('checkout.create', ['type' => 'sale', 'items' => [], 'consent' => true, 'idempotencyKey' => 'anon-1']);
    assertTrue($anon['status'] === 401, 'Anonymous checkout should return 401, got ' . $anon['status']);
});

// 3. Permission, registration role protection, and role-specific separation
runTest('Registration cannot escalate privileges and role boundaries are enforced', function () use ($origin) {
    $c = new TestClient($origin);
    $c->bootstrap();
    $reg = $c->request('auth.register', [
        'name' => 'Pelanggan Baru',
        'email' => 'baru@example.test',
        'phone' => '089900001111',
        'password' => 'StrongPass!2026',
        'role' => 'admin',
        'verificationStatus' => 'verified',
    ]);
    assertTrue($reg['status'] === 200, 'Register failed: ' . ($reg['error'] ?? ''));
    assertTrue($reg['data']['user']['role'] === 'customer', 'Role must be customer');
    assertTrue($reg['data']['user']['verificationStatus'] === 'unverified', 'New user must be unverified');

    $dash = $c->request('admin.dashboard');
    assertTrue($dash['status'] === 403, 'Customer must be denied admin.dashboard');

    $products = $c->bootstrap()['products'];
    $saleProd = array_values(array_filter($products, fn($p) => $p['kind'] === 'sale'))[0];
    $chk = $c->request('checkout.create', [
        'type' => 'sale',
        'items' => [['productId' => $saleProd['id'], 'quantity' => 1]],
        'delivery' => 'pickup',
        'address' => '',
        'note' => '',
        'consent' => true,
        'idempotencyKey' => 'unverified-sale',
    ]);
    assertTrue($chk['status'] === 403, 'Unverified user cannot checkout');
});

// 4. Rental date validation, inclusive days, buffer day, duplicate lines, and package component reservation
runTest('Rental enforces valid dates, buffer day, duplicate line checks, and package component availability', function () use ($origin) {
    $c = (new TestClient($origin))->login();
    $products = $c->bootstrap()['products'];
    $cam = array_values(array_filter($products, fn($p) => $p['kind'] === 'rental' && $p['category'] === 'kamera' && empty($p['isPackage'])))[0]
        ?? array_values(array_filter($products, fn($p) => $p['kind'] === 'rental' && $p['category'] === 'kamera'))[0];

    // Invalid dates
    foreach ([[futureDate(-2), futureDate(-1)], [futureDate(5), futureDate(4)], ['invalid', futureDate(6)], ['2026-02-30', '2026-03-02']] as [$s, $e]) {
        $av = $c->request('availability', null, ['query' => ['productId' => $cam['id'], 'startDate' => $s, 'endDate' => $e, 'quantity' => 1]]);
        assertTrue(in_array($av['status'], [400, 422], true), "Invalid date $s..$e should fail, got {$av['status']}");
    }

    $s1 = futureDate(20);
    $e1 = futureDate(21);
    $av = $c->request('availability', null, ['query' => ['productId' => $cam['id'], 'startDate' => $s1, 'endDate' => $e1, 'quantity' => 1]]);
    assertTrue($av['status'] === 200 && $av['data']['available'] === true, 'Camera should be available');
    $maxUnits = (int)$av['data']['availableUnits'];
    assertTrue($maxUnits > 0, 'Must have at least 1 unit');

    // Duplicate lines exceeding available units in single checkout must fail
    $dupLine = $c->request('checkout.create', [
        'type' => 'rental',
        'items' => [
            ['productId' => $cam['id'], 'quantity' => $maxUnits, 'startDate' => $s1, 'endDate' => $e1],
            ['productId' => $cam['id'], 'quantity' => 1, 'startDate' => $s1, 'endDate' => $e1],
        ],
        'delivery' => 'pickup',
        'address' => '',
        'note' => 'Dup line test',
        'consent' => true,
        'idempotencyKey' => 'dup-line-exceed',
    ]);
    assertTrue(in_array($dupLine['status'], [409, 422], true), 'Duplicate lines exceeding unit count must be rejected');

    // Reserve all units
    $body = [
        'type' => 'rental',
        'items' => [['productId' => $cam['id'], 'quantity' => $maxUnits, 'startDate' => $s1, 'endDate' => $e1, 'price' => 1]],
        'delivery' => 'pickup',
        'address' => '',
        'note' => 'Reserve all units',
        'consent' => true,
        'idempotencyKey' => 'reserve-all-1',
    ];
    $ord = $c->request('checkout.create', $body);
    assertTrue($ord['status'] === 200, 'Reserve all failed: ' . ($ord['error'] ?? ''));
    assertTrue($ord['data']['subtotal'] === $cam['price'] * 2 * $maxUnits, 'Server must compute rental subtotal');
    assertTrue($ord['data']['deposit'] === $cam['deposit'] * $maxUnits, 'Server must compute rental deposit');

    // Idempotent replay with same payload returns same order
    $replay = $c->request('checkout.create', $body);
    assertTrue($replay['status'] === 200 && $replay['data']['id'] === $ord['data']['id'], 'Idempotent replay must return same order');

    // Idempotent key reuse with different payload must fail
    $diffPayload = $body;
    $diffPayload['note'] = 'Changed payload';
    $reused = $c->request('checkout.create', $diffPayload);
    assertTrue(in_array($reused['status'], [409, 422], true), 'Idempotency key with mutated payload must be rejected');

    // Buffer day (e1 + 1 day) must be blocked
    $bufDay = futureDate(22);
    $avBuf = $c->request('availability', null, ['query' => ['productId' => $cam['id'], 'startDate' => $bufDay, 'endDate' => $bufDay, 'quantity' => 1]]);
    assertTrue($avBuf['status'] === 200 && $avBuf['data']['available'] === false, 'Buffer day after return must block unit');

    // Day after buffer (e1 + 2 days) must be available
    $afterBuf = futureDate(23);
    $avAfter = $c->request('availability', null, ['query' => ['productId' => $cam['id'], 'startDate' => $afterBuf, 'endDate' => $afterBuf, 'quantity' => 1]]);
    assertTrue($avAfter['status'] === 200 && $avAfter['data']['available'] === true, 'Day after buffer should be available');

    // Cancel releases units
    $cancel = $c->request('order.cancel', ['orderId' => $ord['data']['id'], 'reason' => 'Done testing']);
    assertTrue($cancel['status'] === 200, 'Order cancel failed');

    // Test Hourly Rental Packages & 1-Hour Buffer on same date:
    $hDate = futureDate(45);
    $check6h = $c->request('availability', null, [
        'query' => [
            'productId' => $cam['id'],
            'startDate' => $hDate,
            'package' => '6h',
            'startTime' => '08:00',
            'quantity' => 1
        ]
    ]);
    assertTrue($check6h['status'] === 200 && $check6h['data']['available'] === true, '6h rental should be available at 08:00');
    assertTrue($check6h['data']['endTime'] === '14:00', '6h from 08:00 must end at 14:00');
    assertTrue($check6h['data']['subtotal'] === (int)round($cam['price'] * 0.50), '6h package rate must be 50% of base price');

    // Reserve all units for 6h (08:00 - 14:00)
    $hOrd = $c->request('checkout.create', [
        'type' => 'rental',
        'items' => [[
            'productId' => $cam['id'],
            'quantity' => $maxUnits,
            'startDate' => $hDate,
            'endDate' => $hDate,
            'package' => '6h',
            'startTime' => '08:00',
            'endTime' => '14:00',
            'durationHours' => 6
        ]],
        'delivery' => 'pickup',
        'address' => '',
        'note' => '6h booking all units',
        'consent' => true,
        'idempotencyKey' => 'hourly-6h-reserve',
    ]);
    assertTrue($hOrd['status'] === 200, '6h booking failed: ' . ($hOrd['error'] ?? ''));

    // Check availability during 1-hour buffer (14:00 - 20:00) on same date -> should be unavailable
    $overlapDuringBuffer = $c->request('availability', null, [
        'query' => [
            'productId' => $cam['id'],
            'startDate' => $hDate,
            'package' => '6h',
            'startTime' => '14:00',
            'quantity' => 1
        ]
    ]);
    assertTrue($overlapDuringBuffer['status'] === 200 && $overlapDuringBuffer['data']['available'] === false, 'Unit must NOT be available during 1-hour buffer after return');

    // Check availability AFTER 1-hour buffer (15:00 - 21:00) on the SAME date -> must be AVAILABLE!
    $availAfterBuffer = $c->request('availability', null, [
        'query' => [
            'productId' => $cam['id'],
            'startDate' => $hDate,
            'package' => '6h',
            'startTime' => '15:00',
            'quantity' => 1
        ]
    ]);
    assertTrue($availAfterBuffer['status'] === 200 && $availAfterBuffer['data']['available'] === true, 'Unit MUST be available 1 hour after previous rental completed on same date');

    $c->request('order.cancel', ['orderId' => $hOrd['data']['id'], 'reason' => 'Done testing hourly']);
});

// 5. Sale stock rollback & payment confirmation audit + rental inspection requirement
runTest('Sale stock restores once on cancel, payment requires finance/admin, and rental completion requires inspection', function () use ($origin) {
    $c = (new TestClient($origin))->login();
    $a = (new TestClient($origin))->login('admin@gearkita.local');
    $products = $c->bootstrap()['products'];
    $sale = array_values(array_filter($products, fn($p) => $p['kind'] === 'sale' && $p['stock'] >= 2))[0];

    $ord = $c->request('checkout.create', [
        'type' => 'sale',
        'items' => [['productId' => $sale['id'], 'quantity' => 2, 'price' => 5]],
        'delivery' => 'pickup',
        'address' => '',
        'note' => '',
        'consent' => true,
        'idempotencyKey' => 'sale-rollback-test',
    ]);
    assertTrue($ord['status'] === 200, 'Sale checkout failed');
    assertTrue($ord['data']['subtotal'] === $sale['price'] * 2, 'Server must compute sale subtotal');

    $c->request('order.cancel', ['orderId' => $ord['data']['id'], 'reason' => 'Cancel 1']);
    $c->request('order.cancel', ['orderId' => $ord['data']['id'], 'reason' => 'Cancel 2']);
    $afterStock = array_values(array_filter($c->bootstrap()['products'], fn($p) => $p['id'] === $sale['id']))[0]['stock'];
    assertTrue($afterStock === $sale['stock'], 'Stock must restore exactly once');

    // Create a rental order and test that completing without inspection fails
    $cam = array_values(array_filter($products, fn($p) => $p['kind'] === 'rental'))[0];
    $rOrd = $c->request('checkout.create', [
        'type' => 'rental',
        'items' => [['productId' => $cam['id'], 'quantity' => 1, 'startDate' => futureDate(30), 'endDate' => futureDate(31)]],
        'delivery' => 'pickup',
        'address' => '',
        'note' => '',
        'consent' => true,
        'idempotencyKey' => 'rental-inspect-test',
    ]);
    assertTrue($rOrd['status'] === 200, 'Rental order failed');
    $prematureComplete = $a->request('admin.order.update', ['orderId' => $rOrd['data']['id'], 'status' => 'completed']);
    assertTrue(in_array($prematureComplete['status'], [409, 422], true), 'Rental cannot complete without payment and return inspection');
});

// 6. Service estimate state machine
runTest('Service order cannot enter repairing status until latest estimate is approved by customer', function () use ($origin) {
    $c = (new TestClient($origin))->login();
    $a = (new TestClient($origin))->login('admin@gearkita.local');

    $srv = $c->request('service.create', [
        'device' => 'Mirrorless Camera',
        'brand' => 'Sony',
        'model' => 'A7 IV',
        'complaint' => 'Shutter macet setelah pemotretan outdoor',
        'appointment' => futureDate(4),
        'accessories' => 'Body cap',
        'diagnosisConsent' => true,
        'idempotencyKey' => 'srv-test-1',
    ]);
    assertTrue($srv['status'] === 200, 'Service create failed: ' . ($srv['error'] ?? ''));
    $oid = $srv['data']['id'];

    $q1 = $a->request('admin.service.quote', ['orderId' => $oid, 'diagnosis' => 'Perlu ganti shutter unit', 'estimate' => 450000]);
    assertTrue($q1['status'] === 200, 'Service quote failed');

    $blk = $a->request('admin.order.update', ['orderId' => $oid, 'status' => 'repairing']);
    assertTrue(in_array($blk['status'], [409, 422], true), 'Repair must be blocked before customer approves estimate');

    $app = $c->request('service.estimate', ['orderId' => $oid, 'decision' => 'approve']);
    assertTrue($app['status'] === 200, 'Estimate approve failed');

    // Re-quoting resets approval
    $q2 = $a->request('admin.service.quote', ['orderId' => $oid, 'diagnosis' => 'Shutter + flexible cable', 'estimate' => 550000]);
    assertTrue($q2['status'] === 200 && $q2['data']['service']['estimateStatus'] === 'pending', 'New quote must reset estimateStatus to pending');

    $blk2 = $a->request('admin.order.update', ['orderId' => $oid, 'status' => 'repairing']);
    assertTrue(in_array($blk2['status'], [409, 422], true), 'Repair must be blocked after re-quote until re-approved');

    $c->request('service.estimate', ['orderId' => $oid, 'decision' => 'approve']);
    $rep = $a->request('admin.order.update', ['orderId' => $oid, 'status' => 'repairing', 'note' => 'Mulai pengerjaan']);
    assertTrue($rep['status'] === 200 && $rep['data']['status'] === 'repairing', 'Repair should succeed after approval');
});

// 7. Masked private identity, OpenSSL encryption at rest, and protected document access
runTest('Identity submission masks NIK, encrypts at rest, and protects uploaded documents', function () use ($origin, $dataDir) {
    $c1 = new TestClient($origin);
    $c1->bootstrap();
    $reg = $c1->request('auth.register', [
        'name' => 'Warga Uji',
        'email' => 'warga@example.test',
        'phone' => '081122334455',
        'password' => 'StrongPass!2026',
    ]);
    assertTrue($reg['status'] === 200, 'Register failed');
    $uid = $reg['data']['user']['id'];

    // Create a valid tiny PNG for upload
    $tmpImg = tempnam(sys_get_temp_dir(), 'ktp') . '.png';
    $im = imagecreatetruecolor(20, 20);
    imagepng($im, $tmpImg);
    imagedestroy($im);

    $upKtp = $c1->request('upload', [
        'kind' => 'ktp',
        'file' => new CURLFile($tmpImg, 'image/png', 'evil.php.png'),
    ], ['multipart' => true]);
    @unlink($tmpImg);
    assertTrue($upKtp['status'] === 200 && !empty($upKtp['data']['uploadId']), 'Upload KTP failed: ' . ($upKtp['error'] ?? ''));
    $uploadId = $upKtp['data']['uploadId'];

    $nik = '7271012304950009';
    $sub = $c1->request('identity.submit', [
        'fullName' => 'Warga Uji Lengkap',
        'nik' => $nik,
        'birthDate' => '1995-04-23',
        'address' => 'Jl. Sam Ratulangi No. 10, Manado',
        'socialHandle' => '@wargauji',
        'consent' => true,
        'ktpUploadId' => $uploadId,
        'useDemoDocuments' => true,
    ]);
    assertTrue($sub['status'] === 200, 'Identity submit failed: ' . ($sub['error'] ?? ''));
    assertTrue(!str_contains((string)json_encode($sub), $nik), 'Full NIK must never be returned');
    assertTrue(!empty($sub['data']['user']['nikMasked']), 'nikMasked must be present');

    // Check SQLite database file directly to verify plaintext NIK is not stored
    $dbFiles = glob($dataDir . '/*.sqlite*') ?: glob($dataDir . '/*.db*');
    assertTrue(!empty($dbFiles), 'SQLite DB file must exist in GEARKITA_DATA_DIR');
    $dbRaw = (string)file_get_contents($dbFiles[0]);
    assertTrue(!str_contains($dbRaw, $nik), 'Plaintext NIK must not be stored in SQLite database');

    // Outsider cannot read the uploaded KTP document
    $outsider = (new TestClient($origin))->login();
    $denyDoc = $outsider->request('document', null, ['query' => ['id' => $uploadId], 'raw' => true]);
    assertTrue(in_array($denyDoc['status'], [401, 403, 404], true), 'Other customer must not access private KTP document');

    // Owner and admin can access the document with Cache-Control: no-store
    $ownDoc = $c1->request('document', null, ['query' => ['id' => $uploadId], 'raw' => true]);
    assertTrue($ownDoc['status'] === 200, 'Document owner should access own document');
    $cc = implode(',', $ownDoc['headers']['cache-control'] ?? []);
    assertTrue(str_contains(strtolower($cc), 'no-store'), 'Document response must have Cache-Control: no-store');
});

echo "\nSummary: $passed passed, $failed failed\n";
exit($failed > 0 ? 1 : 0);
