<?php
declare(strict_types=1);
require_once __DIR__.'/bootstrap.php';
require_once __DIR__.'/actions.php';
gk_security_headers();
header('Content-Type: application/json; charset=utf-8');
try {
    gk_environment_guard();gk_session();gk_db();
    $action=$_GET['action']??'bootstrap';
    if(!is_string($action))gk_fail('Tindakan tidak valid.',400,'BAD_REQUEST');
    $getActions=['public.media','bootstrap','availability','orders','order','reviews','document','admin.dashboard','promos'];
    $method=$_SERVER['REQUEST_METHOD']??'GET';
    if($method!==(in_array($action,$getActions,true)?'GET':'POST'))gk_fail('Metode HTTP tidak diizinkan.',405,'METHOD_NOT_ALLOWED');
    $input=$_GET;
    if($method==='POST'){
        gk_write_origin_guard();
        $token=$_SERVER['HTTP_X_CSRF_TOKEN']??'';
        if(!is_string($token)||!hash_equals($_SESSION['csrf'],$token))gk_fail('Sesi keamanan kedaluwarsa. Muat ulang halaman.',403,'CSRF_INVALID');
        if(in_array($action,['upload','admin.media.upload'],true))$input=$_POST;
        else{
            if(strtolower(trim(explode(';',$_SERVER['CONTENT_TYPE']??'')[0]))!=='application/json')gk_fail('Gunakan Content-Type application/json.',415,'UNSUPPORTED_MEDIA_TYPE');
            if((int)($_SERVER['CONTENT_LENGTH']??0)>1048576)gk_fail('Permintaan terlalu besar.',413,'TOO_LARGE');
            $raw=file_get_contents('php://input',false,null,0,1048577);
            if(strlen($raw)>1048576)gk_fail('Permintaan terlalu besar.',413,'TOO_LARGE');
            try{$input=json_decode($raw,true,32,JSON_THROW_ON_ERROR);}catch(JsonException){gk_fail('JSON tidak valid.',400,'BAD_JSON');}
            if(!is_array($input)||array_is_list($input)&&$input!==[])gk_fail('Objek JSON diperlukan.',400,'BAD_JSON');
        }
        // Count requests outside the business transaction so rejection cannot roll back limits.
        $subject=($_SERVER['REMOTE_ADDR']??'local').'|'.($_SESSION['userId']??'anonymous');
        gk_rate_limit('writes',$subject,300);
        if($action==='auth.register')gk_rate_limit('register',$_SERVER['REMOTE_ADDR']??'local',20,3600);
        if(in_array($action,['upload','admin.media.upload'],true))gk_rate_limit('upload',$subject,30,3600);
        if($action==='auth.password')gk_rate_limit('password-change',$subject,10);
        if($action==='identity.submit')gk_rate_limit('identity',$subject,10,3600);
    }
    $data=$method==='POST'&&$action!=='auth.login'?gk_tx(fn()=>gk_dispatch($action,$input)):gk_dispatch($action,$input);
    echo gk_json(['ok'=>true,'data'=>$data]);
}catch(GearKitaError $e){http_response_code($e->status);echo gk_json(['ok'=>false,'error'=>$e->getMessage(),'code'=>$e->errorCode]);}
catch(Throwable $e){error_log('GearKita API '.get_class($e).': '.$e->getMessage());http_response_code(500);echo gk_json(['ok'=>false,'error'=>'Terjadi kesalahan server. Silakan coba kembali.','code'=>'SERVER_ERROR']);}
