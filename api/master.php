<?php
declare(strict_types=1);

function gk_pillars(): array { return ['kamera','livestreaming','camping','service','produk']; }
function gk_category_pillar(string $id): string {
    if(in_array($id,gk_pillars(),true))return $id;
    return (string)(gk_get('categories',$id)['parentId']??'');
}
function gk_category_kind(string $id): string {
    return match(gk_category_pillar($id)){'produk'=>'sale','service'=>'service','kamera','livestreaming','camping'=>'rental',default=>''};
}
function gk_category_visible(string $id): bool {
    $c=gk_get('categories',$id);
    if(!$c||!($c['active']??true))return false;
    return empty($c['parentId'])||((gk_get('categories',$c['parentId'])['active']??false)===true);
}
function gk_category_save(array $p): array {
    gk_role(['admin']);$id=gk_text($p,'id',1,60);
    if(!preg_match('/^[a-z0-9-]+$/',$id))gk_fail('ID kategori hanya huruf kecil, angka, dan tanda hubung.');
    $old=gk_get('categories',$id);$primary=in_array($id,gk_pillars(),true);
    if(($p['create']??false)===true&&$old)gk_fail('ID kategori sudah digunakan.',409,'CATEGORY_EXISTS');
    $parent=$primary?'':gk_text($p,'parentId',1,60);
    if(!$primary&&!in_array($parent,gk_pillars(),true))gk_fail('Pilih salah satu dari lima kategori utama.');
    if($old&&($old['parentId']??'')!==$parent)foreach(gk_all('products') as $product)if($product['category']===$id)gk_fail('Kategori yang berisi produk tidak dapat dipindahkan.',409,'CATEGORY_IN_USE');
    $active=($p['active']??true)===true;
    if($primary&&!$active)gk_fail('Lima kategori utama harus tetap aktif.',409,'PRIMARY_CATEGORY');
    $r=['id'=>$id,'name'=>gk_text($p,'name',2,100),'description'=>gk_text($p,'description',0,1000),'parentId'=>$parent,'active'=>$active];
    gk_put('categories',$r);gk_audit('category.save',$id,$old?'Kategori diperbarui':'Kategori dibuat');return $r;
}

