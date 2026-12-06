<?php
declare(strict_types=1);
if(PHP_SAPI!=='cli'){http_response_code(404);exit;}
require_once dirname(__DIR__).'/api/bootstrap.php';
$checks=[];
$checks[]=['control'=>'Runtime PHP terbaru pada cabang yang didukung','pass'=>gk_runtime_patched(),'observed'=>PHP_VERSION];
$checks[]=['control'=>'Mode produksi','pass'=>gk_production(),'observed'=>getenv('GEARKITA_APP_ENV')?:'local'];
$checks[]=['control'=>'Fitur dan akun demo dimatikan','pass'=>!gk_demo(),'observed'=>gk_demo()?'active':'disabled'];
try{
    $db=gk_db();
    $mysql=gk_is_mysql($db);
    $account=$mysql?(string)$db->query('SELECT CURRENT_USER()')->fetchColumn():'sqlite';
    $checks[]=['control'=>'Akun database khusus aplikasi','pass'=>$mysql&&!str_starts_with($account,'root@'),'observed'=>$account];
    $version=$mysql?(string)$db->query('SELECT VERSION()')->fetchColumn():'sqlite';
    $checks[]=['control'=>'MariaDB dalam masa pemeliharaan; verifikasi vendor saat deployment','pass'=>$mysql&&version_compare($version,'10.11','>='),'observed'=>$version];
    $demo=array_filter(gk_all('users'),fn($u)=>str_starts_with($u['id'],'demo-')&&($u['active']??true));
    $checks[]=['control'=>'Tidak ada akun contoh aktif','pass'=>count($demo)===0,'observed'=>count($demo)];
}catch(Throwable){$checks[]=['control'=>'Koneksi database','pass'=>false,'observed'=>'unavailable'];}
// These cannot be asserted from a CLI process or from the application source alone.
foreach(['HTTPS + Secure cookie melalui origin produksi','MFA wajib untuk staf/admin','Backup terenkripsi dan uji pemulihan','Retensi/penghapusan KTP dan monitoring insiden','Penetration test independen ASVS sesuai lingkup bisnis'] as $item)
    $checks[]=['control'=>$item,'pass'=>false,'observed'=>'requires deployment evidence'];
echo json_encode(['productionReady'=>false,'checks'=>$checks],JSON_PRETTY_PRINT|JSON_UNESCAPED_SLASHES|JSON_UNESCAPED_UNICODE).PHP_EOL;
exit(1); // Intentionally not a security certification or an automatic production approval.
