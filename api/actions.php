<?php
declare(strict_types=1);
function gk_dispatch(string $action,array $p): mixed {
    return match($action){
        'public.media'=>gk_public_media($p),'admin.appearance.preview'=>gk_appearance_save($p,true),'admin.appearance.save'=>gk_appearance_save($p),'admin.media.upload'=>gk_public_media_upload(),
        'bootstrap'=>gearkita_bootstrap(), 'availability'=>gk_availability($p),
        'auth.login'=>gk_login($p), 'auth.register'=>gk_register($p), 'auth.logout'=>gk_logout(), 'auth.password'=>gk_password($p), 'profile.update'=>gk_profile($p),
        'favorites.toggle'=>gk_favorite($p), 'notifications.read'=>gk_read_notifications($p),
        'upload'=>gk_upload($p), 'document'=>gk_document($p), 'identity.submit'=>gk_identity($p),
        'orders'=>gk_my_orders(), 'order'=>gk_order(gk_text($p,'id',1,100)),
        'checkout.create'=>gk_checkout($p),'payment.submit'=>gk_payment($p),'order.cancel'=>gk_cancel($p),'extension.request'=>gk_extension($p),
        'service.create'=>gk_service_create($p),'service.estimate'=>gk_service_decision($p),
        'support.create'=>gk_support($p),'review.create'=>gk_review($p),'reviews'=>gk_reviews($p),'promos'=>array_values(array_filter(gk_all('promos'),fn($r)=>$r['active']&&$r['startsAt']<=date('Y-m-d')&&$r['endsAt']>=date('Y-m-d'))),
        'admin.record.delete'=>gk_record_delete($p),'admin.dashboard'=>gk_dashboard(),'admin.product.save'=>gk_product_save($p),'admin.package.save'=>gk_package_save($p),'admin.category.save'=>gk_category_save($p),
        'admin.unit.save'=>gk_unit_save($p),'admin.order.update'=>gk_admin_order($p),'admin.service.quote'=>gk_quote($p),'admin.service.assign'=>gk_service_assign($p),
        'admin.verification.review'=>gk_verification_review($p),'admin.extension.decide'=>gk_extension_decide($p),'admin.refund'=>gk_refund($p),
        'admin.settings.save'=>gk_settings_save($p),'admin.promo.save'=>gk_promo_save($p),'admin.user.save'=>gk_user_save($p),'admin.stock.adjust'=>gk_stock_adjust($p),'admin.support.reply'=>gk_support_reply($p),
        default=>gk_fail('Endpoint tidak ditemukan.',404,'NOT_FOUND'),
    };
}
function gk_login(array $p): array {
    $ident=strtolower(gk_text($p,'email',3,254));$password=gk_password_input($p,'password');
    $ip=$_SERVER['REMOTE_ADDR']??'local';
    gk_rate_limit('login-ip',$ip,120);
    $normPhone=preg_replace('/[^0-9]/','',$ident);
    $user=null;foreach(gk_all('users') as $candidate){$cPhone=preg_replace('/[^0-9]/','',(string)($candidate['phone']??''));if(strtolower((string)$candidate['email'])===$ident||($normPhone!==''&&strlen($normPhone)>=8&&$cPhone===$normPhone)){$user=$candidate;break;}}
    // Resolve aliases before counting; email and phone share an account limit.
    gk_rate_limit('login-account',$ip.'|'.($user['id']??$ident),15);
    gk_rate_limit('login-account-global',$user['id']??$ident,40);
    $dummy='$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2uheWG/igi.';
    $valid=password_verify($password,$user['passwordHash']??$dummy);
    if(!$user||!$valid||!($user['active']??true)||(!gk_demo()&&str_starts_with($user['id'],'demo-'))){
        gk_security_event('auth.login.failed','',$user['id']??'');
        gk_fail('Email / nomor HP atau kata sandi salah.',401,'INVALID_CREDENTIALS');
    }
    // Successful logins do not consume the failure budget for this account.
    gk_tx(fn()=>gk_remove('securityRates',hash('sha256','login-account|'.$ip.'|'.$user['id'])));
    gk_tx(fn()=>gk_remove('securityRates',hash('sha256','login-account-global|'.$user['id'])));
    gk_session_login($user);gk_security_event('auth.login',$user['id'],$user['id']);
    return ['user'=>gk_public_user($user),'csrf'=>$_SESSION['csrf']];
}
function gk_register(array $p): array {
    $name=gk_text($p,'name',2,100);$email=strtolower(gk_text($p,'email',3,254));$phone=gk_text($p,'phone',8,25);$password=gk_password_input($p,'password',true);$birthDate=gk_text($p,'birthDate',0,20);$address=gk_text($p,'address',0,1000);
    if(!filter_var($email,FILTER_VALIDATE_EMAIL))gk_fail('Alamat email tidak valid.');
    if(!preg_match('/^[+0-9 ()-]{8,25}$/',$phone))gk_fail('Nomor telepon tidak valid.');
    $u=gk_tx(function()use($name,$email,$phone,$password,$birthDate,$address){
        foreach(gk_all('users') as $u)if(strtolower($u['email'])===$email)gk_fail('Email sudah digunakan.',409,'EMAIL_EXISTS');
        gk_phone_unique($phone);
        return gk_put('users',['id'=>gk_id('u'),'name'=>$name,'email'=>$email,'phone'=>$phone,'passwordHash'=>password_hash($password,PASSWORD_DEFAULT),'role'=>'customer','verificationStatus'=>'unverified','birthDate'=>$birthDate,'address'=>$address,'googleEmail'=>$email,'active'=>true,'favorites'=>[],'createdAt'=>gk_now()]);
    });
    gk_session_login($u);gk_security_event('auth.register',$u['id'],$u['id']);
    gk_notify($u['id'],'Selamat datang di '.gk_settings()['shopName'],'Akun pelanggan berhasil dibuat. Lengkapi verifikasi identitas sebelum bertransaksi.');
    return ['user'=>gk_public_user($u),'csrf'=>$_SESSION['csrf']];
}
function gk_logout(): array {gk_session_clear();return ['csrf'=>$_SESSION['csrf']];}
function gk_password(array $p): array {
    $u=gk_user();
    if(!password_verify(gk_password_input($p,'currentPassword'),$u['passwordHash']))gk_fail('Kata sandi saat ini salah.',403,'INVALID_PASSWORD');
    $u['passwordHash']=password_hash(gk_password_input($p,'newPassword',true),PASSWORD_DEFAULT);
    $u['authVersion']=($u['authVersion']??0)+1;
    gk_put('users',$u);gk_session_login($u);gk_security_event('auth.password.changed',$u['id'],$u['id']);
    return ['message'=>'Kata sandi berhasil diubah. Sesi pada perangkat lain telah dicabut.','csrf'=>$_SESSION['csrf']];
}
function gk_profile(array $p): array {
    $u=gk_user();$old=$u;
    $u['name']=gk_text($p,'name',2,100);$u['phone']=gk_text($p,'phone',8,25);
    if(!preg_match('/^[+0-9 ()-]{8,25}$/',$u['phone']))gk_fail('Nomor telepon tidak valid.');
    gk_phone_unique($u['phone'],$u['id']);$u['address']=gk_text($p,'address',0,1000);
    if(!empty($p['birthDate'])){$u['birthDate']=gk_text($p,'birthDate',10,10);gk_date($u['birthDate'],false);}
    $changed=false;foreach(['name','phone','address','birthDate'] as $key)if(($u[$key]??'')!==($old[$key]??''))$changed=true;
    if($changed&&$u['role']==='customer'&&in_array($u['verificationStatus'],['verified','pending'],true)) {
        $u['verificationStatus']='revision';$u['verificationNote']='Data identitas atau kontak berubah. Ajukan verifikasi kembali sebelum transaksi.';
        foreach(gk_all('verifications') as $case)if($case['userId']===$u['id']&&$case['status']==='pending'){$case['status']='revision';$case['note']=$u['verificationNote'];gk_put('verifications',$case);}
        gk_security_event('identity.profile.changed',$u['id'],$u['id']);
    }
    gk_put('users',$u);return gk_public_user($u);
}
function gk_favorite(array $p): array {$u=gk_user();$id=gk_product(gk_text($p,'productId',1,100))['id'];$f=$u['favorites']??[];$f=in_array($id,$f,true)?array_values(array_diff($f,[$id])):array_merge($f,[$id]);$u['favorites']=$f;gk_put('users',$u);return ['favorites'=>$f];}
function gk_read_notifications(array $p): array {$u=gk_user();$id=gk_text($p,'id',0,100);foreach(gk_notifications($u['id']) as $n)if(!$id||$n['id']===$id){$n['read']=true;gk_put('notifications',$n);}return ['notifications'=>gk_notifications($u['id'])];}
function gk_upload(array $p): array {
    $u=gk_user();$kind=gk_text($p,'kind',1,30);if(!in_array($kind,['ktp','selfie','service','handover','payment'],true))gk_fail('Jenis unggahan tidak valid.');$orderId=gk_text($p,'orderId',0,100);
    if($kind==='handover'&&!in_array($u['role'],['admin','rental','sales','technician'],true))gk_fail('Dokumentasi serah terima hanya oleh petugas.',403,'FORBIDDEN');
    if(in_array($kind,['handover','payment'],true)&&!$orderId)gk_fail('Pesanan diperlukan untuk unggahan ini.');if($orderId)gk_order($orderId,in_array($u['role'],['admin','rental','sales','technician','finance'],true));
    $file=$_FILES['file']??null;if(!$file||!is_array($file)||($file['error']??UPLOAD_ERR_NO_FILE)!==UPLOAD_ERR_OK)gk_fail('Pilih gambar yang valid, maksimal 5 MB.');if($file['size']>5*1024*1024||$file['size']<1)gk_fail('Batas gambar adalah 5 MB.');$tmp=$file['tmp_name'];if(!is_uploaded_file($tmp))gk_fail('Unggahan tidak valid.');$mime=(new finfo(FILEINFO_MIME_TYPE))->file($tmp);$ext=['image/jpeg'=>'jpg','image/png'=>'png','image/webp'=>'webp'][$mime]??null;$size=@getimagesize($tmp);if(!$ext||!$size||$size[0]>12000||$size[1]>12000||$size[0]*$size[1]>16000000)gk_fail('Hanya JPEG, PNG, atau WebP hingga 16 megapiksel.');
    $id=gk_id('upload');$dir=gk_data_dir().'/uploads';if(!is_dir($dir))mkdir($dir,0700,true);$path=$dir.'/'.$id.'.enc';
    // Re-encode validated pixels: strip EXIF and appended executable payloads.
    $used=array_sum(array_map(fn($r)=>$r['userId']===$u['id']?($r['bytes']??0):0,gk_all('uploads')));
    if($used>100*1024*1024)gk_fail('Batas penyimpanan akun tercapai. Hubungi bantuan.',413,'STORAGE_LIMIT');
    $im=@imagecreatefromstring(file_get_contents($tmp));if(!$im)gk_fail('Gambar tidak dapat dibaca.');
    ob_start();$written=match($ext){'jpg'=>imagejpeg($im,null,90),'png'=>imagepng($im),'webp'=>imagewebp($im,null,90)};$pixels=ob_get_clean();imagedestroy($im);
    if(!$written||$pixels===false)throw new RuntimeException('Image write failed');
    $encrypted=gk_encrypt($pixels,'upload|'.$id.'|'.$u['id'].'|'.$kind);
    if(file_put_contents($path,$encrypted,LOCK_EX)!==strlen($encrypted))throw new RuntimeException('Encrypted image write failed');chmod($path,0600);
    gk_put('uploads',['id'=>$id,'userId'=>$u['id'],'kind'=>$kind,'orderId'=>$orderId,'mime'=>$mime,'extension'=>$ext,'encrypted'=>true,'bytes'=>strlen($encrypted),'createdAt'=>gk_now()]);return ['uploadId'=>$id];
}
function gk_document(array $p): never { $u=gk_user();$r=gk_get('uploads',gk_text($p,'id',1,100));if(!$r)gk_fail('Dokumen tidak ditemukan.',404,'NOT_FOUND');$allowed=$r['userId']===$u['id']||$u['role']==='admin'||($u['role']==='verifier'&&in_array($r['kind'],['ktp','selfie'],true));if(!$allowed&&$r['orderId']&&in_array($u['role'],['finance','rental','sales','technician'],true)){try{gk_order($r['orderId'],true);$allowed=!in_array($r['kind'],['ktp','selfie'],true);}catch(GearKitaError){$allowed=false;}}if(!$allowed)gk_fail('Akses dokumen ditolak.',403,'FORBIDDEN');$path=gk_data_dir().'/uploads/'.$r['id'].'.'.(!empty($r['encrypted'])?'enc':$r['extension']);if(!is_file($path))gk_fail('Dokumen tidak ditemukan.',404,'NOT_FOUND');$bytes=file_get_contents($path);if(!empty($r['encrypted']))$bytes=gk_decrypt($bytes,'upload|'.$r['id'].'|'.$r['userId'].'|'.$r['kind']);gk_security_event('document.view',$r['id'],$u['id']);header('Content-Type: '.$r['mime']);header('Content-Disposition: inline; filename="document.'.$r['extension'].'"');header('Cache-Control: no-store, private');header('Cross-Origin-Resource-Policy: same-origin');echo $bytes;exit;}
function gk_owned_upload(string $id,array $u,string $kind,?string $orderId=null): array {$r=gk_get('uploads',$id);if(!$r||$r['userId']!==$u['id']||$r['kind']!==$kind||($orderId!==null&&$r['orderId']!==$orderId))gk_fail('Dokumen tidak sesuai pemilik atau jenis.',403,'INVALID_DOCUMENT');return $r;}
function gk_identity(array $p): array {
    $u=gk_user();if($u['verificationStatus']==='pending')gk_fail('Pengajuan masih dalam pemeriksaan.',409,'VERIFICATION_PENDING');if($u['verificationStatus']==='verified')gk_fail('Identitas sudah diverifikasi.',409,'ALREADY_VERIFIED');if(($p['consent']??false)!==true)gk_fail('Persetujuan pemrosesan identitas diperlukan.');$name=gk_text($p,'fullName',3,150);$nik=gk_text($p,'nik',16,16);if(!preg_match('/^[0-9]{16}$/',$nik))gk_fail('NIK harus terdiri dari 16 angka.');$birth=gk_text($p,'birthDate',10,10);$bd=gk_date($birth,false);if($bd>new DateTimeImmutable('-17 years'))gk_fail('Pemohon harus berusia minimal 17 tahun.');$address=gk_text($p,'address',10,1000);
    $phone=isset($p['phone'])&&is_string($p['phone'])&&trim($p['phone'])!==''?gk_text($p,'phone',8,25):($u['phone']??'');
    $ig=gk_text($p,'instagram',0,150);$fb=gk_text($p,'facebook',0,150);$gg=gk_text($p,'googleEmail',0,150)?:($u['email']??'');
    $social=gk_text($p,'socialHandle',0,250);
    if($social===''&&($ig!==''||$fb!==''||$gg!=='')){$parts=[];if($ig!=='')$parts[]='IG: '.$ig;if($fb!=='')$parts[]='FB: '.$fb;if($gg!=='')$parts[]='Google: '.$gg;$social=implode(' · ',$parts);}
    if(!preg_match('/^[+0-9 ()-]{8,25}$/',$phone))gk_fail('Nomor telepon tidak valid.');gk_phone_unique($phone,$u['id']);if(!$phone||!$u['email'])gk_fail('Lengkapi kontak profil terlebih dahulu.');$demo=($p['useDemoDocuments']??false)===true;if($demo&&!gk_demo())gk_fail('Dokumen contoh hanya tersedia dalam mode demo.',403,'DEMO_DISABLED');
    $ktp=gk_text($p,'ktpUploadId',0,100);$selfie=gk_text($p,'selfieUploadId',0,100);if(!$demo&&(!$ktp||!$selfie))gk_fail('Unggah foto KTP dan selfie terlebih dahulu.');if($ktp)gk_owned_upload($ktp,$u,'ktp');if($selfie)gk_owned_upload($selfie,$u,'selfie');
    return gk_tx(function()use($u,$name,$phone,$nik,$birth,$address,$social,$ig,$fb,$gg,$demo,$ktp,$selfie){$case=['id'=>gk_id('kyc'),'userId'=>$u['id'],'name'=>$name,'email'=>$u['email'],'phone'=>$phone,'status'=>'pending','submittedAt'=>gk_now(),'note'=>'','hasKtp'=>(bool)$ktp||$demo,'hasSelfie'=>(bool)$selfie||$demo,'ktpUploadId'=>$ktp,'selfieUploadId'=>$selfie,'nikMasked'=>str_repeat('*',12).substr($nik,-4),'socialHandle'=>$social,'instagram'=>$ig,'facebook'=>$fb,'googleEmail'=>$gg,'address'=>$address,'demoDocuments'=>$demo,'nikEncrypted'=>gk_encrypt($nik),'birthDate'=>$birth,'consentAt'=>gk_now()];gk_put('verifications',$case);$u['name']=$name;$u['phone']=$phone;$u['birthDate']=$birth;$u['address']=$address;$u['nikMasked']=$case['nikMasked'];$u['socialHandle']=$social;$u['instagram']=$ig;$u['facebook']=$fb;$u['googleEmail']=$gg;$u['verificationStatus']='pending';$u['verificationNote']='';$u['demoIdentity']=$demo;gk_put('users',$u);gk_notify($u['id'],'Verifikasi diajukan',$demo?'Dokumen contoh lokal menunggu pemeriksaan admin.':'Dokumen Anda menunggu pemeriksaan internal.');return ['user'=>gk_public_user($u),'caseId'=>$case['id']];});
}
function gk_my_orders(): array {$u=gk_user();return array_values(array_filter(gk_all('orders'),fn($o)=>$o['userId']===$u['id']));}
function gk_resolve_promo(string $code, string $type, int $subtotal): array {
    $clean = strtoupper(trim($code));
    if ($clean === '') return ['promo' => null, 'discount' => 0];
    $today = date('Y-m-d');
    $found = null;
    foreach (gk_all('promos') as $promo) {
        if (strtoupper((string)($promo['code'] ?? '')) === $clean && !empty($promo['active']) && ($promo['startsAt'] ?? '') <= $today && ($promo['endsAt'] ?? '') >= $today) {
            $found = $promo;
            break;
        }
    }
    if (!$found) gk_fail('Kode promo tidak ditemukan, tidak aktif, atau sudah kedaluwarsa.', 422, 'PROMO_INVALID');
    $appliesTo = $found['appliesTo'] ?? 'all';
    if ($appliesTo !== 'all' && $appliesTo !== $type) {
        gk_fail('Kode promo ini hanya berlaku untuk transaksi ' . ($appliesTo === 'rental' ? 'rental' : 'belanja produk') . '.', 422, 'PROMO_INVALID');
    }
    $discount = ($found['kind'] ?? 'percent') === 'fixed'
        ? (int)($found['discount'] ?? 0)
        : (int)round($subtotal * (int)($found['discount'] ?? 0) / 100);
    return ['promo' => $found, 'discount' => max(0, min($subtotal, $discount))];
}
function gk_checkout(array $p): array {
    $u=gk_verified();$type=gk_text($p,'type',1,20);if(!in_array($type,['rental','sale'],true))gk_fail('Jenis checkout tidak valid.');if(($p['consent']??false)!==true)gk_fail('Persetujuan syarat transaksi diperlukan.');$items=$p['items']??[];if(!is_array($items)||count($items)<1||count($items)>30)gk_fail('Keranjang harus berisi 1 sampai 30 item.');$delivery=$p['delivery']??'pickup';if(!in_array($delivery,['pickup','delivery'],true))gk_fail('Metode penyerahan tidak valid.');$address=gk_text($p,'address',$delivery==='delivery'?10:0,1000);$note=gk_text($p,'note',0,2000);$promoCode=strtoupper(gk_text($p,'promoCode',0,40));
    return gk_idempotent($p,$u,function()use($p,$u,$type,$items,$delivery,$address,$note,$promoCode){$id=gk_id('GK');$lines=[];$subtotal=0;$deposit=0;$starts=[];$ends=[];
        foreach($items as $item){if(!is_array($item))gk_fail('Item tidak valid.');$product=gk_product(gk_text($item,'productId',1,100));if($product['kind']!==$type)gk_fail('Pisahkan transaksi sewa dan pembelian.');$quantity=gk_integer($item['quantity']??null,1,100);$days=1;$start='';$end='';
            $package='';$startTime='';$endTime='';$durationHours=0;$unitRate=$product['price'];$effectivePkg='';
            if($type==='rental'){
                $start=gk_text($item,'startDate',10,10);
                gk_date($start,true);
                $end=gk_text($item,'endDate',10,10);
                $package=isset($item['package'])&&$item['package']!==''?gk_text($item,'package',1,20):'';
                $startTime=isset($item['startTime'])&&$item['startTime']!==''?gk_text($item,'startTime',4,8):'';
                if($startTime!==''&&!preg_match('/^(?:[01]\d|2[0-3]):[0-5]\d$/',$startTime))gk_fail('Format jam pengambilan tidak valid (HH:MM).');
                $endTime=isset($item['endTime'])&&$item['endTime']!==''?gk_text($item,'endTime',4,8):'';
                $durationHours=isset($item['durationHours'])?(int)$item['durationHours']:0;
                $allPkgs=gk_rental_packages($product,false);
                if($package!==''&&!isset($allPkgs[$package]))gk_fail('Paket durasi sewa tidak dikenal.',422,'INVALID_PACKAGE');
                if($startTime!==''){
                    if($package!==''&&$package!=='custom'){
                        $durationHours=(int)$allPkgs[$package]['durationHours'];
                    }elseif($package==='custom'){
                        $customDays=$durationHours>=72?max(3,min(365,(int)ceil($durationHours/24))):max(3,gk_dates($start,$end)-1);
                        $durationHours=$customDays*24;
                    }elseif($durationHours>0){
                        $durationHours=gk_integer($durationHours,1,365*24);
                    }else{
                        $durationHours=gk_dates($start,$end)*24;
                    }
                    $endObj=(new DateTimeImmutable("$start $startTime:00"))->modify("+$durationHours hours");
                    $end=$endObj->format('Y-m-d');
                    $endTime=$endObj->format('H:i');
                    $days=max(1,(int)ceil($durationHours/24));
                    $effectivePkg=$package?:match(true){
                        $durationHours===6=>'6h',
                        $durationHours===12=>'12h',
                        $durationHours===18=>'18h',
                        $durationHours===24=>'24h',
                        $durationHours===48=>'2d',
                        $days>=3=>'custom',
                        default=>'',
                    };
                }else{
                    $days=gk_dates($start,$end);
                    $effectivePkg=$package?:($days===1?'24h':($days===2?'2d':'custom'));
                    if($package!==''&&$package!=='custom'&&$days!==max(1,(int)($allPkgs[$package]['days']??1))){
                        $days=max(1,(int)($allPkgs[$package]['days']??1));
                        $end=gk_date($start)->modify('+'.($days-1).' days')->format('Y-m-d');
                    }elseif($effectivePkg==='custom'&&$days<3){
                        gk_fail('Paket durasi Seterusnya memerlukan minimal 3 hari sewa.');
                    }
                }
                if($effectivePkg!==''&&isset($allPkgs[$effectivePkg])&&empty($allPkgs[$effectivePkg]['enabled'])){
                    gk_fail('Pilihan durasi sewa '.$effectivePkg.' tidak tersedia untuk produk ini.',400,'PACKAGE_NOT_AVAILABLE');
                }
                $starts[]=$start;$ends[]=$end;
                $buffer=(int)gk_settings()['rentalBufferDays'];
                $reservedEnd=$startTime!==''?$end:gk_date($end)->modify("+$buffer days")->format('Y-m-d');
                $unitRate=gk_rental_price($product,$effectivePkg,$days,$durationHours);
                foreach(gk_components($product) as $component){
                    $needed=$quantity*$component['quantity'];
                    $units=gk_units_available($component['productId'],$start,$end,'',$startTime,$endTime,$durationHours);
                    if(count($units)<$needed)gk_fail('Unit '.$product['name'].' tidak cukup pada tanggal yang dipilih.',409,'AVAILABILITY_CONFLICT');
                    foreach(array_slice($units,0,$needed) as $unit){
                        $st=gk_db()->prepare('INSERT INTO reservations (id, order_id, unit_id, start_date, end_date, start_time, end_time) VALUES (?,?,?,?,?,?,?)');
                        $st->execute([gk_id('r'),$id,$unit['id'],$start,$reservedEnd,$startTime?:'00:00',$endTime?:'23:59']);
                    }
                }
            }
            else{if($product['stock']<$quantity)gk_fail('Stok '.$product['name'].' tidak cukup.',409,'STOCK_CONFLICT');$product['stock']-=$quantity;gk_put('products',$product);}
            $linePrice = $type==='rental' ? $unitRate : $product['price'];
            $line=['productId'=>$product['id'],'name'=>$product['name'],'quantity'=>$quantity,'price'=>$linePrice,'days'=>$days,'deposit'=>$type==='rental'?$product['deposit']:0,'image'=>$product['image']];
            if($type==='rental'){$line+=['startDate'=>$start,'endDate'=>$end,'package'=>$effectivePkg?:'24h','startTime'=>$startTime?:'09:00','endTime'=>$endTime?:'15:00','durationHours'=>$durationHours?:($days*24)];}
            $lines[]=$line;
            $lineSubtotal = $type==='rental' ? ($unitRate * $quantity) : ($product['price'] * $quantity);
            $subtotal+=$lineSubtotal;
            $deposit+=$line['deposit']*$quantity;
        }
        $promoResult=gk_resolve_promo($promoCode,$type,$subtotal);
        $promo=$promoResult['promo'];
        $discountAmount=$promoResult['discount'];
        $finalSubtotal=max(0,$subtotal-$discountAmount);
        $o=['id'=>$id,'userId'=>$u['id'],'customerName'=>$u['name'],'type'=>$type,'status'=>'pending_payment','paymentStatus'=>'unpaid','items'=>$lines,'subtotal'=>$finalSubtotal,'deposit'=>$deposit,'total'=>$finalSubtotal+$deposit,'createdAt'=>gk_now(),'delivery'=>$delivery,'address'=>$address,'note'=>$note,'events'=>[['status'=>'pending_payment','note'=>'Pesanan dibuat. Pembayaran menunggu verifikasi manual.','at'=>gk_now()]],'refundStatus'=>'none','depositStatus'=>$deposit?'unpaid':'none'];
        if($promo){$o['promoId']=$promo['id'];$o['promoCode']=$promo['code'];$o['subtotalBeforeDiscount']=$subtotal;$o['discountAmount']=$discountAmount;}
        if($type==='rental'){$o['startDate']=min($starts);$o['endDate']=max($ends);}gk_put('orders',$o);gk_notify($u['id'],'Pesanan dibuat','Lanjutkan pembayaran dan kirim referensi untuk diperiksa.',$id);return $o;
    });
}
function gk_payment(array $p): array {
    $u=gk_user();return gk_tx(function()use($p,$u){
        $o=gk_order(gk_text($p,'orderId',1,100));
        $extension=($o['extension']['status']??'')==='approved'&&in_array($o['extension']['paymentStatus']??'',['unpaid','pending'],true)&&($o['extension']['additionalAmount']??0)>0;
        if(in_array($o['status'],['cancelled','completed','rejected','returned'],true)||($o['paymentStatus']==='paid'&&!$extension))gk_fail('Pembayaran tidak dapat diajukan untuk status ini.',409,'INVALID_STATE');
        if($o['type']==='service'&&($o['service']['estimateStatus']??'')!=='approved')gk_fail('Setujui estimasi terlebih dahulu.',409,'ESTIMATE_REQUIRED');
        $reference=gk_text($p,'reference',3,200);$note=gk_text($p,'note',0,1000);$upload=gk_text($p,'uploadId',0,100);
        if($upload)gk_owned_upload($upload,$u,'payment',$o['id']);
        foreach(gk_all('payments') as $old)if($old['orderId']===$o['id']&&$old['status']==='pending'){$old['status']='superseded';gk_put('payments',$old);}
        $payment=['id'=>gk_id('pay'),'orderId'=>$o['id'],'userId'=>$u['id'],'customerName'=>$u['name'],'amount'=>$extension?$o['extension']['additionalAmount']:$o['total'],'purpose'=>$extension?'extension':'primary','reference'=>$reference,'note'=>$note,'uploadId'=>$upload,'status'=>'pending','createdAt'=>gk_now()];
        gk_put('payments',$payment);$o['pendingPaymentId']=$payment['id'];
        if($extension)$o['extension']['paymentStatus']='pending';else $o['paymentStatus']='pending';
        $o['paymentReference']=$reference;
        return gk_order_event($o,$o['status'],'Referensi pembayaran diajukan; menunggu pemeriksaan petugas.');
    });
}
function gk_cancel(array $p): array {gk_user();return gk_tx(function()use($p){$o=gk_order(gk_text($p,'orderId',1,100));if($o['status']==='cancelled')return $o;if($o['paymentStatus']!=='unpaid'||!in_array($o['status'],['pending_payment','submitted','scheduled'],true))gk_fail('Pesanan ini tidak dapat dibatalkan otomatis. Hubungi dukungan.',409,'INVALID_STATE');$reason=gk_text($p,'reason',1,1000);gk_release($o);$o=gk_get('orders',$o['id']);return gk_order_event($o,'cancelled',$reason);});}
function gk_service_create(array $p): array {$u=gk_verified();if(($p['diagnosisConsent']??false)!==true)gk_fail('Persetujuan diagnosis diperlukan.');$serviceType=gk_text($p,'serviceType',0,120)?:'Service & Perbaikan';$serviceProductId=gk_text($p,'serviceProductId',0,100);if($serviceProductId){$catalog=gk_product($serviceProductId);if($catalog['kind']!=='service')gk_fail('Pilih produk layanan servis.');$serviceType=$catalog['name'];}$device=gk_text($p,'device',2,150);$brand=gk_text($p,'brand',0,100);$model=gk_text($p,'model',0,100);$complaint=gk_text($p,'complaint',10,3000);$appointment=gk_text($p,'appointment',10,10);gk_date($appointment);$accessories=gk_text($p,'accessories',0,1000);return gk_idempotent($p,$u,function()use($u,$serviceType,$serviceProductId,$device,$brand,$model,$complaint,$appointment,$accessories){$o=['id'=>gk_id('SRV'),'userId'=>$u['id'],'customerName'=>$u['name'],'type'=>'service','status'=>'submitted','paymentStatus'=>'unpaid','items'=>[],'subtotal'=>0,'deposit'=>0,'total'=>0,'createdAt'=>gk_now(),'delivery'=>'pickup','address'=>$u['address'],'note'=>'','events'=>[['status'=>'submitted','note'=>'Permintaan diagnosis ('.$serviceType.') diterima. Jadwal dikonfirmasi petugas.','at'=>gk_now()]],'service'=>['productId'=>$serviceProductId,'serviceType'=>$serviceType,'device'=>$device,'brand'=>$brand,'model'=>$model,'complaint'=>$complaint,'appointment'=>$appointment,'accessories'=>$accessories,'estimate'=>0,'diagnosis'=>'','estimateStatus'=>'none','estimateVersion'=>0,'diagnosisConsentAt'=>gk_now()],'refundStatus'=>'none','depositStatus'=>'none'];gk_put('orders',$o);gk_notify($u['id'],'Permintaan service diterima','Petugas akan memeriksa jadwal dan kebutuhan diagnosis.',$o['id']);return $o;});}
function gk_service_decision(array $p): array {gk_user();return gk_tx(function()use($p){$o=gk_order(gk_text($p,'orderId',1,100));$decision=gk_text($p,'decision',1,10);if(!in_array($decision,['approve','reject'],true))gk_fail('Keputusan estimasi tidak valid.');if($o['type']!=='service'||$o['status']!=='awaiting_approval'||$o['service']['estimateStatus']!=='pending')gk_fail('Tidak ada estimasi menunggu persetujuan.',409,'INVALID_STATE');$o['service']['estimateStatus']=$decision==='approve'?'approved':'rejected';$o['service']['decidedAt']=gk_now();$o['service']['approvedVersion']=$decision==='approve'?$o['service']['estimateVersion']:null;return gk_order_event($o,$decision==='approve'?'approved':'rejected',$decision==='approve'?'Pelanggan menyetujui estimasi terbaru.':'Pelanggan menolak estimasi.');});}
function gk_extension(array $p): array {gk_user();return gk_tx(function()use($p){$o=gk_order(gk_text($p,'orderId',1,100));if($o['type']!=='rental'||!in_array($o['status'],['confirmed','preparing','ready','active'],true)||$o['paymentStatus']!=='paid')gk_fail('Perpanjangan belum tersedia untuk pesanan ini.',409,'INVALID_STATE');if(($o['extension']['status']??'')==='approved'&&($o['extension']['paymentStatus']??'')!=='paid')gk_fail('Lunasi perpanjangan sebelumnya terlebih dahulu.',409,'PAYMENT_REQUIRED');if(($o['extension']['status']??'')==='pending')gk_fail('Permintaan perpanjangan sedang ditinjau.',409,'INVALID_STATE');$end=gk_text($p,'endDate',10,10);gk_date($end);if($end<=$o['endDate'])gk_fail('Tanggal baru harus setelah tanggal selesai saat ini.');gk_extension_check($o,$end);if(!empty($o['extension']))$o['extensionHistory'][]=$o['extension'];$o['extension']=['endDate'=>$end,'status'=>'pending','requestedAt'=>gk_now()];return gk_order_event($o,$o['status'],'Permintaan perpanjangan sampai '.$end.' menunggu persetujuan.');});}
function gk_extension_check(array $o,string $end): void {$buffer=(int)gk_settings()['rentalBufferDays'];$blockedEnd=gk_date($end)->modify("+$buffer days")->format('Y-m-d');$st=gk_db()->prepare('SELECT * FROM reservations WHERE order_id=?');$st->execute([$o['id']]);$rows=$st->fetchAll();if(!$rows)gk_fail('Reservasi unit tidak ditemukan.',409,'INVALID_STATE');foreach($rows as $r){$unit=gk_get('units',$r['unit_id']);if(!$unit||$unit['status']!=='available')gk_fail('Unit tidak tersedia untuk perpanjangan.',409,'AVAILABILITY_CONFLICT');$q=gk_db()->prepare('SELECT 1 FROM reservations WHERE unit_id=? AND order_id<>? AND start_date<=? AND end_date>=? LIMIT 1');$q->execute([$r['unit_id'],$o['id'],$blockedEnd,$r['start_date']]);if($q->fetchColumn())gk_fail('Perpanjangan bertabrakan dengan reservasi lain.',409,'AVAILABILITY_CONFLICT');}}
function gk_support(array $p): array {$u=gk_user();$orderId=gk_text($p,'orderId',0,100);if($orderId)gk_order($orderId);$t=['id'=>gk_id('ticket'),'userId'=>$u['id'],'customerName'=>$u['name'],'orderId'=>$orderId,'subject'=>gk_text($p,'subject',3,200),'message'=>gk_text($p,'message',10,4000),'status'=>'open','replies'=>[],'createdAt'=>gk_now()];gk_put('support',$t);gk_notify($u['id'],'Tiket bantuan dibuat','Tim kami akan meninjau tiket '.$t['id'].'.',$orderId?:null);return ['id'=>$t['id'],'status'=>$t['status']];}
function gk_review(array $p): array {$u=gk_user();return gk_tx(function()use($p,$u){$o=gk_order(gk_text($p,'orderId',1,100));$product=gk_product(gk_text($p,'productId',1,100));if($o['status']!=='completed'||!in_array($product['id'],array_column($o['items'],'productId'),true))gk_fail('Ulasan hanya untuk produk dalam transaksi selesai.',403,'REVIEW_NOT_ALLOWED');foreach(gk_all('reviews') as $r)if($r['orderId']===$o['id']&&$r['productId']===$product['id'])gk_fail('Produk sudah diulas untuk pesanan ini.',409,'DUPLICATE_REVIEW');$r=['id'=>gk_id('review'),'orderId'=>$o['id'],'productId'=>$product['id'],'userId'=>$u['id'],'name'=>$u['name'],'rating'=>gk_integer($p['rating']??null,1,5),'comment'=>gk_text($p,'comment',3,2000),'createdAt'=>gk_now()];gk_put('reviews',$r);return ['id'=>$r['id']];});}
function gk_reviews(array $p): array {$id=gk_product(gk_text($p,'productId',1,100))['id'];return array_map(function($r){unset($r['userId'],$r['orderId']);return $r;},array_values(array_filter(gk_all('reviews'),fn($r)=>$r['productId']===$id)));}
require_once __DIR__.'/admin.php';
