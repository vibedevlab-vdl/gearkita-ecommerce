import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { mkdtemp, rm, readFile, writeFile, readdir, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import net from 'node:net';

let origin, processHandle, dataDir;
const php = '/Applications/XAMPP/xamppfiles/bin/php';
const date = offset => { const d=new Date(); d.setUTCDate(d.getUTCDate()+offset); return d.toISOString().slice(0,10); };

before(async () => {
  dataDir=await mkdtemp(join(tmpdir(),'gearkita-api-test-'));
  const port=await new Promise(resolve=>{const s=net.createServer();s.listen(0,'127.0.0.1',()=>{const n=s.address().port;s.close(()=>resolve(n));});});
  origin=`http://127.0.0.1:${port}`;
  processHandle=spawn(php,['-n','-S',`127.0.0.1:${port}`,'-t',process.cwd()],{env:{...process.env,GEARKITA_DATA_DIR:dataDir,GEARKITA_DEMO_MODE:'1'},stdio:'ignore'});
  for(let i=0;i<80;i++){try{await fetch(origin+'/index.html');return;}catch{await new Promise(r=>setTimeout(r,100));}}
  throw new Error('Isolated PHP server did not start');
});
after(async()=>{processHandle?.kill('SIGTERM');await new Promise(r=>setTimeout(r,150));if(dataDir)await rm(dataDir,{recursive:true,force:true});});

class Client {
  cookie='';csrf='';
  async request(action,payload,options={}) {
    const method=payload===undefined?'GET':'POST';
    const url=new URL('/api/index.php',origin);url.searchParams.set('action',action);
    if(options.query)for(const [key,value] of Object.entries(options.query))url.searchParams.set(key,String(value));
    const headers={Cookie:this.cookie,...options.headers};
    if(method==='POST'){headers['Content-Type']='application/json';if(options.csrf!==false)headers['X-CSRF-Token']=this.csrf;}
    const res=await fetch(url,{method,headers,body:method==='POST'?JSON.stringify(payload):undefined});
    for(const c of res.headers.getSetCookie()){const pair=c.split(';')[0];if(pair.startsWith('GEARKITASESSID=')||pair.startsWith('PHPSESSID=')||!this.cookie)this.cookie=pair;}
    const raw=await res.text();let body;try{body=JSON.parse(raw);}catch{body={ok:false,error:`Non-JSON ${res.status}: ${raw.slice(0,150)}`};}
    if(body.data?.csrf)this.csrf=body.data.csrf;
    return {status:res.status,headers:res.headers,...body};
  }
  async bootstrap(){const r=await this.request('bootstrap');assert.equal(r.status,200,r.error);assert.equal(r.ok,true,r.error);return r.data;}
  async login(email='pelanggan@gearkita.local'){await this.bootstrap();const r=await this.request('auth.login',{email,password:'GearKita!2026'});assert.equal(r.status,200,r.error);return this;}
}

let serial=0;
async function signup(password='SecurityTest!2026') {
 const c=new Client();await c.bootstrap();const n=++serial;
 const email=`security-${n}@example.test`,phone=`08990000${String(n).padStart(4,'0')}`;
 const r=await c.request('auth.register',{name:'Security Test',email,phone,password});
 return {c,r,email,phone,password};
}
test('HTML and API enforce CSP, frame protection, no-sniff and no-store',async()=>{
 for(const path of ['/index.php','/api/index.php']) {
  const r=await fetch(origin+path);assert.equal(r.status,200);
  assert.match(r.headers.get('content-security-policy')||'',/script-src[^;]*'nonce-/);
  assert.match(r.headers.get('content-security-policy'),/frame-ancestors 'none'/);
  assert.equal(r.headers.get('x-frame-options'),'DENY');
  assert.equal(r.headers.get('x-content-type-options'),'nosniff');
  assert.match(r.headers.get('cache-control'),/no-store/);
  assert.equal(r.headers.get('x-powered-by'),null);
 }
});
test('changing password revokes another active session and rotates current CSRF',async()=>{
 const {c,email,password}=await signup();const other=new Client();await other.bootstrap();
 assert.equal((await other.request('auth.login',{email,password})).status,200);
 const csrf=c.csrf;assert.equal((await c.request('auth.password',{currentPassword:password,newPassword:'UpdatedStrong!2026'})).status,200);
 assert.notEqual(c.csrf,csrf);assert.equal((await other.request('orders')).status,401);
 assert.equal((await c.request('orders')).status,200);
});
test('password bytes beyond bcrypt limit cannot silently alias another password',async()=>{
 const long='A'.repeat(72)+'one';const {c,r,email}=await signup(long);
 if(r.status===422)return;assert.equal(r.status,200,r.error);
 await c.request('auth.logout',{});
 assert.equal((await c.request('auth.login',{email,password:'A'.repeat(72)+'two'})).status,401);
});
test('leading and trailing password spaces are significant',async()=>{
 const {c,r,email}=await signup('  Strong Phrase 2026  ');assert.equal(r.status,200,r.error);
 await c.request('auth.logout',{});
 assert.equal((await c.request('auth.login',{email,password:'Strong Phrase 2026'})).status,401);
});
test('phone login identifiers cannot be registered for two accounts',async()=>{
 const {phone}=await signup();const c=new Client();await c.bootstrap();
 const r=await c.request('auth.register',{name:'Duplicate Phone',email:'duplicate@example.test',phone,password:'SecurityTest!2026'});
 assert.equal(r.status,409,r.error);
});
test('cross-origin writes rejected even with valid CSRF token',async()=>{
 const {c}=await signup();const r=await c.request('favorites.toggle',{productId:'sony-a7-iv'},{headers:{Origin:'https://attacker.example'}});
 assert.equal(r.status,403);
});
test('JSON requests require a JSON content type',async()=>{
 const c=new Client();await c.bootstrap();
 const res=await fetch(origin+'/api/index.php?action=auth.login',{method:'POST',headers:{Cookie:c.cookie,'X-CSRF-Token':c.csrf,'Content-Type':'text/plain'},body:JSON.stringify({email:'admin@gearkita.local',password:'GearKita!2026'})});
 assert.equal(res.status,415);
});

function fixture(code) {
  return execFileSync(php,['-n','-r',"require 'api/bootstrap.php';"+code],{cwd:process.cwd(),env:{...process.env,GEARKITA_DATA_DIR:dataDir,GEARKITA_DEMO_MODE:'1'},encoding:'utf8'});
}
test('session idle and absolute deadlines are enforced on the server',async()=>{
 for(const [field,age] of [['lastActivity',1801],['authenticatedAt',28801]]) {
  const {c,r}=await signup();assert.equal(r.status,200,r.error);
  const path=join(dataDir,'sessions','sess_'+c.cookie.split('=')[1]);
  const text=await readFile(path,'utf8');
  assert.match(text,new RegExp(field+'\\|i:'));
  await writeFile(path,text.replace(new RegExp(field+'\\|i:[0-9]+;'),field+'|i:'+(Math.floor(Date.now()/1000)-age)+';'));
  assert.equal((await c.request('orders')).status,401);
 }
});
test('logout invalidates a replayed session cookie and login resists fixation',async()=>{
 const c=new Client();await c.bootstrap();const anonymous=c.cookie;
 const r=await c.request('auth.login',{email:'admin@gearkita.local',password:'GearKita!2026'});
 assert.equal(r.status,200);assert.notEqual(c.cookie,anonymous);
 const stolen=c.cookie;await c.request('auth.logout',{});
 const attacker=new Client();attacker.cookie=stolen;
 assert.equal((await attacker.request('admin.dashboard')).status,401);
});
test('role changes revoke existing sessions even when the account stays active',async()=>{
 const {c,r}=await signup();assert.equal(r.status,200);
 fixture(`$u=gk_get('users',${JSON.stringify(r.data.user.id)});$u['role']='finance';gk_put('users',$u);`);
 assert.equal((await c.request('admin.dashboard')).status,401);
});
test('login attempt limits persist despite rejected requests',async()=>{
 const c=new Client();await c.bootstrap();
 for(let i=0;i<15;i++)assert.equal((await c.request('auth.login',{email:'rate-test@example.test',password:'WrongPhrase!2026'})).status,401);
 const blocked=await c.request('auth.login',{email:'rate-test@example.test',password:'WrongPhrase!2026'});
 assert.equal(blocked.status,429);assert.ok(blocked.headers.get('retry-after'));
});
test('private images are encrypted, stripped, owner-scoped, role-scoped and audited',async()=>{
 const {c,r}=await signup();assert.equal(r.status,200,r.error);
 const png=Buffer.from(fixture("$im=imagecreatetruecolor(4,4);ob_start();imagepng($im);$png=ob_get_clean();imagedestroy($im);echo base64_encode($png);"),'base64');
 async function upload(client,bytes,name='identity.png') {
  const form=new FormData();form.set('kind','ktp');form.set('file',new Blob([bytes],{type:'image/png'}),name);
  const res=await fetch(origin+'/api/index.php?action=upload',{method:'POST',headers:{Cookie:client.cookie,'X-CSRF-Token':client.csrf},body:form});
  return {status:res.status,...await res.json()};
 }
 const invalid=await upload(c,Buffer.from('<?php echo "execute"; ?>'),'fake.png');assert.equal(invalid.status,422);
 const uploaded=await upload(c,Buffer.concat([png,Buffer.from('<?php malicious_append(); ?>')]));assert.equal(uploaded.status,200,uploaded.error);
 const id=uploaded.data.uploadId;
 const disk=await readFile(join(dataDir,'uploads',id+'.enc'));
 assert.equal(disk.includes(Buffer.from('PNG')),false);assert.equal(disk.includes(Buffer.from('malicious_append')),false);
 assert.equal((await stat(join(dataDir,'uploads',id+'.enc'))).mode&0o777,0o600);
 const doc=await fetch(origin+'/api/index.php?action=document&id='+id,{headers:{Cookie:c.cookie}});
 assert.equal(doc.status,200);assert.equal(doc.headers.get('content-type'),'image/png');
 const pixels=Buffer.from(await doc.arrayBuffer());assert.equal(pixels.subarray(1,4).toString(),'PNG');assert.equal(pixels.includes(Buffer.from('malicious_append')),false);
 const other=await signup();assert.equal((await other.c.request('document',undefined,{query:{id}})).status,403);
 fixture(`$u=gk_get('users',${JSON.stringify(other.r.data.user.id)});$u['role']='finance';gk_put('users',$u);`);
 await other.c.bootstrap();assert.equal((await other.c.request('auth.login',{email:other.email,password:other.password})).status,200);
 assert.equal((await other.c.request('document',undefined,{query:{id}})).status,403);
 const admin=await new Client().login('admin@gearkita.local');
 const dashboard=await admin.request('admin.dashboard');assert.ok(dashboard.data.audit.some(a=>a.action==='document.view'&&a.entity===id));
 // AES-GCM rejects modified ciphertext; the API does not disclose a path or image bytes.
 const changed=Buffer.from(disk);changed[40]=changed[40]===65?66:65;await writeFile(join(dataDir,'uploads',id+'.enc'),changed);
 assert.equal((await c.request('document',undefined,{query:{id}})).status,500);
});
test('SQL metacharacters and unknown IDs do not bypass authentication or authorization',async()=>{
 const c=new Client();await c.bootstrap();
 assert.equal((await c.request('auth.login',{email:"admin' OR '1'='1",password:'WrongPhrase!2026'})).status,401);
 const {c:owner}=await signup();
 const r=await owner.request('order',undefined,{query:{id:"' OR 1=1 --"}});assert.equal(r.status,404);
});

test('replacement payment evidence never creates two confirmed receipts',async()=>{
 const c=await new Client().login();const admin=await new Client().login('admin@gearkita.local');
 const product=(await c.bootstrap()).products.find(p=>p.kind==='sale');
 const created=await c.request('checkout.create',{type:'sale',consent:true,delivery:'pickup',items:[{productId:product.id,quantity:1}],idempotencyKey:'security-payment-replacement'});
 assert.equal(created.status,200,created.error);const orderId=created.data.id;
 for(const reference of ['FIRST-REFERENCE','CORRECTED-REFERENCE'])assert.equal((await c.request('payment.submit',{orderId,reference})).status,200);
 assert.equal((await admin.request('admin.order.update',{orderId,paymentStatus:'paid',note:'Bank transaction reconciled'})).status,200);
 const payments=(await admin.request('admin.dashboard')).data.payments.filter(p=>p.orderId===orderId);
 assert.equal(payments.filter(p=>p.status==='paid').length,1);
 assert.equal(payments.find(p=>p.status==='paid').reference,'CORRECTED-REFERENCE');
});
test('unpaid rental extensions do not inflate revenue or the refundable balance',async()=>{
 const c=await new Client().login();const admin=await new Client().login('admin@gearkita.local');
 const created=await c.request('checkout.create',{type:'rental',consent:true,delivery:'pickup',items:[{productId:'sony-a7-iv',quantity:1,startDate:date(60),endDate:date(61)}],idempotencyKey:'security-extension'});
 assert.equal(created.status,200,created.error);const orderId=created.data.id;
 assert.equal((await c.request('payment.submit',{orderId,reference:'INITIAL-TRANSFER'})).status,200);
 assert.equal((await admin.request('admin.order.update',{orderId,paymentStatus:'paid',status:'confirmed',note:'Initial transfer reconciled'})).status,200);
 const revenue=(await admin.request('admin.dashboard')).data.stats.rentalRevenue;
 assert.equal((await c.request('extension.request',{orderId,endDate:date(63),reason:'Extend testing rental'})).status,200);
 const extended=await admin.request('admin.extension.decide',{orderId,decision:'approve',reason:'Units available for extension'});assert.equal(extended.status,200,extended.error);
 assert.equal((await admin.request('admin.dashboard')).data.stats.rentalRevenue,revenue);
 assert.equal((await admin.request('admin.refund',{orderId,status:'requested',amount:extended.data.total,reason:'Cannot refund unpaid extension'})).status,422);
 assert.equal((await c.request('payment.submit',{orderId,reference:'EXTENSION-TRANSFER'})).status,200);
 const confirmed=await admin.request('admin.order.update',{orderId,paymentStatus:'paid',note:'Extension transfer reconciled'});assert.equal(confirmed.status,200,confirmed.error);
 assert.equal(confirmed.data.extension.paymentStatus,'paid');
 assert.equal((await admin.request('admin.dashboard')).data.stats.rentalRevenue,revenue+extended.data.extension.additionalAmount);
 assert.equal((await admin.request('admin.order.update',{orderId,paymentStatus:'paid',note:'Reject duplicate confirmation'})).status,409);
});

test('changing approved identity details requires a fresh verification',async()=>{
 const {c,r}=await signup();assert.equal(r.status,200,r.error);
 fixture(`$u=gk_get('users',${JSON.stringify(r.data.user.id)});$u['verificationStatus']='verified';gk_put('users',$u);`);
 const changed=await c.request('profile.update',{name:'Changed Identity',phone:r.data.user.phone,address:'Updated identity address'});
 assert.equal(changed.status,200,changed.error);assert.equal(changed.data.verificationStatus,'revision');
 assert.equal((await c.request('checkout.create',{type:'sale',consent:true,items:[],idempotencyKey:'changed-identity'})).status,403);
});

test('staff roles cannot access unrelated administrative operations or identity data',async()=>{
 const forbidden={
  customer:['admin.settings.save','admin.user.save','admin.verification.review','admin.refund','admin.stock.adjust'],
  rental:['admin.settings.save','admin.user.save','admin.verification.review','admin.refund','admin.stock.adjust'],
  sales:['admin.settings.save','admin.user.save','admin.verification.review','admin.refund','admin.unit.save'],
  technician:['admin.settings.save','admin.user.save','admin.verification.review','admin.refund','admin.stock.adjust'],
  finance:['admin.settings.save','admin.user.save','admin.verification.review','admin.stock.adjust'],
  verifier:['admin.settings.save','admin.user.save','admin.refund','admin.stock.adjust','admin.order.update'],
 };
 for(const [role,endpoints] of Object.entries(forbidden)){
  fixture(`$u=gk_get('users','demo-admin');$u['id']='test-role-${role}';$u['email']='${role}@roles.example.test';$u['phone']='';$u['role']='${role}';gk_put('users',$u);`);
  const c=await new Client().login(`${role}@roles.example.test`);
  for(const action of endpoints){const r=await c.request(action,{});assert.equal(r.status,403,`${role}: ${action}: ${r.error}`);}
  const dash=await c.request('admin.dashboard');
  if(role==='customer')assert.equal(dash.status,403);else{
   assert.equal(dash.status,200,dash.error);assert.doesNotMatch(JSON.stringify(dash.data),/passwordHash|nikEncrypted/);
   if(role!=='verifier')assert.deepEqual(dash.data.verifications,[]);
   if(role!=='finance')assert.deepEqual(dash.data.payments,[]);
  }
 }
});

async function withServer(extra,fn){
 const port=await new Promise(resolve=>{const s=net.createServer();s.listen(0,'127.0.0.1',()=>{const n=s.address().port;s.close(()=>resolve(n));});});
 const proc=spawn(php,['-n','-S',`127.0.0.1:${port}`,'-t',process.cwd()],{env:{...process.env,GEARKITA_DATA_DIR:dataDir,GEARKITA_DEMO_MODE:'1',...extra},stdio:'ignore'});
 try{
  const base=`http://127.0.0.1:${port}`;
  for(let i=0;i<60;i++){try{await fetch(base+'/index.php');break;}catch{await new Promise(r=>setTimeout(r,50));}}
  await fn(base);
 }finally{proc.kill('SIGTERM');await new Promise(r=>proc.exitCode!==null?r():proc.once('exit',r));}
}
test('production fails closed without HTTPS and without safe configuration',async()=>{
 await withServer({GEARKITA_APP_ENV:'production'},async base=>{
  const res=await fetch(base+'/api/index.php');assert.equal(res.status,503);
  assert.equal((await res.json()).code,'UNSAFE_CONFIGURATION');
 });
});
test('database outage returns 503 instead of switching to a different datastore',async()=>{
 await withServer({GEARKITA_DB_DRIVER:'mysql',GEARKITA_DB_SOCKET:'/tmp/gearkita-nonexistent-security-test.sock'},async base=>{
  const res=await fetch(base+'/api/index.php');assert.equal(res.status,503);
  assert.equal((await res.json()).code,'DATABASE_UNAVAILABLE');
 });
});
test('disabling demo mode blocks pre-existing demo accounts',async()=>{
 await withServer({GEARKITA_DEMO_MODE:'0'},async base=>{
  const boot=await fetch(base+'/api/index.php');const csrf=(await boot.json()).data.csrf;
  const cookie=boot.headers.getSetCookie()[0].split(';')[0];
  const res=await fetch(base+'/api/index.php?action=auth.login',{method:'POST',headers:{Cookie:cookie,'Content-Type':'application/json','X-CSRF-Token':csrf},body:JSON.stringify({email:'admin@gearkita.local',password:'GearKita!2026'})});
  assert.equal(res.status,401);
 });
});
