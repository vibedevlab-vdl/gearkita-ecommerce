<?php
declare(strict_types=1);
// One-time local XAMPP provisioning. Never serves HTTP and never prints a password.
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
umask(0077);
$directory='/Applications/XAMPP/xamppfiles/etc/gearkita';
$path=$directory.'/database.php';
if (file_exists($path)) { fwrite(STDERR,"Configuration already exists; no changes made.\n"); exit(1); }
$socket='/Applications/XAMPP/xamppfiles/var/mysql/mysql.sock';
$pdo=new PDO('mysql:unix_socket='.$socket.';dbname=gearkita;charset=utf8mb4','root',getenv('GEARKITA_PROVISION_PASSWORD')?:'', [PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION]);
$user='gearkita_app';
$check=$pdo->prepare('SELECT COUNT(*) FROM mysql.user WHERE User=?');$check->execute([$user]);
if ($check->fetchColumn()) { fwrite(STDERR,"Account already exists; rotate it explicitly.\n"); exit(1); }
$password=bin2hex(random_bytes(32));
if (!is_dir($directory) && !mkdir($directory,0700)) throw new RuntimeException('Cannot create config directory');
$pdo->exec("CREATE USER 'gearkita_app'@'localhost' IDENTIFIED BY ".$pdo->quote($password));
try {
    $pdo->exec("GRANT SELECT, INSERT, UPDATE, DELETE ON `gearkita`.* TO 'gearkita_app'@'localhost'");
    $config=['database'=>'gearkita','socket'=>$socket,'user'=>$user,'password'=>$password];
    $handle=fopen($path,'x');if(!$handle)throw new RuntimeException('Cannot create private config');
    fwrite($handle,"<?php\nreturn ".var_export($config,true).";\n");fclose($handle);chmod($path,0600);
    echo "Created GearKita-only CRUD account and private configuration. Grant Apache daemon read access via macOS ACL before use.\n";
} catch(Throwable $error) {
    $pdo->exec("DROP USER 'gearkita_app'@'localhost'");
    throw $error;
}
