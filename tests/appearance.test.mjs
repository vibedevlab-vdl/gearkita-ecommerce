import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import net from 'node:net';

let origin, processHandle, dataDir;
const php = process.env.PHP_BIN || '/Applications/XAMPP/xamppfiles/bin/php';
const date = offset => { const d=new Date(); d.setUTCDate(d.getUTCDate()+offset); return d.toISOString().slice(0,10); };

before(async () => {
  dataDir=await mkdtemp(join(tmpdir(),'gearkita-api-test-'));
  const port=await new Promise(resolve=>{const s=net.createServer();s.listen(0,'127.0.0.1',()=>{const n=s.address().port;s.close(()=>resolve(n));});});
  origin=`http://127.0.0.1:${port}`;
  processHandle=spawn(php,['-n','-S',`127.0.0.1:${port}`,'-t',process.cwd()],{env:{...process.env,GEARKITA_DATA_DIR:dataDir,GEARKITA_DEMO_MODE:'1'},stdio:['ignore','ignore','pipe']});
  processHandle.stderr.on('data',b=>{if(String(b).includes('GearKita API'))process.stderr.write(b);});
  for(let i=0;i<80;i++){try{await fetch(origin+'/index.php');return;}catch{await new Promise(r=>setTimeout(r,100));}}
  throw new Error('Isolated PHP server did not start');
});
after(async()=>{processHandle?.kill('SIGTERM');await new Promise(r=>setTimeout(r,150));if(dataDir)await rm(dataDir,{recursive:true,force:true});});

class Client {
  cookie='';csrf='';
  async request(action,payload,options={}) {
    const method=payload===undefined?'GET':'POST';
    const url=new URL('/api/index.php',origin);url.searchParams.set('action',action);
    if(options.query)for(const [key,value] of Object.entries(options.query))url.searchParams.set(key,String(value));
    const headers={Cookie:this.cookie};
    if(method==='POST'){headers['Content-Type']='application/json';if(options.csrf!==false)headers['X-CSRF-Token']=this.csrf;}
    const res=await fetch(url,{method,headers,body:method==='POST'?JSON.stringify(payload):undefined});
    for(const c of res.headers.getSetCookie()){const pair=c.split(';')[0];if(pair.startsWith('GEARKITASESSID=')||pair.startsWith('PHPSESSID=')||!this.cookie)this.cookie=pair;}
    const raw=await res.text();let body;try{body=JSON.parse(raw);}catch{body={ok:false,error:`Non-JSON ${res.status}: ${raw.slice(0,150)}`};}
    if(body.data?.csrf)this.csrf=body.data.csrf;
    return {status:res.status,...body};
  }
  async bootstrap(){const r=await this.request('bootstrap');assert.equal(r.status,200,r.error);assert.equal(r.ok,true,r.error);return r.data;}
  async login(email='pelanggan@gearkita.local'){await this.bootstrap();const r=await this.request('auth.login',{email,password:'GearKita!2026'});assert.equal(r.status,200,r.error);return this;}
}
const admin=()=>new Client().login('admin@gearkita.local');