function gk_user_save(array $p): array {
    $actor=gk_role(['admin']);
    return gk_tx(function()use($p,$actor){
        $id=gk_text($p,'id',0,100);$old=$id?gk_get('users',$id):null;
        if($id&&!$old)gk_fail('Pengguna tidak ditemukan.',404,'NOT_FOUND');
        $role=$p['role']??($old['role']??'customer');
        if(!in_array($role,['admin','customer','rental','sales','technician','verifier','finance'],true))gk_fail('Peran tidak valid.');
        $active=($p['active']??($old['active']??true))===true;
        if($id===$actor['id']&&(!$active||$role!=='admin'))gk_fail('Tidak dapat menonaktifkan atau menurunkan peran sendiri.',409,'SELF_LOCKOUT');
        if($old&&$old['role']==='admin'&&(!$active||$role!=='admin'))gk_protect_last_admin($id);
        $name=gk_text($p,'name',2,100);
        $email=strtolower(gk_text($p+['email'=>$old['email']??''],'email',3,254));
        $phone=gk_text($p+['phone'=>$old['phone']??''],'phone',0,25);
        if(!filter_var($email,FILTER_VALIDATE_EMAIL))gk_fail('Alamat email tidak valid.');
        if($phone!==''&&!preg_match('/^[+0-9 ()-]{8,25}$/',$phone))gk_fail('Nomor telepon tidak valid.');
        if($role==='customer'&&$phone==='')gk_fail('Nomor telepon pelanggan wajib diisi.');
        foreach(gk_all('users') as $u)if($u['id']!==$id&&strtolower($u['email'])===$email)gk_fail('Email sudah digunakan.',409,'EMAIL_EXISTS');
        if($phone!=='')gk_phone_unique($phone,$id);
        $u=$old??['id'=>gk_id('u'),'verificationStatus'=>'unverified','favorites'=>[],'createdAt'=>gk_now(),'authVersion'=>0];
        $u['name']=$name;$u['email']=$email;$u['phone']=$phone;$u['role']=$role;$u['active']=$active;
        $u['address']=gk_text($p+['address'=>$old['address']??''],'address',0,1000);
        if(array_key_exists('birthDate',$p)){$u['birthDate']=gk_text($p,'birthDate',0,10);if($u['birthDate']!=='')gk_date($u['birthDate'],false);}
        if(!$old||($p['password']??'')!==''){
            if($id===$actor['id'])gk_fail('Ubah kata sandi sendiri melalui halaman keamanan akun.');
            $u['passwordHash']=password_hash(gk_password_input($p,'password',true),PASSWORD_DEFAULT);
        }
        $identityChanged=false;
        foreach(['name','email','phone','address','birthDate'] as $key)if(($old[$key]??'')!==($u[$key]??''))$identityChanged=true;
        if($old&&$identityChanged&&$old['role']==='customer'&&in_array($old['verificationStatus'],['verified','pending'],true)){
            $u['verificationStatus']='revision';$u['verificationNote']='Data identitas atau kontak diubah admin. Ajukan pemeriksaan kembali.';
            foreach(gk_all('verifications') as $case)if($case['userId']===$id&&$case['status']==='pending'){$case['status']='revision';$case['note']=$u['verificationNote'];gk_put('verifications',$case);}
        }
        if($old&&($old['role']!==$role||$old['active']!==$active||$old['passwordHash']!==$u['passwordHash']||$old['email']!==$email||$old['phone']!==$phone))$u['authVersion']=($u['authVersion']??0)+1;
        if($active)unset($u['archivedAt']);
        gk_put('users',$u);
        if($id===$actor['id'])$_SESSION['authStamp']=gk_auth_stamp($u);
        gk_audit('user.save',$u['id'],($old?'Perbarui':'Buat').' akun; peran '.$role);
        return gk_public_user($u);
    });
}
function gk_protect_last_admin(string $id): void {
    foreach(gk_all('users') as $u)if($u['id']!==$id&&$u['role']==='admin'&&($u['active']??false))return;
    gk_fail('Administrator terakhir harus tetap aktif.',409,'LAST_ADMIN');
}
function gk_crud_product_orders(string $id): array {
    $ids=[$id];foreach(gk_all('products') as $p)if(in_array($id,array_column($p['components']??[],'productId'),true))$ids[]=$p['id'];
    return array_values(array_filter(gk_all('orders'),fn($o)=>count(array_intersect($ids,array_column($o['items']??[],'productId')))>0||in_array($o['service']['productId']??'', $ids,true)));
}
function gk_crud_open_orders(array $orders): bool {
    foreach($orders as $o){
        $closed=match($o['type']){'rental'=>['completed','cancelled'],'sale'=>['completed','cancelled','returned'],default=>['completed','cancelled','rejected']};
        if(!in_array($o['status'],$closed,true))return true;
    }
    return false;
}
function gk_record_delete(array $p): array {
    $actor=gk_role(['admin','rental','sales','technician']);
    $entity=gk_text($p,'entity',1,30);$id=gk_text($p,'id',1,100);
    if(!in_array($entity,['categories','products','units','promos','users'],true))gk_fail('Jenis data ini tidak dapat dihapus melalui CRUD.');
    $roles=match($entity){'categories','users'=>['admin'],'units'=>['admin','rental'],'promos'=>['admin','sales'],default=>['admin','rental','sales','technician']};
    gk_role($roles);
    if(($p['confirm']??false)!==true)gk_fail('Konfirmasi penghapusan diperlukan.');
    return gk_tx(function()use($actor,$entity,$id){
        $r=gk_get($entity,$id);if(!$r)gk_fail('Data tidak ditemukan.',404,'NOT_FOUND');$archive=false;
        if($entity==='products'){
            gk_role(['admin',match($r['kind']){'rental'=>'rental','sale'=>'sales','service'=>'technician'}]);
            foreach(gk_all('products') as $pack)if($pack['active']&&in_array($id,array_column($pack['components']??[],'productId'),true))gk_fail('Produk masih menjadi komponen paket aktif.',409,'PACKAGE_COMPONENT');
            $orders=gk_crud_product_orders($id);
            if(gk_crud_open_orders($orders))gk_fail('Selesaikan pesanan yang menggunakan produk ini terlebih dahulu.',409,'ACTIVE_BOOKING');
            foreach(gk_all('units') as $unit)if($unit['productId']===$id)$archive=true;
            foreach(gk_all('products') as $pack)if(in_array($id,array_column($pack['components']??[],'productId'),true))$archive=true;
            foreach(['stockMovements','reviews'] as $collection)foreach(gk_all($collection) as $row)if(($row['productId']??'')===$id)$archive=true;
            $archive=$archive||count($orders)>0;
        }elseif($entity==='categories'){
            if(in_array($id,gk_pillars(),true))gk_fail('Lima kategori utama tidak dapat dihapus.',409,'PRIMARY_CATEGORY');
            foreach(gk_all('products') as $product)if($product['category']===$id)$archive=true;
        }elseif($entity==='units'){
            $q=gk_db()->prepare('SELECT COUNT(*) FROM reservations WHERE unit_id=?');$q->execute([$id]);
            if((int)$q->fetchColumn()>0||gk_crud_open_orders(gk_crud_product_orders($r['productId'])))gk_fail('Unit masih terikat reservasi. Selesaikan pesanan terlebih dahulu.',409,'ACTIVE_BOOKING');
            // Historical rental snapshots may refer to the product rather than its serial.
            $archive=count(gk_crud_product_orders($r['productId']))>0;
        }elseif($entity==='users'){
            if($actor['id']===$id)gk_fail('Akun yang sedang digunakan tidak dapat dihapus.',409,'SELF_LOCKOUT');
            if($r['role']==='admin')gk_protect_last_admin($id);
            foreach(['orders','payments','verifications','uploads','support','reviews'] as $collection)foreach(gk_all($collection) as $row)if(($row['userId']??'')===$id||($row['service']['technicianId']??'')===$id)$archive=true;
            foreach(gk_all('audit') as $event)if(($event['actorId']??'')===$id)$archive=true;
        }elseif($entity==='promos'){
            foreach(gk_all('orders') as $o)if(($o['promoId']??'')===$id||($o['promoCode']??'')===($r['code']??''))$archive=true;
        }
        if($archive){
            if($entity==='units')$r['status']='retired';else $r['active']=false;
            $r['archivedAt']=gk_now();if($entity==='users')$r['authVersion']=($r['authVersion']??0)+1;
            gk_put($entity,$r);
        }else{
            gk_remove($entity,$id);
            if($entity==='users')foreach(gk_notifications($id) as $n)gk_remove('notifications',$n['id']);
            if($entity==='products'){
                $app=gk_get('appearance','main');
                if($app&&isset($app['productCards'][$id])){unset($app['productCards'][$id]);gk_put('appearance',$app);}
            }
        }
        if($entity==='units'){
            $product=gk_get('products',$r['productId']);
            $product['unitCount']=count(array_filter(gk_all('units'),fn($u)=>$u['productId']===$product['id']&&$u['status']!=='retired'));gk_put('products',$product);
        }
        $action=$archive?'archived':'deleted';gk_audit($entity.'.'.($archive?'archive':'delete'),$id,'CRUD admin');
        return ['id'=>$id,'entity'=>$entity,'action'=>$action,'message'=>$archive?'Data diarsipkan karena memiliki keterkaitan atau riwayat.':'Data berhasil dihapus.'];
    });
}
