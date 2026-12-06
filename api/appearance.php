<?php
declare(strict_types=1);

function gk_appearance_defaults(): array {
    $card = fn($id,$title,$subtitle,$image,$bg,$href,$label='Jelajahi',$eyebrow='') => ['id'=>$id,'title'=>$title,'subtitle'=>$subtitle,'image'=>$image,'background'=>$bg,'text'=>str_starts_with($id,'benefit-')?'#1e293b':'#ffffff','overlay'=>'#0b1829','opacity'=>str_starts_with($id,'benefit-')?0:45,'href'=>$href,'label'=>$label,'eyebrow'=>$eyebrow,'enabled'=>true];
    return ['id'=>'main','revision'=>0,'logo'=>'nosandjayo-logo.png','favicon'=>'nosandjayo-logo.png','headerImage'=>'hero-camera.jpg','description'=>'Rental kamera, perlengkapan livestreaming, glamping dan camping Palu. Belanja perlengkapan dan ajukan servis dalam satu tempat.',
        'utilityText'=>'Perlengkapan hebat. Cerita lebih dekat. — Nosandjayo Palu','footerText'=>'Rental kamera, perlengkapan livestreaming, camping, merchandise original dan servis dari Nosandjayo Palu.',
        'aboutText'=>'Nosandjayo adalah penyedia rental kamera profesional, perlengkapan livestreaming, sound, lighting, dan perlengkapan camping/glamping di Kota Palu, Sulawesi Tengah. Kami juga melayani penjualan aksesoris resmi (Shopee & Tokopedia), merchandise original, serta layanan servis kamera terpercaya.',
        'instagram'=>'https://www.instagram.com/nosandjayo/','website'=>'https://nosandjayo.com/','shopee'=>'https://shopee.co.id/','tokopedia'=>'https://www.tokopedia.com/',
        'colors'=>['primary'=>'#1e88e5','primaryDark'=>'#1565c0','onPrimary'=>'#ffffff','text'=>'#1e293b','muted'=>'#546e7a','page'=>'#ffffff','surface'=>'#ffffff','surfaceAlt'=>'#f4f7fb','border'=>'#dbe3ee','success'=>'#43a047','danger'=>'#c62828','warning'=>'#f57c00','info'=>'#1976d2','accent'=>'#3f51b5','header'=>'#1e88e5','footer'=>'#102033','onFooter'=>'#ffffff','sidebar'=>'#12243a','onSidebar'=>'#d4e1f0','productCard'=>'#ffffff','productImage'=>'#f3f6fb'],
        'sections'=>[
            ['id'=>'hero','enabled'=>true,'title'=>'','eyebrow'=>'','limit'=>12],
            ['id'=>'categories','enabled'=>true,'title'=>'Apa rencanamu hari ini?','eyebrow'=>'MULAI DARI SINI','limit'=>12],
            ['id'=>'benefits','enabled'=>true,'title'=>'','eyebrow'=>'','limit'=>12],
            ['id'=>'rental','enabled'=>true,'title'=>'Pilihan rental buat kamu','eyebrow'=>'GEAR UNTUK CERITA BERIKUTNYA','limit'=>12],
            ['id'=>'adventure','enabled'=>true,'title'=>'','eyebrow'=>'','limit'=>12],
            ['id'=>'sale','enabled'=>true,'title'=>'Lengkapi gear andalan','eyebrow'=>'JADI MILIKMU, TEMANI KARYAMU','limit'=>12],
            ['id'=>'service','enabled'=>true,'title'=>'','eyebrow'=>'','limit'=>12]],
        'cards'=>[
            $card('hero','Ide besar.\nGear yang tepat.','Dari momen pertama hingga karya berikutnya. Sewa, beli, dan rawat gear favoritmu di satu tempat.','hero-camera.jpg','#102338','index.php?page=rental','Temukan gear kamu','YOUR NEXT STORY STARTS HERE'),
            $card('camping','Waktunya keluar sejenak.','Perlengkapan untuk petualangan berikutnya.','nj-alltrek-villa.jpg','#1d352e','index.php?page=rental&category=camping','Jelajahi gear camping','OUTSIDE IS CALLING'),
            $card('stream','Siaran lancar. Cerita tersampaikan.','Produksi siaran dengan perlengkapan pilihan.','hero-stream.jpg','#142842','index.php?page=rental&category=livestreaming','Gear livestreaming','GO LIVE. GO BIG.'),
            $card('category-kamera','Kamera & Lensa','Abadikan setiap sudut cerita.','nj-canon-rp.jpg','#162a40','index.php?page=rental&category=kamera'),
            $card('category-livestreaming','Livestreaming','Siaran lancar, hasil profesional.','hero-stream.jpg','#12304a','index.php?page=rental&category=livestreaming'),
            $card('category-camping','Camping & Outdoor','Bawa ceritamu lebih jauh.','nj-alltrek-villa.jpg','#1b3830','index.php?page=rental&category=camping'),
            $card('category-service','Jasa Service','Rawat gear kesayanganmu.','hero-service.jpg','#1e3148','index.php?page=service'),
            $card('category-produk','Belanja Gear','Lengkapi perlengkapanmu.','nj-tshirt-culture.jpg','#192c46','index.php?page=sale'),
            $card('benefit-gear','Gear terawat, siap berkarya','Informasi kondisi dan kelengkapan jelas.','','#f4f7fb','index.php?page=policies'),
            $card('benefit-rental','Sewa sesuai rencanamu','Cek ketersediaan pada tanggal pilihan.','','#f4f7fb','index.php?page=rental'),
            $card('benefit-support','Satu tim, siap membantu','Dari memilih gear sampai pengembalian.','','#f4f7fb','index.php?page=help'),
            $card('adventure','Rencana kecil.\nPetualangan yang berkesan.','Temukan tenda dan perlengkapan untuk akhir pekan berikutnya.','nj-alltrek-villa.jpg','#16302b','index.php?page=rental&category=camping','Siapkan petualangan','LEBIH DEKAT DENGAN ALAM'),
            $card('service','Gear bermasalah? Kita bantu periksa.','Ajukan servis, pantau diagnosis, dan setujui estimasi sebelum pengerjaan.','','#132a42','index.php?page=service','Kenali layanan servis','SEDIKIT PERAWATAN, LEBIH BANYAK CERITA')],
        'productCards'=>[]];
}
function gk_appearance(): array {
    $default=gk_appearance_defaults();
    foreach($default['cards'] as &$card)if(str_starts_with($card['id'],'benefit-')){$card['text']='#1e293b';$card['opacity']=0;}
    unset($card);
    $saved=gk_get('appearance','main');
    return $saved?array_replace($default,$saved):$default;
}
function gk_color(mixed $color): string {
    if(!is_string($color)||!preg_match('/^#[a-fA-F0-9]{6}$/D',$color))gk_fail('Gunakan warna heksadesimal enam digit, contoh #f56725.');
    return strtolower($color);
}
function gk_public_image_name(mixed $value,bool $empty=true): string {
    if(!is_string($value)||strlen($value)>160)gk_fail('Gambar tidak valid.');
    if($value===''&&$empty)return '';
    if(preg_match('/^public-[a-f0-9]{32}$/D',$value)&&gk_get('publicMedia',$value))return $value;
    if(preg_match('/^[a-zA-Z0-9][a-zA-Z0-9_.-]*\.(jpg|jpeg|png|webp)$/iD',$value)&&is_file(dirname(__DIR__).'/public/media/'.$value))return $value;
    gk_fail('Pilih gambar dari pustaka media publik.');
}
function gk_media_url(string $name): string {
    return str_starts_with($name,'public-')?'api/index.php?action=public.media&id='.rawurlencode($name):'public/media/'.rawurlencode(basename($name));
}
function gk_safe_url(mixed $url,bool $internal=true): string {
    if(!is_string($url)||strlen($url)>1000||preg_match('/[\x00-\x20\x7f\\\\]/',$url))gk_fail('Tautan tidak valid.');
    if($url==='')return '';
    if($internal&&preg_match('/^index\.php\?page=[a-z-]+(?:&[a-zA-Z]+=[a-zA-Z0-9%_.-]+)*$/D',$url))return $url;
    $p=parse_url($url);
    if(!$p||($p['scheme']??'')!=='https'||empty($p['host'])||isset($p['user'])||isset($p['pass'])||isset($p['port'])||!filter_var($url,FILTER_VALIDATE_URL))gk_fail('Gunakan tautan HTTPS atau halaman internal toko.');
    return $url;
}
function gk_appearance_save(array $p,bool $preview=false): array {
    gk_role(['admin']);$old=gk_appearance();
    if(($p['revision']??null)!==$old['revision'])gk_fail('Tema telah diubah di sesi lain. Muat ulang sebelum menyimpan.',409,'REVISION_CONFLICT');
    $a=gk_appearance_defaults();$a['revision']=$old['revision']+1;
    foreach(['logo','favicon'] as $key)$a[$key]=gk_public_image_name($p[$key]??'');
    $a['headerImage']=array_key_exists('headerImage',$p)?gk_public_image_name($p['headerImage']??''):($old['headerImage']??$a['headerImage']);
    foreach(['description','utilityText','footerText','aboutText'] as $key)$a[$key]=gk_text($p,$key,0,$key==='aboutText'?3000:500);
    foreach(['instagram','website','shopee','tokopedia'] as $key)$a[$key]=gk_safe_url($p[$key]??'',false);
    if(!isset($p['colors'])||!is_array($p['colors']))gk_fail('Palet warna tidak valid.');
    foreach($a['colors'] as $key=>$value)$a['colors'][$key]=gk_color($p['colors'][$key]??$value);
    if(!isset($p['sections'])||!is_array($p['sections'])||!array_is_list($p['sections'])||count($p['sections'])!==count($a['sections']))gk_fail('Susunan bagian beranda tidak lengkap.');
    $ids=array_column($a['sections'],'id');$seen=[];$a['sections']=[];
    foreach($p['sections'] as $s){if(!is_array($s)||!in_array($s['id']??null,$ids,true)||in_array($s['id'],$seen,true))gk_fail('Bagian beranda tidak valid.');$seen[]=$s['id'];$a['sections'][]=['id'=>$s['id'],'title'=>gk_text($s,'title',0,150),'eyebrow'=>gk_text($s,'eyebrow',0,100),'enabled'=>($s['enabled']??false)===true,'limit'=>gk_integer($s['limit']??12,1,24)];}
    if(!isset($p['cards'])||!is_array($p['cards'])||!array_is_list($p['cards'])||count($p['cards'])!==count($a['cards']))gk_fail('Daftar kartu beranda tidak lengkap.');
    $ids=array_column($a['cards'],'id');$seen=[];$a['cards']=[];
    foreach($p['cards'] as $c){if(!is_array($c)||!in_array($c['id']??null,$ids,true)||in_array($c['id'],$seen,true))gk_fail('Kartu tidak valid.');$seen[]=$c['id'];$r=['id'=>$c['id'],'enabled'=>($c['enabled']??false)===true];foreach(['title'=>160,'subtitle'=>500,'eyebrow'=>100,'label'=>80] as $key=>$max)$r[$key]=gk_text($c,$key,0,$max);foreach(['background','text','overlay'] as $key)$r[$key]=gk_color($c[$key]??null);$r['opacity']=gk_integer($c['opacity']??45,0,100);$r['image']=gk_public_image_name($c['image']??'');$r['href']=gk_safe_url($c['href']??'');$a['cards'][]=$r;}
    $overrides=$p['productCards']??[];if(!is_array($overrides)||count($overrides)>500)gk_fail('Pengaturan kartu produk tidak valid.');$a['productCards']=[];
    foreach($overrides as $id=>$v){if(!is_string($id)||!gk_get('products',$id)||!is_array($v))gk_fail('Produk pada pengaturan kartu tidak ditemukan.');$r=[];foreach(['background','text','imageBackground'] as $key)$r[$key]=gk_color($v[$key]??null);$a['productCards'][$id]=$r;}
    $s=gk_settings();$s['shopName']=gk_text($p,'shopName',2,80);$s['tagline']=gk_text($p,'tagline',0,150);
    if($preview){$token=bin2hex(random_bytes(16));$_SESSION['appearancePreview']=['token'=>$token,'appearance'=>$a,'settings'=>$s,'expires'=>time()+1800];return ['url'=>'index.php?page=home&appearancePreview='.$token];}
    gk_put('settings',['id'=>'main']+$s);gk_put('appearance',$a);gk_audit('appearance.save','main','revision '.$a['revision']);return $a;
}
function gk_public_media_upload(): array {
    $u=gk_role(['admin']);$file=$_FILES['file']??null;
    if(!$file||($file['error']??1)!==UPLOAD_ERR_OK||$file['size']<1||$file['size']>5*1024*1024||!is_uploaded_file($file['tmp_name']))gk_fail('Pilih JPEG, PNG, atau WebP maksimal 5 MB.');
    $mime=(new finfo(FILEINFO_MIME_TYPE))->file($file['tmp_name']);$size=@getimagesize($file['tmp_name']);
    if(!in_array($mime,['image/jpeg','image/png','image/webp'],true)||!$size||$size[0]>6000||$size[1]>6000||$size[0]*$size[1]>16000000)gk_fail('Hanya gambar JPEG, PNG, atau WebP hingga 16 megapiksel. SVG tidak diperbolehkan.');
    if(array_sum(array_column(gk_all('publicMedia'),'bytes'))>100*1024*1024)gk_fail('Pustaka media telah mencapai batas 100 MB.',413,'STORAGE_LIMIT');
    $im=@imagecreatefromstring(file_get_contents($file['tmp_name']));if(!$im)gk_fail('Gambar tidak dapat dibaca.');
    imagealphablending($im,false);imagesavealpha($im,true);ob_start();
    $canWebp = function_exists('imagewebp');
    if ($canWebp) {
        $written = imagewebp($im, null, 88);
        $formatMime = 'image/webp';
        $ext = 'webp';
    } else {
        $written = imagepng($im, null, 8);
        $formatMime = 'image/png';
        $ext = 'png';
    }
    $bytes=ob_get_clean();imagedestroy($im);
    if(!$written||!$bytes||strlen($bytes)>5*1024*1024)gk_fail('Hasil gambar melebihi 5 MB. Perkecil gambar.');
    $id='public-'.bin2hex(random_bytes(16));$dir=gk_data_dir().'/public-media';if(!is_dir($dir)&&!mkdir($dir,0700,true))throw new RuntimeException('Public media directory unavailable');
    $path=$dir.'/'.$id.'.'.$ext;if(file_put_contents($path,$bytes,LOCK_EX)!==strlen($bytes))throw new RuntimeException('Public media write failed');chmod($path,0600);
    $r=['id'=>$id,'name'=>mb_substr(basename((string)$file['name']),0,100),'mime'=>$formatMime,'ext'=>$ext,'bytes'=>strlen($bytes),'createdAt'=>gk_now()];
    try{gk_put('publicMedia',$r);gk_audit('appearance.upload',$id);}catch(Throwable $e){unlink($path);throw $e;}
    return $r+['url'=>gk_media_url($id)];
}
function gk_public_media(array $p): never {
    $id=gk_text($p,'id',1,100);if(!preg_match('/^public-[a-f0-9]{32}$/D',$id)||!($meta=gk_get('publicMedia',$id)))gk_fail('Media tidak ditemukan.',404,'NOT_FOUND');
    $ext=$meta['ext']??(($meta['mime']??'')==='image/png'?'png':'webp');
    $path=gk_data_dir().'/public-media/'.$id.'.'.$ext;
    if(!is_file($path)){
        $altExt = $ext==='webp'?'png':'webp';
        if(is_file(gk_data_dir().'/public-media/'.$id.'.'.$altExt)){$path=gk_data_dir().'/public-media/'.$id.'.'.$altExt;$ext=$altExt;}
        else gk_fail('Media tidak ditemukan.',404,'NOT_FOUND');
    }
    $mime=$meta['mime']??($ext==='png'?'image/png':'image/webp');
    header('Content-Type: '.$mime);header('Content-Disposition: inline; filename="'.$id.'.'.$ext.'"');header('Content-Length: '.filesize($path));header('Cache-Control: public, max-age=86400');readfile($path);exit;
}
