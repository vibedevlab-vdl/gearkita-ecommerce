import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync,spawn} from 'node:child_process';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomBytes} from 'node:crypto';

const php='/Applications/XAMPP/xamppfiles/bin/php';
const socket='/Applications/XAMPP/xamppfiles/var/mysql/mysql.sock';
const adminCode=`$p=new PDO('mysql:unix_socket=${socket}','root',getenv('GEARKITA_PROVISION_PASSWORD')?:'',[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION]);`;
const run=(code,env=process.env)=>execFileSync(php,['-n','-r',code],{env,encoding:'utf8',cwd:process.cwd()});
function worker(code,env){
 return new Promise((resolve,reject)=>{
  const p=spawn(php,['-n','-r',code],{env,cwd:process.cwd(),stdio:['ignore','pipe','pipe']});let out='',err='';
  p.stdout.on('data',d=>out+=d);p.stderr.on('data',d=>err+=d);
  p.on('exit',c=>c===0?resolve(out):reject(new Error(err||out)));p.on('error',reject);
 });
}

test('MySQL workers serialize writes, last-item sales and overlapping rentals',async()=>{
 const name='gearkita_audit_'+randomBytes(6).toString('hex');
 const dir=await mkdtemp(join(tmpdir(),'gearkita-mysql-audit-'));
 const env={...process.env,GEARKITA_DATA_DIR:dir,GEARKITA_FORCE_MYSQL:'1',GEARKITA_DB_NAME:name,GEARKITA_DB_USER:'root',GEARKITA_DB_PASS:process.env.GEARKITA_PROVISION_PASSWORD||'',GEARKITA_DB_SOCKET:socket,GEARKITA_DB_INITIALIZE:'1',GEARKITA_DEMO_MODE:'1'};
 const setup="require 'api/bootstrap.php';require 'api/actions.php';gk_db();";
 try{
  run(adminCode+`$p->exec('CREATE DATABASE ${name} CHARACTER SET utf8mb4');`);
  run(setup+"gk_put('test',['id'=>'counter','value'=>0]);$p=gk_get('products','sandisk-64gb');if(!$p){foreach(gk_products() as $r)if($r['kind']==='sale'){$p=$r;break;}}$p['stock']=1;gk_put('products',$p);gk_put('test',['id'=>'sale','productId'=>$p['id']]);",env);
  env.GEARKITA_DB_INITIALIZE='0';
  const counter=setup+"gk_tx(function(){$r=gk_get('test','counter');usleep(150000);$r['value']++;gk_put('test',$r);});echo 'ok';";
  await Promise.all(Array.from({length:4},()=>worker(counter,env)));
  assert.equal(Number(run(setup+"echo gk_get('test','counter')['value'];",env)),4,'no lost updates');
  const prefix=setup+"gk_session();gk_session_login(gk_get('users','demo-customer'));";
  const execute=payload=>prefix+`try{$o=gk_tx(fn()=>gk_checkout(${payload}));echo json_encode(['status'=>200,'id'=>$o['id']]);}catch(GearKitaError $e){echo json_encode(['status'=>$e->status,'code'=>$e->errorCode]);}`;
  const sale=i=>execute(`['type'=>'sale','consent'=>true,'delivery'=>'pickup','items'=>[['productId'=>gk_get('test','sale')['productId'],'quantity'=>1]],'idempotencyKey'=>'sale-${i}']`);
  const sales=await Promise.all(Array.from({length:4},(_,i)=>worker(sale(i),env).then(JSON.parse)));
  assert.equal(sales.filter(r=>r.status===200).length,1,JSON.stringify(sales));assert.equal(sales.filter(r=>r.status===409).length,3);
  assert.equal(Number(run(setup+"echo gk_get('products',gk_get('test','sale')['productId'])['stock'];",env)),0);
  const rental=i=>execute(`['type'=>'rental','consent'=>true,'delivery'=>'pickup','items'=>[['productId'=>'sony-a7-iv','quantity'=>gk_get('products','sony-a7-iv')['unitCount'],'startDate'=>date('Y-m-d',strtotime('+30 days')),'endDate'=>date('Y-m-d',strtotime('+31 days'))]],'idempotencyKey'=>'rental-${i}']`);
  const rentals=await Promise.all(Array.from({length:4},(_,i)=>worker(rental(i),env).then(JSON.parse)));
  assert.equal(rentals.filter(r=>r.status===200).length,1,JSON.stringify(rentals));assert.equal(rentals.filter(r=>r.status===409).length,3);
  assert.equal(Number(run(setup+"$r=gk_db()->query('SELECT COUNT(*) FROM (SELECT unit_id FROM reservations GROUP BY unit_id HAVING COUNT(*)>1) t')->fetchColumn();echo $r;",env)),0);
 }finally{
  // Only this randomly named database is removed; the live GearKita database is untouched.
  run(adminCode+`$p->exec('DROP DATABASE IF EXISTS ${name}');`);
  await rm(dir,{recursive:true,force:true});
 }
});

test('live application database account cannot read other databases or modify schema',()=>{
 const result=run("$c=require '/Applications/XAMPP/xamppfiles/etc/gearkita/database.php';$p=new PDO('mysql:unix_socket='.$c['socket'].';dbname='.$c['database'],$c['user'],$c['password'],[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION]);$checks=[];foreach(['SELECT * FROM mysql.user LIMIT 1','CREATE TEMPORARY TABLE security_privilege_test (id INT)'] as $sql){try{$p->exec($sql);$checks[]=false;}catch(PDOException){$checks[]=true;}}echo json_encode($checks);");
 assert.deepEqual(JSON.parse(result),[true,true]);
});