const appearance=async c=>{const b=await c.bootstrap();return {...b.appearance,shopName:b.settings.shopName,tagline:b.settings.tagline};};
test('only admin may change or preview appearance; CSRF enforced',async()=>{
 const a=await admin(),c=await new Client().login(),anon=new Client();await anon.bootstrap();const p=await appearance(a);
 assert.equal((await c.request('admin.appearance.save',p)).status,403);
 assert.equal((await anon.request('admin.appearance.preview',p)).status,401);
 assert.equal((await a.request('admin.appearance.save',p,{csrf:false})).status,403);
});
test('brand, all colors, every card, section order and per-product colors persist',async()=>{
 const a=await admin();let p=await appearance(a);p.shopName='Studio <script>bad()</script>';p.colors.primary='#356abc';p.colors.page='#f1f3f5';p.cards[0].title='Judul <img src=x onerror=alert(1)>';p.cards[0].background='#123456';p.cards[0].image='';p.sections.reverse();p.sections.find(s=>s.id==='benefits').enabled=false;const b=await a.bootstrap();p.productCards={[b.products[0].id]:{background:'#ccffee',text:'#122334',imageBackground:'#eeeeee'}};
 const r=await a.request('admin.appearance.save',p);assert.equal(r.status,200,r.error);const boot=await new Client().bootstrap();assert.equal(boot.settings.shopName,p.shopName);assert.equal(boot.appearance.colors.primary,p.colors.primary);assert.equal(boot.appearance.cards[0].background,'#123456');assert.equal(boot.appearance.sections[0].id,'service');assert.deepEqual(boot.appearance.productCards,p.productCards);
 const html=await(await fetch(origin+'/index.php')).text();assert.ok(html.includes('--theme-primary:#356abc'));assert.ok(html.includes('Studio &lt;script&gt;bad()&lt;/script&gt;'));assert.ok(!html.includes('Studio <script>'));assert.ok(html.includes('Judul &lt;img'));assert.ok(!html.includes('data-home-section="benefits"'));assert.ok(html.indexOf('data-home-section="service"')<html.indexOf('data-home-section="hero"'));
 assert.equal((await a.request('admin.appearance.save',p)).status,409);
});
test('unsafe colors, URLs, image paths and malformed schemas reject atomically',async()=>{
 const a=await admin(),p=await appearance(a);for(const patch of [x=>x.colors.primary='#fff;}</style><script>alert(1)</script>',x=>x.colors='bad',x=>x.logo='../api/bootstrap.php',x=>x.logo='upload-secret',x=>x.cards[0].href='javascript:alert(1)',x=>x.cards[0].href='//evil.test',x=>x.cards[0].href='https://good.test@evil.test',x=>x.cards[0].opacity=101,x=>x.sections[0].id=x.sections[1].id,x=>x.cards=[]]){const q=structuredClone(p);patch(q);assert.equal((await a.request('admin.appearance.save',q)).status,422);}
 assert.equal((await appearance(a)).revision,p.revision);
});
test('preview is isolated from public config and scoped to administrator session',async()=>{
 const a=await admin(),p=await appearance(a);p.shopName='Preview Private';p.cards[0].title='DRAFT ONLY';const r=await a.request('admin.appearance.preview',p);assert.equal(r.status,200,r.error);
 const preview=await(await fetch(origin+'/'+r.data.url,{headers:{Cookie:a.cookie}})).text();assert.ok(preview.includes('DRAFT ONLY'));const anon=await(await fetch(origin+'/'+r.data.url)).text();assert.ok(!anon.includes('DRAFT ONLY'));assert.notEqual((await appearance(a)).shopName,'Preview Private');
});
test('public uploads reencode pixels and cannot expose private documents',async()=>{
 const a=await admin(),b=await a.bootstrap();const upload=async(client,blob,name,token=true)=>{const body=new FormData();body.append('file',blob,name);const r=await fetch(origin+'/api/index.php?action=admin.media.upload',{method:'POST',headers:{Cookie:client.cookie,...(token?{'X-CSRF-Token':client.csrf}:{})},body});return {status:r.status,...await r.json()};};
 const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAABgAAAAYCAIAAABvFaqvAAAACXBIWXMAAA7EAAAOxAGVKw4bAAAAIklEQVQ4jWPUKvdmoAZgooopowaNGjRq0KhBowaNGkQRAAD4mQEcfU6LLgAAAABJRU5ErkJggg==','base64');
 const r=await upload(a,new Blob([png],{type:'image/png'}),'logo.png');assert.equal(r.status,200,r.error);assert.match(r.data.id,/^public-/);const res=await fetch(origin+'/'+r.data.url);assert.equal(res.status,200);const ctype=res.headers.get('content-type');assert.ok(['image/webp','image/png'].includes(ctype),`Unexpected content-type: ${ctype}`);const buf=Buffer.from(await res.arrayBuffer());assert.ok(ctype==='image/webp'?buf.includes(Buffer.from('WEBP')):buf.subarray(0,4).equals(Buffer.from([0x89,0x50,0x4e,0x47])));
 assert.equal((await upload(a,new Blob(['<svg onload="alert(1)"/>'],{type:'image/svg+xml'}),'evil.svg')).status,422);
 assert.equal((await upload(a,new Blob([png],{type:'image/png'}),'logo.png',false)).status,403);
 assert.equal((await upload(await new Client().login(),new Blob([png],{type:'image/png'}),'logo.png')).status,403);
 for(const id of ['../uploads/secret','upload-secret','public-00000000000000000000000000000000'])assert.equal((await fetch(origin+'/api/index.php?action=public.media&id='+encodeURIComponent(id))).status,404);
 const p=await appearance(a);p.logo=r.data.id;p.favicon=r.data.id;p.cards[0].image=r.data.id;assert.equal((await a.request('admin.appearance.save',p)).status,200);
 const html=await(await fetch(origin+'/index.php')).text();assert.ok(html.includes(r.data.id));
});
